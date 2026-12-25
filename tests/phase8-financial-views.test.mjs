import assert from 'node:assert/strict';
import test from 'node:test';
import { zero } from './fixtures.mjs';
import { simulatePlan } from '../src/finance/engine.js';
import { estateDefaults, estateReport, setEstate } from '../src/finance/estate.js';
import { estateSteps } from '../src/ui/estateSteps.js';
import { propertyMilestones } from '../src/ui/propertyMilestones.js';
import { expenseGap, exploreRoth, rankRoth } from '../src/ui/rothAnalysis.js';

test('estate bars use the projected values for both dollar views, including a negative estate',()=>{
  for (const real of [true,false]) for (const costs of [0,750000]) {
    const inputs=setEstate({...zero,planThroughAge:66,balanceCash:50000,balanceTradIra:60000,inflation:.03},
      {...estateDefaults(),homeValue:350000,homeGrowth:2,exitRate:20,costs,charity:10000});
    const report=estateReport(inputs,simulatePlan(inputs),real);
    for(const row of report.rows) {
      const original=structuredClone(row);
      const steps=estateSteps(row);
      assert.equal(steps[0].value,row.portfolio);
      assert.equal(steps[1].value,-row.deferredTax);
      assert.equal(steps[7].value,row.net);
      assert.equal(steps.at(-1).value,row.available);
      assert.equal(steps.at(-1).total,true);
      assert.ok(steps.every(step=>step.left>=0 && step.left+step.width<=100.000001));
      assert.deepEqual(row,original);
    }
  }
});

test('empty estates draw zero-length bars without invalid percentages',()=>{
  const {last}=estateReport(zero,simulatePlan(zero));
  assert.ok(estateSteps(last).every(step=>step.width===0 && Number.isFinite(step.left)));
});

test('property dates agree with a sale that ends a mortgage early and a separate loan payoff',()=>{
  const items=[
    {list:'properties',item:{name:'Cabin',balance:80000,months:120,startYear:2027,saleYear:2030}},
    {list:'debts',item:{name:'Car',balance:12000,months:13}},
    {list:'debts',item:{name:'Van',balance:12000,months:12}},
  ];
  assert.deepEqual(propertyMilestones(items,2026,2040),[
    [2026,'Van final payment'],[2027,'Cabin purchase · Car final payment'],[2030,'Cabin sale and payoff'],
  ]);
  assert.equal(propertyMilestones(items,2026,2029).length,2);
});

test('Roth spending searches still admit a schedule whose only concern is an expense gap',()=>{
  const [current]=exploreRoth({...zero,baseExpenses:50000,balanceCash:10000});
  assert.deepEqual(current.issues,[expenseGap]);
  assert.ok(current.unpaid>0);
  assert.equal(rankRoth([current],'wealth'),undefined);
  assert.equal(rankRoth([current],'spending',{[current.name]:{amount:1000}}),current);
});
