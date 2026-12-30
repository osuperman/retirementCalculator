import test from 'node:test';
import assert from 'node:assert/strict';
import { simulatePlan } from '../src/finance/engine.js';
import { zero } from './fixtures.mjs';
import { startPlan } from '../src/ui/startPlan.js';
import { planCoverage, readCoverage, coverageKey } from '../src/ui/planCoverage.js';
import { readPreferences, defaultReading } from '../src/ui/readingPreferences.js';
import { questionList, questionCatalog, questionTrial, nextSteps, trialOutcome } from '../src/ui/retirementQuestions.js';
import { indexDestinations, searchDestinations } from '../src/ui/plannerSearch.js';
import { PAGE_TITLES, SETTINGS_PAGES } from '../src/ui/navigation.js';
import { roadmap } from '../src/ui/roadmap.js';
import { stressFigures } from '../src/ui/stressModel.js';

const ages={currentAge:52,retirementAge:62,planThroughAge:95};
const funded={...zero,balanceCash:500000,baseExpenses:10000,planThroughAge:92};
const field=(rows,id)=>rows.find(row=>row.id===id);

test('a review separates assumptions and estimates from missing income, healthcare and spending',()=>{
  const plan=startPlan(ages);
  const initial=structuredClone(plan);
  const rows=planCoverage(plan);
  assert.equal(field(rows,'basics').status,'Check defaults');
  assert.equal(field(rows,'taxes').status,'Check defaults');
  for(const id of ['spending','income','healthcare']) assert.equal(field(rows,id).status,'Needs attention');
  const checked=planCoverage(plan,{healthcare:'na',income:'confirmed',spending:'confirmed',basics:'estimate'});
  assert.equal(field(checked,'healthcare').attention,false);
  assert.equal(field(checked,'basics').status,'Your estimate');
  for(const id of ['income','spending']) assert.equal(field(checked,id).attention,true);
  assert.equal(field(planCoverage(plan,{basics:'confirmed'},true),'basics').attention,true);
  assert.deepEqual(plan,initial);
});

test('checks look at both people and ignore an obsolete does-not-apply choice',()=>{
  const plan=startPlan({...ages,retirementAge:67},ages);
  plan.couple.primary.healthcarePost65=5000;
  assert.match(field(planCoverage(plan),'healthcare').detail,/before Medicare/);
  plan.couple.spouse.healthcarePre65=1000;
  const missing=field(planCoverage(plan,{healthcare:'na'}),'healthcare');
  assert.equal(missing.status,'Partly entered');
  assert.equal(missing.attention,true);
  assert.deepEqual(missing.targets.map(t=>[t.owner,...t.fields]),[['spouse','healthcarePost65']]);
  plan.couple.spouse.healthcarePost65=4500;
  assert.equal(field(planCoverage(plan,{healthcare:'na'}),'healthcare').status,'Entered');
  assert.equal(coverageKey(null,'single'),null);
  assert.notEqual(coverageKey('1','couple'),coverageKey('1','single'));
  assert.notEqual(coverageKey('1','couple'),coverageKey('2','couple'));
  assert.deepEqual(readCoverage('{"spending":"estimate","income":"x","other":"na"}'),{spending:'estimate'});
  assert.throws(()=>readCoverage('{'));
});

test('reading preferences are safe with blocked, incomplete or malformed storage',()=>{
  assert.deepEqual(readPreferences({getItem(){throw Error();}}),defaultReading);
  assert.deepEqual(readPreferences({getItem:()=>'{'}),defaultReading);
  assert.deepEqual(readPreferences({getItem:()=>'{"size":"extra","space":true,"contrast":"true"}'}),
    {...defaultReading,size:'extra',space:true});
});

test('a part-year retirement can have a pay gap and a health coverage gap within the same year',()=>{
  const plan={...startPlan({currentAge:65,retirementAge:65,planThroughAge:95}),retirementMonth:3,
    medicareStartMonth:7,healthcarePost65:3000,propertyDebt:{debts:[{balance:4500}]}};
  const rows=planCoverage(plan,{budget:'na'});
  assert.equal(field(rows,'income').attention,true);
  assert.equal(field(rows,'healthcare').attention,true);
  assert.equal(field(rows,'budget').status,'Entered');
  assert.equal(field(planCoverage({...plan,medicareStartMonth:3}),'healthcare').attention,false);
});

test('the roadmap keeps dated milestones inside the window and identifies the month',()=>{
  const inputs={...funded,retirementMonth:3,expenseAmount:4500,expenseYear:2027,expenseMonth:7};
  const results=simulatePlan(inputs);
  const labels=month=>roadmap({inputs,results,now:new Date(2026,month,10)}).items.flatMap(item=>item.dates.map(d=>d.label));
  assert.ok(labels(2).includes('March · Retirement'));
  assert.ok(!labels(3).some(label=>label.includes('Retirement')));
  assert.ok(!labels(6).some(label=>label.includes('One-time expense')));
  assert.ok(labels(7).includes('July · One-time expense'));
});

