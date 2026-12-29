import test from 'node:test';
import assert from 'node:assert/strict';
import {simulatePlan} from '../src/finance/engine.js';
import {exploreRoth} from '../src/ui/rothAnalysis.js';
import {incomeWithoutTransfer, rothYearReasons} from '../src/ui/rothYearReasons.js';
import {zero, couple} from './fixtures.mjs';

const plan = {...zero, planThroughAge:67, ssAge:67, pensionIncome:56500, pensionStartAge:60,
  filingStatus:'single', balanceCash:100000, balanceTradIra:400000, inflation:.03};

test('the selected bracket explanation holds earlier transfers fixed and uses the selected dollar basis',()=>{
  for (const real of [true,false]) {
    const choices = exploreRoth(plan,{real});
    const choice = choices.find(c=>c.name==='12% · before SS');
    const saved = structuredClone(choice.plan);
    const {years,strategy} = rothYearReasons(choices[0],choice,real);
    assert.equal(strategy.stop,2033);
    assert.equal(years[0].top,50400);
    assert.equal(incomeWithoutTransfer(choice.plan,years[0]),40400);
    assert.equal(years[0].ordinary,50400);
    assert.equal(years[0].conversion,10000);
    assert.equal(years[0].transfers[0].source,'Traditional IRA');
    const later = years[3];
    const skipped = structuredClone(choice.plan);
    skipped.rothSchedule.amounts[63] = 0;
    const income = simulatePlan(skipped).yearlyData[3].ordinaryAfterDeduction;
    assert.equal(incomeWithoutTransfer(choice.plan,later),income/(real ? 1.03**3 : 1));
    assert.deepEqual(choice.plan,saved);
    assert.equal(years.at(-1).conversion,0);
    assert.match(years.at(-1).reason,/Outside/);
  }
});

test('custom previews include skipped years and distinguish the requested amount from available funds',()=>{
  const choices = exploreRoth({...plan,balanceTradIra:15000,inflation:0},{custom:{individual:{60:10000,62:10000}}});
  const {years,first,last,strategy} = rothYearReasons(choices[0],choices.at(-1),false);
  assert.deepEqual([first,last],[2026,2028]);
  assert.deepEqual(years.slice(0,3).map(r=>r.conversion),[10000,0,5000]);
  assert.equal(years[2].target,10000);
  assert.equal(years[2].capped,true);
  assert.match(years[2].reason,/limit/);
  assert.match(years[1].reason,/No transfer/);
  assert.ok(!strategy.bracket);
});

test('couple explanations keep names, accounts and staggered retirement years distinct',()=>{
  const household = {...zero,mode:'couple',couple:couple(
    {...plan,name:'Casey'}, {...plan,name:'Lee',currentAge:61,retirementAge:63,balance401k:50000,employerPlanLabel:'403(b)'},
    {balanceCash:500000},
  )};
  const choices = exploreRoth(household,{custom:{primary:{60:2000,62:3000},spouse:{63:7000}}});
  const {years} = rothYearReasons(choices[0],choices.at(-1),false);
  assert.deepEqual(years[0].transfers.map(t=>t.name),['Casey']);
  assert.deepEqual(years[2].transfers.map(t=>[t.name,t.amount,t.source]),
    [['Casey',3000,'Traditional IRA'],['Lee',7000,'403(b)']]);
  const spouse = choices.find(c=>c.name.startsWith('Spouse ·'));
  const {strategy} = rothYearReasons(choices[0],spouse,false);
  assert.equal(strategy.start,2028);
  assert.equal(strategy.stop,2032);
  assert.match(strategy.timing,/Lee/);
  const bracket = choices.find(c=>c.name==='12% · household');
  const item = rothYearReasons(choices[0],bracket,false).years[2];
  assert.ok(incomeWithoutTransfer(bracket.plan,item)<item.ordinary);
});

test('an existing schedule remains a fixed schedule even when its original label names a bracket',()=>{
  const existing = {...plan,rothSchedule:{name:'12% · before SS',amounts:{60:500}}};
  const [current] = exploreRoth(existing);
  const {strategy,years} = rothYearReasons(current,current,false);
  assert.equal(years[0].target,500);
  assert.ok(!strategy.bracket);
  assert.equal(years[0].top,undefined);
});

test('assistance not estimated and a later surcharge are distinguished from current healthcare costs',()=>{
  const inputs = {...plan,currentAge:63,healthcarePre65:10000,healthcarePost65:10000,useAcaSubsidyEstimate:false};
  const choices = exploreRoth(inputs,{real:true,custom:{individual:{63:200000}}});
  const {years} = rothYearReasons(choices[0],choices.at(-1),true);
  assert.match(years[0].coverageNotice,/assistance is off/);
  assert.equal(years[0].surcharge,0);
  assert.ok(years[0].laterSurcharge>0);
  assert.equal(years[0].laterSurcharge,years[2].surcharge-years[2].current.surcharge);
  assert.equal(years[2].coverageNotice,'');
  assert.equal(years.at(-1).laterSurcharge,null);
});

test('automatic schedules retain leading and trailing zero years across each tested period',()=>{
  const inputs = {...zero,planThroughAge:71,ssAge:67,filingStatus:'single',balanceCash:500000,
    balanceTradIra:15000,healthcarePre65:10000,healthcarePost65:10000,useAcaSubsidyEstimate:true,
    acaEligible:true,acaAnnualPremium:5000,acaBenchmarkPremium:6000,householdSize:1,
    partTimeIncome:200000,partTimeYears:4};
  const choices = exploreRoth(inputs);
  const schedule = name => rothYearReasons(choices[0],choices.find(c=>c.name===name),false);
  const windows = [
    ['12% · before SS',2026,2032],
    ['12% · all retirement',2026,2037],
    ['12% · 65 onward',2031,2037],
    ['Marketplace · before 65',2026,2030],
    ['Medicare · first surcharge threshold',2029,2035],
  ];
  for (const [name,start,end] of windows) {
    const {first,last,years} = schedule(name);
    assert.deepEqual([first,last],[start,end],name);
    assert.deepEqual(years.filter(row=>row.conversion).map(row=>row.year),[Math.max(2030,start)]);
  }
  const before = schedule('12% · before SS').years;
  assert.match(before[0].reason,/already fills/);
  assert.match(before[6].reason,/No pre-tax balance/);
  assert.match(before[7].reason,/Outside/);
  assert.match(schedule('Marketplace · before 65').years[0].reason,/Marketplace target/);
  assert.match(schedule('Medicare · first surcharge threshold').years[3].reason,/Medicare target/);
  assert.match(schedule('Medicare · first surcharge threshold').years[9].reason,/No pre-tax balance/);
});

test('small bracket room, depleted accounts and zero custom transfers give separate reasons',()=>{
  const inputs = {...plan,pensionIncome:66450,balanceTradIra:1000};
  const options = exploreRoth(inputs,{custom:{individual:{61:1000,63:5000}}});
  const [current] = options;
  const bracket = rothYearReasons(current,options.find(c=>c.name==='12% · before SS'),false);
  assert.equal(bracket.years[0].conversion,0);
  assert.match(bracket.years[0].reason,/smallest step/);
  const custom = rothYearReasons(current,options.at(-1),false);
  assert.deepEqual([custom.first,custom.last],[2027,2029]);
  assert.match(custom.years[3].reason,/No eligible funds/);
  assert.match(custom.years[2].reason,/No transfer scheduled/);
  const empty = rothYearReasons(current,current,false);
  assert.equal(empty.first,empty.last);
});
