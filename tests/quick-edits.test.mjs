import test from 'node:test';
import assert from 'node:assert/strict';
import { zero } from './fixtures.mjs';
import { simulatePlan } from '../src/finance/engine.js';
import { baselineChanges } from '../src/ui/baselineChanges.js';
import { changeGroups, effectDescription, planEffect, planStanding, testSetting, undoSetting } from '../src/ui/changeEffects.js';

// Two retirement years with 10% inflation and no growth, tax or income.
// Spending is $1,000, then $1,100. $123,100 closes at $121,000, and $1 at the
// end costs 1.1 × 1.1 = 1.21, so that is $100,000 at today's prices.
const plan = {...zero,balanceCash:123100,baseExpenses:1000,inflation:.1,planThroughAge:61};
const projected = inputs => ({inputs,results:simulatePlan(inputs)});

test('QE01 the Quick edits result follows the dollar switch',() => {
  const before = projected(plan);
  const after = projected({...plan,balanceCash:135200}); // $12,100 more
  const future = planEffect(before,after,false);
  assert.deepEqual([future.before,future.after,future.change],[121000,133100,12100]);
  const today = planEffect(before,after,true);
  assert.deepEqual([today.before,today.after,today.change],[100000,110000,10000]);
  assert.match(effectDescription(before,after,false),/\$12K more in future dollars\.$/);
  assert.match(effectDescription(before,after,true),/\$10K more in today’s dollars\.$/);
  const [group] = changeGroups(baselineChanges(plan,after.inputs));
  assert.match(testSetting(before,after.inputs,group,true).effect,/\$10K more in today’s dollars\.$/);
});

test('QE01 each plan uses its own inflation, and 0% makes both views match',() => {
  const flat = {...plan,inflation:0};
  // Without inflation both years cost $1,000, so $123,100 closes at $121,100.
  const mixed = planEffect(projected(plan),projected(flat),true);
  assert.deepEqual([mixed.before,mixed.after,mixed.change],[100000,121100,21100]);
  const same = [false,true].map(real => planEffect(projected(flat),projected({...flat,balanceCash:133100}),real));
  assert.deepEqual(same.map(e => [e.before,e.after,e.change]),[[121100,131100,10000],[121100,131100,10000]]);
});

test('the result names a shortfall once, and only when a plan has one',() => {
  const short = {...plan,balanceCash:1500}; // $1,000 is paid in 2026. 2027 needs $1,100.
  const said = (a,b) => planEffect(projected(a),projected(b),true).coverage;
  assert.equal(said(plan,{...plan,balanceCash:135200}),'You’d still cover all your bills through 2027 (age 61).');
  assert.equal(said(plan,short),'You’d first fall short in 2027 (age 61).');
  assert.equal(said(short,{...short,balanceCash:1600}),'You’d still first fall short in 2027 (age 61).');
  assert.equal(said(short,{...short,balanceCash:500}),'You’d first fall short in 2026 (age 60) instead of 2027 (age 61).');
  assert.equal(said(short,plan),'You’d cover all your bills through 2027 (age 61). Before, you’d fall short at age 61.');
  const longer = planEffect(projected(plan),projected({...plan,planThroughAge:62}),true);
  assert.match(longer.coverage,/dates differ/);
  assert.equal(longer.change,null);
});

test('QE01 before any edit, the result says where the plan stands',() => {
  const now = planStanding(projected(plan),true);
  assert.deepEqual([now.coverage,now.short,now.after,now.change],['You’d cover all your bills through 2027 (age 61).',false,100000,0]);
  const short = planStanding(projected({...plan,balanceCash:1500}),false);
  assert.deepEqual([short.coverage,short.short],['You’d first fall short in 2027 (age 61).',true]);
});

test('an edit can be undone without testing it first',() => {
  const edited = {...plan,balanceCash:135200,baseExpenses:900};
  const groups = changeGroups(baselineChanges(plan,edited));
  const spending = groups.find(group => group.fields.includes('baseExpenses'));
  const result = undoSetting(projected(plan),edited,spending);
  assert.deepEqual(result.undo,{...edited,baseExpenses:1000});
  assert.equal(result.issue,undefined);
  const invalid = {...plan,retirementAge:65,planThroughAge:70};
  const narrowed = {...invalid,retirementAge:61,planThroughAge:62};
  const age = changeGroups(baselineChanges(invalid,narrowed)).find(group => group.fields.includes('retirementAge'));
  const refused = undoSetting(projected(invalid),narrowed,age);
  assert.equal(refused.undo,undefined);
  assert.match(refused.issue,/To undo this, check the related entries first/);
});
