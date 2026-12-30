import test from 'node:test';
import assert from 'node:assert/strict';
import { expenseGap, exploreRoth, withSchedules } from '../src/ui/rothAnalysis.js';
import { confirmSchedule, hasRothConversionFunds, reviewConcerns, scheduleLabel, visibleOptions } from '../src/ui/rothOptions.js';
import { getDisplayInputs, simulatePlan } from '../src/finance/engine.js';
import { couple, zero } from './fixtures.mjs';

const family = {
  ...zero, mode:'couple',
  couple:couple(
    {name:'Sam', currentAge:60, planThroughAge:65, ssAge:66, balance401k:200000},
    {name:'Lee', currentAge:64, planThroughAge:69, ssAge:70, balance401k:200000},
    {balanceCash:500000},
  ),
};

test('No conversion funds means no opening balance and no projected source in any year',()=>{
  const cash={...zero,balanceCash:300000,baseExpenses:12000,planThroughAge:65};
  const hasFunds=plan=>hasRothConversionFunds(getDisplayInputs(plan),simulatePlan(plan));
  assert.equal(hasFunds(cash),false);
  assert.equal(hasFunds({...cash,balanceRoth:20000,balanceTaxable:50000}),false);
  assert.equal(hasFunds({...cash,balanceTradIra:10000}),true);
  assert.equal(hasFunds({...cash,retirementAge:62,contrib401k:10000,salaryIncome:50000}),true);
  assert.equal(hasFunds(family),true);
  assert.equal(hasRothConversionFunds(cash,{yearlyData:[{wIra:1000,tradIra:0}]}),true);
});

test('the short list groups identical zero transfers while keeping distinct owners with equal household totals', ()=>{
  const all = exploreRoth(family);
  const [current,none] = all;
  const sam = all.find(c=>c.name.startsWith('Primary'));
  const lee = all.find(c=>c.name.startsWith('Spouse'));
  assert.equal(current.conversion,0);
  assert.equal(none.conversion,0);
  assert.equal(sam.conversion,150000);
  assert.deepEqual(sam.series.map(r=>r.conversion),lee.series.map(r=>r.conversion));
  assert.deepEqual(visibleOptions(all,sam,lee),[current,sam,lee]);
  assert.match(scheduleLabel(current),/Current plan.*No projected conversions/);
  assert.match(scheduleLabel(sam),/^Sam .*\$25,000 before Social Security/);
  assert.match(scheduleLabel(lee),/^Lee .*\$25,000 before Social Security/);
  assert.match(scheduleLabel(all.find(c=>c.name==='12% · household')),/Household.*12% bracket/);
});

test('the short list prioritizes distinct passing schedules without hiding a selected concern', ()=>{
  const plan = (amount,issues=[])=>({series:[{conversion:amount}],issues,valid:true});
  const current=plan(0), none=plan(0), costly=plan(3000,['Uses reserve']), best=plan(4000), other=plan(5000);
  const invalid={...plan(6000,['Unresolved']),valid:false};
  const choices=[current,none,invalid,costly,best,plan(4000),other];
  assert.deepEqual(visibleOptions(choices,current,best),[current,best,other]);
  assert.deepEqual(visibleOptions(choices,costly,best),[current,costly,best]);
  assert.deepEqual(visibleOptions([current,none,invalid],current,null),[current]);
});

test('confirmation compares added and removed targets on each owner’s calendar', ()=>{
  const current = {plan:withSchedules(family,{primary:{60:7000},spouse:{65:5000,66:5000}})};
  const choice = {
    name:'Custom schedule', issues:['Uses reserve'],
    plan:withSchedules(family,{primary:{60:7000},spouse:{66:12000,67:10000}}),
  };
  const message = confirmSchedule(current,{...choice,label:scheduleLabel(choice)});
  assert.match(message,/Sam · Yearly targets stay the same/);
  assert.match(message,/Lee · 3 years affected · 2027–2029 · Ages 61–63 \/ 65–67/);
  assert.match(message,/Years without targets use \$0/);
  assert.match(message,/protected cash/);
  assert.match(message,/Nothing is saved or transferred/);
});

test('restoring manual targets explains the single affected year and stopping rule', ()=>{
  const original = {...zero,planThroughAge:67,ssAge:67,conversionFinal:4000};
  const current = {plan:withSchedules(original,{individual:{65:4000,66:4000,67:4000}})};
  const manual = {name:'Manual settings',plan:original,issues:[]};
  const message = confirmSchedule(current,{...manual,label:scheduleLabel(manual)});
  assert.match(message,/Your schedule · 1 year affected · 2033 · Age 67/);
  assert.match(message,/stop at Social Security/);
  assert.doesNotMatch(message,/Years without targets/);
});

test('all explorer checks use explicit wording and identify the reference for cash and spending comparisons', ()=>{
  const reasons = reviewConcerns({issues:['Unresolved','Above target',expenseGap,'Uses reserve','More cuts']});
  assert.match(reasons,/couldn’t finish/);
  assert.match(reasons,/income exceeds/);
  assert.ok(reasons.includes(expenseGap));
  assert.match(reasons,/protected cash.*plan without conversions/);
  assert.match(reasons,/larger spending cuts than the plan without conversions/);
  assert.doesNotMatch(reasons,/Unresolved|Above target|Uses reserve|More cuts/);
  assert.equal(reviewConcerns({issues:[]}), '');
});
