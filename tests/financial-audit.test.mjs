import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, simulateCouple, getContributionLimits } from '../src/finance/engine.js';
import { zero, couple } from './fixtures.mjs';

const working = { currentAge: 58, retirementAge: 60, planThroughAge: 60 };

test('July retirement splits payroll, benefits, employee savings and medical costs between jobs', () => {
  const worker = { currentAge: 62, retirementAge: 62, retirementMonth: 7, planThroughAge: 62,
    salaryIncome: 120000, contrib401k: 12000, contribMatch: 5000, balance401k: 650000,
    ssAge: 62, ssClaimMonth: 7, ssIncome: 36000, partTimeIncome: 12000, partTimeYears: 1,
    healthcarePre65: 12000 };
  // A confirmed zero working budget explicitly saves all unspent pay.
  for (const plan of [simulate({ ...zero, ...worker, workingExpenses:0 }),
    simulateCouple(couple(worker, { currentAge: 62, retirementAge: 65, planThroughAge: 62 }, {workingExpenses:0}))]) {
    const row = plan.yearlyData[0];
    assert.equal(row.retirementWages, 60000 - 6000 - 4590);
    assert.equal(row.retiredPartTime, 6000 - 459);
    assert.equal(row.k401, 650000 + 6000 + 2500);
    assert.equal(row.spending, 6000);
    // July-December monthly earnings of $1,000 qualify for the first-year earnings rule.
    assert.equal(row.ss, 13050);
    const net = row.retirementWages + row.retiredPartTime + row.ss - row.tax - row.spending;
    assert.equal(row.total, Math.round(row.k401 + net));
  }
});

test('IRMAA uses enrolled months for each spouse and respects delayed enrollment', () => {
  const person = { currentAge: 65, retirementAge: 65, planThroughAge: 65,
    medicareStartMonth: 7, medicareStartYear: 2026 };
  const assets = { historicalMagi: { 2024: 250000 }, balanceCash: 50000 };
  assert.equal(simulate({ ...zero, ...person, ...assets }).yearlyData[0].irmaaSurcharge,
    Math.round(6 * (446.3 + 83.3)));
  assert.equal(simulate({ ...zero, ...person, ...assets, medicareStartYear: 2027 }).yearlyData[0].irmaaSurcharge, 0);
  const joint = simulateCouple(couple(person, { ...person, medicareStartMonth: 1 }, assets));
  assert.equal(joint.yearlyData[0].irmaaSurcharge, Math.round(18 * (81.2 + 14.5)));
});

test('annual account balances and cash flows reconcile through working, conversion, SS and RMD years', () => {
  const ages = { currentAge: 63, retirementAge: 65, planThroughAge: 79 };
  const worker = { ...ages, salaryIncome: 110000, contrib401k: 18000, contribMatch: 5000,
    balance401k: 650000, balanceRoth: 30000, balanceTradIra: 100000, ssAge: 67, ssIncome: 28000,
    conversionFinal: 15000, pensionIncome: 12000, pensionStartAge: 65 };
  const household = { balanceCash: 30000, balanceTaxable: 40000, baseExpenses: 46000, healthcarePost65: 8000 };
  for (const plan of [simulate({ ...zero, ...worker, ...household }),
    simulateCouple(couple({ ...worker, healthcarePost65: 8000 }, ages, household))]) {
    let prior = 850000;
    assert.equal(plan.yearlyData.length, 17);
    assert.ok(plan.yearlyData.some(row => row.conversion === 15000));
    assert.ok(plan.yearlyData.some(row => row.rmdAmount > 0));
    for (const row of plan.yearlyData) {
      const balances = [row.cash, row.taxable, row.k401, row.roth, row.tradIra, row.hsa];
      assert.ok(balances.every(value => value >= 0));
      assert.ok(Math.abs(row.total - balances.reduce((sum, value) => sum + value, 0)) <= 3);
      const savings = row.age < 65 ? 23000 : 0;
      // The eligible spouse has no own benefit and files at full retirement age.
      const income = (row.age >= 65 ? 12000 : 0) + (row.age >= 67 ? (row.ownerDetails ? 42000 : 28000) : 0);
      const expenses = row.age >= 65 ? 54000 : 0;
      // At zero return internal transfers cancel. Both annual totals are rounded to dollars.
      const expected = prior + savings + income - expenses - row.tax;
      assert.ok(Math.abs(row.total - expected) <= 1, `reconcile ${row.year}`);
      prior = row.total;
    }
  }
});

