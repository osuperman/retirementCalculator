import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_INPUTS, normalizeInputs, simulatePlan } from '../src/finance/engine.js';
import { estateDefaults, estateReport, setEstate } from '../src/finance/estate.js';
import { propertyDebtPlan } from '../src/finance/propertyDebt.js';
import { layouts, reportCsv, retirementReport } from '../src/ui/retirementReport.js';
import { readTracking, writeTracking } from '../src/ui/trackingStore.js';
import { newCustomTask, newYear } from '../src/ui/trackingModel.js';
import { baselineChanges } from '../src/ui/baselineChanges.js';
import { searchCatalog } from '../src/ui/searchCatalog.js';
import { indexDestinations, searchDestinations } from '../src/ui/plannerSearch.js';
import { zero, couple } from './fixtures.mjs';

const inputs=normalizeInputs({...DEFAULT_INPUTS,projectionStartYear:2026,salaryIncome:105000});
const results=simulatePlan(inputs);
const options={sections:layouts.Everything,from:2027,to:2029};
const data=(report,key)=>report.blocks.find(block=>block.key===key).data;

test('Report periods use the original price year and the engine’s solved taxes and balances',()=>{
  const before=structuredClone(results);
  for (const real of [true,false]) {
    const report=retirementReport({inputs,results,real},options);
    const factor=real?1+inputs.inflation:1;
    const rows=results.yearlyData.slice(1,4);
    assert.equal(data(report,'assets').length,3);
    for(const [i,row] of rows.entries()) {
      assert.deepEqual(data(report,'assets')[i].slice(-1),[Math.round(row.total/factor**(i+2))]);
      assert.equal(data(report,'spending')[i][4],Math.round(row.fullYearTax/factor**(i+1)));
      assert.equal(data(report,'taxes')[i][2],Math.round(row.ficaTax/factor**(i+1)));
    }
    const tax=rows.reduce((sum,r,i)=>sum+(r.fullYearTax+r.ficaTax)/factor**(i+1),0);
    assert.equal(data(report,'outlook')[2][1],Math.round(tax));
    assert.doesNotMatch(reportCsv(report),/NaN|undefined|Infinity/);
  }
  assert.deepEqual(results,before);
});

test('Reports only contain selected sections and flag missing retirement expenses',()=>{
  const plan=normalizeInputs({...zero,planThroughAge:65});
  const report=retirementReport({inputs:plan,results:simulatePlan(plan)},{...options,sections:['assets'],to:2027});
  assert.deepEqual(report.blocks.map(b=>b.key),['assets']);
  assert.equal(data(report,'assets').length,1);
  assert.match(reportCsv(report),/Your plan has no retirement expenses yet\. Add your expected spending/);
  assert.doesNotMatch(reportCsv(report),/Action checklist|Period summary/);
});

test('Invalid projections, dates and empty exports are rejected',()=>{
  for (const changes of [{from:2025},{from:2030},{to:2120},{sections:[]},{sections:['other']}]) {
    assert.throws(()=>retirementReport({inputs,results},{...options,...changes}));
  }
  assert.throws(()=>retirementReport({inputs,results:{...results,summary:{calculationValid:false}}},options));
});

test('Property and legacy reports match household results and omit beneficiary names',()=>{
  const source={mode:'couple',couple:couple({planThroughAge:68},{planThroughAge:68},{...zero,balanceCash:300000})};
  const debts=[{name:'Auto',balance:18000,apr:0,months:36,startYear:null}];
  const estate={...estateDefaults(),beneficiaries:[{label:'Private beneficiary',percent:100}]};
  const plan=setEstate(propertyDebtPlan(normalizeInputs(source),{debts,properties:[]}),estate);
  const projection=simulatePlan(plan);
  const report=retirementReport({inputs:plan,results:projection,real:true},options);
  const estimate=estateReport(plan,projection,true).rows.find(r=>r.year===options.to);
  assert.equal(data(report,'property')[0][3],6000);
  assert.equal(data(report,'estate').find(([title])=>title==='Available for beneficiaries')[1],Math.round(estimate.available));
  assert.match(reportCsv(report),/Spouse/);
  assert.doesNotMatch(reportCsv(report),/Private beneficiary/);
  assert.doesNotMatch(JSON.stringify(baselineChanges({...inputs,estatePlan:null},setEstate(inputs,estate))),/Private beneficiary/);
});

test('CSV neutralizes formulas, quotes labels and leaves private notes out of the selected year',()=>{
  const store=new Map();
  const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  const scope={mode:'single',scenarioId:'testing'};
  const task=newCustomTask('@Review "balance", March',3);
  const record={...newYear(),custom:[task],done:[task.id],note:'Never print this confidential reminder'};
  const start=readTracking(scope,storage);
  writeTracking(scope,start,{...start.group,actions:{2027:record}},storage);
  const report=retirementReport({inputs,results,scenarioId:scope.scenarioId},{...options,title:' =1+2'},storage);
  const csv=reportCsv(report);
  assert.ok(csv.startsWith('"\'=1+2"'));
  assert.ok(csv.includes('"Done","\'@Review ""balance"", March"'));
  assert.doesNotMatch(csv,/Never print this confidential reminder/);
});

test('Local search finds management tools through financial terms',()=>{
  const index=indexDestinations(searchCatalog());
  for (const [query,tab] of [['annual checklist','annual'],['snapshots','snapshots'],['PDF','reports'],['legacy','estate'],['mortgage','property']]) {
    assert.ok(searchDestinations(index,query).results.some(item=>item.tab===tab),query);
  }
});
