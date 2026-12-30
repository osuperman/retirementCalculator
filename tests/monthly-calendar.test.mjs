import test from 'node:test';
import assert from 'node:assert/strict';
import { simulatePlan } from '../src/finance/engine.js';
import { monthlyBudget } from '../src/finance/schedule.js';
import { monthDetail } from '../src/ui/monthlyCalendar.js';
import { costGroup } from '../src/ui/costFields.js';
import { zero, couple } from './fixtures.mjs';

const shared = input => input.couple?.shared ?? input;
const explain = input => simulatePlan(input, {explainCalendar:true});
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,actual+' vs '+expected);
const sum=items=>items.reduce((n,item)=>n+item.amount,0);
function year(input,index=0) {
  const rows=explain(input).yearlyData;
  const row=rows[index];
  assert.ok(row,'Missing projection for year '+index);
  const months=monthlyBudget(row,shared(input),input,true);
  return months.map(month=>{
    const detail=monthDetail(row,rows,input,months,month);
    close(sum(detail.bills),month.expenses);
    close(sum(detail.income),month.income);
    close(month.sources.withheld+month.sources.quarterly,month.tax);
    return {...month,...detail};
  });
}
const bill=(month,label)=>month.bills.find(item=>item.label===label);

test('MC01 · The explanation leaves every projected amount and ordinary monthly row intact',()=>{
  const costs = {
    balanceCash:90000, workingExpenses:18000, baseExpenses:24000,
    expenseMonth:4,expenseYear:2027,expenseAmount:1700,healthcarePre65:1000,
    propertyDebt:{properties:[],debts:[{name:'Car',kind:'Car loan',balance:2400,months:24,apr:0,startYear:null}]},
  };
  const worker = {currentAge:59,retirementAge:60,retirementMonth:7,planThroughAge:62,salaryIncome:54000};
  for (const input of [{...zero,...worker,...costs},{mode:'couple',couple:couple(worker,worker,costs)}]) {
    const baseline=simulatePlan(input);
    const traced=explain(input);
    assert.equal(traced.yearlyData.length,4);
    for (const [index,row] of traced.yearlyData.entries()) {
      const ordinary=monthlyBudget(baseline.yearlyData[index],shared(input),input);
      const detailed=monthlyBudget(row,shared(input),input,true);
      assert.ok(detailed.every(m=>m.sources));
      for (const month of detailed) delete month.sources;
      assert.deepEqual(detailed,ordinary);
      assert.ok(row.schedule.calendar);
      delete row.schedule.calendar;
    }
    assert.deepEqual(traced,baseline);
  }
});

test('MC02 · Cents carry across months and withholding stops at the annual tax estimate',()=>{
  const row={year:2027,age:60,ss:0,pension:0,spending:64000,tax:100,schedule:{monthsAlive:12}};
  const months=monthlyBudget(row,{},undefined,true);
  assert.deepEqual(months.map(m=>m.tax),[25,0,0,25,0,25,0,0,25,0,0,0]);
  close(months[0].need,5358+1/3);
  close(months[1].need,5333+1/3);
  close(months[1].running,10691+2/3);
  assert.deepEqual(months.slice(0,2).map(m=>Math.round(m.need)),[5358,5333]);
  assert.equal(Math.round(months[1].running),10692);
  close(months[11].running,64100);
  const partial=monthlyBudget({...row,tax:360},{withholding:120},undefined,true);
  assert.deepEqual(partial.map(m=>m.tax),[70,10,10,70,10,70,10,10,70,10,10,10]);
  assert.equal(partial[0].sources.quarterly,60);
  for (const withholding of [360,361]) {
    const all=monthlyBudget({...row,tax:360},{withholding},undefined,true);
    assert.ok(all.every(m=>m.tax===30 && m.sources.quarterly===0 && m.sources.withheld===30));
  }
  const surplus=monthlyBudget({...row,spending:1200,tax:0,pension:1800},{});
  assert.equal(surplus[0].need,-50);
  assert.equal(surplus[11].running,-600);
});

