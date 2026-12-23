import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, simulateCouple, normalizeInputs, PROJECTION_START_YEAR } from '../src/finance/engine.js';
import { hsaEligibleFraction, financialNotices } from '../src/finance/policy.js';
import { zero, couple } from './fixtures.mjs';

const worker = { currentAge:48, retirementAge:63, planThroughAge:67, salaryIncome:110000 };
const retired = { currentAge:67, retirementAge:67, planThroughAge:70 };
const near = (x,y,tolerance=1)=>assert.ok(Math.abs(x-y)<=tolerance, `${x} vs ${y}`);

test('working payroll can service bills and only designated savings are invested',()=>{
  const costs = {creditCardDebt:12000,creditCardApr:.21,expenseAmount:7000,expenseYear:2026,
    careCost:9000,careYears:1,careYear:2026,mortgageBalance:12000,mortgageMonths:12};
  const person={...worker, contribTaxable:1000};
  const plans=[simulate({...zero,...person,...costs}),simulateCouple(couple(person,{...worker,salaryIncome:0},costs))];
  for (const plan of plans) {
    const first=plan.yearlyData[0];
    assert.equal(first.debtPayment,14520);
    assert.equal(first.debtBalance,0);
    assert.equal(first.spending,42520);
    near(first.wages,42520,.001);
    assert.equal(first.unmetCashFlow,0);
    assert.equal(first.taxable,1000);
    near(first.wageContribution+first.unassignedPay,first.netSalary);
  }
});

test('unpaid principal is not recorded as a new shortfall each year',()=>{
  const r=simulate({...zero,planThroughAge:62,creditCardDebt:10000,creditCardApr:.1});
  assert.deepEqual(r.yearlyData.map(x=>x.unmetCashFlow),[11000,1100,1210]);
  assert.equal(r.summary.totalUnmetCashFlow,13310);
  assert.equal(r.yearlyData.at(-1).debtBalance,13310);
  const payment=simulate({...zero,planThroughAge:63,creditCardDebt:10000,debtAnnualPayment:4000});
  assert.deepEqual(payment.yearlyData.map(row=>row.unmetCashFlow),[4000,4000,2000,0]);
});

test('mixed working years follow the same wage assignment rule in either order',()=>{
  for(const reverse of [false,true]) {
    const spouse={...retired,salaryIncome:0};
    const w={...retired,retirementAge:69,salaryIncome:140000};
    const plan={baseExpenses:50000,workingContribution:30000,balanceCash:100000};
    const first=simulateCouple(couple(reverse?spouse:w,reverse?w:spouse,plan)).yearlyData[0];
    near(first.total,80000);
    assert.equal(first.wageContribution,30000);
    assert.ok(first.unassignedPay>0);
    const full=simulateCouple(couple(reverse?spouse:w,reverse?w:spouse,{...plan,workingExpenses:50000})).yearlyData[0];
    assert.equal(full.unassignedPay,0);
    near(full.total,100000+full.netSalary-50000);
  }
});

test('old plans retain previous wage rule until confirmed and save a fixed projection year',()=>{
  const old=normalizeInputs({mode:'couple',couple:{shared:{projectionStartYear:null}}});
  assert.equal(old.couple.shared.workingBudgetVersion,1);
  assert.equal(old.couple.shared.projectionStartYear,PROJECTION_START_YEAR);
  assert.equal(normalizeInputs({...zero}).workingBudgetVersion,2);
});

test('part-time pay uses elapsed months and a pension starting with retirement is prorated',()=>{
  const worker={...retired,retirementMonth:7,partTimeIncome:24000,partTimeYears:1,pensionIncome:36000,pensionStartAge:67};
  for (const plan of [simulate({...zero,...worker}),simulateCouple(couple(worker,retired))]){
    assert.deepEqual(plan.yearlyData.map(row=>row.partTimeGross),[12000,12000,0,0]);
    assert.deepEqual(plan.yearlyData.map(row=>row.pension),[18000,36000,36000,36000]);
  }
});

