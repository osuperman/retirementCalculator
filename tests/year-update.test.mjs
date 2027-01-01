import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeInputs, PERSONAL_DEFAULTS, simulatePlan } from '../src/finance/engine.js';
import { balanceRows, reviewBalances } from '../src/ui/balanceReview.js';
import { afterUpdate, expectedBalance, moveToYear, previewUpdate } from '../src/ui/yearUpdate.js';

const near=(actual,expected,tolerance=.01)=>assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} is not within ${tolerance} of ${expected}`);
const single=edits=>normalizeInputs({...PERSONAL_DEFAULTS,projectionStartYear:2026,currentAge:50,retirementAge:60,planThroughAge:90,
  salaryIncome:100000,salaryConfirmed:true,baseExpenses:40000,workingExpenses:40000,inflation:0,
  balanceCash:20000,balanceTaxable:200000,balance401k:300000,balanceRoth:50000,...edits});
const pair=(edits={},shared={})=>{
  const plan=normalizeInputs({...PERSONAL_DEFAULTS,mode:'couple'});
  const person=extra=>({currentAge:50,retirementAge:60,planThroughAge:90,salaryIncome:80000,salaryConfirmed:true,...extra});
  plan.couple={primary:{...plan.couple.primary,...person({name:'Ana',balance401k:300000}),...edits},
    spouse:{...plan.couple.spouse,...person({name:'Ben',currentAge:47,retirementAge:62,balance401k:150000})},
    shared:{...plan.couple.shared,projectionStartYear:2026,balanceCash:30000,balanceTaxable:100000,baseExpenses:70000,workingExpenses:60000,inflation:0,...shared}};
  return normalizeInputs(plan);
};

test('moving a plan changes the first year and each age together',()=>{
  const {inputs,moved,check}=moveToYear(single({}),2027);
  assert.equal(inputs.projectionStartYear,2027);
  assert.equal(inputs.currentAge,51);
  assert.equal(inputs.retirementAge,60);
  assert.deepEqual([moved,check],[[],[]]);
  const couple=moveToYear(pair(),2028).inputs.couple;
  assert.deepEqual([couple.shared.projectionStartYear,couple.primary.currentAge,couple.spouse.currentAge],[2028,52,49]);
  // Each retirement year stays 2036 and 2041.
  assert.equal(2028+couple.primary.retirementAge-couple.primary.currentAge,2036);
  assert.equal(2028+couple.spouse.retirementAge-couple.spouse.currentAge,2041);
});

test('the same first year leaves every entry alone',()=>{
  const plan=single({mortgageBalance:100000,mortgageApr:.06,mortgageMonths:120});
  const {inputs}=moveToYear(plan,2026);
  assert.deepEqual(inputs,plan);
});

test('an earlier required-withdrawal check holds unless the birth year changes',()=>{
  const plan=single({rmdAgeChecked:true});
  assert.equal(moveToYear(plan,2027).inputs.rmdAgeChecked,true);
  assert.equal(moveToYear(plan,2027).inputs.rmdStartAge,plan.rmdStartAge);
  const corrected=moveToYear(plan,2027,{individual:50}).inputs;
  assert.deepEqual([corrected.currentAge,corrected.rmdAgeChecked],[50,false]);
});

test('a home mortgage keeps its payoff date',()=>{
  // $200,000 at 6% over 30 years: the standard table leaves $197,543.98 after 12 payments.
  const {inputs,moved}=moveToYear(single({mortgageBalance:200000,mortgageApr:.06,mortgageMonths:360}),2027);
  near(inputs.mortgageBalance,197543.98);
  assert.equal(inputs.mortgageMonths,348);
  assert.deepEqual(moved,[{name:'Home mortgage',value:'$197,544 owed, 348 payments left'}]);
  // The last of 10 payments falls in the year that has passed.
  const done=moveToYear(single({mortgageBalance:5000,mortgageApr:0,mortgageMonths:10}),2027);
  assert.deepEqual([done.inputs.mortgageBalance,done.inputs.mortgageMonths,done.moved[0].value],[0,0,'Paid off']);
  // A home sold in 2026 has no mortgage to report.
  assert.deepEqual(moveToYear(single({mortgageBalance:5000,mortgageMonths:60,saleYear:2026}),2027).moved,[]);
});

const loan=extra=>({name:'Car loan',startYear:null,balance:12000,apr:0,months:24,...extra});
const debts=(rows,extra={})=>single({propertyDebt:{properties:[],debts:rows,...extra}});

test('loans keep their schedule after the move',()=>{
  const move=(rows,extra)=>moveToYear(debts(rows,extra),2027);
  const row=move([loan()]).inputs.propertyDebt.debts[0];
  assert.deepEqual([row.balance,row.months],[6000,12]);
  // $500 a month plus $500 extra repays $12,000 in the year that has passed.
  const quick=move([loan({kind:'Car loan',extra:500})]);
  assert.equal(quick.inputs.propertyDebt.debts.length,0);
  assert.deepEqual(quick.moved,[{name:'Car loan',value:'Paid off'}]);
  // $500 plus $100 extra leaves $4,800, and the $500 regular payment continues.
  const extra=move([loan({kind:'Car loan',extra:100})]).inputs.propertyDebt.debts[0];
  assert.deepEqual([extra.balance,extra.months,extra.payment,extra.extra],[4800,12,500,100]);
  // A loan that starts in 2030 stays as entered.
  const later=loan({kind:'Car loan',startYear:2030});
  assert.deepEqual(move([later]).inputs.propertyDebt.debts[0],later);
  // A rate that changed in month 7 is now the loan's only rate.
  const changed=move([loan({kind:'Personal loan',apr:.06,changeMonth:7,newRate:.09})]).inputs.propertyDebt.debts[0];
  assert.deepEqual([changed.apr,changed.changeMonth,changed.newRate],[.09,null,null]);
  // A shared extra payment of $100 works the same as a loan's own.
  const shared=move([loan({kind:'Car loan'})],{budget:100,order:'Highest rate first'});
  assert.equal(shared.inputs.propertyDebt.debts[0].balance,4800);
  assert.deepEqual(shared.check,[]);
});

test('an existing second property keeps its value and loan dates',()=>{
  const property={name:'Cabin',startYear:null,value:300000,growth:.04,balance:120000,apr:0,months:120,annualCosts:0,annualRent:0,saleYear:null,saleCostRate:0};
  const bought={...property,name:'Condo',startYear:2026};
  const {inputs,moved}=moveToYear(single({propertyDebt:{properties:[property,bought],debts:[]}}),2027);
  const [cabin,condo]=inputs.propertyDebt.properties;
  assert.deepEqual([cabin.value,cabin.balance,cabin.months],[312000,108000,108]);
  assert.deepEqual(condo,bought);
  assert.equal(moved[0].value,'Worth $312,000, $108,000 owed, 108 payments left');
});

test('cash inherited before the new first year moves to the balances',()=>{
  const cash=(name,date)=>({kind:'cash',name,included:true,date,amount:40000,share:100,destination:'cash',death:'',basis:null,rate:0,
    mortgage:0,costs:0,rent:0,action:'sell',sale:'',owner:'primary',birth:'',account:'ira',continuation:'unknown',relationship:'nonSpouse',
    payout:'tenYear',status:'auto',deadline:'',fee:0,minimum:0,annual:0});
  const {inputs,moved}=moveToYear(single({inheritances:[cash('Aunt','2026-05-01'),cash('Uncle','2031-05-01')]}),2027);
  assert.deepEqual(inputs.inheritances.map(e=>e.included),[false,true]);
  assert.deepEqual(moved,[{name:'Inheritance: Aunt',value:'Now part of your balances'}]);
});

// With no inflation, a plan that starts a year later from the balances it
// projected must repeat the same years. The engine supplies both sides, so this
// checks only that the move itself changes nothing.
test('entering the projected balances repeats the original projection',()=>{
  const plans=[single({mortgageBalance:90000,mortgageApr:.05,mortgageMonths:200,contrib401k:10000,
    propertyDebt:{properties:[{name:'Cabin',startYear:null,value:300000,growth:.02,balance:120000,apr:.05,months:180,annualCosts:3000,annualRent:9000,saleYear:2040,saleCostRate:.06}],
      debts:[loan({apr:.07,months:60}),{...loan({name:'Student loan',kind:'Student loan',apr:.05,months:120}),extra:50}]}}),
  pair({},{mortgageBalance:90000,mortgageApr:.05,mortgageMonths:200})];
  for (const plan of plans) {
    const before=simulatePlan(plan);
    const closing=before.yearlyData[0];
    const moved=moveToYear(plan,2027);
    assert.deepEqual(moved.check,[]);
    const next=structuredClone(moved.inputs);
    const couple=next.mode==='couple';
    const shared=couple ? next.couple.shared : next;
    Object.assign(shared,{balanceCash:closing.cash,balanceTaxable:closing.taxable,taxableBasisPct:closing.taxableBasisEnd/closing.taxable});
    if (couple) {
      // Nobody is saving, so each 401(k) grows at the same rate.
      const growth=closing.k401/450000;
      next.couple.primary.balance401k=300000*growth;
      next.couple.spouse.balance401k=150000*growth;
    } else Object.assign(next,{balance401k:closing.k401,balanceRoth:closing.roth});
    const after=simulatePlan(next);
    assert.equal(after.yearlyData.length,before.yearlyData.length-1);
    after.yearlyData.forEach((row,i)=>{
      assert.equal(row.year,before.yearlyData[i+1].year);
      near(row.total,before.yearlyData[i+1].total,Math.max(30,before.yearlyData[i+1].total*.0005));
    });
  }
});

test('the preview uses the entered balances and never edits the open plan',()=>{
  const plan=single({});
  const copy=structuredClone(plan);
  const results=simulatePlan(plan);
  const moved=moveToYear(plan,2027);
  const inventory=balanceRows(moved.inputs);
  const preview=previewUpdate(moved.inputs,reviewBalances(inventory,['25,000','$210,000','330000','55000']));
  assert.equal(preview.results.summary.currentTotal,620000);
  assert.equal(preview.results.yearlyData[0].year,2027);
  assert.deepEqual(plan,copy);
  assert.equal(expectedBalance(results,2027),results.yearlyData[0].total);
  assert.equal(expectedBalance(results,2026),null);
  assert.throws(()=>previewUpdate(moved.inputs,reviewBalances(inventory,['25,000'])),/Check each balance/);
  // At 90 in the first year, there is no later year to move to.
  const ending=single({currentAge:90,retirementAge:60,planThroughAge:90});
  assert.throws(()=>previewUpdate(moveToYear(ending,2027).inputs,reviewBalances([],[])),/Plan until age/);
});

test('reminders name only the entries a plan uses',()=>{
  const plan=single({balanceTaxable:0});
  assert.deepEqual(afterUpdate(plan,simulatePlan(plan),2027),[]);
  const more=single({contribRothIra:5000,iraRothEligible:true});
  assert.deepEqual(afterUpdate(more,simulatePlan(more),2027),['money you added to a Roth IRA','what you paid for your brokerage investments']);
});

test('the expected balance and the entered balances both subtract card debt',()=>{
  // $100,000 of cash at 0% with pay covering the bills, and a $10,000 card at 0% with no payment.
  const plan=single({balanceCash:100000,balanceTaxable:0,balance401k:0,balanceRoth:0,cashReturn:0,workingExpenses:null,
    creditCardDebt:10000,creditCardApr:0,debtAnnualPayment:0});
  assert.equal(expectedBalance(simulatePlan(plan),2027),90000);
  const review=reviewBalances(balanceRows(moveToYear(plan,2027).inputs),['104,000','8,000']);
  assert.equal(review.amount,96000);
});
