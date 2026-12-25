import test from 'node:test';
import assert from 'node:assert/strict';
import { zero, couple } from './fixtures.mjs';
import { simulatePlan, normalizeInputs, getDisplayInputs } from '../src/finance/engine.js';
import { afterTaxWealth } from '../src/finance/accountRules.js';
import { estateDefaults, estateReport } from '../src/finance/estate.js';
import { newInheritance, inheritanceScenario, expectsInheritance } from '../src/finance/inheritances.js';
import { loanTimeline, loanYearDetail } from '../src/finance/loanSchedule.js';
import { monthlyBudget } from '../src/finance/schedule.js';
import { planCoverage } from '../src/ui/planCoverage.js';
import { retirementReport } from '../src/ui/retirementReport.js';
import { inheritancesFor, comparisonInheritances } from '../src/ui/inheritance.js';
import { reportSeries } from '../src/ui/reportView.js';
import { portfolioItems } from '../src/ui/projectionView.js';
import { captureSnapshot } from '../src/ui/trackingModel.js';

const inherited = { ...newInheritance('retirement'), date:'2025-06-01', death:'2025-01-01',
  birth:'1970-01-01', amount:100000 };
const loan = { name:'Loan', balance:1200, months:12, apr:0, startYear:null };
const total = (rows, value) => rows.reduce((sum,row)=>sum+value(row),0);

// Exercise the same household obligations with one salary, before and after saving.
function plans(household, person = {}) {
  const primary = {...zero, planThroughAge:62, ...person};
  const spouse = {planThroughAge:62, retirementAge:primary.retirementAge, salaryConfirmed:true};
  return [{...primary,...household}, {mode:'couple',couple:couple(primary,spouse,household)}]
    .map(plan=>normalizeInputs(JSON.parse(JSON.stringify(plan))));
}

test('lifetime income tax includes the salary baseline once and matches reports',()=>{
  for (const plan of plans({balanceCash:200000,cashReturn:.02},{retirementAge:62,salaryIncome:100000})) {
    const results=simulatePlan(plan);
    const rows=results.yearlyData;
    assert.ok(results.summary.calculationValid);
    const full=total(rows,r=>r.fullYearTax ?? r.tax);
    assert.ok(full>total(rows,r=>r.tax)+10000);
    assert.equal(results.summary.totalTaxesPaid,Math.round(full));
    const report=retirementReport({inputs:plan,results,real:false},{from:2026,to:2028,sections:['outlook']});
    assert.equal(report.blocks[0].data[2][1],Math.round(full+total(rows,r=>r.ficaTax)));
  }
});

test('inherited annuity cost is recovered once and never shelters a separate IRA',()=>{
  const annuity={...inherited,account:'annuity',basis:75000,annual:20000};
  const ira={...inherited,amount:50000,status:'beforeRbd'};
  for (const plan of plans({inheritances:[annuity,ira],estatePlan:{...estateDefaults(),exitRate:20}})) {
    const results=simulatePlan(plan);
    const rows=results.yearlyData;
    assert.deepEqual(rows.map(r=>r.magi),[20000,5000,0]);
    assert.deepEqual(rows.map(r=>r.inheritedBasisEnd),[75000,60000,40000]);
    assert.deepEqual(rows.map(r=>r.total-afterTaxWealth(r,20,0,2026)),[11000,10000,10000]);
    assert.deepEqual(estateReport(plan,results).rows.map(r=>r.deferredTax),[11000,10000,10000]);
    assert.equal(planCoverage(plan).find(row=>row.id==='savings').status,'Entered');
  }
});

test('a funded workplace loan credits the correct account even with fractional interest and tax',()=>{
  const debt={...loan,kind:'401(k) loan',apr:.05};
  const expected=12*1200*(.05/12)/(1-(1+.05/12)**-12);
  for (const plan of plans({propertyDebt:{properties:[],debts:[debt]},balanceCash:160000,cashReturn:.02},
    {retirementAge:61,salaryIncome:100000})) {
    const first=simulatePlan(plan).yearlyData[0];
    assert.equal(first.unmetCashFlow,0);
    assert.equal(first.k401,Math.round(expected));
    assert.ok(Math.abs(first.schedule.additional.interest-(expected-1200))<1e-6);
  }
  const unfunded=simulatePlan({...zero,propertyDebt:{properties:[],debts:[debt]}}).yearlyData[0];
  assert.ok(unfunded.unmetCashFlow>1200);
  assert.equal(unfunded.k401,0);
});

