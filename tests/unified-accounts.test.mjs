import test from 'node:test';
import assert from 'node:assert/strict';
import {zero,couple} from './fixtures.mjs';
import {simulatePlan,simulateCouple,employeeFica,getContributionLimits,getFederalTaxParams,computeIrmaaSurcharge,inheritedRmdRequirement,estimateAcaHealthcareCost} from '../src/finance/engine.js';
import {seppSchedule,initialRothLayers,socialSecurityPaid} from '../src/finance/policy.js';
import {seppAmortizedPayment} from '../src/finance/engine.js';
import {compareRoth} from '../src/finance/rothOptimizer.js';
import {comparePlans} from '../src/ui/planning.js';
import {charitableGift} from '../src/finance/schedule.js';
const near=(a,b,delta=.01)=>assert.ok(Math.abs(a-b)<=delta,a+' vs '+b);
const sim=(o,opts)=>simulatePlan({...zero,...o},opts).yearlyData;

test('published 2025 and 2027 rows override forecast inflation',()=>{
  assert.equal(getFederalTaxParams(2025,.10,'single').standardDeduction,15750);
  assert.equal(getFederalTaxParams(2027,.10,'single').standardDeduction,16600);
  assert.equal(getFederalTaxParams(2027,.10,'mfj').ordinaryBrackets[5][1],793650);
  assert.equal(getContributionLimits(61,2027,0).k401Employee,37250);
  assert.equal(getContributionLimits(40,2027,.15).hsa,9000);
  assert.equal(charitableGift({},75,200000,130000,2027,.1),114000);
  near(employeeFica(200000,2027,0),192300*.062+200000*.0145);
  near(computeIrmaaSurcharge(112000,2027,0,1,'single'),0);
  near(computeIrmaaSurcharge(112001,2027,0,1,'single'),(83.7+15.4)*12);
  const cov={projectionStartYear:2027,acaEligible:true,acaAnnualPremium:15000,acaBenchmarkPremium:15000};
  near(estimateAcaHealthcareCost(15000,15960*4,1,2027,0,cov),15960*4*.1022);
  const ss=socialSecurityPaid({...zero,ssAge:63},63,2027,67,27000,25560,0,{withheldMonths:0});
  near(ss.paid,27000);
});

test('Roth history conservatively ages and basis survives a market decline',()=>{
  const layers=initialRothLayers({...zero,balanceRoth:50000,rothFirstContributionYear:null,rothBasis:80000});
  assert.equal(layers.firstYear,2026);
  assert.equal(layers.contribBasis,80000);
  const p={currentAge:50,retirementAge:50,planThroughAge:51,balanceRoth:50000,rothBasis:80000,expenseYear:2027,expenseAmount:65000};
  near(sim(p,{yearlyReturns:[.5,0]})[1].tax,0);
});

test('older eligible beneficiary and sole spouse tables',()=>{
  for(const payoutRule of ['lifeExpectancy','tenYear'])
    near(inheritedRmdRequirement({year:2026,relationship:'nonSpouse',payoutRule,age:86,balance:102000,deathYear:2025,deceasedBirthYear:1945}),10000);
  const owner={currentAge:75,retirementAge:75,planThroughAge:75,balanceTradIra:246000};
  near(simulateCouple(couple(owner,{})).yearlyData[0].rmdAmount,10000,1);
  near(simulateCouple(couple({...owner,spouseSoleIra:true},{})).yearlyData[0].rmdAmount,246000/28.3,1);
  near(inheritedRmdRequirement({year:2026,relationship:'spouse',spouseUniform:true,payoutRule:'lifeExpectancy',
    age:60,balance:387000,deathYear:2025,deceasedBirthYear:1945}),10000);
});

test('SEPP uses attained age, supported ages below 40 and confirmed rate ceiling',()=>{
  const p={useSepp:true,seppAccountAmount:500000,seppRate:.05,birthDate:'1976-12-31',seppStartDate:'2026-01-01'};
  const get=o=>seppSchedule({...p,...o},2026,{available:500000},seppAmortizedPayment).payment;
  near(get({}),30156.12);
  near(get({seppRate:.20}),0);
  near(get({seppRate:.06,seppRateCeiling:.061}),500000*.06/(1-1.06**-36.2));
  near(get({birthDate:'1996-01-01'}),500000*.05/(1-1.05**-55.3));
});

