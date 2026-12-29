import test from 'node:test';
import assert from 'node:assert/strict';
import { couple, zero } from './fixtures.mjs';
import { simulatePlan } from '../src/finance/engine.js';
import { reserveOutlook, reserveStatus, reviewFunding } from '../src/ui/rothFunding.js';
import { yearLabel } from '../src/ui/yearLabels.js';

const base = {
  ...zero, balanceCash:40000, balanceTradIra:100000, baseExpenses:8000,
  cashStrategy:'preserveReserve', cashReserveFloor:20000, filingStatus:'single',
};
const schedule = plan => ({...plan,rothSchedule:{amounts:{60:40000}}});
const review = plan => reviewFunding(plan, schedule(plan), false)[0];
const near = (actual, expected) => assert.ok(Math.abs(actual-expected)<0.01, actual+' != '+expected);

test('the review separates the Roth transfer from added withdrawals and protected cash',()=>{
  const current = structuredClone(base);
  const row = review(current);
  assert.deepEqual(current,base);
  assert.equal(row.soleSource,'cash');
  assert.equal(row.next.transfers[0].source,'Traditional IRA');
  assert.equal(row.next.transfers[0].amount,40000);
  assert.equal(row.next.cashBefore,40000);
  near(row.next.cashTaken,row.before.cashTaken+row.tax+row.medical);
  near(row.next.margin,row.next.cashBefore-row.next.cashTaken-20000);
  assert.ok(row.next.margin>0);
  assert.equal(row.next.reserveUsed,0);
  assert.equal(review({...base,cashStrategy:'cashFirst'}).next.reserve,0);
});

test('a loss of Marketplace assistance affects the withdrawal only through healthcare costs',()=>{
  const current = {
    ...base,balanceCash:100000,baseExpenses:50000,pensionIncome:40000,pensionStartAge:60,
    householdSize:1,healthcarePre65:15000,acaEligible:true,useAcaSubsidyEstimate:true,
    acaAnnualPremium:12000,acaBenchmarkPremium:12000,
  };
  const preview = {...current,rothSchedule:{amounts:{60:10000}}};
  const [row] = reviewFunding(current,preview,false);
  const assistance = plan=>simulatePlan(plan).yearlyData[0].acaSubsidy;
  assert.equal(row.soleSource,'cash');
  assert.ok(row.tax>0 && row.medical>0);
  near(row.medical,assistance(current)-assistance(preview));
  near(row.next.cashTaken-row.before.cashTaken,row.tax+row.medical);
});

test('extra withdrawals can span accounts or come from a smaller deposit',()=>{
  const brokerage = review({...base,cashStrategy:'cashLast',balanceTaxable:40000});
  assert.equal(brokerage.soleSource,'taxable');
  const split = review({...base,balanceCash:28500,balanceTaxable:40000});
  assert.equal(split.soleSource,null);
  assert.equal(split.fromAccounts,true);
  assert.deepEqual(split.movements.map(a=>a.key),['cash','taxable']);
  near(split.next.cashLeft,20000);
  near(split.movements.reduce((sum,a)=>sum+a.delta,0),split.tax);
  const pension = {...base,pensionIncome:45000,pensionStartAge:60};
  const surplus = review(pension);
  assert.equal(surplus.soleSource,'surplus');
  assert.equal(surplus.movements.length,0);
  near(-surplus.surplus,surplus.tax);
  near(surplus.next.cashLeft,surplus.next.cashBefore+surplus.next.surplus);
  const reinvest = review({...pension,reinvestSurplus:true});
  near(reinvest.next.cashLeft,reinvest.next.cashBefore);
  assert.equal(reinvest.next.surplusDestination,'brokerage');
});

test('uncovered costs, reserve draws and missing spending are distinguished',()=>{
  const limited = {...base,balanceTradIra:40000,baseExpenses:90000};
  const short = review(limited);
  assert.equal(short.soleSource,null);
  assert.equal(short.fromAccounts,false);
  assert.ok(short.next.shortfall>0);
  assert.equal(short.next.reserveUsed,0);
  const reserve = review({...limited,allowReserveAsLastResort:true});
  assert.ok(reserve.next.margin<0);
  assert.ok(reserve.next.reserveUsed>0);
  assert.equal(reserveStatus(reserve.next),'below');
  assert.ok(reserve.next.shortfall<short.next.shortfall);
  const noBudget = review({...base,baseExpenses:0});
  assert.equal(noBudget.next.missingBudget,true);
  assert.equal(noBudget.soleSource,null);
  assert.equal(reserveOutlook([noBudget]),null);
});

