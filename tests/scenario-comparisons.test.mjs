import test from 'node:test';
import assert from 'node:assert/strict';
import { zero, couple } from './fixtures.mjs';
import { comparisonChoices, groupReport, projectChoice } from '../src/ui/savedComparison.js';
import { pairedMarkets } from '../src/finance/pairedMarkets.js';

test('four-way selection uses distinct choices and leaves saved inputs untouched', () => {
  const saved = [1,2,3,4,5].map(n => ({id:String(n),name:'Test',inputs:{...zero,balanceCash:1000*n}}));
  const before = structuredClone(saved);
  const {items} = comparisonChoices(saved,'1',zero,['saved:2','saved:3','draft','saved:4','saved:5'],'Custom draft');
  assert.deepEqual(items.map(item=>item.key),['saved:2','saved:3','draft','saved:4']);
  assert.equal(items[2].label,'Custom draft');
  assert.deepEqual(comparisonChoices(saved,'1',null,['saved:1','saved:2','saved:2','gone']).items.map(item=>item.id),['1','2']);
  assert.deepEqual(saved,before);
});

test('differences only require the selected pair to have equal periods', () => {
  const start = {...zero,balanceCash:100000,baseExpenses:15000};
  const plans = [start,{...start,planThroughAge:61},{...start,projectionStartYear:2027},
    {...start,healthcarePre65:6500}].map(projectChoice);
  const group = groupReport(plans,false,3);
  assert.equal(group.samePeriod,true);
  assert.equal(group.unequalPeriods,true);
  assert.deepEqual(group.years[0].records.map(row=>row?.year),[2026,2026,undefined,2026]);
  assert.deepEqual(group.medical,[0,0,0,6500]);
  assert.equal(group.bridge.net,-6500);
  assert.deepEqual(group.bridge.factors,[{label:'Healthcare',value:-6500}]);
  assert.equal(groupReport(plans,false,1).bridge,null);
  assert.equal(groupReport(plans,true,2).bridge,null);
});

test('attribution reconciles to displayed balances for real and nominal, joint and individual plans', () => {
  const worker = {...zero, currentAge:58,planThroughAge:64,workingExpenses:12000,salaryIncome:60000,
    contrib401k:5000,contribMatch:1000,inflation:.035,baseExpenses:31000,postReturn:.045,balanceCash:100000};
  const plans = [worker,{...worker,retirementAge:61},{...worker,healthcarePre65:1100},
    {...worker,mode:'couple',couple:couple(worker,worker,worker)}].map(projectChoice);
  for (const real of [false,true]) for(const target of [1,2,3]) {
    const {totals,bridge,years} = groupReport(plans,real,target);
    assert.equal(years[0].records[0].contributions,6000);
    assert.equal(years[0].records[3].contributions,12000);
    assert.equal(bridge.net,Math.round(totals[target])-Math.round(totals[0]));
    assert.equal(bridge.factors.reduce((sum,item)=>sum+item.value,0),bridge.net);
  }
});

test('four matched plans share paths from the fourth plan and preserve settings', () => {
  const base = {...zero,planThroughAge:61,baseExpenses:52000,balanceRoth:100000,portfolioVolatility:0};
  const choices = [base,{...base,postReturn:.1},{...base,postReturn:.15},{...base,postReturn:.5}];
  const saved = structuredClone(choices);
  assert.deepEqual(pairedMarkets(choices,3,4).map(item=>item.funded),[4,4,4,4]);
  assert.deepEqual(pairedMarkets(choices,0,4).map(item=>item.funded),[0,0,0,0]);
  assert.deepEqual(choices,saved);
});
