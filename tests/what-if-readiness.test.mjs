import test from 'node:test';
import assert from 'node:assert/strict';
import { getDisplayInputs, simulatePlan } from '../src/finance/engine.js';
import { hasRetirementSpending } from '../src/ui/planStories.js';
import { planCoverage } from '../src/ui/planCoverage.js';
import { retirementSummary } from '../src/ui/sectionSummaries.js';
import { retirementReport } from '../src/ui/retirementReport.js';
import { stressEffect, stressNotice, stressTrial } from '../src/ui/stressModel.js';
import { stressSweep } from '../src/ui/stressAnalysis.js';
import { zero, couple } from './fixtures.mjs';

for (const household of ['individual','couple']) {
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