test('principal includes new draws and excludes fees, interest and forgiven debt',()=>{
  const detail=changes=>loanYearDetail(loanTimeline({debts:[{...loan,...changes}]},2026)[0],0);
  const drawn=detail({kind:'Reverse mortgage',draw:100,drawMonths:12,apr:.06});
  assert.equal(drawn.principal,2400);
  assert.ok(Math.abs(drawn.payment-drawn.interest-drawn.principal)<1e-6);
  assert.equal(detail({kind:'Credit card',fees:20}).principal,1200);
  assert.ok(Math.abs(detail({kind:'Student loan',forgive:3,payment:150,apr:.12}).principal-277.38)<1e-6);
  const revolving={kind:'Home equity line of credit',payment:2000,draw:100,drawMonths:5};
  assert.deepEqual(detail(revolving).monthly,[1300,100,100,100,100]);
  assert.equal(detail({...revolving,payoff:2}).principal,1400);
});

test('rent, monthly obligations and a one-time sale reconcile across a full projection',()=>{
  const house={...loan,value:24000,annualCosts:2400,annualRent:3600,growth:0,saleCostRate:.05,saleYear:2027};
  const propertyDebt={properties:[house],debts:[{...loan,kind:'Car lease',payment:100,finalCost:300}]};
  for (const plan of plans({balanceCash:100000,propertyDebt,monthlyRent:1000,rentStartYear:2027,rentGrowth:.05})) {
    const rows=simulatePlan(plan).yearlyData;
    assert.deepEqual(rows.map(r=>r.spending),[5100,12000,12600]);
    assert.deepEqual(rows.map(r=>r.total),[98500,109300,96700]);
    for(const row of rows) {
      const months=monthlyBudget(row,plan.mode==='couple'?plan.couple.shared:plan,plan);
      assert.equal(total(months,m=>m.expenses),row.spending);
      assert.equal(total(months,m=>m.income),row.schedule.additional.rent);
    }
  }
});

test('a matching dated inheritance replaces old January cash and stays removed on reload',()=>{
  const entry={...newInheritance('cash'),name:'Estate',amount:180000,share:50,date:'2027-09-15'};
  for (const plan of plans({inheritanceAmount:90000,inheritanceYear:2027,inheritances:[entry],inflation:.025})) {
    const results=simulatePlan(plan);
    const [event]=inheritancesFor(plan,results,true);
    assert.equal(event.amount,90000/1.025);
    assert.equal(results.yearlyData[1].total,90000);
    assert.match(event.detail,/2027-09-15 · Estate/);
    assert.equal(results.yearlyData[1].schedule.bequests.cash,0);
    const shared=plan.mode==='couple'?plan.couple.shared:plan;
    assert.deepEqual(shared.inheritances,[entry]);
    assert.equal(shared.inheritanceAmount,0);
    shared.inheritances=[];
    assert.equal(simulatePlan(normalizeInputs(plan)).summary.portfolioAtEnd,0);
  }
});

test('two separately entered gifts are never merged and shared dates stay together',()=>{
  const cash={...newInheritance('cash'),amount:90000,date:'2027-09-15'};
  for (const plan of plans({inheritances:[cash,{...cash,name:'Second gift'}]})) {
    const results=simulatePlan(plan);
    assert.equal(results.summary.portfolioAtEnd,180000);
    assert.equal(inheritancesFor(plan,results).length,1);
  }
});

