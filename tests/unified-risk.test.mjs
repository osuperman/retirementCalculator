import test from 'node:test';
import assert from 'node:assert/strict';
import { zero, couple } from './fixtures.mjs';
import { DEFAULT_INPUTS, simulatePlan, spendingSearch, runMonteCarlo, computeShortfallInfo } from '../src/finance/engine.js';
import { fundingBounds, scaledBudget } from '../src/finance/fundingStatus.js';
import { marketGenerator, historicalInflation } from '../src/finance/risk.js';
import { solveTaxClosure } from '../src/finance/numerics.js';
import { comparePlans } from '../src/ui/planning.js';

const aca = {...zero,planThroughAge:90,preReturn:.05,postReturn:.05,cashReturn:.03,inflation:.03,
  householdSize:1,balanceTradIra:900000,balanceCash:80000,balanceTaxable:150000,healthcarePre65:16000,
  healthcarePost65:7000,ssIncome:26000,ssAge:67,acaEligible:true,acaAnnualPremium:15000,
  acaBenchmarkPremium:15000,useAcaSubsidyEstimate:true};

test('ACA scan crosses unresolved ranges and reports a lower bound independent of typed budget',()=>{
  for (const baseExpenses of [35000,80000]) {
    const answer=spendingSearch({...aca,baseExpenses},55000);
    assert.equal(answer.status,'bounded');
    assert.equal(answer.amount,47000);
    assert.equal(answer.zeroFailed,false);
    assert.ok(answer.unresolved>0);
  }
});
test('the credit-bearing side of the 400% cliff is checked and verified',()=>{
  const [r]=simulatePlan({...zero,currentAge:62,retirementAge:62,planThroughAge:62,balanceTradIra:3e6,
    healthcarePre65:18000,baseExpenses:42000,useAcaSubsidyEstimate:true,acaEligible:true,
    acaAnnualPremium:15900,acaBenchmarkPremium:15900,householdSize:1}).yearlyData;
  assert.ok(r.multipleCredits && r.calculationValid);
  assert.ok(r.magi<=62600 && r.magi>=46950);
  assert.ok(Math.abs(r.acaSubsidy-(15900-r.magi*.0996))<1);
});
test('advisory wage detail, rounding and genuine zero-budget gaps are distinct',()=>{
  const p={...zero,balanceCash:101010,ssAge:67,ssIncome:26000,salaryIncome:50000};
  const answer=spendingSearch(p,102000);
  assert.equal(answer.amount,101000);
  assert.deepEqual(answer,spendingSearch({...p,ssMonthlyEarnings:{2026:Array(12).fill(0)}},102000));
  assert.equal(spendingSearch({...zero,healthcarePre65:1000},2000).zeroFailed,true);
  assert.equal(spendingSearch({...zero,baseExpenses:-50000},2000).status,'missing');
});
test('zero reserves alone never fail a pension-funded plan',()=>{
  const p={...zero,planThroughAge:62,pensionIncome:5000,pensionStartAge:60,baseExpenses:5000,portfolioVolatility:0};
  const result=simulatePlan(p);
  assert.equal(result.summary.portfolioAtEnd,0);
  assert.equal(result.summary.depleted,false);
  assert.equal(computeShortfallInfo(result).firstShortfallYear,null);
  assert.equal(runMonteCarlo(p,3).successRate,1);
});
test('flexible success exposes actual cuts and honors adjustable thresholds in both modes',()=>{
  const p={...zero,balanceCash:100000,baseExpenses:51000,planThroughAge:61,portfolioVolatility:0};
  for(const pair of [false,true]){
    const run=changes=>runMonteCarlo(pair?{mode:'couple',couple:couple(p,p,{...p,...changes})}:{...p,...changes},3);
    assert.equal(run({flexibleSpending:false}).successRate,0);
    const flex=run({flexibleSpending:true});
    assert.equal(flex.successRate,1);
    assert.equal(flex.avgCutDollars,5100);
    assert.equal(flex.avgCutYears,1);
    assert.equal(run({flexibleSpending:true,flexibleTriggerRate:.9}).successRate,0);
  }
  assert.deepEqual(scaledBudget({baseExpenses:60000,survivorBaseExpenses:45000},40000),{baseExpenses:40000,survivorBaseExpenses:30000});
});
test('tax step settles on the minimally funded side with the actual liability',()=>{
  const r=solveTaxClosure(tax=>({tax:tax<1000?1100:900, withdrawal:tax}));
  assert.ok(r.converged);
  assert.equal(r.tax,900);
  assert.ok(Math.abs(r.withdrawal-1000)<.01);
  assert.ok(Math.abs(r.residual+100)<.01);
});
test('legacy comparison and simulated purchasing power use the closing price level',()=>{
  const p={...zero,balanceCash:102000,inflation:.03,portfolioVolatility:0};
  const baseline=comparePlans(p,{kind:'cash',legacy:100000})[0];
  assert.equal(baseline.meetsGoal,false);
  const mc=runMonteCarlo(p,3,{legacy:100000});
  assert.equal(mc.legacyRate,0);
  assert.equal(mc.realMedianEnd,baseline.end);
});
test('invalid path bounds differ from Wilson sampling intervals',()=>{
  assert.deepEqual(fundingBounds(80,5,100),{lower:.8,upper:.85,sampling:null});
  const [lo,hi]=fundingBounds(80,0,100).sampling;
  assert.ok(lo<.8 && hi>.8);
});
test('historical purchasing power uses matching CPI, with explicit constant-rate alternative',()=>{
  assert.ok(Math.abs(historicalInflation(2022)-(296.797/278.802-1))<1e-9);
  for(const constantInflation of [false,true]){
    const {marketPath}=marketGenerator(zero,{episode:2022,constantInflation},0)(2);
    assert.equal(marketPath[1].inflationFactor,constantInflation?1:296.797/278.802);
  }
  const path=marketGenerator(zero,{episode:1931},0)(2).marketPath;
  assert.ok(path[1].inflationFactor<1);
  assert.equal(path[1].ssIndex,1);
});
test('a scheduled benefit stress starts in the chosen year',()=>{
  const p={...zero,currentAge:70,retirementAge:70,planThroughAge:71,ssAge:67,ssIncome:30000,
    ssReductionYear:2027,ssReductionRate:.22};
  const [a,b]=simulatePlan(p).yearlyData;
  assert.ok(a.ss>0 && Math.abs(b.ss-a.ss*.78)<1);
});