test('IRA-only conversion uses basis pro rata, in both modes',()=>{
  const p={balanceTradIra:100000,tradIraBasis:50000,conversionMid:40000,ssAge:67,balanceCash:50000};
  const r=sim(p)[0];
  near(r.conversion,40000); near(r.iraBasis,30000); near(r.magi,20000,1);
  const c=simulateCouple(couple(p,{},{balanceCash:50000})).yearlyData[0];
  near(c.conversion,40000); near(c.magi,20000,1);
  assert.ok(compareRoth({...zero,...p}).choices.some(c=>c.converted>0 && c.name.includes('%')));
});

test('optimizer protects annuity basis and handles invalid horizon',()=>{
  const p={...zero,currentAge:55,retirementAge:55,planThroughAge:57,balanceCash:500000,balanceInherited:100000,inheritedPlanType:'nonqualifiedAnnuity',inheritedBasis:100000,inheritedDeathYear:2025,inheritedDeceasedBirthYear:1976};
  near(compareRoth(p,22).choices[0].wealth,600000);
  assert.equal(compareRoth({...zero,retirementAge:98,planThroughAge:95}).choices.length,0);
});

test('Roth study ranks by after-tax purchasing power, including the last year of inflation',()=>{
  const p={...zero,balanceTradIra:100000,tradIraBasis:50000,ssAge:67,inflation:.03};
  const rows=comparePlans(p,{kind:'roth',cap:10000,legacy:0,exitRate:22});
  near(rows[0].end,(100000-50000*.22)/1.03);
  near(rows[0].end,compareRoth(p,22).choices[0].wealth);
  assert.ok(rows[1].end>rows[0].end);
});

test('taxable losses remove basis proportionally, retain separate realized loss and allow total loss',()=>{
  const p={balanceCash:20000,baseExpenses:20000,balanceTaxable:100000,taxableBasisPct:1,planThroughAge:62};
  const rows=sim(p,{yearlyReturns:[-.5,1.5,0]});
  near(rows[1].taxableBasisEnd,60000);near(rows[1].realizedLoss,20000);near(rows[2].realizedGain,4000);
  near(sim({balanceTaxable:1e6},{yearlyReturns:[-1]})[0].taxable,0);
  near(sim({balanceTaxable:100000,taxableOrdinaryYield:.000001,taxableAnnualTaxDrag:.005})[0].taxable,99500);
});

test('IRA additions share one limit and require confirmed direct Roth eligibility',()=>{
  const p={salaryIncome:100000,retirementAge:61,planThroughAge:61,contribRothIra:5000,contribTradIra:5000,contribTaxable:1000};
  near(sim(p)[0].additionalSavings,6000);
  const r=sim({...p,iraRothEligible:true})[0];
  near(r.additionalSavings,9600);near(r.iraBasis,5000);near(r.additionalSavingsRequested,11000);
});

test('owner order cannot force a 10% penalty when older spouse funds the same bills',()=>{
  const young={currentAge:50,retirementAge:50,planThroughAge:50,balanceTradIra:100000};
  const old={...young,currentAge:65,retirementAge:65,planThroughAge:65};
  for(const c of [couple(young,old,{baseExpenses:5000}),couple(old,young,{baseExpenses:5000})])
    near(simulateCouple(c).yearlyData[0].tax,0);
});

test('retirement surplus follows one policy and adds equal cost basis on reinvestment',()=>{
  const p={currentAge:75,retirementAge:75,planThroughAge:75,balanceTradIra:246000};
  const [cash]=sim(p);
  const [invested]=sim({...p,reinvestSurplus:true});
  near(cash.surplusToCash,10000);
  near(invested.surplusToCash,0);
  near(invested.surplusToTaxable,10000);
  near(invested.taxableBasisEnd,10000);
  near(invested.total,cash.total);
});
