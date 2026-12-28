import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDisplayInputs, simulatePlan } from '../src/finance/engine.js';
import { chartDollars, periodView, portfolioItems, yearFigures, groupActions, largestChange, costDates } from '../src/ui/projectionView.js';
import { indexDestinations, searchDestinations } from '../src/ui/plannerSearch.js';
import { PAGE_TITLES } from '../src/ui/navigation.js';
import { pageLinks } from '../src/ui/pageLinks.js';
import { reportSections, retirementReport } from '../src/ui/retirementReport.js';
import { searchCatalog } from '../src/ui/searchCatalog.js';
import { zero, couple } from './fixtures.mjs';
import { ageLabel, yearLabel, yearInText, yearTick, yearSpan, yearWithAge } from '../src/ui/yearLabels.js';

test('Summary labels keep both ages and exact fractional ticks for a shared axis',()=>{
  assert.equal(yearWithAge(2027,{year:2027,age:52,spouseAge:51}),'2027, ages 52 / 51');
  assert.equal(yearWithAge(2027,{year:2027,age:52}),'2027, age 52');
  const money=chartDollars([{total:500000,Baseline:1e6}],['total','Baseline']);
  assert.equal(money(250000),'$0.25M');
  assert.equal(money(750000),'$0.75M');
  assert.equal(chartDollars([{wages:9000,ss:8000}],[],['wages','ss'])(1250),'$1.25K');
});

test('Summary separates pre-tax 401(k) money from traditional IRAs and groups Roth balances once',()=>{
  const {yearlyData:[row]}=simulatePlan({...zero,balance401k:45000,balanceTradIra:10000,balanceRoth:1200,balanceRoth401k:3400});
  const byLabel=new Map(portfolioItems(row).map(([,label,value])=>[label,value]));
  assert.equal(byLabel.get('Pre-tax 401(k) and similar plans'),45000);
  assert.equal(byLabel.get('Traditional IRAs'),10000);
  assert.equal(byLabel.get('Roth accounts'),4600);
  assert.equal(row.total,59600);
});

test('Portfolio groups match projected totals without counting transfers or subaccounts twice',()=>{
  const person={...zero,balance401k:34000,balanceTradIra:20000,balanceRoth:14000,balanceHsa:7000,planThroughAge:63};
  for(const inputs of [
    {...person,balanceInherited:12500,balanceCash:30000,balanceTaxable:20000},
    {...person,creditCardDebt:25000,debtAnnualPayment:500},
    {mode:'couple',couple:couple(person,person,{balanceCash:50000,balanceTaxable:100000})},
  ]) {
    const {yearlyData}=simulatePlan(inputs);
    assert.ok(yearlyData.length);
    for(const row of yearlyData) {
      const items=portfolioItems(row);
      const keys=items.map(([key])=>key);
      assert.equal(keys.includes('inherited'),inputs.mode!=='couple');
      assert.equal(keys.includes('roth401k'),false);
      assert.equal(keys.includes('seppBalance'),false);
      assert.equal(keys.includes('grossWithdrawal'),false);
      const total=items.reduce((n,[key,,amount])=>n+(key==='debtBalance'?-amount:amount),0);
      assert.ok(Math.abs(total-row.total)<=items.length/2);
      assert.deepEqual(yearFigures(row,yearlyData[0].year,0,false)[1],['Account withdrawals',row.grossWithdrawal,'transfer']);
    }
  }
});

test('Portfolio breakdown is reachable by its current name and legacy search terms',()=>{
  for (const couple of [true,false]) {
    const index=indexDestinations(searchCatalog({couple,sections:[]}));
    const find=query=>searchDestinations(index,query).results;
    const link=pageLinks.plan.find(item=>item.label==='Portfolio breakdown');
    assert.equal(find('portfolio breakdown')[0].anchor,link.anchor);
    assert.ok(find('savings').some(item=>item.anchor===link.anchor));
    assert.ok(find('savings').some(item=>item.page==='savings'));
  }
});

test('Plan years and chart ticks follow the selected calendar and both household ages',()=>{
  const single={...zero,currentAge:51,projectionStartYear:2027};
  assert.equal(yearLabel(2042,single),'2042 · Age 66');
  assert.equal(yearLabel(2051,single),'2051 · Age 75');
  assert.equal(yearInText(2071,single),'2071 (age 95)');
  const inputs={mode:'couple',couple:couple({currentAge:51,planThroughAge:95},{currentAge:49,planThroughAge:93},{projectionStartYear:2027})};
  const results=simulatePlan(inputs);
  for(const source of [inputs,getDisplayInputs(inputs),results,results.yearlyData,results.yearlyData[0]]) {
    assert.equal(yearLabel(2042,source),'2042 · Ages 66 / 64');
    assert.equal(yearTick(2051,source),'2051 · Ages 75/73');
    assert.equal(yearSpan(2027,2071,source),'2027–2071 · Ages 51–95 / 49–93');
    assert.equal(yearSpan(2027,2027,source),'2027 · Ages 51 / 49');
  }
  assert.equal(ageLabel(null,single),'');
  assert.equal(yearLabel(2051,[]),'2051');
  assert.equal(ageLabel(1950,single),'');
});

