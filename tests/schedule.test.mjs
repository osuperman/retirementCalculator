import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_INPUTS, DEFAULT_COUPLE_INPUTS, simulatePlan, parseSettingsText } from '../src/finance/engine.js';
import { accountReturns, mortgageYear, monthlyBudget, medicalSchedule, annualSchedule } from '../src/finance/schedule.js';

const retired = {
  ...DEFAULT_INPUTS, projectionStartYear: 2026, currentAge: 75, retirementAge: 75,
  planThroughAge: 77, balance401k: 0, balanceTradIra: 246000, ssIncome: 0, baseExpenses: 0,
  healthcarePost65: 0, balanceCash: 0, balanceTaxable: 0, postReturn: 0, annualQcd: 4000,
};

test('direct gifts reduce IRA cash still due, preserve required total and debit principal once', () => {
  const couple = structuredClone(DEFAULT_COUPLE_INPUTS);
  Object.assign(couple.primary, retired);
  Object.assign(couple.spouse, retired, { balanceTradIra: 0 });
  Object.assign(couple.shared, { annualQcd: 4000, baseExpenses: 0, balanceCash: 0, balanceTaxable: 0, postReturn: 0 });
  for (const plan of [retired, { ...DEFAULT_INPUTS, mode: 'couple', couple }]) {
    const row = simulatePlan(plan).yearlyData[0];
    assert.equal(row.qcd, 4000);
    assert.equal(row.rmdAmount, 10000);
    assert.equal(row.fromIra, 6000);
    assert.equal(row.tradIra, 236000);
  }
});

test('mortgage amortization handles zero interest, final months, and sale payoff', () => {
  const loan = mortgageYear(100000, .06, 360, 0);
  assert.ok(Math.abs(loan.payment / 12 - 599.55) < .01);
  assert.deepEqual(mortgageYear(18000, 0, 18, 12), {payment: 6000, remaining: 0});
  const sale = annualSchedule({saleYear: 2027, mortgageBalance: 300000, mortgageMonths: 360, netProceeds: 120000}, 2027, 2026, 1);
  assert.equal(sale.payment, 0);
  assert.equal(sale.proceeds, 120000);
  assert.equal(sale.mortgageBalance, 0);
});

test('monthly budget reconciles annual taxes, income and expenses and honors event months', () => {
  const plan = { ...retired, expenseYear: 2026, expenseMonth: 9, expenseAmount: 10000,
    mortgageBalance: 6000, mortgageMonths: 6, withholding: 150, pensionIncome: 50000, pensionStartAge: 75 };
  const row = simulatePlan(plan).yearlyData[0];
  const months = monthlyBudget(row, plan);
  assert.equal(months[0].expenses, 1000);
  assert.equal(months[6].expenses, 0);
  assert.equal(months[8].expenses, 10000);
  assert.ok(Math.abs(months[11].running - (row.spending + row.tax - row.pension)) < .01);
});

test('medical costs use only retired months and switch to Medicare during the year', () => {
  const person = {...retired, retirementAge: 65, retirementMonth: 4, medicareStartMonth: 7,
    healthcarePre65: 12000, healthcarePost65: 6000};
  assert.equal(medicalSchedule(person, 65, 2026, 1).total, 6000);
});

test('asset class overrides and fees apply once and relocation changes state tax', () => {
  const result = accountReturns({investmentFee: .01, taxableStockWeight: 1, iraStockWeight: 0},
    {stockRate: .1, bondRate: 0}, .05);
  assert.ok(Math.abs(result.taxable - .089) < 1e-10);
  assert.ok(Math.abs(result.ira + .01) < 1e-10);
  assert.equal(result.roth, .05);
  const taxable = {...retired, pensionIncome: 100000, pensionNyExempt: false, pensionStartAge: 75};
  const moved = {...taxable, moveYear: 2026, destinationRate: 0};
  assert.ok(simulatePlan(taxable).yearlyData[0].tax > simulatePlan(moved).yearlyData[0].tax);
});

test('scenario exports retain optional schedule settings', () => {
  const data = {...retired, careYear: 2027, careYears: 2, careCost: 55000, mortgageApr: .04};
  const restored = parseSettingsText('Scenario data v2: ' + JSON.stringify(data));
  assert.equal(restored.updates.careCost, 55000);
  assert.equal(restored.updates.mortgageApr, .04);
});

test('year inspector tax details reconcile through working and retirement years', () => {
  const individual = {...DEFAULT_INPUTS, salaryIncome: 150000, currentAge: 58, retirementAge: 60};
  const couple = structuredClone(DEFAULT_COUPLE_INPUTS);
  couple.primary.salaryIncome = 110000;
  couple.spouse.salaryIncome = 90000;
  for (const inputs of [individual, {...DEFAULT_INPUTS, mode: 'couple', couple}]) {
    for (const row of simulatePlan(inputs).yearlyData) {
      const total = row.federalOrdinary + row.federalGains + row.stateTax +
        row.investmentTax + row.earlyPenalty + row.recaptureTax;
      assert.ok(Math.abs(row.tax - total) <= 1, String(row.year));
    }
  }
});

test('ACA credits stop at Medicare enrollment and preserve post-enrollment spending', () => {
  const plan = {...retired, retirementAge: 65, currentAge: 65, planThroughAge: 66, pensionStartAge: 65,
    pensionIncome: 30000, medicareStartMonth: 7, healthcarePre65: 12000, healthcarePost65: 6000,
    useAcaSubsidyEstimate: true, acaEligible: true, acaAnnualPremium: 10000, acaBenchmarkPremium: 20000};
  const [first, second] = simulatePlan(plan).yearlyData;
  assert.equal(first.acaSubsidy, 5000);
  assert.equal(first.spending, 4000);
  assert.equal(second.acaSubsidy, 0);
  assert.equal(monthlyBudget(first, plan)[6].expenses, 500);
});
