import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_INPUTS,simulatePlan,normalizeInputs} from '../src/finance/engine.js';
import {compareRoth} from '../src/finance/rothOptimizer.js';

const plan=normalizeInputs({...DEFAULT_INPUTS,balance401k:1800000,balanceTaxable:850000});
test('Roth preview is reproducible, ranked by eligible wealth and respects SS windows',()=>{
  const {choices,best}=compareRoth(plan);
  assert.equal(choices.length,11+(plan.useAcaSubsidyEstimate && plan.retirementAge<65?1:0));
  assert.ok(choices.some(c=>c.name.startsWith('Medicare')));
  assert.equal(choices[0].converted,0);
  assert.equal(best.wealth,Math.max(...choices.filter(c=>!c.issues.length).map(c=>c.wealth)));
  assert.equal(plan.rothSchedule,undefined);
  const extended=choices.find(c=>c.name==='22% · all retirement');
  assert.ok(extended.rows.some(r=>r.rmdAmount>0 && r.conversion>0));
  assert.ok(choices.filter(c=>c.name.endsWith('before SS')).every(c=>c.rows.every(r=>!r.conversion || r.age<plan.ssAge)));
  const applied=normalizeInputs({...plan,rothSchedule:{amounts:extended.amounts}});
  assert.deepEqual(simulatePlan(applied).yearlyData,extended.rows);
  assert.equal(extended.health,extended.rows.reduce((sum,r)=>sum+(r.medicalCost||0)/(1+plan.inflation)**(r.year-extended.rows[0].year),0));
});
test('No recommendation when spending cannot be funded',()=>{
  const result=compareRoth({...plan,baseExpenses:1e9,balance401k:0,retirementAge:plan.currentAge});
  assert.equal(result.best,undefined);
});
