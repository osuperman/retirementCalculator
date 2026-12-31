// Independent expected figures and sources are in docs/audit/health-accounts.md.
// Application functions are only called as the subjects of these checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { zero, couple } from './fixtures.mjs';
import {
  computeIrmaaSurcharge, estimateAcaHealthcareCost, federalPovertyLevel,
  getContributionLimits, inheritedRmdRequirement, rothEarlyPenaltyBase,
  rothTaxableEarnings, simulatePlan, simulateCouple,
} from '../src/finance/engine.js';
import { iraRecovery, basisSold, afterTaxWealth } from '../src/finance/accountRules.js';
import { newInheritance } from '../src/finance/inheritances.js';
import {
  coupleHsaRooms, coupleQualifiedHsa, hsaEligibleFraction, planRothEarnings, qualifiedHsaExpenses, rothQualified,
} from '../src/finance/policy.js';
import { estateDefaults, estateReport } from '../src/finance/estate.js';
import { costRows } from '../src/ui/costModel.js';

const forecast = edits => simulatePlan({ ...zero, filingStatus: 'single', householdSize: 1, ...edits }).yearlyData;
const cents = (actual, expected) => assert.ok(Math.abs(actual - expected) < .005, actual + ' vs ' + expected);

test('HA06 Medicare B and D surcharge thresholds for 2026 and 2027', () => {
  // SSA monthly Part B amounts including the standard premium, plus Part D adjustments.
  for (const [year, base, partB, partD, single, joint] of [
    [2026, 202.90, [284.10, 405.80, 527.50, 649.20, 689.90], [14.50, 37.50, 60.40, 83.30, 91],
      [109000, 137000, 171000, 205000, 500000], [218000, 274000, 342000, 410000, 750000]],
    [2027, 209.40, [293.10, 418.80, 544.40, 670, 711.80], [15.40, 39.70, 64, 88.30, 96.40],
      [112000, 141000, 177000, 212000, 500000], [224000, 282000, 354000, 424000, 750000]],
  ]) {
    const rates = [0, ...partB.map((bill, i) => bill - base + partD[i])];
    for (const [filing, thresholds, people] of [['single', single, 1], ['mfj', joint, 2]]) {
      thresholds.forEach((threshold, i) => {
        for (const diff of [-1, 0, 1]) {
          const next = diff === 1 || (diff === 0 && i === 4);
          cents(computeIrmaaSurcharge(threshold + diff, year, .12, people, filing),
            rates[i + Number(next)] * people * 12);
        }
      });
    }
  }
});

test('HA07 Medicare start month, lookback, approved income and dashboard reconcile', () => {
  const plan = {
    projectionStartYear: 2027, currentAge: 65, retirementAge: 65, planThroughAge: 65,
    balanceCash: 50000, medicareStartYear: 2027, medicareStartMonth: 7,
    healthcarePre65: 12000, healthcarePost65: 6000, historicalMagi: { 2025: 112001, 2026: 0 },
  };
  const [year] = forecast(plan);
  const [view] = costRows([year], 0, false);
  assert.deepEqual([view.pre, view.post, view.surcharge, view.medical, year.spending, year.cash],
    [6000, 3000, 595, 9595, 9595, 40405]);
  assert.equal(forecast({ ...plan, irmaaApprovedMagi: { 2027: 112000 } })[0].irmaaSurcharge, 0);
});

test('HA08 contiguous US Marketplace guideline, eligibility and contribution band limits', () => {
  for (const [year, one, two, four, rates] of [
    [2026, 15650, 21150, 32150, [.0210, .0419, .0660, .0844, .0996, .0996]],
    [2027, 15960, 21640, 33000, [.0215, .0430, .0678, .0866, .1022, .1022]],
  ]) {
    for (const [size, level] of [[1, one], [2, two], [4, four]]) {
      assert.equal(federalPovertyLevel(size, year, .12), level);
    }
    const cov = { projectionStartYear: year, acaEligible: true, acaAnnualPremium: 12000, acaBenchmarkPremium: 12000 };
    const price = (income, extra) => estimateAcaHealthcareCost(12000, income, 1, year, 0, { ...cov, ...extra });
    [100, 150, 200, 250, 300, 400].forEach((percent, i) => {
      const income = one * percent / 100;
      cents(price(income), income * rates[i]);
    });
    cents(price(one - 1), 12000);
    cents(price(one * 4 + 1), 12000);
    cents(price(one * 4 - 1), (one * 4 - 1) * rates.at(-1));
    cents(price(one * 2, { acaEligible: false }), 12000);
    cents(price(one * 2, { acaAnnualPremium: 6000, acaCoverageMonths: 3 }), 10500);
  }
});

