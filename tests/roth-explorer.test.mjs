import test from 'node:test';
import assert from 'node:assert/strict';
import { afterTaxWealth } from '../src/finance/accountRules.js';
import { personConversionTarget, simulatePlan } from '../src/finance/engine.js';
import { compareRoth } from '../src/finance/rothOptimizer.js';
import { pairedMarkets } from '../src/finance/pairedMarkets.js';
import { expenseGap, exploreRoth, leadYear, rankRoth, scheduleYears, withSchedules } from '../src/ui/rothAnalysis.js';
import { couple, zero } from './fixtures.mjs';

const person = {planThroughAge:69, ssAge:67, balance401k:200000, conversionMid:5000};
const individual = {...zero,...person,balanceCash:500000,inflation:.03};
const family = {...zero,mode:'couple',couple:couple(person,person,{balanceCash:500000})};

test('individual previews preserve original optimizer output and reproduce applied projections',()=>{
  const inputs = structuredClone(individual);
  const originals = compareRoth(inputs,24,true).choices;
  const choices = exploreRoth(inputs,{real:true,rate:24,custom:{individual:{68:10000}}});
  assert.deepEqual(inputs,individual);
  for (const choice of choices) {
    const {yearlyData:rows} = simulatePlan(choice.plan);
    const other = originals.find(c=>c.name===choice.name);
    if (other) {
      assert.deepEqual(other.rows,rows);
      assert.equal(other.wealth,choice.wealth);
      assert.equal(other.converted,choice.conversion);
    }
    assert.equal(choice.wealth,afterTaxWealth(rows.at(-1),24,.03,2026));
    assert.equal(choice.tax,rows.reduce((s,r)=>s+(r.fullYearTax??r.tax)/1.03**(r.year-2026),0));
    assert.equal(choice.series.length,10);
    assert.deepEqual(choice.series.map(row=>row.age),rows.map(row=>row.age));
  }
  const custom = choices.at(-1);
  assert.ok(Math.abs(custom.conversion-10000)<1);
  assert.equal(custom.series[0].conversion,0);
  assert.equal(exploreRoth(custom.plan).find(c=>c.name==='Manual settings').plan.rothSchedule,null);
  assert.throws(()=>withSchedules(inputs,{individual:{68:-1}}),/conversion amount of \$0 or more.*Roth schedule/);
});

test('household previews preserve owner amounts after claims, skip missing ages and restore manual windows',()=>{
  const inputs = structuredClone(family);
  const choices = exploreRoth(inputs,{custom:{primary:{68:15000},spouse:{68:25000}}});
  const [current,none,bracket] = choices;
  const custom = choices.at(-1);
  assert.deepEqual(inputs,family);
  assert.equal(current.conversion,50000);
  assert.equal(none.conversion,0);
  assert.ok(bracket.conversion>0);
  assert.equal(custom.conversion,40000);
  assert.equal(custom.series[0].conversion,0);
  assert.equal(custom.series[8].primary,15000);
  assert.equal(custom.series[8].spouse,25000);
  assert.equal(custom.series[8].roth,40000);
  for (const choice of choices) {
    const actual = simulatePlan(choice.plan);
    assert.equal(actual.summary.calculationValid,true);
    assert.deepEqual(choice.series.map(r=>r.conversion),actual.yearlyData.map(r=>r.conversion));
    assert.deepEqual(choice.series.map(r=>[r.year,r.age,r.spouseAge]),actual.yearlyData.map(r=>[r.year,r.age,r.spouseAge]));
    assert.equal(choice.tax,actual.yearlyData.reduce((s,r)=>s+(r.fullYearTax??r.tax),0));
    assert.equal(choice.wealth,afterTaxWealth(actual.yearlyData.at(-1),22,0,2026));
  }
  const cleared = withSchedules(custom.plan,null);
  assert.deepEqual(simulatePlan(cleared).yearlyData,simulatePlan(inputs).yearlyData);
  assert.throws(()=>withSchedules(inputs,{spouse:{70:-1}}),/Spouse.*conversion amount of \$0 or more.*Roth schedule/);
  const paired = pairedMarkets([inputs,cleared],0,4);
  assert.deepEqual(paired[0],paired[1]);
});

test('different retirement ages, inflation and death limit annual owner targets',()=>{
  const members = couple({...person,retirementAge:62,deathYear:2030},{...person,currentAge:64});
  const years = scheduleYears({...family,couple:members});
  assert.deepEqual(years[0],{year:2026,ages:{spouse:64}});
  assert.deepEqual(years[4],{year:2030,ages:{primary:64,spouse:68}});
  assert.deepEqual(years[5],{year:2031,ages:{spouse:69}});
  const primary={...members.primary,rothSchedule:{amounts:{60:5000,64:5000,65:5000}}};
  assert.equal(personConversionTarget(primary,60,1,2026),0);
  assert.equal(personConversionTarget(primary,64,1.2,2030),6000);
  assert.equal(personConversionTarget(primary,65,1.2,2031),0);
});

test('ranking honors checks, direction, partial limits and tie breakers',()=>{
  const base={name:'A',valid:true,wealth:5000,tax:200,subsidy:20,issues:[]};
  const proposal={...base,name:'B',wealth:4800,tax:50,subsidy:40};
  const blocked={...proposal,name:'C',wealth:8000,tax:0,subsidy:80,issues:['Uses reserve']};
  const choices=[base,proposal,blocked];
  assert.equal(rankRoth(choices,'wealth'),base);
  assert.equal(rankRoth(choices,'tax'),proposal);
  assert.equal(rankRoth(choices,'subsidy'),proposal);
  assert.equal(rankRoth([proposal,{...base,tax:50}],'tax').name,'A');
  assert.equal(rankRoth([blocked],'tax'),undefined);
  assert.equal(rankRoth(choices,'spending',{A:{amount:500},B:{amount:1500,unresolved:1},C:{amount:4000}}),base);
  assert.equal(rankRoth([{...base,issues:[expenseGap]}],'spending',{A:{amount:500}}).name,'A');
});

test('lasting lead resets on a later loss or tie',()=>{
  const plan = amounts=>({series:amounts.map((wealth,i)=>({year:2026+i,wealth}))});
  assert.equal(leadYear(plan([5,5,5,5]),plan([7,4,7,9])),2028);
  assert.equal(leadYear(plan([5,5]),plan([7,5])),null);
});
