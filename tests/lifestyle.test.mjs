import test from 'node:test';
import assert from 'node:assert/strict';
import { zero, couple } from './fixtures.mjs';
import { normalizeInputs, simulatePlan, spendingSearch } from '../src/finance/engine.js';
import { annualTotal, budgetAtAge, budgetError, budgetForLevel, setBudget } from '../src/finance/lifestyle.js';
import { inputError } from '../src/finance/inputValidation.js';
import { pairedMarkets } from '../src/finance/pairedMarkets.js';
import { previewMode } from '../src/ui/householdSetup.js';
import { timelineEvents } from '../src/ui/timelineModel.js';

const base = {...zero,planThroughAge:64,balanceCash:250000,baseExpenses:24000};
const item = {label:'Household',essential:1800,desired:2000,from:null,to:null};
const flat = {items:[item],level:'desired',phases:[],enabled:true,simpleAnnual:24000};
const timed = {...flat,items:[item,{label:'Trips',essential:0,desired:500,from:61,to:62}],
  phases:[{age:63,label:'Later',percent:80},{age:62,label:'Active',percent:110}]};
const joint = {mode:'couple',couple:couple({planThroughAge:64},{planThroughAge:64},base)};
const spending = plan=>simulatePlan(plan).yearlyData.map(r=>r.spending);

test('Opting into the equivalent budget or restoring the annual amount leaves cash flows unchanged',()=>{
  for(const plan of [base,joint]) {
    const old = simulatePlan(plan,{explainFunding:true});
    assert.equal(old.yearlyData.length,5);
    assert.deepEqual(simulatePlan(setBudget(plan,flat),{explainFunding:true}),old);
    assert.deepEqual(simulatePlan(setBudget(plan,{...timed,enabled:false}),{explainFunding:true}),old);
  }
});
test('Category boundaries are inclusive, phases replace earlier multipliers, and desired includes essentials',()=>{
  assert.equal(annualTotal(timed,'essential'),21600);
  assert.equal(annualTotal(timed,'desired'),30000);
  for (const plan of [base,joint]) {
    const next=setBudget(plan,timed);
    assert.deepEqual(spending(next),[24000,30000,33000,19200,19200]);
    assert.deepEqual(spending(setBudget(plan,{...timed,level:'essential'})),[21600,21600,23760,17280,17280]);
    assert.ok(timelineEvents(next,simulatePlan(next)).some(e=>e.target.lifestyle && e.year===2028));
  }
});
test('A new annual target scales both tiers and the existing spending search follows phases',()=>{
  const plan={...setBudget(base,timed),baseExpenses:15000};
  assert.equal(budgetAtAge(plan,61).amount,15000);
  const essentials = {...plan,...budgetForLevel(plan,'essential')};
  assert.equal(essentials.baseExpenses,10800);
  assert.equal(budgetAtAge(essentials,63).amount,8640);
  const short={...zero,balanceCash:24000,baseExpenses:24000};
  const double=setBudget(short,{...flat,phases:[{label:'First',age:60,percent:200}]});
  assert.equal(spendingSearch(short,30000).amount,24000);
  assert.equal(spendingSearch(double,30000).amount,12000);
});
test('Retirement month prorates only lifestyle and keeps home and medical bills separate',()=>{
  const start={...base,retirementMonth:7,salaryConfirmed:true,homeInsurance:1000,healthcarePre65:3200};
  const phased=setBudget(start,{...flat,phases:[{label:'First',age:60,percent:50}]});
  assert.deepEqual(spending(phased),spending({...start,baseExpenses:12000}));
  assert.equal(spending(start)[0]-spending(phased)[0],6000);
});
test('An explicit survivor amount replaces the household schedule after death',()=>{
  const plan=setBudget(joint,timed);
  plan.couple={...plan.couple,spouse:{...plan.couple.spouse,deathYear:2027,deathMonth:12},
    shared:{...plan.couple.shared,survivorBaseExpenses:16000}};
  assert.deepEqual(spending(plan),[24000,30000,16000,16000,16000]);
});
test('A drawdown cannot cut essentials or force an essential-only plan below its floor',()=>{
  const funds={...base,balanceCash:0,balanceTaxable:500000,flexibleCutRate:.9,flexibleTriggerRate:.01};
  const opts={yearlyReturns:[-.5,0,0,0,0],useFlexibleSpending:true};
  for (const plan of [funds,{...joint,couple:{...joint.couple,shared:{...joint.couple.shared,...funds}}}]) {
    const cuts=level=>simulatePlan(setBudget(plan,{...flat,level}),opts).yearlyData.map(r=>r.flexCut);
    assert.equal(Math.max(...cuts('desired')),2400);
    assert.equal(Math.max(...cuts('essential')),0);
  }
});
test('Invalid names, amounts, timing, and duplicate phase years are rejected on import',()=>{
  for (const changes of [{label:' '},{essential:2100},{desired:-1},{essential:NaN},{from:64,to:63},{from:1.5}])
    assert.ok(budgetError({...flat,items:[{...item,...changes}]}));
  assert.ok(inputError({...base,lifestyleBudget:{...timed,phases:timed.phases.concat(timed.phases)}}));
  assert.ok(inputError({couple:{shared:{lifestyleBudget:{...flat,items:[null]}}}}));
});
test('The saved schedule survives a JSON round trip and initial couple transfer',()=>{
  const single=normalizeInputs(JSON.parse(JSON.stringify(setBudget(base,timed))));
  const transferred=previewMode(single,'couple').next;
  assert.deepEqual(transferred.couple.shared.lifestyleBudget,timed);
  assert.deepEqual(spending(single),[24000,30000,33000,19200,19200]);
  assert.equal(inputError(transferred),null);
});
test('The matched market comparison measures all bills separately for both spending levels',()=>{
  const plan={...zero,balanceCash:23000,healthcarePre65:1000};
  const scores=pairedMarkets(['essential','desired'].map(level=>setBudget(plan,{...flat,level})),0,5);
  assert.deepEqual(scores.map(r=>r.funded),[5,0]);
  assert.deepEqual(scores.map(r=>r.unresolved),[0,0]);
});