test('HA13 Marketplace at exactly 133 percent of the poverty guideline', () => {
    const cov = { acaEligible: true, acaAnnualPremium: 12000, acaBenchmarkPremium: 12000 };
    cents(estimateAcaHealthcareCost(12000, 20814.50, 1, 2026, 0, cov), 20814.50 * .0314);
    cents(estimateAcaHealthcareCost(12000, 21226.80, 1, 2027, 0, cov), 21226.80 * .0323);
  });

test('HA09 HSA annual and family limits, owner catch-ups and Medicare eligibility', () => {
  for (const [year, self, family] of [[2026, 4400, 8750], [2027, 4500, 9000]]) {
    assert.equal(getContributionLimits(54, year, .1, 1).hsa, self);
    assert.equal(getContributionLimits(55, year, .1, 2).hsa, family + 1000);
    const p = { hsaCoverage: 'family' };
    const rooms = coupleHsaRooms(p, p, 56, 55, year, self, family, family + 1000);
    assert.deepEqual(rooms, { primary: family + 1000, spouse: 1000 });
    assert.equal(hsaEligibleFraction({ hsaCoverage: 'self', medicareStartMonth: 7 }, 65, year), .5);
    assert.equal(hsaEligibleFraction({ hsaCoverage: 'unknown' }, 51, year), 0);
  }
  const owner = { hsaQualifiedExpenses: 1200, hsaQualifiedPremiums: 4200, hsaPremiumType: 'medicare' };
  assert.equal(qualifiedHsaExpenses(owner, 64, 1, 8000), 1200);
  assert.equal(qualifiedHsaExpenses(owner, 65, 1, 8000), 5400);
  assert.equal(qualifiedHsaExpenses(owner, 65, 1, 2000), 2000);
});

test('HA10 Roth IRA conversion ordering, distinct five-year periods and workplace pro rata', () => {
  const layers = { firstYear: 2021, contribBasis: 2000, vintages: [
    { year: 2021, amount: 3000, taxableAmount: 3000 },
    { year: 2023, amount: 5000, taxableAmount: 4000 },
  ] };
  assert.equal(rothTaxableEarnings(11000, layers), 1000);
  assert.equal(rothEarlyPenaltyBase(11000, layers, 2026), 5000);
  assert.equal(rothEarlyPenaltyBase(6000, layers, 2026), 1000);
  assert.equal(rothQualified(60, 2025, layers), false);
  assert.equal(rothQualified(60, 2026, layers), true);
  const workplace = { balance: 25000, basis: 15000, firstYear: 2022 };
  cents(planRothEarnings(5000, workplace, 60, 2026), 2000);
  cents(planRothEarnings(5000, workplace, 60, 2027), 0);
});

test('HA11 inherited IRA year-ten deadline and distributions after the required beginning date', () => {
  const p = { age: 60, balance: 271000, deathYear: 2025, deceasedBirthYear: 1945,
    payoutRule: 'tenYear', relationship: 'nonSpouse', ownerRmdStatus: 'onOrAfterRbd' };
  cents(inheritedRmdRequirement({ ...p, year: 2026 }), 10000);
  cents(inheritedRmdRequirement({ ...p, year: 2027, age: 61, balance: 261000 }), 10000);
  const early = { ...p, deceasedBirthYear: 1960, ownerRmdStatus: 'beforeRbd' };
  cents(inheritedRmdRequirement({ ...early, year: 2034, age: 68 }), 0);
  cents(inheritedRmdRequirement({ ...early, year: 2035, age: 69 }), 271000);
});

test('HA12 proportional brokerage basis, Form 8606 recovery and terminal after-tax value', () => {
  cents(basisSold(20000, 80000, 100000), 25000);
  cents(iraRecovery(96000, 0, 96000, 0, 4000), 3840);
  const end = { year: 2027, total: 200000, k401: 20000, tradIra: 60000, iraBasis: 10000,
    inherited: 80000, inheritedBasisEnd: 50000 };
  cents(afterTaxWealth(end, 20, .03, 2026), 180000 / 1.0609);
});

const participant = { retirementMonth: 7, salaryIncome: 120000, contribTradIra: 8000,
  balanceCash: 200000, balanceTradIra: 96000, tradIraBasis: 0, conversionMid: 96000,
  ssAge: 67, planThroughAge: 61, pensionStartAge: 61, pensionIncome: 60000 };

