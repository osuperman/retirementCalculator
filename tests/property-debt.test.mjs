import test from 'node:test';
import assert from 'node:assert/strict';
import { zero, couple } from './fixtures.mjs';
import { inputError } from '../src/finance/inputValidation.js';
import { annualSchedule, monthlyBudget } from '../src/finance/schedule.js';
import { propertyDebtPlan, propertyDebtYear, propertyDebtError } from '../src/finance/propertyDebt.js';
import { normalizeInputs, runMonteCarlo, simulatePlan } from '../src/finance/engine.js';
import { previewMode } from '../src/ui/householdSetup.js';
import { yearAnswer } from '../src/ui/yearAnswer.js';

const base={...zero,planThroughAge:63,balanceCash:250000};
const joint={mode:'couple',couple:couple({planThroughAge:63},{planThroughAge:63},base)};
const loan={name:'Car',balance:18000,months:18,apr:0,startYear:null};
const condo={name:'Condo',value:250000,growth:.05,annualCosts:5000,annualRent:12000,
  balance:120000,apr:0,months:120,startYear:null,saleYear:2028,saleCostRate:.05};
const mixed={properties:[condo],debts:[loan]};
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-5,actual+' ≠ '+expected);

test('No new assets or debt means identical annual rows and repeatable market tests',()=>{
  for(const inputs of [base,joint]) {
    const source=structuredClone(inputs);
    const plan=propertyDebtPlan(inputs,mixed);
    const cleared=propertyDebtPlan(plan,{properties:[],debts:[]});
    assert.deepEqual(inputs,source);
    assert.deepEqual(cleared,source);
    assert.deepEqual(simulatePlan(cleared),simulatePlan(source));
    assert.deepEqual(runMonteCarlo(cleared,5,{seed:721}),runMonteCarlo(source,5,{seed:721}));
    assert.ok(!('additional' in simulatePlan(inputs).yearlyData[0].schedule));
  }
});
test('Annual projection posts extra principal, cost, rent and sale once, including in married plans',()=>{
  for (const inputs of [base,joint]) {
    const plan=propertyDebtPlan(inputs,mixed);
    const result=simulatePlan(plan);
    assert.ok(result.summary.calculationValid);
    const rows=result.yearlyData;
    assert.deepEqual(rows.map(row=>row.spending),[29000,23000,0,0]);
    assert.deepEqual(rows.map(row=>row.total),[233000,222000,387844,387844]);
    assert.deepEqual(rows.map(row=>row.schedule.additional.net),[148500,179625,0,0]);
    const sale=rows[2].schedule.additional;
    near(sale.sale,250000*1.05**2*.95-96000);
    assert.equal(sale.salePayoff,96000);
    assert.equal(sale.rent,0);
    assert.equal(sale.mortgageBalance,0);
    assert.equal(sale.expenses,0);
    assert.equal(rows[2].schedule.proceeds,0);
    assert.deepEqual(propertyDebtYear(plan,2028),sale);
    const months=monthlyBudget(rows[1],base,plan);
    near(months[5].expenses,2000+5000/12);
    near(months[6].expenses,1000+5000/12);
    near(months.at(-1).running,11000);
  }
});
test('Future purchase takes only the down payment as cash and new loans are paid to the seller',()=>{
  const plan=propertyDebtPlan(base,{properties:[{...condo,startYear:2027,annualRent:0,annualCosts:0,growth:0,saleYear:null}],
    debts:[{...loan,startYear:2028}]});
  const rows=simulatePlan(plan).yearlyData;
  assert.deepEqual(rows.map(row=>row.spending),[0,142000,24000,18000]);
  assert.deepEqual(rows.map(row=>row.total),[250000,108000,84000,66000]);
  const months=monthlyBudget(rows[1],plan);
  near(months[0].expenses,131000);
  near(months[1].expenses,1000);
  assert.equal(rows[1].schedule.additional.purchaseCash,130000);
  assert.equal(rows[2].schedule.additional.inflows,0);
  assert.equal(rows[1].schedule.additional.net,142000);
});
test('Underwater sale produces a bill while primary home proceeds stay independent',()=>{
  const plan=propertyDebtPlan({...base,saleYear:2026,netProceeds:130000},{properties:[
    {...condo,value:100000,saleYear:2026},{...condo,name:'Cabin',balance:0,annualCosts:0,annualRent:0,saleYear:null},
  ],debts:[]});
  const row=simulatePlan(plan).yearlyData[0];
  assert.equal(row.schedule.additional.saleDeficit,25000);
  assert.equal(row.schedule.proceeds,130000);
  assert.equal(row.schedule.additional.equity,262500);
  assert.equal(row.total,355000);
  const months=monthlyBudget(row,plan);
  assert.equal(months[0].expenses,25000);
  assert.equal(months[1].expenses,0);
  assert.equal(months[0].income,0);
});
test('Monthly income spreads rent while property sales and inheritance stay separate cash deposits',()=>{
  for (const inputs of [base,joint]) {
    const source=inputs.mode==='couple'?inputs.couple.shared:inputs;
    const transfer={inheritanceYear:2028,inheritanceAmount:40000,includeInheritance:true};
    const plan=propertyDebtPlan(inputs,mixed);
    Object.assign(inputs.mode==='couple'?plan.couple.shared:plan,transfer);
    const rows=simulatePlan(plan).yearlyData;
    for (const row of rows) {
      const months=monthlyBudget(row,source,plan);
      const rent=row.year<2028?1000:0;
      for (const month of months) near(month.income,rent);
      near(months.at(-1).running,row.spending-12*rent);
    }
    assert.equal(rows[2].inheritanceReceived,40000);
    assert.equal(rows[2].total,427844);
  }
});
test('Year breakdown explains rent, sale deposits and bills without counting cash twice',()=>{
  const rows=simulatePlan(propertyDebtPlan(base,mixed)).yearlyData;
  const money=n=>'$'+Math.round(n);
  const answer=row=>yearAnswer(row,{money,closingMoney:money});
  const first=answer(rows[0]);
  assert.ok(first.notes.some(note=>note.includes('$12000 in after-tax rent')));
  assert.ok(first.notes.some(note=>note.includes('$29000 for additional properties')));
  assert.equal(first.flow.income.length,0);
  assert.equal(first.flow.withdrawals[0].amount,29000);
  assert.equal(answer(rows[2]).text,'Your plan shows no bills or taxes this year.');
  assert.ok(answer(rows[2]).notes.some(note=>note.includes('$165844 from other property sales')));
});
test('Interest and principal agree with amortization and stop at the final payment',()=>{
  const debt={...loan,balance:18000,apr:.12,months:20};
  const plan=propertyDebtPlan(base,{properties:[],debts:[debt]});
  const first=propertyDebtYear(plan,2026),second=propertyDebtYear(plan,2027);
  const monthly=18000*.01/(1-1.01**-20);
  let balance=18000, interest=0;
  for(let month=1;month<=12;month++){
    interest+=balance*.01;
    balance=balance*1.01-monthly;
  }
  near(first.interest,interest);
  near(first.debtBalance,balance);
  near(first.principal,18000-balance);
  near(second.payments,8*monthly);
  near(first.principal+second.principal,18000);
  near(second.debtBalance,0);
  near(propertyDebtYear(plan,2028).payments,0);
});
test('Costs and rents use the actual price path and partial years prorate loan service',()=>{
  const plan=propertyDebtPlan(base,mixed);
  const add=annualSchedule(plan,2027,2026,1.2,3).additional;
  near(add.annualCosts,1500);
  near(add.rent,3600);
  near(add.payments,6000);
  near(add.debtBalance,3000);
  near(add.mortgageBalance,105000);
});
test('Working years include housing expenses and additional debt in wage assignments',()=>{
  const plan=propertyDebtPlan({...base,retirementAge:62,salaryIncome:100000},mixed);
  const rows=simulatePlan(plan).yearlyData;
  assert.equal(rows[0].phase,'accumulation');
  assert.equal(rows[0].spending,29000);
  assert.equal(rows[0].wageContribution,29000);
  assert.equal(rows[1].wageContribution,23000);
});
test('Loan bills affect market test funding but unsold equity is never spent',()=>{
  const plan=propertyDebtPlan({...base,balanceCash:500},{properties:[{...condo,saleYear:null,annualRent:0}],debts:[loan]});
  assert.ok(propertyDebtYear(plan,2026).net>0);
  assert.ok(simulatePlan(plan).summary.depleted);
  assert.equal(runMonteCarlo(plan,5,{seed:721}).successRate,0);
});
test('Import and plan-mode transfer validate ownership, dates, names and amounts',()=>{
  for (const bad of [{name:''},{value:NaN},{apr:1.2},{months:0},{months:12.5},{growth:-1.1},{annualCosts:-1},
    {startYear:2027,saleYear:2027},{startYear:2026,balance:300000},{saleCostRate:1.1}]) {
    assert.ok(propertyDebtError({properties:[{...condo,...bad}],debts:[]}));
  }
  assert.ok(propertyDebtError({properties:[],debts:[loan,loan]}));
  assert.ok(inputError({couple:{primary:{propertyDebt:mixed}}}));
  const plan=propertyDebtPlan(normalizeInputs(base),mixed);
  const loaded=normalizeInputs(JSON.parse(JSON.stringify(plan)));
  assert.deepEqual(simulatePlan(loaded),simulatePlan(plan));
  const transfer=previewMode(loaded,'couple').next;
  assert.equal(inputError(transfer),null);
  assert.deepEqual(transfer.couple.shared.propertyDebt,mixed);
  assert.notEqual(transfer.couple.shared.propertyDebt,loaded.propertyDebt);
});