test('the first protected year has cash left and extra brokerage sales can replace cash as well as fund tax',()=>{
  const current={...base,balanceCash:240000,balanceTaxable:180000,balanceInherited:300000,balance401k:900000,
    balanceTradIra:0,baseExpenses:60000,cashReserveFloor:50000,cashReturn:.03,inflation:.03,
    currentAge:55,retirementAge:55,planThroughAge:63,projectionStartYear:2027,
    inheritedContractLabel:'Example School',inheritedPlanType:'403bTsa',inheritedDeathYear:2026};
  const amounts=Object.fromEntries(Array.from({length:9},(_,i)=>[i+55,70000]));
  const proposal={...current,rothSchedule:{amounts}};
  for (const real of [false,true]) {
    const rows=reviewFunding(current,proposal,real);
    const {first,extra,nearby}=reserveOutlook(rows);
    assert.equal(first.year,2029);
    assert.equal(extra,first);
    assert.deepEqual(nearby.map(r=>r.year),[2027,2028,2029,2030]);
    assert.equal(Math.round(first.next.cashLeft),real?50000:53045);
    assert.equal(reserveStatus(first.next),'at');
    assert.equal(first.next.reserveUsed,0);
    const cash=first.movements.find(a=>a.key==='cash');
    const sale=first.movements.find(a=>a.key==='taxable');
    assert.ok(cash.delta<0 && sale.delta>first.tax);
    assert.equal(first.fromAccounts,true);
    near(sale.delta+cash.delta,first.tax);
    const inherited=rows.find(r=>r.movements.some(a=>a.key==='inherited' && a.delta>0));
    assert.ok(inherited.next.order.includes('Inherited 403(b) · Example School'));
    assert.equal(inherited.movements.find(a=>a.key==='inherited').label,'Inherited 403(b) · Example School');
  }
});

test('no reserve, never reached, later tax and cash recovery each have distinct explanations',()=>{
  const above=review(base);
  const at=review({...base,balanceCash:28500,balanceTaxable:40000});
  assert.equal(reserveOutlook([review({...base,cashStrategy:'cashFirst'})]),null);
  assert.equal(reserveOutlook([above]).last,above);
  assert.equal(reserveOutlook([{...at,tax:0}]).extra,undefined);
  const later={...at,year:2028};
  assert.equal(reserveOutlook([{...at,tax:0},{...above,year:2027},later]).extra,later);
  assert.equal(reserveOutlook([{...at,reliable:false}]),null);
});

test('couple review shows both ages, owners and transfers split between employer plan and IRA',()=>{
  const current = {mode:'couple',couple:couple(
    {name:'Pat',balance401k:5000,balanceTradIra:50000},
    {name:'Alex',balanceTradIra:55000,currentAge:62,retirementAge:62,planThroughAge:62},
    {baseExpenses:5000,balanceCash:35000})};
  const proposal = structuredClone(current);
  proposal.couple.primary.rothSchedule={amounts:{60:50000}};
  proposal.couple.spouse.rothSchedule={amounts:{62:40000}};
  const [{next}] = reviewFunding(current, proposal, true);
  assert.equal(yearLabel(next.year,next),'2026 · Ages 60 / 62');
  assert.deepEqual(next.transfers.map(x=>[x.owner,x.amount]),[['Pat',5000],['Pat',45000],['Alex',40000]]);
  assert.equal(next.transfers[1].source,'Traditional IRA');
  assert.equal(next.conversion,90000);
});

test('review aligns annual flows with the projection calendar and selected dollar basis',()=>{
  const current = {...base,currentAge:59,inflation:.05,planThroughAge:62};
  const proposal = schedule(current);
  const future = reviewFunding(current,proposal,false);
  const real = reviewFunding(current,proposal,true);
  const rows = simulatePlan(proposal).yearlyData.slice(1);
  assert.deepEqual(real.map(r=>r.year),[2027,2028,2029]);
  for (const [i,{next}] of future.entries()) {
    assert.equal(next.tax,rows[i].tax);
    assert.equal(next.conversion,rows[i].conversion);
    for (const key of ['conversion','tax','cashBefore','cashTaken','cashLeft','reserve','withdrawn']) {
      near(real[i].next[key], next[key] / 1.05**(i+1));
    }
  }
  const reversal = reviewFunding(proposal,current,false)[0];
  assert.equal(reversal.soleSource,null);
  assert.ok(reversal.tax<0);
  assert.equal(reversal.next.transfers.length,0);
});