for (const mode of ['single', 'couple']) {
  test('HA01 Form 8606 annual basis carries forward once for ' + mode, () => {
      const [first, next] = mode === 'single' ? forecast(participant)
        : simulateCouple(couple(participant, {}, { balanceCash: 200000 })).yearlyData;
      assert.equal(first.additionalSavings, 4000);
      assert.equal(first.conversion, 96000);
      assert.deepEqual([first.iraBasis, next.magi, Math.round(next.federalOrdinary * 100)],
        [160, 63840, mode === 'single' ? 541280 : 316480]);
    });
}

test('HA02 inherited annuity that recovers from a loss has zero income at full cost', () => {
    const [, last] = forecast({ balanceCash: 100000, balanceInherited: 80000, inheritedBasis: 100000,
      inheritedPlanType: 'nonqualifiedAnnuity', inheritedDeathYear: 2025, inheritedDeceasedBirthYear: 1965,
      inheritedPayoutRule: 'tenYear', inheritedContractFinalDistributionMode: 'explicitYear',
      inheritedContractFinalDistributionYear: 2027, postReturn: .25, planThroughAge: 61 });
    assert.equal(last.fromInherited, 100000);
    assert.deepEqual([last.inheritedTaxable, last.tax], [0, 0]);
  });

test('HA03 NY IT-201 line 29 sole beneficiary exclusion on a dated IRA payment', () => {
    const ira = { ...newInheritance('retirement'), date: '2026-01-01', death: '2025-10-31',
      birth: '1956-03-01', amount: 20000, annual: 20000, share: 100 };
    const [year] = forecast({ inheritances: [ira], inheritedNyEligible: true });
    assert.equal(year.magi, 20000);
    cents(year.stateTax, 0);
  });

test('HA04 By person totals include designated Roth and nonmedical HSA draws', () => {
    const p = { currentAge: 67, retirementAge: 67, planThroughAge: 67, balanceHsa: 10000,
      balanceRoth401k: 10000, roth401kBasis: 10000, roth401kFirstYear: 2010 };
    const s = { currentAge: 66, retirementAge: 66, planThroughAge: 66 };
    const [row] = simulateCouple(couple(p, s, { baseExpenses: 15000 })).yearlyData;
    assert.deepEqual([row.fromRoth, row.hsaWithdrawal, row.taxableHsaWithdrawal], [10000, 5000, 5000]);
    const owner = row.ownerDetails.primary;
    assert.deepEqual([owner.fromRoth, owner.hsaWithdrawal], [10000, 5000]);
  });

test('HA05 Form 8962 annual reconciliation at just below 200 percent of poverty in 2025', () => {
    const cov = { projectionStartYear: 2025, acaEligible: true, acaAnnualPremium: 12000, acaBenchmarkPremium: 12000 };
    assert.equal(Math.round(estimateAcaHealthcareCost(12000, 30119, 1, 2025, 0, cov)), 590);
  });

// Extended independent examples and assumptions in docs/audit/health-followup.md.
test('HA14 SEPP shares the IRA basis ratio but has a separate penalty exception', () => {
  const age = { currentAge: 50, retirementAge: 50, planThroughAge: 50 };
  const p = { ...age, balanceTradIra: 100000, tradIraBasis: 40000, useSepp: true,
    seppAccountAmount: 50000, seppAnnualPayment: 5000, seppStartDate: '2026-01-01',
    birthDate: '1976-01-01', conversionBridge: 2000 };
  const costs = { baseExpenses: 5940 };
  for (const [row] of [forecast({ ...p, ...costs }), simulateCouple(couple(p, age, costs)).yearlyData,
    simulateCouple(couple(age, p, costs)).yearlyData]) {
    // 5k scheduled, 1k regular and 2k converted, all 60% taxable.
    assert.deepEqual([row.fromIra, row.conversion, row.magi, row.earlyPenalty, row.tradIra],
      [6000, 2000, 4800, 60, 92000]);
    cents(row.iraBasis, 36800);
    if (row.ownerDetails) {
      assert.equal(row.ownerDetails.primary.fromIra + row.ownerDetails.spouse.fromIra, 6000);
    }
  }
});