test('MC03 · Category start and end ages, level, scale, phase and inflation retain the actual applied amount',()=>{
  const budget={enabled:true,level:'desired',simpleAnnual:0,items:[
    {label:'Groceries',essential:600,desired:1000},
    {label:'Travel',essential:0,desired:500,from:61,to:61},
  ],phases:[{label:'Early years',age:61,percent:80}]};
  const plan={...zero,planThroughAge:62,balanceCash:200000,baseExpenses:18000,lifestyleBudget:budget,inflation:.1};
  const [first]=year(plan);
  assert.equal(first.expenses,1000);
  assert.equal(bill(first,'Travel'),undefined);
  const [next]=year(plan,1);
  assert.equal(bill(next,'Groceries').amount,880);
  assert.equal(bill(next,'Travel').amount,440);
  assert.equal(bill(next,'Travel').source.index,1);
  assert.equal(next.notes[0].source.field,'phases');
  assert.equal(bill(year(plan,2)[0],'Travel'),undefined);
  assert.equal(year({...plan,baseExpenses:9000},1)[0].expenses,660);
  const [essential]=year({...plan,baseExpenses:7200,lifestyleBudget:{...budget,level:'essential'}},1);
  assert.equal(essential.expenses,528);
  assert.equal(bill(essential,'Travel'),undefined);
});

test('MC04 · Mortgage end, rent, home, care, one-time payment, named loans, purchase and income retain dates',()=>{
  const property={name:'Cabin',value:10000,balance:6000,startYear:2026,months:12,apr:0,annualRent:2400,
    annualCosts:1200,growth:0,saleYear:null,saleCostRate:0};
  const car={name:'Car',kind:'Car loan',months:2,apr:0,balance:300,startYear:null};
  const input={...zero,balanceCash:100000,homeFees:1200,homeSchoolTax:2400,mortgageBalance:2000,
    mortgageMonths:2,mortgageApr:0,monthlyRent:500,careCost:3600,careYear:2026,careYears:1,
    expenseAmount:800,expenseYear:2026,expenseMonth:2,propertyDebt:{properties:[property],debts:[car]}};
  const [jan,feb,mar]=year(input);
  assert.deepEqual([jan.expenses,feb.expenses,mar.expenses],[6850,3650,1700]);
  assert.equal(jan.income[0].amount,200);
  assert.equal(jan.income[0].source.name,'Cabin');
  assert.equal(bill(jan,'Cabin · Cash for purchase').amount,4000);
  assert.equal(bill(jan,'Cabin · Mortgage').source.tab,'property');
  assert.equal(bill(jan,'Car · Payment').source.tab,'debts');
  assert.equal(bill(feb,'One-time cost').amount,800);
  assert.equal(bill(mar,'Mortgage'),undefined);
  assert.equal(bill(mar,'Car · Payment'),undefined);
  assert.equal(bill(mar,'HOA or condo fees').amount,100);
  assert.equal(bill(mar,'School taxes').amount,200);
  assert.equal(bill(mar,'Long-term care').amount,300);
  assert.equal(bill(mar,'Rent').amount,500);
  assert.deepEqual(costGroup('expenseAmount').map(([key])=>key),['expenseYear','expenseMonth','expenseAmount']);
  assert.deepEqual(costGroup('withholding').map(([key])=>key),['withholding']);
  assert.equal(costGroup('mortgageBalance').length,4);
});

