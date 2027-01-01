import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSettingsText, simulatePlan, updatePerson } from '../src/finance/engine.js';
import { healthcareAmount } from '../src/finance/policy.js';
import { planCoverage } from '../src/ui/planCoverage.js';
import { buildReviewItems } from '../src/ui/reviewModel.js';
import { healthcareSummary, sectionCheck } from '../src/ui/sectionSummaries.js';
import { baselineChanges } from '../src/ui/baselineChanges.js';
import { changeGroups, undoSetting } from '../src/ui/changeEffects.js';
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

const review=(inputs,notes)=>planCoverage(inputs,notes).find(item=>item.id==='healthcare');
function healthReviews(inputs) {
  const {modelNotices}=simulatePlan(inputs).summary;
  return buildReviewItems(modelNotices,inputs).filter(item=>sectionCheck([item],'healthcare'));
}

test('only periods with retired months need an estimate, including the first and last partial year',()=>{
  const pre={...plan,healthcarePre65:12000};
  const post={...plan,healthcarePost65:6000};
  for (const [inputs,key,date] of [[pre,'healthcarePost65','January 2032 (age 65)'],[post,'healthcarePre65','January 2030 (age 63)']]) {
    const check=review(inputs,{healthcare:'confirmed'});
    assert.equal(check.status,'Partly entered');
    assert.equal(check.attention,true);
    assert.ok(check.detail.includes(date));
    assert.deepEqual(check.targets[0].fields,[key]);
    const [item]=healthReviews(inputs);
    assert.equal(item.blocking,false);
    assert.deepEqual(item.targets,[{owner:'individual',fields:[key]}]);
  }
  for (const inputs of [{...pre,healthcarePost65:6000},{...post,currentAge:70},{...pre,planThroughAge:64}]) {
    assert.equal(review(inputs).status,'Entered');
    assert.deepEqual(healthReviews(inputs),[]);
  }
  assert.equal(review({...pre,currentAge:70}).status,'Needs attention');
});

test('an explicit zero is distinct from blank through save, import, clearing and undo',()=>{
  const pre={...plan,healthcarePre65:12000};
  const entered=updatePerson(pre,{healthcarePost65:0});
  const restored=parseSettingsText(JSON.stringify(entered)).updates;
  assert.equal(healthcareAmount(pre,'healthcarePost65'),null);
  assert.equal(healthcareAmount(restored,'healthcarePost65'),0);
  assert.equal(review(restored).status,'Entered');
  assert.match(healthcareSummary(restored).detail,/^\$0 a year with Medicare/);
  assert.deepEqual(healthReviews(restored),[]);
  const original=simulatePlan(pre);
  assert.deepEqual(simulatePlan(restored).yearlyData,original.yearlyData);
  const cleared=updatePerson(restored,{healthcarePost65:null});
  assert.equal(review(cleared).status,'Partly entered');
  assert.match(healthcareSummary(cleared).detail,/Not entered/);
  const changes=baselineChanges(pre,entered);
  assert.deepEqual(changes.map(c=>[c.path,c.before,c.after]),[['healthcarePost65','Not entered','$0.00']]);
  const {undo}=undoSetting({inputs:pre,results:original},entered,changeGroups(changes)[0]);
  assert.deepEqual(undo,pre);
  const imported=parseSettingsText('Yearly healthcare costs with Medicare: $0',pre);
  assert.equal(review({...pre,...imported.updates}).status,'Entered');
});

test('a partner’s costs do not clear the other person’s remaining months',()=>{
  const pair=startPlan(ages,{...ages,currentAge:68,retirementAge:65});
  const {primary,spouse,shared}=pair.couple;
  shared.projectionStartYear=2030;
  Object.assign(primary,{name:'Sam',healthcarePre65:8500,medicareStartMonth:7,deathYear:2035,deathMonth:6});
  Object.assign(spouse,{name:'Lee',healthcarePost65:4200});
  assert.equal(review(pair).status,'Entered');
  primary.deathMonth=7;
  assert.equal(review(pair).status,'Partly entered');
  assert.match(review(pair).detail,/Sam.*with Medicare from July 2035 \(ages 65 \/ 73\)/);
  assert.deepEqual(healthReviews(pair)[0].targets,[{owner:'primary',name:'Sam',fields:['healthcarePost65']}]);
  spouse.name='Sam';
  assert.match(review(pair).detail,/Sam \(Primary\)/);
  assert.deepEqual(healthReviews(pair)[0].targets,[{owner:'primary',name:'Sam (Primary)',fields:['healthcarePost65']}]);
  pair.couple.primary=updatePerson(primary,{healthcarePost65:0},2030);
  assert.equal(review(pair).status,'Entered');
  assert.match(healthcareSummary(pair).value,/\$0 with Medicare/);
});