test('HA15 Medicare premiums count only in covered months and depend on HSA owner age', () => {
  const med = { currentAge: 65, retirementAge: 65, planThroughAge: 65, balanceHsa: 10000,
    hsaQualifiedPremiums: 3000, hsaPremiumType: 'medicare', healthcarePre65: 12000, healthcarePost65: 6000 };
  for (const [settings, paid] of [[{}, 3000], [{ medicareStartMonth: 7 }, 1500], [{ medicareStartYear: 2027 }, 0]]) {
    const p = { ...med, ...settings };
    for (const [row] of [forecast({ ...p, balanceCash: 30000 }),
      simulateCouple(couple(p, {}, { balanceCash: 30000 })).yearlyData]) {
      assert.equal(row.hsaWithdrawal, paid);
      assert.equal(row.hsa, 10000 - paid);
    }
  }
  assert.deepEqual(coupleQualifiedHsa(5000, 5000, med, {}, 63, 66, 1, 4000),
    { primary: 0, spouse: 3000, total: 3000 });
  assert.equal(coupleQualifiedHsa(5000, 0, med, {}, 63, 66, 1, 4000).total, 0);
});

test('HA23 turning off HSA payments leaves the HSA alone and keeps the entered amounts', () => {
  const p = { currentAge: 65, retirementAge: 65, planThroughAge: 65, balanceHsa: 10000,
    hsaQualifiedExpenses: 2000, healthcarePost65: 6000 };
  const cash = { balanceCash: 30000 };
  const years = (person, spouse = {}) => simulateCouple(couple(person, spouse, cash)).yearlyData;
  // $6,000 of bills. On, the HSA pays $2,000 and cash pays $4,000. Off, cash pays it all.
  for (const [choice, paid, hsa, left] of [[{}, 2000, 8000, 26000], [{ useHsaPayments: true }, 2000, 8000, 26000],
    [{ useHsaPayments: false }, 0, 10000, 24000]]) {
    for (const [row] of [forecast({ ...p, ...cash, ...choice }), years({ ...p, ...choice })])
      assert.deepEqual([row.hsaWithdrawal, row.hsa, row.cash], [paid, hsa, left]);
  }
  // The choice covers one person's bills. The other's $3,000 can still come from the shared HSA money.
  const [row] = years({ ...p, useHsaPayments: false }, { ...p, balanceHsa: 0, hsaQualifiedExpenses: 3000 });
  assert.deepEqual([row.hsaWithdrawal, row.hsa], [3000, 7000]);
  // With no amounts entered, the choice changes no figures.
  const blank = { ...p, ...cash, hsaQualifiedExpenses: 0 };
  assert.deepEqual(forecast({ ...blank, useHsaPayments: false }), forecast(blank));
});

test('HA16 Medicare in year two flags only missing lookback income and respects a recorded zero', () => {
  const p = { ...zero, currentAge: 64, retirementAge: 64, planThroughAge: 65,
    pensionStartAge: 64, pensionIncome: 160000, filingStatus: 'single', householdSize: 1 };
  for (const [override, expected] of [[{}, 2989], [{ historicalMagi: { 2025: 0 } }, 0],
    [{ irmaaApprovedMagi: { 2027: 0 } }, 0]]) {
    const result = simulatePlan({ ...p, ...override });
    assert.equal(result.yearlyData[1].irmaaSurcharge, expected);
    assert.equal(result.summary.modelNotices.some(s => s.includes('last two years')), expected > 0);
  }
});

test('HA17 Marketplace and Medicare split by spouse and coverage month', () => {
  const a = { currentAge: 65, retirementAge: 65, planThroughAge: 65, medicareStartMonth: 7,
    healthcarePre65: 12000, healthcarePost65: 6000, pensionIncome: 70000, pensionStartAge: 65 };
  const b = { currentAge: 62, retirementAge: 62, planThroughAge: 62, healthcarePre65: 12000 };
  const shared = { balanceCash: 100000, historicalMagi: { 2024: 218001 }, acaAnnualPremium: 24000,
    acaBenchmarkPremium: 20000, acaEligible: true, useAcaSubsidyEstimate: true, primaryPremiumShare: .5 };
  for (const pair of [[a, b], [b, a]]) {
    const [row] = simulateCouple(couple(...pair, shared)).yearlyData;
    assert.deepEqual([row.magi, row.acaSubsidy, row.irmaaSurcharge, row.medicalCost],
      [70000, 8028, 574, 13546]);
  }
  assert.equal(simulateCouple(couple({ ...a, pensionIncome: 84601 }, b, shared)).yearlyData[0].acaSubsidy, 0);
  const missing = { ...zero, ...a, useAcaSubsidyEstimate: true, acaEligible: false };
  assert.equal(simulatePlan(missing).summary.blocked, true);
  assert.equal(simulatePlan({ ...missing, medicareStartMonth: 1 }).summary.blocked, false);
});

const bequest = { ...newInheritance('retirement'), date: '2026-01-01', death: '2025-10-31',
  birth: '1956-03-01', amount: 20000, annual: 20000, share: 100, nyExclusionLimit: 20000 };

