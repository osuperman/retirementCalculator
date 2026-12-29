import test from 'node:test';
import assert from 'node:assert/strict';
import { simulatePlan } from '../src/finance/engine.js';
import { editableRothAmounts, editRothYears, readRothAmount } from '../src/ui/rothAmounts.js';
import { scheduleYears, withSchedules } from '../src/ui/rothAnalysis.js';
import { couple, zero } from './fixtures.mjs';

const plan = {
  ...zero, currentAge:56, retirementAge:58, ssAge:67, planThroughAge:70,
  balance401k:250000, balanceCash:40000, inflation:.03,
  conversionBridge:1000, conversionMid:2000, conversionFinal:3000,
};

test('before an edit, annual targets reproduce manual windows without using capped projections', ()=>{
  const amounts = editableRothAmounts(plan);
  assert.deepEqual(amounts.individual, {58:1000,59:1000,60:2000,61:2000,62:2000,63:2000,64:2000,65:3000,66:3000});
  const preview = withSchedules(plan,amounts,'Preview',22,true);
  assert.deepEqual(simulatePlan(preview).yearlyData.map(r=>r.conversion),simulatePlan(plan).yearlyData.map(r=>r.conversion));
  const earlyClaim = {...plan,ssAge:62,balance401k:1};
  assert.deepEqual(editableRothAmounts(earlyClaim).individual,{58:1000,59:1000,60:2000,61:2000});
  assert.deepEqual(editableRothAmounts({...plan,rothSchedule:{amounts:{}}}),{individual:{}});
});

test('annual targets keep other years and the other person intact, including after Social Security', ()=>{
  const inputs = {...zero,mode:'couple',couple:couple(
    {...plan,deathYear:2030},
    {...plan,currentAge:64,rothSchedule:{amounts:{62:400,65:5000,69:10000,70:6000}}},
  )};
  const original = structuredClone(inputs);
  const amounts = editableRothAmounts(inputs);
  const years = scheduleYears(inputs);
  assert.deepEqual(amounts.primary,{58:1000,59:1000,60:2000});
  const repeated = editRothYears(amounts,years,'primary',{2026:10,2028:2500,2029:2500,2031:10});
  assert.deepEqual(repeated.amounts.primary,{58:2500,59:2500,60:2000});
  assert.deepEqual(repeated.amounts.spouse,amounts.spouse);
  const amended = editRothYears(repeated.amounts,years,'spouse',{2027:'$0',2031:'12,300.50'});
  assert.deepEqual(amended.amounts.spouse,{62:400,69:12300.5,70:6000});
  assert.deepEqual(amended.amounts.primary,repeated.amounts.primary);
  const preview = withSchedules(inputs,amended.amounts,'Custom schedule',22,true);
  assert.deepEqual(preview.couple.spouse.rothSchedule.amounts,amended.amounts.spouse);
  assert.equal(preview.couple.primary.conversionBridge,1000);
  assert.deepEqual(inputs,original);
  assert.deepEqual(amounts,editableRothAmounts(inputs));
});

test('single amount after Social Security carries earlier targets through the preview', ()=>{
  const amounts = editableRothAmounts(plan);
  const updated = editRothYears(amounts,scheduleYears(plan),'individual',{2039:'$10,000'});
  assert.deepEqual(updated.amounts.individual,{...amounts.individual,69:10000});
  assert.equal(amounts.individual[69],undefined);
});

test('incomplete or mistyped values cannot wipe a schedule or apply a partially valid range', ()=>{
  for (const value of ['', '   ', '$', '-1', '1.222', '1,00', '1e5', '2 000', '1000000000001', 'Infinity', -1, Infinity, NaN]) {
    assert.equal(readRothAmount(value),null);
  }
  assert.equal(readRothAmount('$ 1,000,000.99'),1000000.99);
  assert.equal(readRothAmount('0'),0);
  const amounts = editableRothAmounts(plan);
  const result = editRothYears(amounts,scheduleYears(plan),'individual',{2028:'5000',2029:'',2030:'-2'});
  assert.equal(result.amounts,null);
  assert.deepEqual(Object.keys(result.errors),['2029','2030']);
  assert.equal(amounts.individual[58],1000);
});
