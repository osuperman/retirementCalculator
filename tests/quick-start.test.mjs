import assert from 'node:assert/strict';
import test from 'node:test';
import { getContributionLimits, PERSONAL_DEFAULTS, simulatePlan } from '../src/finance/engine.js';
import { roughPlan, startPlan } from '../src/ui/startPlan.js';
import { hasRetirementSpending } from '../src/ui/planStories.js';

const person=extra=>({currentAge:45,retirementAge:65,planThroughAge:90,savings:300000,pay:90000,saving:15000,social:28000,...extra});

test('the quick questions fill the fields a person can refine later',()=>{
  const plan=roughPlan(person(),null,55000);
  assert.deepEqual([plan.balance401k,plan.salaryIncome,plan.salaryConfirmed,plan.contrib401k,plan.contribTaxable,plan.ssIncome,plan.baseExpenses],
    [300000,90000,true,15000,0,28000,55000]);
  assert.deepEqual([plan.currentAge,plan.retirementAge,plan.planThroughAge],[45,65,90]);
  assert.ok(hasRetirementSpending(plan,simulatePlan(plan)));
  // Everything else stays at the planner's defaults.
  const changed=Object.keys(plan).filter(key=>JSON.stringify(plan[key])!==JSON.stringify(startPlan(person())[key]));
  assert.deepEqual(changed.sort(),['balance401k','baseExpenses','contrib401k','contribTaxable','salaryConfirmed','salaryIncome','ssIncome'].filter(key=>key!=='contribTaxable').sort());
});

test('the projection counts what a person saves',()=>{
  const first=extra=>simulatePlan(roughPlan(person(extra),null,55000)).yearlyData[0];
  // $300,000 grows 6% to $318,000. The $15,000 goes in at the end of the year.
  assert.equal(first().total,333000);
  assert.equal(first({saving:0}).total,318000);
});

test('saving above the 401(k) limit goes to the brokerage account',()=>{
  const limit=getContributionLimits(45,PERSONAL_DEFAULTS.projectionStartYear).k401Employee;
  const split=saving=>{
    const plan=roughPlan(person({saving}),null,55000);
    return [plan.contrib401k,plan.contribTaxable];
  };
  assert.deepEqual(split(limit),[limit,0]);
  assert.deepEqual(split(limit+1),[limit,1]);
  // From 50, the catch-up amount raises the limit.
  const older=roughPlan(person({currentAge:52,saving:limit+1}),null,55000);
  assert.deepEqual([older.contrib401k,older.contribTaxable],[limit+1,0]);
});

test('someone already retired needs no pay or saving',()=>{
  const plan=roughPlan(person({currentAge:70,retirementAge:65,pay:0,saving:0}),null,40000);
  assert.deepEqual([plan.salaryIncome,plan.contrib401k,plan.contribTaxable],[0,0,0]);
  assert.equal(simulatePlan(plan).yearlyData[0].year,PERSONAL_DEFAULTS.projectionStartYear);
});

test('each person in a couple keeps their own answers',()=>{
  const plan=roughPlan(person(),person({currentAge:43,retirementAge:63,planThroughAge:92,savings:120000,pay:60000,saving:9000,social:20000}),80000);
  const {primary,spouse,shared}=plan.couple;
  assert.equal(plan.mode,'couple');
  assert.deepEqual([primary.balance401k,primary.salaryIncome,primary.contrib401k,primary.ssIncome],[300000,90000,15000,28000]);
  assert.deepEqual([spouse.balance401k,spouse.salaryIncome,spouse.contrib401k,spouse.ssIncome],[120000,60000,9000,20000]);
  assert.equal(shared.baseExpenses,80000);
  assert.equal(shared.balanceTaxable,0);
});

test('mistakes are explained and nothing is created',()=>{
  assert.throws(()=>roughPlan(person({saving:90001}),null,55000),/no more than the pay/);
  assert.doesNotThrow(()=>roughPlan(person({saving:90000}),null,55000));
  assert.throws(()=>roughPlan(person({currentAge:95}),null,55000),/last age/);
});
