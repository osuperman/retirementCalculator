import test from 'node:test';
import assert from 'node:assert/strict';
import { simulatePlan } from '../src/finance/engine.js';
import { applyForecast } from '../src/ui/forecasts.js';
import { homeSaleFor, saleColumn } from '../src/ui/homeSale.js';
import { retirementReport, reportCsv, layouts } from '../src/ui/retirementReport.js';
import { reportSeries } from '../src/ui/reportView.js';
import { groupReport, projectChoice } from '../src/ui/savedComparison.js';
import { timelineEvents } from '../src/ui/timelineModel.js';
import { annualTasks } from '../src/ui/trackingModel.js';
import { couple, zero } from './fixtures.mjs';

const plan={...zero,planThroughAge:64,balanceCash:100000,mortgageBalance:60000,
  mortgageApr:0,mortgageMonths:120,homeInsurance:2000,saleYear:2028,netProceeds:250000};
function report(inputs,real=false,from=2026,to=2030) {
  const results=simulatePlan(inputs);
  const original=structuredClone(results);
  const doc=retirementReport({inputs,results,real},{sections:layouts.Everything,from,to});
  const blocks=Object.fromEntries(doc.blocks.map(b=>[b.key,b]));
  assert.deepEqual(results,original);
  return {results,blocks,csv:reportCsv(doc)};
}

for (const joint of [false,true]) {
  const inputs=joint ? {mode:'couple',couple:couple({planThroughAge:64},{currentAge:58,planThroughAge:62},plan)} : plan;
  test((joint?'Joint':'Individual')+' sale marks one January deposit without adding it to income or withdrawals',()=>{
    const {results,blocks,csv}=report(inputs);
    const sale=homeSaleFor(inputs,results);
    assert.equal(sale.date,joint?'2028 · Ages 62 / 60':'2028 · Age 62');
    assert.equal(sale.amount,250000);
    const spending=reportSeries(blocks.spending);
    assert.deepEqual(spending.data.map(r=>r[saleColumn]),[null,null,250000,null,null]);
    assert.deepEqual(spending.data.map(r=>r['Year-end portfolio value']),[92000,84000,334000,334000,334000]);
    assert.equal(spending.data[2].Income,0);
    assert.equal(spending.data[2]['Account withdrawals'],0);
    assert.equal(spending.series.some(s=>s.field===saleColumn),false);
    assert.deepEqual(blocks.property.data,[['2028',250000]]);
    for(const key of ['spending','assets','outlook','property','estate']) assert.deepEqual(blocks[key].sale,sale);
    assert.equal(blocks.taxes.sale,undefined);
    assert.match(csv,/Home sale · \$250,000 added to your portfolio in January/);
    assert.match(csv,/"2028",0,0,0,0,0,334000,250000/);
    assert.match(annualTasks(inputs,results,2028).find(t=>t.id==='dates').detail,/250,000/);
  });
}

test('The selected period uses the original inflation baseline and the deposit precedes year-end growth',()=>{
  const inputs={...plan,inflation:.1,netProceeds:121000};
  const {results,blocks,csv}=report(inputs,true,2028,2028);
  assert.equal(blocks.spending.data[0].at(-1),100000);
  assert.equal(blocks.spending.data[0][6],Math.round(results.yearlyData[2].total/1.1**3));
  assert.match(csv,/\$100,000 added to your portfolio in January \(today’s dollars\)/);
  assert.match(timelineEvents(inputs,results,true).find(e=>e.label==='Home sale').detail,/100,000/);
  for(const [from,to] of [[2026,2027],[2029,2030]]) {
    const filtered=report(inputs,true,from,to);
    assert.doesNotMatch(filtered.csv,/home sale/i);
    assert.equal(filtered.blocks.property.data.length,0);
  }
});

test('A sale with no money kept is distinct from a missing or out-of-range sale',()=>{
  for (const year of [2026,2030]) {
    const inputs={...plan,saleYear:year,netProceeds:0};
    const {blocks,csv}=report(inputs);
    assert.equal(blocks.outlook.sale.amount,0);
    assert.equal(blocks.outlook.sale.year,year);
    assert.match(csv,/\$0 added to your portfolio/);
  }
  for (const saleYear of [null,2025,2031]) {
    const {blocks,csv}=report({...plan,saleYear});
    assert.equal(blocks.outlook.sale,undefined);
    assert.equal(blocks.spending.columns.includes(saleColumn),false);
    assert.doesNotMatch(csv,/home sale/i);
  }
});

test('Forecast proceeds stay distinct from simultaneous rental property sales and inheritance',()=>{
  const inputs=applyForecast({...plan,inheritanceYear:2028,inheritanceAmount:8000,includeInheritance:true,
    propertyDebt:{debts:[],properties:[{name:'Cabin',startYear:null,balance:0,months:0,apr:0,value:40000,
      annualCosts:0,annualRent:0,growth:0,saleYear:2028,saleCostRate:0}]}},
    'custom',{custom:{homeValue:300000,homeAppreciation:.02}});
  const {blocks}=report(inputs);
  const sale=reportSeries(blocks.property).data[2];
  assert.equal(sale.Inflows,40000);
  assert.equal(sale[saleColumn],262120);
  const compare=groupReport([projectChoice({...plan,saleYear:null}),projectChoice(inputs)],false);
  assert.equal(Math.round(compare.years[2].records[1].homeSale),262120);
  assert.equal(compare.bridge.factors.find(f=>f.label===saleColumn).value,262120);
  assert.equal(compare.bridge.factors.reduce((n,f)=>n+f.value,0),compare.bridge.net);
});
