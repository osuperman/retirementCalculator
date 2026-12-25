import test from 'node:test';
import assert from 'node:assert/strict';
import {zero,couple} from './fixtures.mjs';
import {simulatePlan} from '../src/finance/engine.js';
import {pairedMarkets} from '../src/finance/pairedMarkets.js';
import {stressFigures,stressTrial} from '../src/ui/stressModel.js';
import {matchedStress,sequenceTrials,sequenceWindow,stressSweep,stressTimeline,sweepOptions} from '../src/ui/stressAnalysis.js';

const plan={...zero,balanceTaxable:120000,baseExpenses:14000,planThroughAge:67};
const joint={mode:'couple',couple:couple({planThroughAge:67},{planThroughAge:67},plan)};
for (const [name,inputs] of Object.entries({individual:plan,couple:joint})) {
  test(name+' range tests each point independently without editing the plan',()=>{
    const original=structuredClone(inputs);
    const points=stressSweep(inputs,{id:'expense',from:1000,to:21000,values:{expenseYear:2028}});
    assert.equal(points.length,11);
    assert.equal(points[0].value,1000);
    assert.equal(points.at(-1).value,21000);
    assert.equal(points[0].nominal.firstGap,null);
    assert.ok(points.at(-1).nominal.firstGap);
    for (const point of points) {
      const trial=stressTrial(inputs,['expense'],{expenseAmount:point.value,expenseYear:2028});
      assert.deepEqual(point.nominal,stressFigures(trial.results,trial.plan,false));
    }
    assert.deepEqual(inputs,original);
  });
  test(name+' return-order comparison keeps steady years and replaces the first-year override',()=>{
    const shocked=stressTrial(inputs,['crash']).plan;
    const [a,b]=sequenceTrials(shocked,[-25,20,12]);
    assert.deepEqual(a.returns,[-.25,.2,.12]);
    assert.deepEqual(b.returns,[.12,.2,-.25]);
    assert.equal(a.results.yearlyData.length,8);
    assert.deepEqual(a.results.yearlyData,simulatePlan(inputs,{yearlyReturns:[-.25,.2,.12,0,0,0,0,0]}).yearlyData);
    assert.ok(a.results.summary.portfolioAtEnd<b.results.summary.portfolioAtEnd);
  });
  test(name+' matched markets agree with the existing comparison when only a cost changes',()=>{
    const changed=stressTrial(inputs,['expense'],{expenseAmount:50000}).plan;
    const expected=pairedMarkets([inputs,changed],0,20);
    const project=score=>[score.funded,score.unresolved,score.lower,score.upper];
    assert.deepEqual(matchedStress(inputs,changed,20).map(project),expected.map(project));
  });
}
test('custom paths start at retirement, including staggered retirement and plans already retired',()=>{
  const future={...plan,currentAge:55,retirementAge:60,planThroughAge:65};
  assert.equal(sequenceWindow(future).first,2031);
  const [bad]=sequenceTrials(future,[-100,50]);
  assert.deepEqual(bad.results.yearlyData.slice(0,5),simulatePlan(future).yearlyData.slice(0,5));
  const staggered={mode:'couple',couple:couple({currentAge:55,retirementAge:60,planThroughAge:64},{currentAge:60,retirementAge:61,planThroughAge:68},plan)};
  assert.equal(sequenceWindow(staggered).first,2027);
  assert.equal(sequenceWindow(staggered).years,9);
  assert.equal(sequenceWindow({...plan,retirementAge:55}).first,2026);
});
test('the same draws preserve first-year losses and can fund different horizons',()=>{
  const freeze={...plan,portfolioVolatility:0};
  const shock=stressTrial(freeze,['crash'],{retirementShockRate:-100});
  const longer=stressTrial(freeze,['life'],{extension:2});
  assert.deepEqual(matchedStress(freeze,shock.plan,5).map(r=>r.funded),[5,0]);
  assert.deepEqual(matchedStress(freeze,longer.plan,5).map(r=>r.funded),[5,0]);
});
test('timeline aligns shared years, discounts cash flows separately, and leaves extra years unmatched',()=>{
  const inputs={...plan,inflation:.02};
  const open={plan:inputs,results:simulatePlan(inputs)};
  const extended=stressTrial(inputs,['life','prices'],{extension:3,inflation:5});
  const rows=stressTimeline(open,extended,true);
  assert.equal(rows[0].open,open.results.yearlyData[0].total/1.02);
  assert.equal(rows[0].total,extended.results.yearlyData[0].total/1.05);
  assert.equal(rows[0].difference,rows[0].total-rows[0].open);
  assert.equal(rows.at(-1).unpaid,extended.results.yearlyData.at(-1).unmetCashFlow/1.05**(rows.length-1));
  assert.equal(rows.at(-1).open,null);
  assert.equal(rows.at(-1).difference,null);
});
test('numeric limits, horizon limits and malformed test values are enforced',()=>{
  for (const values of [[],[50],[20,-101],['',12],[null,0],[NaN,0],Array(9).fill(10)]) {
    assert.throws(()=>sequenceTrials(plan,values));
  }
  for (const request of [{id:'life',from:1.2,to:2},{id:'care',from:1,to:2,values:{careYear:2240}},
      {id:'crash',from:-60,to:1},{id:'unknown',from:0,to:2},{id:'health',from:8,to:4}]) {
    assert.throws(()=>stressSweep(plan,request));
  }
  assert.equal(sweepOptions({...plan,planThroughAge:124}).some(item=>item.id==='life'),false);
  assert.deepEqual(stressSweep(plan,{id:'life',from:1,to:3}).map(row=>row.value),[1,2,3]);
});
