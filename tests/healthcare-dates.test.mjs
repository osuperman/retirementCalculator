import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSettingsText } from '../src/finance/engine.js';
import { healthcareDates } from '../src/ui/healthcareDates.js';
import { startPlan } from '../src/ui/startPlan.js';

const ages = {currentAge:60,retirementAge:63,planThroughAge:90};
const plan = {...startPlan(ages),projectionStartYear:2027};
const dates = changes => {
  const person = {...plan,...changes};
  return healthcareDates(person,person);
};

test('empty cost fields still show the coverage dates, independently of birth month',()=>{
  const initial=dates({ssBirthMonth:8});
  assert.equal(initial.enrollment,'January 2032 (age 65)');
  assert.deepEqual(initial.before,{from:'January 2030 (age 63)',through:'December 2031 (age 64)'});
  assert.equal(initial.withMedicare,initial.enrollment);
  assert.equal(initial.split,undefined);
});

test('a partial retirement year counts only the retired months on either side of enrollment',()=>{
  const person={retirementMonth:4,medicareStartYear:2030,medicareStartMonth:7};
  const info=dates(person);
  assert.deepEqual(info.before,{from:'April 2030 (age 63)',through:'June 2030 (age 63)'});
  assert.equal(info.withMedicare,'July 2030 (age 63)');
  assert.deepEqual(info.split,{year:'2030 (age 63)',before:3,withMedicare:6});
  assert.equal(dates({...person,medicareStartMonth:4}).before,undefined);
  assert.equal(dates({...person,medicareStartMonth:3}).withMedicare,'April 2030 (age 63)');
  assert.equal(dates({...person,medicareStartMonth:5}).split.before,1);
});

test('the plan window limits which estimates apply, including when coverage predates the plan',()=>{
  const past=dates({currentAge:70,retirementAge:60,healthcarePre65:24000});
  assert.equal(past.before,undefined);
  assert.equal(past.withMedicare,'January 2027 (age 70)');
  const later=dates({planThroughAge:68,medicareStartYear:2040});
  assert.equal(later.withMedicare,undefined);
  assert.equal(later.before.through,'December 2035 (age 68)');
});

test('a shared calendar uses each person’s dates and the longer plan, including a partial final year',()=>{
  const inputs=startPlan(ages,{...ages,currentAge:62,retirementAge:68});
  const {primary,spouse,shared}=inputs.couple;
  shared.projectionStartYear=2030;
  Object.assign(primary,{planThroughAge:64,medicareStartMonth:7,deathYear:2035,deathMonth:8});
  const first=healthcareDates(inputs,primary);
  assert.equal(first.enrollment,'July 2035 (ages 65 / 67)');
  assert.deepEqual(first.split,{year:'2035 (ages 65 / 67)',before:6,withMedicare:2});
  const second=healthcareDates(inputs,spouse);
  assert.equal(second.enrollment,'January 2033 (ages 63 / 65)');
  assert.equal(second.before,undefined);
  assert.equal(second.withMedicare,'January 2036 (ages 66 / 68)');
});

test('yearly healthcare amounts import with both old and new labels',()=>{
  for(const [before,after] of [['Healthcare Pre-65','Healthcare Post-65'],
    ['Yearly healthcare costs before Medicare','Yearly healthcare costs with Medicare']]) {
    const {updates}=parseSettingsText(before+': $10,000\n'+after+': $5,000',plan);
    assert.equal(updates.healthcarePre65,10000);
    assert.equal(updates.healthcarePost65,5000);
  }
});