test('MC05 · Part-year retirement averages both everyday budgets, with exact healthcare and pay dates',()=>{
  const input={...zero,retirementMonth:7,balanceCash:100000,workingExpenses:12000,workingExpensesItems:{Groceries:12000},
    baseExpenses:24000,healthcarePre65:12000,healthcarePost65:6000,medicareStartYear:2026,medicareStartMonth:10,
    salaryIncome:0,salaryConfirmed:true,pensionIncome:12000,pensionStartAge:60};
  const months=year(input);
  assert.deepEqual(months.map(m=>m.expenses),[1500,1500,1500,1500,1500,1500,2500,2500,2500,2000,2000,2000]);
  assert.equal(bill(months[0],'Before retirement · Groceries').amount,500);
  assert.equal(bill(months[0],'Everyday costs in retirement').amount,1000);
  assert.equal(bill(months[6],'Healthcare before Medicare').source.field,'healthcarePre65');
  assert.equal(bill(months[9],'Healthcare with Medicare').source.field,'healthcarePost65');
  assert.match(months[0].incomeNotes.join(' '),/July 2026 .*Salary was entered as \$0/);
  assert.equal(months[6].income[0].amount,1000);
  assert.equal(months[6].income[0].source.field,'pensionIncome');
  const [blank]=year({...input,salaryConfirmed:false});
  assert.match(blank.incomeNotes.join(' '),/Salary is blank/);
  assert.equal(blank.expenses,months[0].expenses);
});

test('MC06 · Spouses retain distinct income and healthcare sources and the survivor budget replaces its share',()=>{
  const input={mode:'couple',couple:couple(
    {name:'Alex',healthcarePre65:1200,deathYear:2026,deathMonth:6,pensionIncome:1200,pensionStartAge:60},
    {name:'Sam',healthcarePre65:2400,pensionIncome:2400,pensionStartAge:60},
    {baseExpenses:24000,survivorBaseExpenses:12000,survivorBaseExpensesItems:{Groceries:12000},balanceCash:100000})};
  const months=year(input);
  assert.equal(bill(months[0],'Everyday costs in retirement').amount,1000);
  assert.equal(bill(months[0],'Surviving spouse · Groceries').amount,500);
  assert.equal(bill(months[5],'Alex · Healthcare before Medicare').source.owner,'primary');
  assert.equal(bill(months[6],'Alex · Healthcare before Medicare'),undefined);
  assert.equal(bill(months[6],'Sam · Healthcare before Medicare').source.owner,'spouse');
  assert.deepEqual(months[0].income.map(i=>[i.source.owner,i.amount]),[['primary',100],['spouse',200]]);
  const duplicate=structuredClone(input);
  duplicate.couple.spouse.name='Alex';
  const [first]=year(duplicate);
  assert.equal(bill(first,'Alex (Spouse) · Healthcare before Medicare').source.owner,'spouse');
  assert.match(first.income[0].source.label,/Alex \(Primary\)/);
});

test('MC07 · A missing amount, confirmed zero and a zero-income month stay separate',()=>{
  const [missing]=year(zero);
  const [confirmed]=year({...zero,retirementSpendingZeroConfirmed:true});
  assert.equal(missing.expenses,0);
  assert.equal(confirmed.expenses,0);
  assert.match(missing.notes[0].text,/blank/);
  assert.match(confirmed.notes[0].text,/confirmed \$0/);
  assert.equal(confirmed.income.length,0);
  assert.match(confirmed.incomeNotes[0],/No later month/);
});

test('MC08 · Only the remaining card obligation counts and annual rounding stays outside named bills',()=>{
  const card={...zero,creditCardDebt:1200,debtAnnualPayment:1200,creditCardApr:0};
  const [paid]=year({...card,balanceCash:1200});
  assert.equal(paid.expenses,0);
  assert.equal(paid.bills.length,0);
  const [unpaid]=year(card);
  assert.equal(unpaid.expenses,100);
  assert.equal(bill(unpaid,'Combined credit card payment due').amount,100);
  const [partial]=year({...card,balanceCash:600});
  assert.equal(partial.expenses,50);
  const [rounded]=year({...zero,balanceCash:50000,baseExpenses:12000,monthlyRent:900.07,healthcarePre65:200.38});
  close(rounded.expenses,1916.75);
  close(bill(rounded,'Rent').amount,900.07);
  close(bill(rounded,'Annual rounding adjustment').amount,-.22/12);
});
