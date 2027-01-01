import assert from 'node:assert/strict';
import test from 'node:test';
import { simulatePlan } from '../src/finance/engine.js';
import { zero } from './fixtures.mjs';
import { fundingRow } from '../src/ui/fundingModel.js';
import { everydayRow } from '../src/ui/spendingPreviews.js';

// Retired on day one with cash only, no growth and no tax, so each year needs exactly its spending.
const plan=edits=>({...zero,projectionStartYear:2026,currentAge:70,retirementAge:65,planThroughAge:72,balanceCash:100000,baseExpenses:20000,
  cashReturn:0,preReturn:0,postReturn:0,inflation:0,...edits});
const row=(edits,i,extra)=>{
  const results=simulatePlan(plan(edits),{explainFunding:true});
  return fundingRow({row:results.yearlyData[i],real:false,inflation:edits?.inflation ?? 0,firstYear:2026,provisional:false,...extra});
};

test('the closed funding row says whether the year is covered',()=>{
  const first=row({},0);
  assert.deepEqual([first.amount,first.role,first.value],[20000,'out','$20,000 covered']);
  assert.match(first.detail,/2026/);
  // $50,000 covers two years of $20,000 and half of the third.
  const short=row({balanceCash:50000},2);
  assert.deepEqual([short.amount,short.role,short.value],[10000,'gap','$10,000 still needed']);
  assert.ok(!first.check);
  assert.equal(row({},0,{provisional:true}).check,'Could change');
  // Without a budget or a finished calculation, the row states the amount and claims nothing.
  for (const extra of [{provisional:true},{missingBudget:true}]) assert.equal(row({},0,extra).value,'$20,000 needed');
  assert.deepEqual(fundingRow({row:undefined}),{value:'Choose a retirement year'});
});

test('the closed funding row follows the dollar choice',()=>{
  // At 10% inflation, the second year costs $22,000, or $20,000 in first-year dollars.
  assert.ok(Math.abs(row({inflation:.1},1).amount-22000)<.01);
  assert.ok(Math.abs(row({inflation:.1},1,{real:true}).amount-20000)<.01);
});

test('the closed spending row shows the applied yearly budget',()=>{
  const inputs=plan({});
  assert.deepEqual(everydayRow({inputs,results:simulatePlan(inputs),spendingResult:null}),{value:'$20,000 a year',amount:20000,detail:'At today’s prices'});
  const missing=plan({baseExpenses:0});
  assert.deepEqual(everydayRow({inputs:missing,results:simulatePlan(missing),spendingResult:null}),{});
});
