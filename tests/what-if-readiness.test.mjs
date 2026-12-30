import test from 'node:test';
import assert from 'node:assert/strict';
import { computeShortfallInfo, diagnoseSuccessRate, generatePlanNarrative, getDisplayInputs, simulatePlan } from '../src/finance/engine.js';
import { budgetComparisonWarning, categoryAgeWarning } from '../src/ui/budgetDraft.js';
import { explainNumbers } from '../src/ui/explainNumbers.js';
import { hasRetirementSpending } from '../src/ui/planStories.js';
import { planCoverage } from '../src/ui/planCoverage.js';
import { retirementSummary } from '../src/ui/sectionSummaries.js';
import { retirementReport } from '../src/ui/retirementReport.js';
import { stressEffect, stressNotice, stressTrial } from '../src/ui/stressModel.js';
import { stressSweep } from '../src/ui/stressAnalysis.js';
import { zero, couple } from './fixtures.mjs';

for (const household of ['individual','couple']) {
  const householdPlan = (settings) => household==='couple'
    ? {mode:'couple',couple:couple({}, {}, settings)}
    : {...zero,...settings};

  test(household+' budget comparisons need everyday costs during retirement in both schedules',()=>{
    const plan=householdPlan({retirementSpendingZeroConfirmed:true});
    const grocery={label:'Groceries',essential:850,desired:900,from:61,to:null};
    const warning=(item,phases=[])=>budgetComparisonWarning(plan,
      {enabled:true,items:[item],level:'desired',simpleAnnual:0,phases});
    assert.match(warning(grocery),/No everyday costs/);
    assert.match(categoryAgeWarning(getDisplayInputs(plan),grocery),/Groceries.*61.*ends at age 60/);
    const past={...grocery,from:51,to:59};
    assert.match(warning(past),/No everyday costs/);
    assert.match(categoryAgeWarning(getDisplayInputs(plan),past),/Groceries.*59.*age 60/);
    const inside={...grocery,from:60};
    assert.equal(warning(inside),'');
    assert.equal(categoryAgeWarning(getDisplayInputs(plan),inside),'');
    assert.match(warning(inside,[{label:'Pause',age:60,percent:0}]),/No everyday costs/);
    assert.match(warning({...inside,essential:0}),/essentials total \$0/);
  });

  test(household+' a first-year home sale can fund withdrawals without an opening portfolio or a valid rate',()=>{
    const inputs=householdPlan({saleYear:2026,netProceeds:50000,baseExpenses:5000});
    const results=simulatePlan(inputs);
    const plan=getDisplayInputs(inputs);
    assert.equal(results.summary.openingRetirementBalance,0);
    assert.equal(results.yearlyData[0].grossWithdrawal,5000);
    assert.equal(results.summary.portfolioAtRetirement,45000);
    assert.equal(results.summary.year1WithdrawalRate,null);
    assert.equal(results.summary.fullWithdrawalRate,null);
    assert.equal(computeShortfallInfo(results).withdrawalRate,null);
    assert.equal(explainNumbers({inputs,results},'rate').value,'Unavailable');
    assert.match(generatePlanNarrative(plan,results).reasons.join(' '),/withdrawal rate is unavailable/);
    const diagnostic=diagnoseSuccessRate(plan,results,{successRate:1});
    assert.equal(diagnostic.factors[0].title,'Withdrawal rate unavailable');
    const funded=simulatePlan(householdPlan({balanceCash:100000,baseExpenses:5000}));
    assert.equal(funded.summary.year1WithdrawalRate,.05);
    const noDraw=simulatePlan(householdPlan({balanceCash:100000}));
    assert.equal(noDraw.summary.year1WithdrawalRate,0);
    const debt=simulatePlan(householdPlan({creditCardDebt:1000}));
    assert.equal(debt.summary.year1WithdrawalRate,null);
  });

  test(household+' reports and setup distinguish a missing budget from an explicit zero',()=>{
    const person={...zero,planThroughAge:85};
    const plan=household==='individual' ? person : {mode:'couple',couple:couple(person,person)};
    const shared=plan.couple?.shared ?? plan;
    const before=simulatePlan(plan);
    for (const confirmed of [false,true]) {
      if (confirmed) shared.retirementSpendingZeroConfirmed=true;
      const results=simulatePlan(plan);
      assert.equal(hasRetirementSpending(plan,results),confirmed);
      assert.equal(planCoverage(plan).find(row=>row.id==='spending').attention,!confirmed);
      assert.equal(retirementSummary(getDisplayInputs(plan)).value,confirmed?'$0 a year':'Not entered');
      const {blocks}=retirementReport({inputs:plan,results},{sections:['outlook','assumptions'],from:2026,to:2035});
      assert.equal(blocks[0].data[0][1],confirmed?'None':'Check everyday costs');
      assert.equal(blocks[1].data.find(([label])=>label.includes('Annual retirement budget'))[1],confirmed?0:'Not entered');
      assert.deepEqual(results.yearlyData,before.yearlyData);
    }
    shared.baseExpenses=18000;
    assert.equal(retirementSummary(getDisplayInputs(plan)).value,'$18,000 a year');
    assert.equal(hasRetirementSpending(plan,simulatePlan(plan)),true);
  });
}

const cash={...zero,balanceCash:2000000,baseExpenses:30000,planThroughAge:95};
const cut={id:'benefits',from:0,to:50,values:{ssReductionYear:2035}};
const notice=(plan,range=cut)=>{
  const rows=stressSweep(plan,range);
  assert.ok(rows.every(row=>!row.error));
  return stressNotice(range.id,plan,range.values?.ssReductionYear,rows.map(row=>row.effect));
};

test('the benefit cut explains missing income and benefits outside the plan separately',()=>{
  assert.match(notice(cash).detail,/no Social Security income/);
  const tooEarly={...cash,ssIncome:24000,ssAge:70,planThroughAge:68};
  const range={...cut,values:{ssReductionYear:2028}};
  assert.match(notice(tooEarly,range).detail,/no Social Security payments from 2028 \(age 62\)/);
  const single=stressTrial(cash,['benefits'],cut.values);
  const effect=stressEffect(simulatePlan(cash),single.results,2035);
  assert.equal(stressNotice('benefits',cash,2035,[effect]).income,true);
});

test('a cut exposes benefits for either spouse, including when it replaces an earlier full cut',()=>{
  const paid={...cash,ssIncome:24000,ssAge:67};
  const joint={mode:'couple',couple:couple(cash,paid,{...cash,ssReductionRate:1,ssReductionYear:2035})};
  for (const plan of [paid,joint]) {
    const rows=stressSweep(plan,cut);
    assert.equal(rows[0].effect.benefitYear,2035);
    assert.ok(rows[0].nominal.total>rows.at(-1).nominal.total);
    assert.equal(notice(plan),null);
  }
});

test('the test checks annual gaps and balances, even when both ending balances are zero',()=>{
  const range={id:'crash',from:-45,to:-5};
  assert.match(notice(cash,range).title,/No change/);
  const tight={...cash,balanceCash:0,balanceTaxable:120000};
  const rows=stressSweep(tight,range);
  assert.ok(rows.every(row=>row.nominal.total===0));
  assert.equal(notice(tight,range),null);
  assert.equal(stressNotice('crash',cash,null,[{changed:false},undefined]),null);
});