test('spousal supplement uses uncovered PIA and waits for the worker to file',()=>{
  const worker={...retired,currentAge:66,retirementAge:66,ssIncome:36000,ssAge:67,ssClaimMonth:7};
  const spouse={...retired,currentAge:66,retirementAge:66,ssIncome:6000};
  const rows=simulateCouple(couple(worker,spouse)).yearlyData;
  assert.deepEqual(rows.slice(0,3).map(r=>r.ownerDetails.spouse.benefits.spousal),[0,6000,12000]);
  assert.equal(rows[2].ownerDetails.spouse.ss,18000);
  assert.equal(simulateCouple(couple(worker,{...spouse,ssIncludesSpousal:true})).yearlyData[2].ownerDetails.spouse.ss,6000);
});

test('death before filing blocks worker payments and age-ineligible survivor estimates',()=>{
  const deceased={...retired,deathYear:2026,deathMonth:6,ssIncome:36000,ssClaimMonth:10,spouseInheritance:'own'};
  const young={currentAge:55,retirementAge:55,planThroughAge:62,survivorSsAnnual:36000};
  const rows=simulateCouple(couple(deceased,young)).yearlyData;
  assert.equal(rows[0].ownerDetails.primary.ss,0);
  assert.equal(rows[0].ss,0);
  assert.equal(rows[4].ss,0);
  assert.equal(rows[5].ss,36000);
  const old=simulateCouple(couple(deceased,{...retired,survivorSsAnnual:36000})).yearlyData;
  assert.equal(old[0].ownerDetails.spouse.ss,21000);
  assert.equal(financialNotices({mode:'couple',couple:couple(deceased,young)}).some(x=>x.includes('survivor benefit from Social Security')),false);
});

test('survivor costs begin during work, unresolved assets are segregated and last death stops bills',()=>{
  const p={...worker,salaryIncome:0,balance401k:500000,deathYear:2026,deathMonth:12};
  const s={...worker,salaryIncome:0,deathYear:2028,deathMonth:6};
  const rows=simulateCouple(couple(p,s,{baseExpenses:50000,survivorBaseExpenses:30000})).yearlyData;
  assert.equal(rows.length,3);
  assert.equal(rows[1].excludedEstate,500000);
  assert.equal(rows[1].unmetCashFlow,30000);
  assert.equal(rows[2].unmetCashFlow,15000);
});

test('July Medicare enrollment without a year ends HSA contributions once and for all',()=>{
  const p={hsaCoverage:'self',medicareStartMonth:7};
  assert.deepEqual([65,66,67].map(age=>hsaEligibleFraction(p,age,2026+age-65)),[.5,0,0]);
});

test('the final estate does not block survivor funding and recurring costs end at last death',()=>{
  const p={...retired,deathYear:2026,deathMonth:12,spouseInheritance:'own'};
  const s={...retired,deathYear:2027,deathMonth:6,balance401k:100000};
  const costs={mortgageBalance:36000,mortgageMonths:36,careYear:2027,careYears:2,careCost:24000,
    expenseYear:2027,expenseMonth:10,expenseAmount:6000,balanceCash:90000};
  const plan=simulateCouple(couple(p,s,costs));
  assert.equal(plan.summary.blocked,false);
  assert.equal(plan.yearlyData.at(-1).schedule.costs,18000);
  assert.equal(plan.yearlyData.at(-1).schedule.mortgageBalance,18000);
});

test('historical joint income keeps joint thresholds after death, classified HSA expenses stop',()=>{
  const p={...retired,balanceHsa:30000,hsaQualifiedExpenses:5000,deathYear:2026,deathMonth:12,spouseInheritance:'own'};
  const s={...retired,healthcarePost65:5000};
  const rows=simulateCouple(couple(p,s,{historicalMagi:{2025:160000},balanceCash:100000})).yearlyData;
  assert.equal(rows[1].filingStatus,'single');
  assert.equal(rows[1].irmaaSurcharge,0);
  assert.equal(rows[1].hsaWithdrawal,0);
});

test('Marketplace premium and benchmark follow each covered month',()=>{
  const p={currentAge:65,retirementAge:65,planThroughAge:66,medicareStartMonth:7,
    pensionStartAge:65,pensionIncome:40000,healthcarePre65:12000};
  const s={...zero,healthcarePre65:12000,planThroughAge:61};
  const plan={useAcaSubsidyEstimate:true,acaEligible:true,acaAnnualPremium:20000,acaBenchmarkPremium:40000,primaryPremiumShare:.5};
  const rows=simulateCouple(couple(p,s,plan)).yearlyData;
  assert.equal(rows[0].acaSubsidy,15000);
  assert.equal(rows[1].acaSubsidy,10000);
});