test('debt payoff gains enter working-year tax, MAGI and sale reporting once', () => {
  const assets = { balanceTaxable: 200000, taxableBasisPct: 0.7, creditCardDebt: 50000 };
  const worker = { ...working, salaryIncome: 180000 };
  for (const plan of [
    simulate({ ...zero, ...worker, ...assets }),
    simulateCouple(couple(worker, working, assets)),
  ]) {
    const [first, ...remaining] = plan.yearlyData;
    assert.ok(first.tax > 0);
    assert.ok(first.realizedGain >= 15000);
    assert.equal(first.magi, 180000 + first.realizedGain);
    assert.equal(first.debtPayment, 50000);
    assert.equal(first.debtBalance, 0);
    assert.ok(remaining.every(row => row.realizedGain === 0 && row.magi === (row.phase === 'accumulation' ? 180000 : 0)));
  }
});

test('former plan RMD reconciles with withdrawal and reported household and owner totals', () => {
  const owner = { currentAge: 75, retirementAge: 78, planThroughAge: 78,
    balance401k: 246000, currentEmployerPlan: false };
  for (const plan of [simulate({ ...zero, ...owner }), simulateCouple(couple(owner, working))]) {
    const first = plan.yearlyData[0];
    assert.equal(first.rmdAmount, 10000);
    assert.equal(first.from401k, 10000);
    assert.equal(first.k401, 236000);
    if (first.ownerDetails) assert.equal(first.ownerDetails.primary.rmdAmount, 10000);
  }
});

test('remaining debt accrues interest, reduces assets and clears on final installment', () => {
  const debt = { creditCardDebt: 10000, creditCardApr: 0.1, debtAnnualPayment: 6000 };
  const owner = { planThroughAge: 61, balanceRoth: 25000, rothBasis: 25000 };
  for (const plan of [simulate({ ...zero, ...debt, ...owner }), simulateCouple(couple(owner, {}, debt))]) {
    const [first, last] = plan.yearlyData;
    assert.equal(first.debtInterest, 1000);
    assert.equal(first.debtBalance, 5000);
    assert.equal(first.total, 14000);
    assert.equal(last.debtPayment, 5500);
    assert.equal(last.debtBalance, 0);
    assert.equal(last.total, 13500);
  }
});

test('claim month changes the continuing monthly Social Security amount', () => {
  const owner = { currentAge: 65, retirementAge: 65, planThroughAge: 66,
    ssAge: 65, ssIncome: 36000, ssClaimMonth: 7, ssBirthMonth: 1 };
  const [first, second] = simulate({ ...zero, ...owner }).yearlyData;
  assert.equal(first.ss, 16200);
  assert.equal(second.ss, 32400);
});

test('mandatory Roth catch-up starts exactly at the rounded regular contribution limit', () => {
  const limit = getContributionLimits(45, 2027, 0.03).k401Employee;
  const person = { ...zero, projectionStartYear: 2027, currentAge: 55, inflation: 0.03,
    salaryIncome: 250000, priorEmployerWages: 250000, rothCatchupAvailable: true, contrib401k: limit + 500 };
  assert.equal(simulate(person).yearlyData[0].contributionRoth401kApplied, 500);
});

test('investment fees and market paths apply during accumulation and retirement', () => {
  const options = { marketPath: [{ returnRate: 0.1 }, { returnRate: 0 }] };
  const owner = { currentAge: 59, retirementAge: 60, planThroughAge: 60, balance401k: 100000 };
  for (const plan of [simulate({ ...zero, ...owner, investmentFee: 0.01 }, options),
    simulateCouple(couple(owner, working, { investmentFee: 0.01 }), options)]) {
    assert.equal(plan.yearlyData[0].total, 108900);
    assert.equal(plan.yearlyData[1].total, 107811);
  }
});