const boundaryPlan = {
  ...DEFAULT_INPUTS, projectionStartYear:2026, rothFirstContributionYear:2000,
  currentAge:62,retirementAge:62,planThroughAge:95,balanceCash:50000,balanceTaxable:250000,
  balance401k:900000,balanceTradIra:150000,balanceRoth:150000,balanceHsa:0,rmdStartAge:75,
  contribHsa:0,contrib401k:0,contribMatch:0,baseExpenses:62000,healthcarePre65:12000,
  healthcarePost65:7000,ssIncome:32000,ssAge:67,
};

test('the full-price fallback cannot certify income when the credit crosses the eligibility floor',()=>{
  const plan={...boundaryPlan,baseExpenses:45000,acaEligible:true,acaAnnualPremium:12000,
    acaBenchmarkPremium:12000,acaCoverageMonths:12,planThroughAge:63};
  const [first, second]=simulatePlan({...plan,useAcaSubsidyEstimate:true}).yearlyData;
  assert.ok(first.calculationValid);
  assert.equal(second.calculationValid,false);
  assert.equal(second.acaSubsidy,0);
  assert.ok(second.magi>15960);
  // Preserve the first year cost and independently impose a $400 second-year
  // net premium. Even that much spending leaves income below the 2027 floor.
  const premium=400/1.03;
  const [previous, lowered]=simulatePlan({...plan,useAcaSubsidyEstimate:false,
    healthcarePre65:premium,expenseYear:2026,expenseAmount:12000-premium}).yearlyData;
  assert.equal(previous.total,first.total);
  assert.ok(lowered.magi<15960);
});

test('moving a taxable cash deposit earlier can increase interest taxes and reduce ending assets',()=>{
  const project=inheritanceYear=>simulatePlan({...boundaryPlan,inheritanceYear,inheritanceAmount:300000});
  const early=project(2031), late=project(2032);
  for(const p of [early,late]) assert.equal(p.yearlyData.reduce((sum,r)=>sum+r.inheritanceReceived,0),300000);
  const at2032=p=>p.yearlyData.find(r=>r.year===2032);
  assert.equal(at2032(early).cash,324480);
  assert.equal(at2032(late).cash,312000);
  assert.ok(early.summary.totalTaxesPaid>late.summary.totalTaxesPaid);
  assert.ok(early.summary.portfolioAtEnd<late.summary.portfolioAtEnd);
});

test('a scheduled liability covered by a pension need not generate a funding failure',()=>{
  const result=simulatePlan({...zero,currentAge:70,retirementAge:70,planThroughAge:89,
    pensionIncome:60000,pensionStartAge:60,baseExpenses:30000,creditCardDebt:100000,debtAnnualPayment:10000});
  assert.equal(result.summary.depleted,false);
  assert.equal(result.summary.totalUnmetCashFlow,0);
  assert.equal(result.yearlyData.at(-1).debtBalance,0);
});

test('a household needs a retirement in the horizon and legacy payroll stays provisional',()=>{
  const outside={...zero,retirementAge:70,planThroughAge:65};
  const result=simulatePlan({mode:'couple',couple:couple(outside,outside)});
  assert.equal(result.summary.blocked,true);
  const old={...zero,currentAge:58,retirementAge:60,workingBudgetVersion:1};
  assert.equal(simulatePlan(old).summary.blocked,true);
  assert.equal(simulatePlan({...old,workingBudgetVersion:2}).summary.blocked,false);
});
