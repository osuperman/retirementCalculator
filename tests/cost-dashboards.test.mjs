import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_INPUTS, DEFAULT_COUPLE_INPUTS, normalizeInputs, simulatePlan } from '../src/finance/engine.js';
import { costRows, costSeries, costSummary, periodRows } from '../src/ui/costModel.js';
import { zero } from './fixtures.mjs';

const health = {...zero,currentAge:62,retirementAge:62,planThroughAge:68,
  healthcarePre65:16000,healthcarePost65:6700,medicareStartMonth:7,
  healthInflation:.02,pensionIncome:36000,pensionStartAge:62,balanceCash:500000,
  balanceHsa:100000,hsaQualifiedExpenses:2000,careYear:2032,careYears:1,careCost:15000,
  acaEligible:true,useAcaSubsidyEstimate:true,acaAnnualPremium:12000,acaBenchmarkPremium:12000,
  householdSize:1,filingStatus:'single'};
const project = inputs => simulatePlan(normalizeInputs(inputs)).yearlyData;

test('tax dashboard uses the full working tax and separates payroll from income taxes',()=>{
  const data = project({...DEFAULT_INPUTS,salaryIncome:100000,salaryConfirmed:true,workingExpenses:20000});
  const rows = costRows(data,.03,false);
  assert.ok(data[0].fullYearTax > data[0].tax);
  assert.equal(rows[0].tax,data[0].fullYearTax);
  assert.equal(rows[0].combinedTax,data[0].fullYearTax+data[0].ficaTax);
  const {peak,totals} = costSummary(rows,'combinedTax');
  assert.equal(totals.tax,data.reduce((sum,r)=>sum+(r.fullYearTax ?? r.tax),0));
  assert.equal(peak.combinedTax,Math.max(...rows.map(row=>row.combinedTax)));
  assert.ok(Math.abs(totals.combinedTax-totals.tax-totals.payroll)<.01);
});

test('period boundaries follow the first retired household year and include transition years',()=>{
  const data = project({...DEFAULT_INPUTS,mode:'couple',couple:DEFAULT_COUPLE_INPUTS});
  const rows = costRows(data,.03,false);
  const working = periodRows(rows,'working');
  const retired = periodRows(rows,'retirement');
  assert.ok(working.length && retired.length > 10);
  assert.deepEqual(working.concat(retired),rows);
  assert.deepEqual(periodRows(rows,'decade'),retired.slice(0,10));
  assert.equal(periodRows(working,'decade').length,0);
  assert.equal(periodRows(retired.slice(-1),'decade').length,1);
  const first = retired[0];
  assert.ok(first.spouseAge != null);
  assert.ok(first.pre>0 && first.post>0);
  const medical = data.find(r=>r.year===first.year).schedule.medical;
  assert.equal(first.pre, medical[0].pre+medical[1].pre);
  assert.equal(first.post, medical[0].post+medical[1].post);
});

test('dollar basis stays anchored to plan start after selecting a shorter period',()=>{
  const data = project({...DEFAULT_INPUTS,inflation:.05});
  const rows = costRows(data,.05,true);
  const last = periodRows(rows,'decade').at(-1);
  const raw = data.find(row=>row.year===last.year);
  const factor = 1.05 ** (last.year-data[0].year);
  assert.equal(last.tax,raw.tax/factor);
  assert.equal(last.medical,raw.medicalCost/factor);
  assert.equal(last.magi,raw.magi/factor);
});

test('midyear Medicare, ACA savings, HSA funding and long-term care are counted once',()=>{
  const rows = costRows(project(health),0,false);
  const transition = rows.find(row=>row.age===65);
  assert.ok(transition.pre>0 && transition.post>0 && transition.subsidy>0);
  assert.equal(transition.qualified,2000);
  assert.ok(Math.abs(transition.medical-transition.pre-transition.post+transition.subsidy)<2);
  assert.equal(rows.at(-1).combinedCare,rows.at(-1).medical+15000);
  assert.equal(rows.at(-1).subsidy,0);
});

test('Medicare surcharges are already included and taxable HSA withdrawals are excluded from qualified use',()=>{
  const data = project({...health,pensionIncome:350000,useAcaSubsidyEstimate:false});
  const rows = costRows(data,0,false);
  const last = rows.at(-1);
  assert.ok(last.surcharge>0);
  assert.ok(Math.abs(last.post+last.surcharge-last.medical)<2);
  const [mixed] = costRows([{year:2026,hsaWithdrawal:12000,taxableHsaWithdrawal:5000}],.03,true);
  assert.equal(mixed.qualified,7000);
});

test('isolating a tax line keeps its legend style and distinguishes a zero year from a zero period',()=>{
  const rows = costRows(Array.from({length:39},(_,i)=>({
    year:2028+i, age:52+i, magi:153289, taxableSs:20481, conversion:i===38?30000:0
  })),0,false);
  const fields=[['magi','Income'],['taxableBenefits','Taxable benefits'],['conversion','Conversions'],['rmd','Required withdrawals']];
  const all=costSeries(rows,fields,null);
  assert.deepEqual(all.visible.map(s=>s.hasAmount),[true,true,true,false]);
  const solo=costSeries(rows,fields,'conversion');
  assert.deepEqual(solo.visible,[all.series[2]]);
  assert.equal(solo.empty,false);
  assert.equal(costSeries(rows,fields,'rmd').empty,true);
  assert.equal(costSeries([rows[11]],fields,'conversion').empty,true);
  assert.equal(costSeries([rows.at(-1)],fields,'conversion').empty,false);
  assert.equal(rows[11].magi,153289);
});

test('empty and zero-cost plans do not invent a peak',()=>{
  assert.deepEqual(costRows([],.03,true),[]);
  const rows = costRows(project(zero),0,false);
  assert.equal(costSummary(rows,'combinedCare').peak,null);
  assert.equal(costSummary(rows,'combinedTax').peak,null);
});
