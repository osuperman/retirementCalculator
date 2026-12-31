import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_INPUTS, normalizeInputs, simulatePlan } from '../src/finance/engine.js';
import { propertyDebtPlan } from '../src/finance/propertyDebt.js';
import { layouts, retirementReport, reportCsv, reportSections } from '../src/ui/retirementReport.js';
import { headings, openReportLink, presetName, reportHeading, reportInsight, reportPeriod, reportSelection, reportSeries, selectPreset, toggleSection } from '../src/ui/reportView.js';
import { couple } from './fixtures.mjs';

const years=[2026,2027,2028,2029,2030];

test('report toggles open the latest selection and removal always lands on a visible section',()=>{
  let state=reportSelection(null);
  assert.deepEqual(state.sections,layouts.Overview);
  assert.equal(presetName(state.sections),'Overview');
  assert.equal(state.active,'outlook');
  assert.deepEqual(Object.keys(headings),Object.keys(reportSections));
  const original=structuredClone(state);
  state={...state,...toggleSection(state,'health')};
  assert.equal(state.active,'health');
  assert.equal(presetName(state.sections),'');
  assert.deepEqual(layouts.Overview,original.sections);
  for (const key of ['timeline','health','assumptions','outlook']) {
    state={...state,...toggleSection(state,key)};
    if (state.sections.length) assert.ok(state.sections.includes(state.active));
  }
  assert.equal(state.active,undefined);
  assert.deepEqual(toggleSection(state,'taxes'),{active:'taxes',sections:['taxes']});
});

test('a link from Summary retains valid local choices and opens cash flow at the selected date',()=>{
  const window={from:2027,to:2029,year:2028,section:'spending'};
  const state=reportSelection(['unknown','assets','assets'],window);
  assert.deepEqual(state.sections,['assets','spending']);
  assert.equal(state.active,'spending');
  assert.deepEqual(reportPeriod(state,years),{from:2027,to:2029,year:2028});
  assert.deepEqual(reportPeriod(state,[2028]),{from:2028,to:2028,year:2028});
  assert.equal(reportPeriod({...state,year:2030},years).year,2027);
  assert.deepEqual(reportSelection({malformed:true},{section:'invalid'}).sections,layouts.Overview);
});

test('the annual preset starts with one year and all other presets keep full-plan behavior',()=>{
  for (const name of Object.keys(layouts)) {
    const config=selectPreset(name,2028);
    assert.equal(presetName(config.sections),name);
    assert.equal(config.active,config.sections[0]);
    const {from,to}=reportPeriod(config,years);
    assert.deepEqual([from,to],name==='Annual review'?[2028,2028]:[2026,2030]);
  }
});

test('menu section links preserve the current selection, dates and title across repeated requests',()=>{
  const existing={...reportSelection(['assets']),from:2027,to:2029,year:2028,title:'Custom'};
  const link={keepRange:true,section:'health'};
  const next=openReportLink(existing,link);
  assert.deepEqual(next,{...existing,active:'health',sections:['assets','health']});
  assert.deepEqual(openReportLink(next,link),next);
  const period=openReportLink(next,{from:2026,to:2030,year:2027,section:'spending'});
  assert.equal(period.title,'Custom');
  assert.equal(period.active,'spending');
  assert.deepEqual(period.sections,['assets','health','spending']);
  assert.equal(period.year,2027);
});

test('all plotted amounts come from the corresponding report values for both price bases',()=>{
  const inputs=propertyDebtPlan(normalizeInputs({...DEFAULT_INPUTS,projectionStartYear:2026,baseExpenses:75000,salaryIncome:100000}),{
    properties:[],debts:[{name:'Car',balance:10000,apr:0,months:72,startYear:null}],
  });
  const results=simulatePlan(inputs);
  for (const real of [true,false]) {
    const report=retirementReport({inputs,results,real},{from:2027,to:2030,sections:layouts.Everything});
    const tables=Object.fromEntries(report.blocks.map(block=>[block.key,block]));
    assert.equal(tables.assets.columns.at(-1),'Year-end portfolio value');
    assert.equal(tables.spending.columns.at(-1),'Year-end portfolio value');
    assert.match(reportCsv(report),/Year-end portfolio value/);
    const taxSeries=reportSeries(tables.taxes).series;
    assert.deepEqual(taxSeries.map(({type,field,dashed})=>[type,field,!!dashed]),[
      ['bar','Income tax',false],['bar','Payroll tax',false],['line','Roth conversions',true],
    ]);
    assert.equal(new Set(taxSeries.map(s=>s.color)).size,3);
    assert.deepEqual(tables.outlook.trend,tables.assets.data.map(row=>[row[0],row.at(-1)]));
    assert.deepEqual(tables.outlook.trend,tables.spending.data.map(row=>[row[0],row.at(-1)]));
    for (const key of ['outlook','spending','assets','taxes','property','health']) {
      const block=tables[key], model=reportSeries(block);
      assert.equal(model.data.length,4);
      for (const [i,row] of model.data.entries()) {
        const source=(block.trend || block.data)[i];
        assert.equal(row.Year,source[0]);
        for(const series of model.series) {
          assert.ok(Number.isFinite(row[series.field]));
          assert.equal(row[series.field],source[model.columns.indexOf(series.field)]);
        }
      }
    }
    assert.doesNotMatch(reportCsv(report),/unpaid bill|\bNaN\b|undefined|Infinity/i);
  }
});

test('the summary highlights a peak only when it is distinct and positive',()=>{
  const rows=[{Year:'2031','Account withdrawals':2000},{Year:'2032','Account withdrawals':4000}];
  const describe=list=>reportInsight('spending',list,n=>'$'+n);
  assert.match(describe(rows),/2032.*\$4000/);
  assert.equal(describe([rows[1]]),'');
  assert.equal(describe([rows[0],rows[0]]),'');
  assert.equal(describe([{'Account withdrawals':0},{'Account withdrawals':0}]),'');
});

test('report dates use both projected ages for display and retain year fields in CSV',()=>{
  const inputs=normalizeInputs({mode:'couple',couple:couple({currentAge:60,planThroughAge:68},{currentAge:58,planThroughAge:68})});
  const results=simulatePlan(inputs);
  const report=retirementReport({inputs,results},{from:2027,to:2029,sections:['outlook','spending']});
  const [summary,spending]=report.blocks;
  assert.equal(reportHeading(summary.data.at(-1)[0],results.yearlyData),'Portfolio value at end of 2029 · Ages 63 / 61');
  assert.equal(reportHeading('A number',results),'A number');
  assert.match(reportInsight('spending',[{Year:'2027','Account withdrawals':20},{Year:'2028','Account withdrawals':40}],String,results.yearlyData),/2028 \(ages 62 \/ 60\)/);
  assert.equal(reportSeries(spending).data[0].Year,'2027');
  assert.match(reportCsv(report),/\r\n"2027",\d+/);
  assert.match(reportCsv(report),/"2027",[^\r\n]*,"Ages 61 \/ 59"/);
});