test('All planner pages expose destinations and every sub-report is reachable from both menu and search',()=>{
  assert.deepEqual(Object.keys({...pageLinks,settings:[],budget:[]}).sort(),Object.keys(PAGE_TITLES).sort());
  for(const mode of [true,false]) for(const all of Object.values(pageLinks)){
    const links=all.filter(link=>link.couple==null || link.couple===mode);
    assert.ok(links.length>1);
    assert.equal(new Set(links.map(l=>l.label)).size,links.length);
  }
  const entries=searchCatalog({sections:[],couple:false});
  assert.deepEqual(pageLinks.reports.map(l=>l.reportSection),Object.keys(reportSections));
  for(const {label,reportSection} of pageLinks.reports)
    assert.ok(entries.some(e=>e.tab==='reports' && e.reportSection===reportSection && e.title===label));
});

test('Year selection stays inside the projection when a period changes or an old range is unavailable',()=>{
  const rows=[2027,2028,2029].map(year=>({year}));
  assert.deepEqual(periodView([],null,2027),{rows:[],index:-1});
  assert.equal(periodView(rows,null,2029).index,2);
  assert.equal(periodView(rows,{from:2028,to:2028},2029).selected,rows[1]);
  for(const range of [{from:2026,to:2028},{from:2029,to:2027},{from:2027,to:2030}])
    assert.deepEqual(periodView(rows,range,2055).rows,rows);
});

test('Summary and year details agree with Annual cash flow in both dollar modes for a working household, a couple and a shortfall',()=>{
  for(const inputs of [{...zero,planThroughAge:66,retirementAge:62,salaryIncome:86000,inflation:.035,baseExpenses:44000},
    {mode:'couple',couple:couple({planThroughAge:68,pensionIncome:15000},{planThroughAge:68},{...zero,balanceCash:300000,inflation:.03,baseExpenses:55000})},
    {...zero,baseExpenses:3000}]) {
    const results=simulatePlan(inputs);
    const saved=structuredClone(results.yearlyData);
    const first=saved[0].year;
    for(const real of [true,false]) {
      const report=retirementReport({inputs,results,real},{from:first,to:saved.at(-1).year,sections:['spending']});
      const data=report.blocks.find(block=>block.key==='spending').data;
      assert.equal(data.length,saved.length);
      results.yearlyData.forEach((row,i)=>assert.deepEqual(
        yearFigures(row,first,getDisplayInputs(inputs).inflation,real).map(([,amount])=>Math.round(amount)||0),
        data[i].slice(1,6)));
    }
    assert.deepEqual(results.yearlyData,saved);
  }
});

test('Dated actions appear in calendar order, then undated and completed tasks',()=>{
  const tasks=[{month:0},{month:4,done:true},{month:7},{month:5},{month:7}];
  const groups=groupActions(tasks,2028,new Date(2028,6,4));
  assert.deepEqual(groups.map(g=>[g.month,g.past,g.done,g.items.length]),[
    [5,true,false,1],[7,false,false,2],[null,false,false,1],[null,false,true,1]]);
  assert.equal(groupActions(tasks,2027,new Date(2028,0,1))[1].past,true);
  assert.equal(groupActions(tasks,2029,new Date(2028,11,1))[0].past,false);
});

test('The largest snapshot change can be a decline and ties favor the first year',()=>{
  const rows=[1,-4,4].map(difference=>({difference}));
  assert.equal(largestChange(rows),rows[1]);
  assert.equal(largestChange([]),null);
  assert.equal(largestChange([{difference:0}]).difference,0);
});

test('Dated costs respect the January home sale, last mortgage month and the original price basis',()=>{
  const plan={mortgageBalance:40000,mortgageMonths:13,saleYear:2030,netProceeds:85000,
    careCost:10000,careYear:2040,careYears:2,moveYear:2029,expenseYear:2033,expenseAmount:4200};
  const events=costDates(plan,2027);
  assert.deepEqual(events.map(e=>e.year),[2028,2029,2030,2033,2040]);
  assert.equal(events[2].amount,85000);
  assert.match(events.at(-1).basis,/today/);
  assert.equal(costDates({...plan,saleYear:2028},2027)[0].field,'saleYear');
  assert.deepEqual(costDates({careYear:2050,expenseYear:2028},2027),[]);
});
