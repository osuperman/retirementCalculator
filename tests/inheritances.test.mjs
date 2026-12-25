import test from 'node:test';
import assert from 'node:assert/strict';
import {zero,couple} from './fixtures.mjs';
import {simulatePlan, runMonteCarlo, normalizeInputs} from '../src/finance/engine.js';
import {inputError} from '../src/finance/inputValidation.js';
import {newInheritance, inheritanceScenario, pendingInheritance} from '../src/finance/inheritances.js';
import {inheritancesFor} from '../src/ui/inheritance.js';
import {timelineEvents} from '../src/ui/timelineModel.js';
import {retirementReport,reportCsv} from '../src/ui/retirementReport.js';
import {indexDestinations,searchDestinations} from '../src/ui/plannerSearch.js';
import {searchCatalog} from '../src/ui/searchCatalog.js';

const event=(kind,extra={})=>({...newInheritance(kind,2026),death:'2025-11-03',date:'2026-01-01',amount:100000,...extra});
const project=(inheritances,extra={})=>({...zero,planThroughAge:64,inheritances,...extra});
function variants(plan){
  return [plan,{mode:'couple',couple:couple({planThroughAge:64},{planThroughAge:64},plan)}];
}
test('BCO has a direct settings destination for both household types',()=>{
  for (const couple of [false,true]){
    const index=indexDestinations(searchCatalog({couple}));
    for (const q of ['BCO','beneficiary continuation option']) {
      const first=searchDestinations(index,q).results[0];
      assert.equal(first.section,'Inherited retirement account / BCO');
      assert.equal(first.page,'special');
    }
  }
});
test('multiple receipts, legacy cash and brokerage deposits stay distinct in both modes',()=>{
  const plan=project([event('cash',{share:30}),event('cash',{date:'2026-12-01',destination:'taxable'}),
    event('cash',{included:false}),event('cash',{date:'2028-05-02'})],{inheritanceYear:2026,inheritanceAmount:2000});
  for(const inputs of variants(plan)) {
    const result=simulatePlan(normalizeInputs(JSON.parse(JSON.stringify(inputs))));
    const rows=result.yearlyData;
    assert.equal(rows[0].inheritanceReceived,132000);
    assert.equal(rows[0].cash,32000);
    assert.equal(rows[0].taxableBasisEnd,100000);
    assert.equal(rows[0].magi,0);
    assert.equal(rows.at(-1).total,232000);
    assert.deepEqual(inheritancesFor(inputs,result).map(d=>d.year),[2026,2028]);
    assert.equal(timelineEvents(inputs,result).filter(e=>e.label==='Inheritance').length,2);
  }
});
test('a December receipt cannot cover an earlier gap or earn a full year of interest',()=>{
  const plan=project([event('cash',{date:'2026-12-31'})],{baseExpenses:2000,cashReturn:.04});
  const [first,next]=simulatePlan(plan).yearlyData;
  assert.equal(first.cash,100000);
  assert.ok(first.unmetCashFlow>0);
  assert.equal(next.unmetCashFlow,0);
  assert.ok(next.cash>100000);
});
test('property share, debt, costs and basis are independent, and gains enter taxes',()=>{
  const home=event('property',{amount:500000,basis:100000,share:50,mortgage:120000,costs:20000,sale:'2027-01-01'});
  for(const inputs of variants(project([home]))){
    const [first,sale,after]=simulatePlan(inputs).yearlyData;
    assert.equal(first.total,0);
    assert.equal(first.schedule.bequests.property,190000);
    assert.equal(sale.inheritanceReceived,180000);
    assert.equal(sale.realizedGain,190000);
    assert.equal(sale.magi,190000);
    assert.ok(sale.tax>0);
    assert.equal(after.inheritanceReceived,0);
  }
});
test('rent is prorated, kept property stays outside the portfolio and stocks are held to sale',()=>{
  const house=event('property',{action:'rent',rent:12000,date:'2026-07-10',share:50});
  const keep=event('property',{action:'keep'});
  const stocks=event('stocks',{sale:'2027-01-01',rate:10});
  const [first,next]=simulatePlan(project([house,keep,stocks])).yearlyData;
  assert.equal(first.magi,3000);
  assert.equal(first.cash,3000);
  assert.equal(first.taxable,110000);
  assert.equal(first.taxableBasisEnd,100000);
  assert.equal(first.total,113000);
  assert.equal(next.realizedGain,10000);
  assert.equal(next.taxable,0);
  assert.equal(next.magi,16000);
});
test('independent inherited account deadlines, fees and annuity basis',()=>{
  const a=event('retirement',{birth:'1975-01-01',deadline:'2027-12-31',fee:1,continuation:'bco'});
  const b={...a,deadline:'2028-05-01',account:'annuity',basis:75000,fee:0};
  for(const inputs of variants(project([a,b]))){
    const rows=simulatePlan(inputs).yearlyData;
    assert.equal(rows[0].inherited,200000);
    assert.equal(rows[1].inherited,100000);
    assert.equal(rows[1].inheritanceReceived,99000);
    assert.equal(rows[1].magi,100000);
    assert.equal(rows[2].magi,25000);
    assert.equal(rows[2].inherited,0);
    assert.equal(rows[3].inheritanceReceived,0);
  }
});
test('stress tests retain earlier holdings, delay leap dates and leave the original plan intact',()=>{
  const future=event('cash',{date:'2028-02-29'});
  const held=event('stocks',{date:'2025-12-01',sale:'2029-02-01'});
  const plan=project([future,held]);
  assert.equal(inheritanceScenario(plan,5).inheritances[0].date,'2033-02-28');
  const without={...plan,...inheritanceScenario(plan)};
  assert.equal(simulatePlan(without).summary.portfolioAtEnd,100000);
  assert.equal(simulatePlan(plan).summary.portfolioAtEnd,200000);
  assert.equal(future.included,true);
  assert.ok(inputError({...plan,inheritances:[{...future,amount:-1}]}));
  assert.ok(pendingInheritance({...held,sale:'2025-01-01'},2026,2030));
  const cash=project([future],{planThroughAge:62});
  assert.equal(runMonteCarlo(cash,3).finalP50,100000);
});

test('reports keep every selected date, including two deposits in the same year',()=>{
  const inputs=project([event('cash'),event('cash',{date:'2027-02-14'}),event('cash',{date:'2027-07-21'}),
    event('cash',{date:'2028-08-20'})]);
  const results=simulatePlan(inputs);
  const report=retirementReport({inputs,results,real:false},{from:2027,to:2028,sections:['assets','spending','timeline']});
  const csv=reportCsv(report);
  assert.ok(!csv.includes('2026-01-01'));
  for(const date of ['2027-02-14','2027-07-21','2028-08-20']) assert.ok(csv.includes(date));
});

test('working years account for opening holdings, sale gains and contract payments',()=>{
  const shares=event('stocks',{date:'2025-12-01',basis:20000,sale:'2026-07-21'});
  const annuity=event('retirement',{birth:'1960-01-01',account:'annuity',annual:20000,basis:70000});
  const plan=project([shares,annuity],{retirementAge:62});
  const person={...zero,retirementAge:62,planThroughAge:64};
  for (const inputs of [plan,{mode:'couple',couple:couple(person,person,plan)}]){
    const projection=simulatePlan(inputs);
    const first=projection.yearlyData[0];
    assert.equal(projection.summary.currentTotal,100000);
    assert.equal(first.phase,'accumulation');
    assert.equal(first.realizedGain,80000);
    assert.equal(first.magi,100000);
    assert.equal(first.inherited,80000);
    assert.equal(first.inheritanceReceived,120000);
  }
});
