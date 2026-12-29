import test from 'node:test';
import assert from 'node:assert/strict';
import { zero, couple } from './fixtures.mjs';
import { decisionMetrics, decisionLimits, searchDecisions } from '../src/finance/decisionSearch.js';
import { normalizeInputs, simulatePlan } from '../src/finance/engine.js';
import { budgetAtAge } from '../src/finance/lifestyle.js';

const plan = {...zero, retirementAge:61, planThroughAge:62, salaryIncome:10000,
  balanceCash:20000, baseExpenses:12000};
const options = {goal:0, delay:1, cut:250, claim:0, owner:'individual', priority:'fewest'};

test('Decision grid includes every eligible combination, preserves inputs and ranks by priority',()=>{
  const snapshot = structuredClone(plan);
  const updates = [];
  const {tested,invalid,baseline,choices} = searchDecisions(plan,options,(n,total)=>updates.push([n,total]));
  assert.deepEqual(plan,snapshot);
  assert.equal(tested,12);
  assert.equal(invalid,0);
  assert.deepEqual(updates.at(-1),[12,12]);
  assert.equal(baseline.unpaid,4000);
  assert.equal(baseline.firstGap,2028);
  assert.equal(baseline.meets,false);
  // $20,000 covers two years at $800/month with $800 left.
  assert.equal(choices[0].cut,200);
  assert.equal(choices[0].delay,0);
  assert.equal(choices[0].ending,800);
  assert.equal(choices[0].meets,true);
  assert.ok(choices.length<=5);
  const protectSpend = searchDecisions(plan,{...options,priority:'spending'}).choices[0];
  assert.equal(protectSpend.cut,0);
  assert.equal(protectSpend.delay,1);
  const protectDate = searchDecisions(plan,{...options,priority:'retirement',goal:1000}).choices[0];
  assert.equal(protectDate.delay,0);
  assert.equal(protectDate.cut,250);
  assert.equal(protectDate.ending,2000);
});

test('Insufficient changes report the closest improvement without claiming success',()=>{
  const {choices} = searchDecisions({...plan,balanceCash:0},options);
  assert.equal(choices[0].unpaid,9000);
  assert.equal(choices[0].delay,1);
  assert.equal(choices[0].cut,250);
  assert.ok(choices.every(row=>!row.meets));
  const goal = searchDecisions(plan,{...options,goal:100000});
  assert.equal(goal.choices[0].ending,11000);
  assert.equal(goal.choices[0].funded,true);
  assert.equal(goal.choices[0].meets,false);
});

test('An already funded plan shows only alternatives with a stronger closing balance',()=>{
  const input = {...zero,balanceCash:5e5,baseExpenses:25000,planThroughAge:95,ssIncome:18000,ssAge:62};
  const {baseline,choices} = searchDecisions(input,{...options,delay:0,cut:50,claim:3});
  assert.ok(baseline.meets);
  assert.ok(choices.every(row=>row.meets && row.ending>baseline.ending));
  assert.ok(choices.some(row=>row.claim>0 && !row.cut));
  for (const row of choices) {
    assert.equal(row.plan.ssAge,62+row.claim);
    assert.equal(row.ending,simulatePlan(row.plan).summary.portfolioAtEnd);
  }
  const locked = searchDecisions(input,{delay:0,cut:0,claim:0});
  assert.equal(locked.tested,1);
  assert.deepEqual(locked.choices,[]);
});

test('Date limits respect prior decisions, plan end, claim history and remaining years',()=>{
  const p = {...plan,planThroughAge:95,ssIncome:24000,ssAge:69};
  assert.deepEqual(decisionLimits(p),{delay:5,claim:1,cut:1000});
  assert.equal(decisionLimits({...p,ssAge:71}).claim,0);
  assert.equal(decisionLimits({...p,ssPriorWithheldMonths:1}).claim,0);
  assert.equal(decisionLimits({...p,ssIncome:0}).claim,0);
  assert.equal(decisionLimits({...p,retirementAge:75}).delay,0);
  assert.equal(decisionLimits({...p,planThroughAge:62}).delay,1);
  const past = {...p,currentAge:70};
  assert.deepEqual(decisionLimits(past),{delay:0,claim:0,cut:1000});
  assert.equal(searchDecisions(past,{...options,claim:3,cut:0}).tested,1);
});

