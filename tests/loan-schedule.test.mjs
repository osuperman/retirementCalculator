import test from 'node:test';
import assert from 'node:assert/strict';
import {zero,couple} from './fixtures.mjs';
import {normalizeInputs,simulatePlan} from '../src/finance/engine.js';
import {propertyDebtPlan,propertyDebtError} from '../src/finance/propertyDebt.js';
import {loanTimeline,strategies} from '../src/finance/loanSchedule.js';
import {annualSchedule} from '../src/finance/schedule.js';
import {inputError} from '../src/finance/inputValidation.js';

const base={...zero,balanceCash:200000,planThroughAge:63};
const loan={name:'Car',kind:'Car loan',balance:2400,apr:0,months:24,startYear:null};
const data=(...debts)=>({properties:[],debts});
const months=changes=>loanTimeline(data({...loan,...changes}),2026)[0].months;

test('Rent survives plan storage and a home sale, escalates and ends for both household modes',()=>{
  const p={...base,monthlyRent:1500,rentGrowth:.04,rentStartYear:2027,rentEndYear:2028,saleYear:2027};
  for(const plan of [p,{mode:'couple',couple:couple({planThroughAge:63},{planThroughAge:63},p)}]){
    const restored=normalizeInputs(JSON.parse(JSON.stringify(plan)));
    const rows=simulatePlan(restored).yearlyData;
    assert.deepEqual(rows.map(r=>r.schedule.rentPaid||0),[0,18000,18720,0]);
    assert.equal(rows[1].spending,18000);
  }
  assert.equal(annualSchedule(p,2028,2026,1,3).rentPaid,4680);
  assert.ok(inputError({...p,rentEndYear:2026}));
  assert.equal(annualSchedule({...p,rentGrowth:0},2028,2026,1).rentPaid,18000);
});

test('Payment overrides, extra principal, balloon, pause, interest only and discharge',()=>{
  assert.equal(months({payment:150,extra:50}).length,12);
  assert.equal(months({payment:50}).at(-1).payment,1250);
  assert.equal(months({payoff:3})[2].payment,2200);
  assert.equal(months({defer:1,apr:.12})[0].remaining,2424);
  assert.equal(months({interestOnly:2,changeMonth:2,newRate:.12})[1].payment,24);
  assert.equal(months({incomeShare:.1,income:12000,forgive:3})[2].forgiven,2200);
  assert.equal(months({kind:'Car lease',finalCost:400})[23].payment,500);
  assert.equal(months({kind:'Reverse mortgage',drawMonths:2,draw:250})[23].payment,2900);
  assert.ok(propertyDebtError(data({...loan,payment:20,minimum:25})));
});
test('A shared extra payment is spent once, with the selected priority',()=>{
  const debts=data({...loan,apr:.12,payment:124},{...loan,name:'Card',kind:'Credit card',balance:1200});
  const run=order=>loanTimeline({...debts,budget:100,order},2026).map(r=>r.months[0].payment);
  assert.deepEqual(run(strategies[0]),[224,50]);
  assert.deepEqual(run(strategies[1]),[124,150]);
  assert.deepEqual(run(strategies[2]),[174,100]);
});
test('401(k) payments return to the borrower and a workplace exit can accelerate payoff',()=>{
  const p=propertyDebtPlan(base,data({...loan,kind:'401(k) loan',exitMonth:3}));
  const r=simulatePlan(p).yearlyData[0];
  assert.equal(r.k401,2400);
  assert.equal(r.schedule.additional.payments,2400);
  assert.equal(r.schedule.additional.debtBalance,0);
});
test('Support and lease costs stay in spending without becoming debts or accelerated payments',()=>{
  for(const kind of ['Alimony','Child support','Car lease']){
    const p=propertyDebtPlan(base,{...data({...loan,kind,payment:100}),budget:500,settleMonth:1});
    const rows=simulatePlan(p).yearlyData;
    assert.deepEqual(rows.map(r=>r.spending),[1200,1200,0,0]);
    assert.ok(rows.every(r=>r.schedule.additional.debtBalance===0));
    assert.equal(rows[0].schedule.additional.commitments,1200);
  }
});

test('New loans round trip and plain installment schedules match prior projections',()=>{
  const legacy={...loan,apr:.072};
  delete legacy.kind;
  const plan=propertyDebtPlan(base,data({...legacy,kind:'Car loan'}));
  const restored=normalizeInputs(JSON.parse(JSON.stringify(plan)));
  assert.deepEqual(restored.propertyDebt,plan.propertyDebt);
  const totals=p=>simulatePlan(p).yearlyData.map(r=>[r.spending,r.total]);
  assert.deepEqual(totals(restored),totals(propertyDebtPlan(base,data(legacy))));
});
