import test from 'node:test';
import assert from 'node:assert/strict';
import {singleLifeDivisor,inheritedRmdRequirement,seppAmortizedPayment,simulatePlan} from '../src/finance/engine.js';
import {jointDivisor} from '../src/finance/jointLife.js';
import {solveTaxClosure} from '../src/finance/numerics.js';
import {solveCoverage} from '../src/finance/coverageSolve.js';
import {zero} from './fixtures.mjs';

// Independent row checksums from IRS Publication 590-B (2025), Appendix B.
// Source edition and extraction procedure in docs/audit/household.md.
test('M01 Adult single life and joint life factors match IRS table control totals',()=>{
  const expected=[357893,368780,379573,390195,400699,410927,420969,430830,440486,449835,459226,468009,476720,485285,493273,501103,508637,515984,523135,529860,536084,542234,548138,553678,558784,563934,568753,573177,577462,581602,585444,588995,592534,595773,599194,602505,605488,608405,611299,614066,616697,618777,621095,623358,624631,625775,625988,625279,624365];
  let single=0;
  for(let age=18;age<=120;age++) single+=(age+1)*Math.round(10*singleLifeDivisor(age));
  assert.equal(single,1149104);
  let entries=0;
  for(let owner=72;owner<=120;owner++){
    let row=0;
    for(let spouse=20;spouse<owner-10;spouse++){
      row+=(spouse-19)*Math.round(10*jointDivisor(owner,spouse));
      entries++;
    }
    assert.equal(row,expected[owner-72],'owner age '+owner);
  }
  assert.equal(entries,3234);
  assert.equal(jointDivisor(75,64),25.3);
});

test('M02 Inherited IRA divisor at age 10 matches Table I',
  ()=>{
  const amount=inheritedRmdRequirement({year:2026,age:10,balance:749000,payoutRule:'tenYear',
    relationship:'nonSpouse',deathYear:2025,deceasedBirthYear:1940,ownerRmdStatus:'onOrAfterRbd'});
  assert.deepEqual([singleLifeDivisor(10),Math.round(amount)],[74.9,10000]);
});

test('M02 Table I for young beneficiaries through the old age-18 boundary',()=>{
  assert.deepEqual(Array.from({length:19},(_,age)=>singleLifeDivisor(age)),
    [84.6,83.7,82.8,81.8,80.8,79.8,78.8,77.9,76.9,75.9,74.9,73.9,72.9,71.9,70.9,69.9,69,68,67]);
  assert.equal(singleLifeDivisor(120),1);
});

test('M03 IRS fixed amortization example and isolated account cash ledger',()=>{
  assert.equal(Math.round(seppAmortizedPayment(400000,.04,50)),21102);
  assert.equal(seppAmortizedPayment(362000,0,50),10000);
  const p={...zero,currentAge:50,retirementAge:50,planThroughAge:51,useSepp:true,
    birthDate:'1976-01-01',seppStartDate:'2026-01-01',balanceTradIra:362000,seppAccountAmount:362000,
    seppRate:0,baseExpenses:9000,moveYear:2026,destinationRate:0};
  const result=simulatePlan(p);
  assert.ok(result.summary.calculationValid);
  assert.deepEqual(result.yearlyData.map(r=>[r.fromIra,r.tradIra,r.cash,r.tax,r.total]),
    [[10000,352000,1000,0,353000],[10000,342000,2000,0,344000]]);
});

test('M04 Tax gross-up solves an independent flat-rate equation and rejects nonfinite trials',()=>{
  for(const rate of [0,.1,.22,.4,.8]){
    const expected=13000*rate/(1-rate);
    const r=solveTaxClosure(t=>({tax:rate*(13000+t),withdrawal:13000+t}));
    assert.equal(r.converged,true);
    assert.ok(Math.abs(r.withdrawal-13000-expected)<.0001);
  }
  assert.equal(solveTaxClosure(()=>({tax:NaN})).converged,false);
});

test('M05 Coverage pricing distinguishes one solution, two solutions and no fixed point',()=>{
  const calc=credit=>solveCoverage({
    evaluate:(amount,extra)=>({amount,extra,solve:{converged:true}}),
    surcharge:()=>1000,credit,ceiling:4000});
  const one=calc(()=>1200);
  assert.deepEqual([one.acaSubsidy,one.irmaaSurcharge,one.multiple],[1200,1000,false]);
  const two=calc(r=>r.amount>=2000?4000:0);
  assert.deepEqual([two.acaSubsidy,two.multiple],[4000,true]);
  const none=calc(r=>r.amount>0?0:4000);
  assert.deepEqual([none.acaSubsidy,none.acaConverged],[0,false]);
});