test('HA18 beneficiary exclusion is limited by owner, date, allocation and explicit confirmation', () => {
  const second = { ...bequest, date: '2026-02-01' };
  const tax = (...inheritances) => simulateCouple(couple({}, {}, { inheritances })).yearlyData[0].stateTax;
  cents(tax(bequest, second), 3950 * .039);
  cents(tax(bequest, { ...second, owner: 'spouse' }), 0);
  cents(tax({ ...bequest, nyExclusionLimit: 0 }), 3950 * .039);
  cents(tax({ ...bequest, birth: '1966-07-02' }), 3950 * .039);
  cents(tax({ ...bequest, birth: '1966-07-01' }), 0);
  const [limited] = forecast({ inheritances: [{ ...bequest, nyExclusionLimit: 8000 }] });
  cents(limited.stateTax, 4000 * .039);
  const [legacy] = forecast({ inheritedNyEligible: true, inheritances: [
    { ...bequest, nyExclusionLimit: undefined, share: 50, amount: 40000 }] });
  assert.ok(legacy.stateTax > 0);
});

test('HA19 annuity loss does not shelter a separate IRA in current or stressed estate value', () => {
  const plan = { ...zero, estatePlan: { ...estateDefaults(), shock: 20, exitRate: 20 }, inheritances: [
    { ...bequest, amount: 80000, basis: 100000, account: 'annuity', deadline: '2029-01-01', annual: 0 },
    { ...bequest, amount: 60000, annual: 0 },
  ] };
  const result = simulatePlan(plan);
  const { last } = estateReport(plan, result, false);
  assert.deepEqual([last.portfolio, last.deferredTax, last.available, last.downside],
    [140000, 12000, 128000, 102400]);
  assert.equal(result.yearlyData[0].inheritedContracts[0].basis, 100000);
});

test('HA20 the age 55 separation exception applies to the qualifying workplace plan only', () => {
  const p = { currentAge: 55, retirementAge: 55, planThroughAge: 55, baseExpenses: 5400 };
  const [eligible] = forecast({ ...p, balance401k: 100000 });
  assert.deepEqual([eligible.from401k, eligible.earlyPenalty], [5400, 0]);
  for (const settings of [{ balanceTradIra: 100000 }, { balance401k: 100000, currentEmployerPlan: false }]) {
    const [row] = forecast({ ...p, ...settings });
    assert.deepEqual([row.fromIra + row.from401k, row.earlyPenalty], [6000, 600]);
  }
});

test('HA21 NY program review for 2026 coverage tracks the July change', () => {
  const p = { balanceCash: 100000, pensionIncome: 35000, pensionStartAge: 60, healthcarePre65: 12000,
    useAcaSubsidyEstimate: true, acaEligible: true, acaBenchmarkPremium: 12000, acaAnnualPremium: 12000 };
  assert.equal(forecast(p)[0].lowMarketplaceIncome, true);
  const [july] = forecast({ ...p, retirementMonth: 7, pensionIncome: 70000 });
  assert.equal(july.magi, 35000);
  assert.equal(july.lowMarketplaceIncome, false);
});

test('HA22 Form 8962 worksheet grid for households of one, two and four', () => {
  // 2026 draft Table 2 (p. 11) in basis points. For 2027 the published
  // rate schedule is applied with the same worksheet convention pending instructions.
  const cuts = [100, 133, 150, 200, 250, 300, 400];
  for (const [year, levels, before, at] of [
    [2026, [15650, 21150, 32150], [null, 210, 413, 655, 840, 993, 996], [210, 314, 419, 660, 844, 996, 996]],
    [2027, [15960, 21640, 33000], [null, 215, 424, 673, 862, 1019, 1022], [215, 323, 430, 678, 866, 1022, 1022]],
  ]) {
    levels.forEach((level, family) => cuts.forEach((cut, index) => {
      for (const delta of [-1, 0, 1]) {
        const income = level * cut / 100 + delta;
        const points = delta < 0 ? before[index] : cut === 400 && delta > 0 ? null : at[index];
        for (const months of [6, 12]) {
          const settings = { acaEligible: true, projectionStartYear: year, acaCoverageMonths: months,
            acaAnnualPremium: 18000, acaBenchmarkPremium: 16000 };
          const gross = 18000 * months / 12;
          const expected = points == null ? gross : (2000 + points * income / 10000) * months / 12;
          cents(estimateAcaHealthcareCost(gross, income, [1, 2, 4][family], year, 0, settings), expected);
        }
      }
    }));
  }
});
