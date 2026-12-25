import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_INPUTS, defaultRmdStartAge, normalizeInputs, simulatePlan } from '../src/finance/engine.js';
import { decisionMetrics } from '../src/finance/decisionSearch.js';
import { budgetAtAge } from '../src/finance/lifestyle.js';
import { inputError } from '../src/finance/inputValidation.js';
import { startPlan } from '../src/ui/startPlan.js';
import { decisionNotes, scenarioIdeas } from '../src/ui/decisionModel.js';
import { searchCatalog } from '../src/ui/searchCatalog.js';
import { indexDestinations, searchDestinations } from '../src/ui/plannerSearch.js';
import { COST_SECTIONS, PAGE_TITLES } from '../src/ui/navigation.js';
import { studies } from '../src/ui/planning.js';
import { zero } from './fixtures.mjs';

const ages={currentAge:53,retirementAge:64,planThroughAge:96};
const older={currentAge:69,retirementAge:61,planThroughAge:93};
const index = indexDestinations(searchCatalog());
const hits = query=>searchDestinations(index,query).results;
const destinations = query=>hits(query).map(r=>r.id);

test('New individual and couple plans start without sample balances, earnings or costs',()=>{
  const original=structuredClone(DEFAULT_INPUTS);
  for (const p of [startPlan(ages),startPlan(older),startPlan(ages,older)]) {
    assert.equal(inputError(p),null);
    const result=simulatePlan(p);
    assert.equal(result.summary.currentTotal,0);
    assert.ok(result.summary.calculationValid);
    assert.ok(result.yearlyData.every(row=>!row.total && !row.spending && !row.grossSalary && !row.ss));
  }
  const joint=startPlan(ages,older);
  assert.equal(joint.mode,'couple');
  assert.equal(joint.couple.primary.currentAge,53);
  assert.equal(joint.couple.spouse.currentAge,69);
  assert.equal(joint.couple.spouse.rmdStartAge,defaultRmdStartAge(69,DEFAULT_INPUTS.projectionStartYear));
  assert.deepEqual(DEFAULT_INPUTS,original);
});
test('Setup allows prior retirement but requires valid plan dates for each person',()=>{
  assert.equal(startPlan(older).retirementAge,61);
  assert.throws(()=>startPlan({...ages,planThroughAge:60}));
  assert.throws(()=>startPlan(ages,{...older,planThroughAge:65}));
  for(const age of [0,2.5,126,NaN]) assert.throws(()=>startPlan({...ages,currentAge:age}));
});
test('Whole words outrank title and field prefixes while typing a loan query',()=>{
  for (const query of ['car','cars','vehicle','car loan','car pay']) {
    assert.deepEqual(destinations(query),['debts','property'],query);
  }
  assert.equal(hits('care')[0].tab,'healthReport');
  const labeled=indexDestinations(searchCatalog(),new Map([
    ['What you have now',[{label:'Credit card debt'}]],
  ]));
  assert.deepEqual(searchDestinations(labeled,'car').results.map(r=>r.id),destinations('car'));
});
test('Roth search ranks all named destinations and reaches related reports and inputs',()=>{
  const results=hits('Roth');
  assert.equal(results[0].tab,'roth');
  assert.ok(results.some(r=>r.page==='taxes' && r.section==='Moving money to a Roth IRA'));
  assert.ok(results.some(r=>r.area==='Ways to improve your plan' && r.kind==='roth'));
  assert.ok(results.some(r=>r.tab==='taxReport' && r.view===2));
  assert.ok(results.some(r=>r.tab==='years' && r.yearTab==='accounts'));
  assert.ok(results.some(r=>r.tab==='accounts'));
  assert.equal(new Set(results.map(r=>r.id)).size,results.length);
  assert.deepEqual(destinations('  ROTH '),destinations('roth'));
});
test('Financial terms, plain questions and acronyms match the same relevant tools',()=>{
  for (const [a,b] of [['401(k)','401k'],['403(b)','403b'],['HSA','health savings account'],
    ['ACA','Affordable Care Act'],['RMD','required minimum distributions'],['SS','Social Security'],
    ['health care','medical'],['QCD','qualified charitable distribution'],['Long-term care','LTC']]) {
    assert.ok(hits(a).length>0,a);
    assert.deepEqual(destinations(a),destinations(b));
  }
  assert.ok(hits('Where do I enter my Roth IRA contributions?').some(r=>r.page==='savings'));
  assert.ok(hits('spending guardrails').some(r=>r.tab==='guardrails'));
  assert.ok(hits('how much can I spend').some(r=>r.tab==='plan'));
  assert.ok(hits('minimum change').some(r=>r.mode==='optimize'));
  assert.deepEqual(hits('zzzzzzz'),[]);
  assert.equal(searchDestinations(index,'Rtoh').suggestion,'roth');
  assert.equal(hits('Rtoh').length,0);
});
test('Catalog covers planner destinations, valid settings, cost sections and mode-specific strategies',()=>{
  for(const couple of [false,true]) {
    const catalog=searchCatalog({couple});
    assert.equal(catalog.length,new Set(catalog.map(item=>item.id)).size);
    for(const tab of Object.keys(PAGE_TITLES)) assert.ok(catalog.some(r=>r.tab===tab),tab);
    for(const item of catalog) {
      assert.ok(item.title && item.area && item.description && item.keywords);
      if(item.kind) assert.ok(Object.hasOwn(studies,item.kind));
      if(item.tab==='budget') assert.ok(COST_SECTIONS.includes(item.section));
    }
    assert.equal(catalog.some(r=>r.kind==='survivor'),couple);
  }
});
test('Dynamic sections and precise label matches keep the correct household member',()=>{
  const title='Avery: required withdrawals and Roth conversions';
  const catalog=searchCatalog({sections:[{title,page:'taxes'}],couple:true});
  const labels=new Map([[title,[{label:'Roth transfer history'}]]]);
  const result=searchDestinations(indexDestinations(catalog,labels),'Roth transfer history').results[0];
  assert.equal(result.section,title);
  assert.equal(result.field.label,'Roth transfer history');
  assert.ok(!catalog.some(r=>r.section==='Moving money to a Roth IRA'));
});
test('Scenario examples are deterministic, keep the source unchanged and reconcile to engine projections',()=>{
  for(const plan of [normalizeInputs(DEFAULT_INPUTS),startPlan(ages,older)]) {
    const before=structuredClone(plan);
    const results=simulatePlan(plan);
    const report=scenarioIdeas(plan,results);
    assert.ok(report.choices.length>0);
    assert.deepEqual(report,scenarioIdeas(plan,results));
    for (const choice of report.choices) {
      assert.notDeepEqual(choice.plan,plan);
      assert.equal(inputError(choice.plan),null);
      const row=decisionMetrics(choice.plan,simulatePlan(choice.plan));
      for (const key of ['firstGap','ending','unpaid','tax','meets']) assert.equal(row[key],choice[key]);
    }
    assert.deepEqual(plan,before);
  }
});
test('An essentials example respects existing budget scaling, age limits and phases',()=>{
  const plan={...zero,planThroughAge:62,baseExpenses:12000,lifestyleBudget:{enabled:true,level:'desired',
    simpleAnnual:24000,items:[{label:'Groceries',essential:1500,desired:2000,from:61,to:62}],
    phases:[{age:62,label:'Later',percent:80}]}};
  const choice=scenarioIdeas(plan,simulatePlan(plan)).choices.find(c=>c.title==='Essentials only');
  for (const age of [60,61,62]) assert.equal(budgetAtAge(choice.plan,age).amount,budgetAtAge(plan,age).essential);
});
test('Decision prompts point to the actual shortfall and withhold proposals for blocked plans',()=>{
  const plan={...zero,baseExpenses:10000};
  const report=simulatePlan(plan);
  const notes=decisionNotes(plan,report);
  assert.match(notes[0].detail,/10,000/);
  assert.equal(notes[0].target.mode,'optimize');
  const blocked={...plan,useAcaSubsidyEstimate:true,healthcarePre65:1000,acaEligible:false};
  const unresolved=simulatePlan(blocked);
  assert.equal(unresolved.summary.calculationValid,false);
  assert.deepEqual(decisionNotes(blocked,unresolved),[]);
  assert.equal(scenarioIdeas(blocked,unresolved),null);
});