test('A couple changes only the selected owner’s dates and keeps survivor spending separate',()=>{
  const primary = {...zero,planThroughAge:67,retirementAge:61,ssIncome:10000,ssAge:62};
  const spouse = {...primary,retirementAge:62,ssAge:63,ssIncome:0};
  const input = normalizeInputs({mode:'couple',couple:couple(primary,spouse,
    {...plan,balanceCash:120000,survivorBaseExpenses:18500})});
  const before = structuredClone(input);
  // Includes a spouse whose own benefit is zero but who may receive a spousal payment.
  assert.equal(decisionLimits(input,'spouse').claim,3);
  const {choices,tested} = searchDecisions(input,{...options,owner:'spouse',claim:1,cut:50});
  assert.equal(tested,8);
  assert.ok(choices.length);
  for (const {plan:trial,delay,claim,cut} of choices) {
    assert.deepEqual(trial.couple.primary,input.couple.primary);
    assert.equal(trial.couple.spouse.retirementAge,62+delay);
    assert.equal(trial.couple.spouse.ssAge,63+claim);
    assert.equal(trial.couple.shared.survivorBaseExpenses,18500);
    assert.equal(trial.couple.shared.baseExpenses,12000-cut*12);
    assert.equal(trial.baseExpenses,input.baseExpenses);
  }
  assert.deepEqual(input,before);
  input.couple.spouse.deathYear=2030;
  assert.deepEqual(decisionLimits(input,'spouse'),{delay:1,claim:0,cut:1000});
});

test('Detailed budget cuts affect only extras, respecting adjusted spending, timed items and phases',()=>{
  const lifestyleBudget = {enabled:true,level:'desired',simpleAnnual:18000,
    items:[{label:'Groceries',essential:1200,desired:1400},{label:'Trips',essential:0,desired:200,from:62}],
    phases:[{age:62,label:'Later',percent:80}]};
  // The annual target scales the saved budget to half. Monthly extras total $200.
  const input = {...plan,baseExpenses:9600,lifestyleBudget};
  assert.equal(decisionLimits(input).cut,200);
  const {choices,tested} = searchDecisions(input,{...options,delay:0});
  assert.equal(tested,5);
  assert.equal(choices.length,4);
  for (const row of choices) {
    assert.equal(row.plan.baseExpenses,9600-row.cut*12);
    assert.deepEqual(row.plan.lifestyleBudget.phases,lifestyleBudget.phases);
    for (const age of [61,62]) {
      const before = budgetAtAge(input,age);
      const after = budgetAtAge(row.plan,age);
      assert.equal(after.essential,before.essential);
      assert.ok(after.amount >= after.essential);
      assert.equal(before.amount-after.amount,row.cut*12*(age===61?.5:.8));
    }
  }
  assert.equal(decisionLimits({...input,lifestyleBudget:{...lifestyleBudget,level:'essential'}}).cut,0);
});

test('Metrics distinguish opening-price bills and income taxes from closing-price balances',()=>{
  const results = {summary:{calculationValid:true,totalUnmetCashFlow:1100,year1Spending:10000},
    yearlyData:[
      {phase:'accumulation',year:2026,fullYearTax:800,tax:100,ficaTax:700},
      {phase:'retirement',year:2027,total:12100,unmetCashFlow:1100,tax:220},
    ]};
  const metrics = decisionMetrics({...plan,inflation:.10},results,9000);
  assert.equal(Math.round(metrics.ending),10000);
  assert.equal(metrics.tax,1000);
  assert.equal(Math.round(metrics.unpaid),1000);
  assert.equal(metrics.firstGap,2027);
  assert.equal(metrics.meets,false);
  assert.equal(decisionMetrics(plan,{...results,summary:{calculationValid:false}}),null);
});

test('Bounds and unresolved projections fail closed',()=>{
  for (const edits of [{goal:-1},{goal:Infinity},{delay:1.5},{claim:4},{cut:2010},{cut:2},{priority:'other'},{owner:'spouse'}])
    assert.throws(()=>searchDecisions(plan,{...options,...edits}));
  assert.throws(()=>searchDecisions({...plan,workingBudgetVersion:1},options),/Review your current plan/);
});