test('each page has next steps, with searchable questions and real destinations for either household',()=>{
  function verify(route) {
    assert.ok(PAGE_TITLES[route.tab],JSON.stringify(route));
    if(route.page) assert.ok(SETTINGS_PAGES.some(([id])=>id===route.page));
  }
  for(const tab of Object.keys(PAGE_TITLES)) {
    const choices=nextSteps(tab);
    assert.ok(choices.length>=3,tab);
    for(const {label,route} of choices) { assert.ok(label);verify(route);assert.notEqual(route.tab,tab); }
  }
  for(const couple of [true,false]) {
    const index=indexDestinations(questionCatalog(couple));
    for(const item of questionList(couple)) {
      verify(item.route);
      assert.equal(searchDestinations(index,item.title).results[0].question,item.id);
    }
    assert.equal(searchDestinations(index,'large text').results[0].tool,'reading');
    assert.equal(searchDestinations(index,'backup').results[0].tool,'backup');
    assert.equal(field(questionList(couple),'survivor').route.tab,couple?'strategies':'settings');
  }
});

test('age 100 uses the same projection and never shortens a longer horizon',()=>{
  const initial=structuredClone(funded);
  const {plan,results}=questionTrial('life',funded);
  assert.equal(plan.planThroughAge,100);
  assert.deepEqual(results,simulatePlan({...funded,planThroughAge:100}));
  assert.throws(()=>questionTrial('life',plan),/already/);
  assert.deepEqual(initial,funded);
  const pair=startPlan({...ages,planThroughAge:105},ages);
  pair.couple.primary.deathYear=pair.couple.shared.projectionStartYear+28;
  const longer=questionTrial('life',pair).plan;
  assert.equal(longer.couple.primary.deathYear,pair.couple.primary.deathYear);
  assert.equal(longer.couple.primary.planThroughAge,105);
  assert.equal(longer.couple.spouse.planThroughAge,100);
});

test('giving money counts once on the selected date without editing either household',()=>{
  const pair=startPlan(ages,ages);
  pair.couple.shared.baseExpenses=15000;
  for(const inputs of [funded,pair]){
    const initial=structuredClone(inputs);
    const shared=inputs.couple?.shared ?? inputs;
    const year=shared.projectionStartYear;
    const {plan,results}=questionTrial('gift',inputs,2750,year,9);
    assert.equal((plan.couple?.shared ?? plan).expenseMonth,9);
    assert.equal(results.yearlyData[0].schedule.oneTime,2750);
    assert.equal(results.yearlyData.slice(1).some(row=>row.schedule.oneTime>0),false);
    assert.deepEqual(results,simulatePlan(plan));
    assert.deepEqual(inputs,initial);
    assert.throws(()=>questionTrial('gift',plan,1,year),/already/);
    for (const amount of [0,-2,0.5,'bad']) assert.throws(()=>questionTrial('gift',inputs,amount,year),/whole dollars/);
  }
});

test('a gift that increases unpaid bills is visible even when both plans end with zero',()=>{
  const original={...zero,baseExpenses:1000};
  const a=simulatePlan(original);
  const {results:b,plan}=questionTrial('gift',original,2500,2026,12);
  const before=stressFigures(a,original,false),after=stressFigures(b,plan,false);
  assert.equal(before.total,after.total);
  assert.equal(after.unpaid-before.unpaid,2500);
  assert.match(trialOutcome(b),/first falls short in 2026/);
});

test('the roadmap uses rolling months, skips completed reminders and honors all three ranges',()=>{
  const results=simulatePlan(funded);
  const actions={
    2026:{custom:[{id:'past',month:11},{id:'now',month:12},{id:'closed',month:12}],done:['closed']},
    2027:{custom:[{id:'outside',month:12},{id:'later',month:11},{id:'first',month:1}],done:[]},
  };
  const run=(horizon,month=11)=>roadmap({inputs:funded,results,actions,now:new Date(2026,month,24),horizon}).items;
  const items=run(1);
  assert.deepEqual(items.map(r=>r.year),[2026,2027]);
  assert.deepEqual(items.flatMap(r=>r.reminders.map(t=>t.id)),['now','first','later']);
  assert.equal(items[1].period,'Through November');
  assert.equal(run(1,0).length,1);
  for(const n of [3,5]){
    const rows=run(n);
    assert.equal(rows.at(-1).year,2026+n);
    const ids=rows.filter(r=>r.nextTask).map(r=>r.nextTask.id);
    assert.equal(ids.length,new Set(ids).size);
  }
});