test('a September inheritance cannot cover January bills and an excluded entry never revives the old deposit',()=>{
  const entry={...newInheritance('cash'),amount:90000,date:'2026-09-15',name:'Estate'};
  const old={inheritanceYear:2026,inheritanceAmount:90000,includeInheritance:true};
  for (const plan of plans({baseExpenses:1000,inheritances:[entry]})) {
    const shared=plan.mode==='couple'?plan.couple.shared:plan;
    Object.assign(shared,old); // exercise direct simulations of older files, before normalization
    const rows=simulatePlan(plan).yearlyData;
    assert.deepEqual(rows.map(r=>[r.fromCash,r.unmetCashFlow,r.total]),
      [[0,1000,90000],[1000,0,89000],[1000,0,88000]]);
    const delayed={...shared,...inheritanceScenario(shared,1)};
    assert.deepEqual(delayed.inheritances.map(e=>e.date),['2027-09-15']);
    assert.equal(delayed.inheritanceAmount,0);
    shared.inheritances=[{...entry,included:false}];
    assert.equal(expectsInheritance(shared),false);
    assert.equal(simulatePlan(plan).summary.portfolioAtEnd,0);
  }
});

test('a distinct older inheritance remains editable and is counted once on January 1',()=>{
  const dated={...newInheritance('cash'),amount:5000,date:'2027-10-14',destination:'taxable'};
  for(const plan of plans({inheritanceYear:2027,inheritanceAmount:12000,inheritances:[dated],cashReturn:.05})) {
    const shared=plan.mode==='couple'?plan.couple.shared:plan;
    assert.deepEqual(shared.inheritances.map(e=>e.date),['2027-10-14','2027-01-01']);
    const receipt=simulatePlan(plan).yearlyData[1];
    assert.equal(receipt.inheritanceReceived,17000);
    assert.equal(receipt.taxable,5000);
    assert.equal(receipt.cash,12600);
  }
});

test('annual graphs and snapshots follow actual deposits, the selected years and the dollar basis',()=>{
  const cash={...newInheritance('cash'),amount:12100,date:'2028-06-24'};
  for (const inputs of plans({inheritances:[cash],inflation:.10,saleYear:2028,netProceeds:24200})) {
    const results=simulatePlan(inputs);
    const model={inputs,results,real:true};
    const sections=['outlook','assets','spending'];
    for (const to of [2027,2028]) {
      const report=retirementReport(model,{from:2026,to,sections});
      for(const block of report.blocks) {
        const series=reportSeries(block);
        assert.deepEqual(series.deposits.map(d=>Math.round(d.amount)),to===2027?[]:[10000]);
        assert.equal(series.sale && Math.round(series.sale.amount),to===2027?undefined:20000);
      }
    }
    const [recorded]=captureSnapshot(inputs,results,'Before changes').deposits;
    assert.equal(recorded.amount,12100);
    const original={plan:'Original',inputs,results};
    const same={...original,plan:'Same'};
    assert.deepEqual(comparisonInheritances([original,same]).map(d=>d.plan),[null]);
    const changed=structuredClone(inputs);
    (changed.mode==='couple'?changed.couple.shared:changed).inheritances=[];
    const other={plan:'Excluded',inputs:changed,results:simulatePlan(changed)};
    assert.deepEqual(comparisonInheritances([original,other]).map(d=>d.plan),['Original']);
  }
});

test('a scheduled inherited IRA payment is shown as required and taxed once in the final year',()=>{
  const ira={...inherited,date:'2026-07-25',death:'2026-02-20',status:'beforeRbd',amount:30000};
  const person={...zero,planThroughAge:71};
  for (const plan of [{...person,inheritances:[ira]}, {mode:'couple',couple:couple(person,person,{inheritances:[ira]})}]) {
    const {yearlyData:rows}=simulatePlan(plan);
    assert.equal(rows[9].inherited,30000);
    assert.equal(portfolioItems(rows[9]).find(([key])=>key==='inherited')[2],30000);
    assert.equal(rows[10].year,2036);
    assert.equal(rows[10].inheritedRmdAmount,30000);
    assert.equal(rows[10].inherited,0);
    assert.equal(total(rows,r=>r.magi),30000);
    assert.equal(total(rows,r=>r.inheritanceReceived),30000);
    assert.equal(rows.at(-1).total,Math.round(30000-rows[10].tax));
  }
});

test('both workplace Roth balances appear once in the household total',()=>{
  const inputs={mode:'couple',couple:couple({balanceRoth401k:24000},{balanceRoth401k:31000})};
  assert.equal(getDisplayInputs(inputs).balanceRoth401k,55000);
  const result=simulatePlan(inputs);
  assert.equal(result.summary.currentTotal,55000);
  assert.equal(result.yearlyData[0].roth,55000);
});
