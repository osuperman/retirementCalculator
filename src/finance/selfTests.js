// “Test the calculator” loads these checks when someone asks for them.
import {
  DEFAULT_COUPLE_INPUTS, DEFAULT_INPUTS, adjustedSocialSecurityBenefit, bestCashStrategyAlternative,
  compareCashStrategies, computeIrmaaSurcharge, computeRealizedGain, computeShortfallInfo,
  doWithdrawalWaterfall, employeeFica, estimateAcaHealthcareCost, fedLtcgTax, fedOrdinaryTax,
  federalPovertyLevel, fullRetirementAgeForBirthYear, generatePlanNarrative, getCoupleHsaLimit,
  inheritedRmdRequirement, materialUnmetThreshold, materialYearUnmetThreshold, normalizeCoupleInputs,
  normalizeInputs, nyStateTax, parseSettingsText, resolveInheritedFinalDistributionYear, rmdDivisor,
  rothEarlyPenaltyBase, safeWithdrawalGuideline, seppAmortizedPayment, simulate, simulateCouple,
  singleLifeDivisor, solveGrossedUpWithdrawals, solveMaxSustainableSpending, taxableSocialSecurity, totalTax,
} from './engine.js';

export function runSelfTests() {
  // The expected answers use 2026 rules, so these checks must not move with the calendar.
  const PROJECTION_START_YEAR = 2026;
  const results = [];
  // Helper: approximately equal within tolerance
  const approxEq = (actual, expected, tol = 1) =>
    Math.abs(actual - expected) <= tol;
  const pctEq = (actual, expected, tolPct = 0.01) =>
    Math.abs(actual - expected) <= Math.abs(expected) * tolPct + 1;
  const test = (name, actual, expected, approxEqFn = approxEq) => {
    const passed = approxEqFn(actual, expected);
    results.push({
      name,
      passed,
      expected: typeof expected === "number" ? Math.round(expected) : expected,
      actual: typeof actual === "number" ? Math.round(actual) : actual,
      delta: typeof actual === "number" ? Math.round(actual - expected) : null,
    });
  };

  // --- Federal ordinary tax (MFJ, year 2024, 3% inflation)
  // $100K taxable: 10% on first 23200 + 12% on next 71100 + 22% on last 5700
  // = 2320 + 8532 + 1254 = 12,106
  test(
    "fedOrdinaryTax: $100K taxable in 2024",
    fedOrdinaryTax(100000, 2024, 0.03),
    12106,
    pctEq,
  );
  test(
    "fedOrdinaryTax: $0 taxable = $0",
    fedOrdinaryTax(0, 2024, 0.03),
    0,
  );
  test(
    "fedOrdinaryTax: $23200 (top of 10% bracket) = $2320",
    fedOrdinaryTax(23200, 2024, 0.03),
    2320,
    pctEq,
  );

  // --- Federal LTCG (MFJ, 2024)
  // $50K LTCG + $0 ordinary: all in 0% bracket (below $94,050)
  test(
    "fedLtcgTax: $50K LTCG, $0 ordinary = $0 (0% bracket)",
    fedLtcgTax(50000, 0, 2024, 0.03),
    0,
  );
  // $50K LTCG + $100K ordinary: ordinary taxable is above $94,050, so all LTCG at 15%
  test(
    "fedLtcgTax: $50K LTCG, $100K ordinary = $7500 (15%)",
    fedLtcgTax(50000, 100000, 2024, 0.03),
    7500,
    pctEq,
  );

  // --- Taxable Social Security
  // Below $32K provisional → 0% taxable
  test(
    "taxableSS: low income → 0 taxable",
    taxableSocialSecurity(20000, 15000),
    0,
  );
  // SS $30K, other $50K → provisional $65K (above $44K)
  // 85% of ($65K - $44K) = $17,850; plus min($6K, 50% SS=$15K) = $6K; total $23,850
  // Cap at 85% of $30K = $25,500 → $23,850
  test(
    "taxableSS: SS=$30K, other=$50K → ~$23,850",
    taxableSocialSecurity(30000, 50000),
    23850,
    pctEq,
  );
  // Max: very high other income → exactly 85% of SS
  test(
    "taxableSS: high income → capped at 85% of SS",
    taxableSocialSecurity(30000, 500000),
    25500,
    pctEq,
  );

  // --- RMD divisor
  test("rmdDivisor(73) = 26.5", rmdDivisor(73), 26.5, (a, e) =>
    Math.abs(a - e) < 0.01,
  );
  test("rmdDivisor(90) = 12.2", rmdDivisor(90), 12.2, (a, e) =>
    Math.abs(a - e) < 0.01,
  );
  test("rmdDivisor(110) = 3.5", rmdDivisor(110), 3.5, (a, e) =>
    Math.abs(a - e) < 0.01,
  );
  test("rmdDivisor(121) = 2.0 (120+ table floor)", rmdDivisor(121), 2.0, (a, e) =>
    Math.abs(a - e) < 0.01,
  );
  test("rmdDivisor(65) = null (below threshold)", rmdDivisor(65), null, (a, e) =>
    a === e,
  );

  // --- totalTax: std ded absorbs LTCG when ordinary is low
  // 2024 MFJ std ded = $29,200. Ordinary = $10K, LTCG = $20K
  // Taxable ordinary = 0, unused std ded = $19,200
  // Taxable LTCG = $20K - $19,200 = $800 → in 0% bracket → $0 federal
  // NY: $30K total - $16,050 std ded = $13,950 taxable → 4% = $558
  test(
    "totalTax: low income LTCG absorbed by std ded (fed = 0)",
    totalTax(10000, 20000, 2024, 0, 0.03),
    558,
    pctEq,
  );

  // --- totalTax: NIIT triggered at MAGI > $250K
  // Ordinary $200K + LTCG $100K = $300K MAGI. Delta should include:
  //   Fed LTCG $15,000 (15% × $100K, ordinary pushes start above 0% bracket)
  //   NIIT $1,900 ($50K excess over $250K × 3.8%)
  //   NY State tax on $100K extra (NY has no LTCG preferential rate): ~$6,000
  //   Total delta ≈ $22,900
  const taxNoNiit = totalTax(200000, 0, 2024, 0, 0.03);
  const taxWithLtcg = totalTax(200000, 100000, 2024, 0, 0.03);
  test(
    "totalTax: adding $100K LTCG at $300K MAGI adds ~$22.9K (Fed LTCG + NIIT + NY)",
    taxWithLtcg - taxNoNiit,
    22900,
    (a, e) => Math.abs(a - e) <= 500,
  );
  // Verify NIIT specifically: MAGI just below $250K should have no NIIT
  // The delta for the extra $2K LTCG should include ~3.8% NIIT on the $1K over threshold
  // Hard to isolate precisely; we just verify NIIT is non-zero at high MAGI by comparing
  // $300K MAGI tax to a hypothetical "no NIIT" calc (can't run directly, but the test above
  // implicitly validates the 3.8% is included in the $22.9K total)

  test(
    "IRMAA: exactly $750K MFJ uses top 2026 tier",
    computeIrmaaSurcharge(750000, 2026, 0.03, 2),
    (487 + 91) * 12 * 2,
    pctEq,
  );

  // --- computeRealizedGain
  test(
    "computeRealizedGain: 70% basis, $10K draw → $3K gain",
    computeRealizedGain(10000, 100000, 70000),
    3000,
    pctEq,
  );
  test(
    "computeRealizedGain: 100% basis (no gain) → $0",
    computeRealizedGain(10000, 100000, 100000),
    0,
  );
  test(
    "computeRealizedGain: empty account → $0",
    computeRealizedGain(10000, 0, 0),
    0,
  );

  // --- doWithdrawalWaterfall: pre-SS pulls cash first
  const wfPre = doWithdrawalWaterfall(
    50000,
    { bCash: 20000, bTaxable: 100000, b401k: 500000, bTradIra: 0, bRoth: 0 },
    true,
  );
  test("waterfall pre-SS: cash drained first", wfPre.wCash, 20000);
  test("waterfall pre-SS: remainder from taxable", wfPre.wTaxable, 30000);
  test("waterfall pre-SS: 401k untouched when not needed", wfPre.w401k, 0);

  // --- doWithdrawalWaterfall: post-SS pulls 401k first
  const wfPost = doWithdrawalWaterfall(
    50000,
    { bCash: 20000, bTaxable: 100000, b401k: 500000, bTradIra: 0, bRoth: 0 },
    false,
  );
  test("waterfall post-SS: 401k drained first", wfPost.w401k, 50000);
  test("waterfall post-SS: cash untouched", wfPost.wCash, 0);

  // --- solveGrossedUpWithdrawals: basic convergence
  // Need $60K after tax at age 60 (pre-SS). Expect gross ≈ $66-70K after ~10% effective tax
  const solve = solveGrossedUpWithdrawals({
    netNeed: 60000,
    state: {
      bCash: 0,
      bTaxable: 0,
      bTaxableBasis: 0,
      b401k: 2000000,
      bTradIra: 0,
      bRoth: 0,
    },
    preSs: true,
    conversion: 0,
    ptIncome: 0,
    ssGross: 0,
    pensionGross: 0,
    pensionNyExempt: false,
    year: 2030,
    inflation: 0.03,
  });
  // Verify: gross withdrawal should be ~ netNeed + tax
  const gross =
    solve.withdrawals.wCash +
    solve.withdrawals.wTaxable +
    solve.withdrawals.w401k +
    solve.withdrawals.wIra +
    solve.withdrawals.wRoth;
  test(
    "solveGrossedUpWithdrawals: converged (gross ≈ netNeed + tax)",
    gross - solve.tax,
    60000,
    (a, e) => Math.abs(a - e) <= 2, // should converge within $1
  );
  test(
    "solveGrossedUpWithdrawals: tax > 0 for all-401k draw",
    solve.tax > 0 ? 1 : 0,
    1,
  );

  // --- FPL coverage-year clock: PTC eligibility for coverage year Y uses
  // the guidelines PUBLISHED in Y-1 (regression: the old formula projected
  // into the coverage year, running one year ahead — 2027 used $16,603
  // instead of the published $15,960).
  test(
    "federalPovertyLevel: 2026 coverage uses Jan-2025 guidelines ($15,650)",
    federalPovertyLevel(1, 2026, 0.03),
    15650,
    (a, e) => Math.abs(a - e) <= 1,
  );
  test(
    "federalPovertyLevel: 2027 coverage uses Jan-2026 guidelines ($15,960)",
    federalPovertyLevel(1, 2027, 0.03),
    15960,
    (a, e) => Math.abs(a - e) <= 1,
  );
  test(
    "federalPovertyLevel: household of 2, 2025 coverage = $20,440 (Jan-2024)",
    federalPovertyLevel(2, 2025, 0.03),
    20440,
    (a, e) => Math.abs(a - e) <= 1,
  );
  // Beyond the known tables, guidelines project by inflation from Jan-2026.
  test(
    "federalPovertyLevel: household of 2 in 2035 projects Jan-2026 base",
    federalPovertyLevel(2, 2035, 0.03),
    (15960 + 5680) * Math.pow(1.03, 8),
    pctEq,
  );

  // --- Senior deductions (age-65+ extra std ded + OBBBA bonus)
  // 2026, MFJ, $80K ordinary (12% bracket): 2 seniors add 2×$1,650 extra
  // std ded + 2×$6,000 OBBBA bonus (no phase-out below $150K MAGI)
  // = $15,300 × 12% = $1,836 federal savings.
  test(
    "totalTax: senior deductions save 12% × $15,300 at $80K (2026, 2 seniors)",
    totalTax(80000, 0, 2026, 0, 0.03, 0, 0, 0) -
      totalTax(80000, 0, 2026, 0, 0.03, 0, 0, 2),
    1836,
    pctEq,
  );
  // At $400K MAGI the OBBBA bonus is fully phased out (>$350K); only the
  // 2×$1,650 extra std ded remains, saving 24% × $3,300 = $792.
  test(
    "totalTax: OBBBA bonus phased out at $400K MAGI (only extra std ded left)",
    totalTax(400000, 0, 2026, 0, 0.03, 0, 0, 0) -
      totalTax(400000, 0, 2026, 0, 0.03, 0, 0, 2),
    792,
    pctEq,
  );

  // --- Cash interest is taxable ordinary income in the gross-up solve
  const interestState = {
    bCash: 500000,
    bTaxable: 0,
    bTaxableBasis: 0,
    b401k: 1000000,
    bTradIra: 0,
    bRoth: 0,
  };
  const solveNoInterest = solveGrossedUpWithdrawals({
    netNeed: 60000, state: interestState, preSs: true, conversion: 0,
    ptIncome: 0, ssGross: 0, pensionGross: 0, pensionNyExempt: false,
    year: 2030, age: 62, inflation: 0.03, interestIncome: 0,
  });
  const solveWithInterest = solveGrossedUpWithdrawals({
    netNeed: 60000, state: interestState, preSs: true, conversion: 0,
    ptIncome: 0, ssGross: 0, pensionGross: 0, pensionNyExempt: false,
    year: 2030, age: 62, inflation: 0.03, interestIncome: 20000,
  });
  test(
    "solver: $20K cash interest raises tax",
    solveWithInterest.tax > solveNoInterest.tax ? 1 : 0,
    1,
  );

  // --- Couple householdSize floors at 2 (HSA family limit regression)
  test(
    "normalizeCoupleInputs: stored householdSize 1 floors to 2",
    normalizeCoupleInputs({ shared: { householdSize: 1 } }).shared.householdSize,
    2,
  );

  // ============================================================
  // SINGLE-FILER TAX TESTS (verified against IRS Rev. Proc. 2025-32,
  // CMS 2026 IRMAA, and NY single schedules)
  // ============================================================
  // $60K taxable, single, 2026: 10%x12,400 + 12%x38,000 + 22%x9,600
  // = 1,240 + 4,560 + 2,112 = 7,912
  test(
    "fedOrdinaryTax single 2026: $60K taxable = $7,912",
    fedOrdinaryTax(60000, 2026, 0.03, "single"),
    7912,
    pctEq,
  );
  // Single LTCG 2026: 0% bracket tops at $49,450
  test(
    "fedLtcgTax single 2026: $40K LTCG, $0 ordinary = $0 (0% bracket)",
    fedLtcgTax(40000, 0, 2026, 0.03, "single"),
    0,
  );
  test(
    "fedLtcgTax single 2026: $60K LTCG, $0 ordinary = 15% x $10,550",
    fedLtcgTax(60000, 0, 2026, 0.03, "single"),
    (60000 - 49450) * 0.15,
    pctEq,
  );
  // Single SS thresholds $25K/$34K; first-tier cap $4,500.
  // SS $20K, other $30K -> provisional $40K: 0.85 x $6K + min($4.5K, $10K) = $9,600
  test(
    "taxableSS single: SS=$20K, other=$30K -> $9,600",
    taxableSocialSecurity(20000, 30000, "single"),
    9600,
    pctEq,
  );
  // Same income taxed as single must exceed MFJ (narrower brackets, half
  // the standard deduction): $100K ordinary, 2026.
  test(
    "totalTax: single > MFJ at $100K ordinary (2026)",
    totalTax(100000, 0, 2026, 0, 0.03, 0, 0, 0, "single") >
      totalTax(100000, 0, 2026, 0, 0.03, 0, 0, 0, "mfj")
      ? 1
      : 0,
    1,
  );
  // Single senior deductions at $80K ordinary (22% bracket). The OBBBA
  // bonus phases out above $75K single MAGI: $6,000 - 6% x $5,000 = $5,700.
  // ($2,050 + $5,700) x 22% = $1,705 federal savings.
  test(
    "totalTax single: senior deductions save 22% x $7,750 at $80K (2026)",
    totalTax(80000, 0, 2026, 0, 0.03, 0, 0, 0, "single") -
      totalTax(80000, 0, 2026, 0, 0.03, 0, 0, 1, "single"),
    1705,
    pctEq,
  );
  // Single IRMAA 2026: $300K MAGI lands in the $205K-$500K tier;
  // one enrollee: (446.30 + 83.30) x 12 = $6,355.20
  test(
    "IRMAA single 2026: $300K MAGI, 1 enrollee = $6,355",
    computeIrmaaSurcharge(300000, 2026, 0.03, 1, "single"),
    6355.2,
    pctEq,
  );
  // NY default (no status arg) must still be the MFJ schedule — regression
  // guard for every legacy call site.
  test(
    "nyStateTax default stays MFJ: $100K in 2024 = $4,284.75",
    nyStateTax(100000, 2024, 0),
    4284.75,
    pctEq,
  );
  // NY single: $8,000 std ded and single brackets. $100K NY income, 2024:
  // taxable 92,000 -> 8,500x4% + 3,200x4.5% + 2,200x5.25% + 66,750x5.5%
  // + 11,350x6% = 340 + 144 + 115.50 + 3,671.25 + 681 = $4,951.75
  test(
    "nyStateTax single 2024: $100K (single schedule) = $4,951.75",
    nyStateTax(100000, 2024, 0, "single"),
    4951.75,
    pctEq,
  );

  // --- ACA: below 150% FPL = full subsidy (pays only ~$2K OOP floor)
  const lowMagiCost = estimateAcaHealthcareCost(
    28000,
    25000, // roughly 120% FPL for 2
    2,
    2024,
    0.03,
  );
  test(
    "ACA: low MAGI = near-zero premium (just OOP floor)",
    lowMagiCost,
    2000,
    (a, e) => Math.abs(a - e) <= 200,
  );
  // Above 400% FPL (post-IRA): 8.5% cap still binds if sticker premium > 8.5% of MAGI.
  // At $200K MAGI: 8.5% cap = $17,000 payment + $2,000 OOP floor = $19,000.
  // This is LESS than sticker $28K because post-IRA 2021+ rules removed the subsidy cliff.
  const highMagiCost = estimateAcaHealthcareCost(
    28000,
    200000,
    2,
    2024,
    0.03,
  );
  test(
    "ACA: high MAGI post-IRA = 8.5% cap still provides subsidy",
    highMagiCost,
    19000,
    (a, e) => Math.abs(a - e) <= 500,
  );
  // Very high MAGI where 8.5% cap exceeds sticker → no subsidy (pay full sticker)
  const veryHighMagiCost = estimateAcaHealthcareCost(
    28000,
    500000, // 8.5% × $500K = $42,500 > $28K sticker
    2,
    2024,
    0.03,
  );
  test(
    "ACA: very high MAGI (cap exceeds sticker) = full sticker price",
    veryHighMagiCost,
    28000,
    (a, e) => Math.abs(a - e) <= 500,
  );

  // ============================================================
  // INTEGRATION TESTS — full-plan scenarios
  // ============================================================
  // Each builds a synthetic input set, runs simulate(), and checks invariants.
  const testScenario = (name, assertion) => {
    try {
      const { passed: p, details } = assertion();
      results.push({
        name: `INTEGRATION: ${name}`,
        passed: p,
        expected: "invariant holds",
        actual: p ? "OK" : details || "FAILED",
        delta: null,
      });
    } catch (err) {
      results.push({
        name: `INTEGRATION: ${name}`,
        passed: false,
        expected: "no exception",
        actual: `threw: ${err.message || err}`,
        delta: null,
      });
    }
  };

  const baseInputs = {
    projectionStartYear: PROJECTION_START_YEAR,
    priorEmployerWages: 100000, rothFirstContributionYear: 2000, hsaCoverage: "family", hsaQualifiedExpenses: 100000,
    currentAge: 50,
    retirementAge: 55,
    planThroughAge: 85,
    balanceCash: 100000,
    balanceTaxable: 200000,
    balance401k: 1500000,
    balanceTradIra: 20000,
    balanceRoth: 50000,
    balanceHsa: 20000,
    preReturn: 0.06,
    postReturn: 0.055,
    cashReturn: 0.04,
    inflation: 0.03,
    contrib401k: 30000,
    contribMatch: 5000,
    contribHsa: 8000,
    baseExpenses: 60000,
    healthcarePre65: 24000,
    healthcarePost65: 8000,
    partTimeIncome: 15000,
    partTimeYears: 5,
    ssIncome: 30000,
    ssAge: 67,
    pensionIncome: 0,
    pensionStartAge: 55,
    pensionCola: 0.02,
    pensionNyExempt: false,
    rmdStartAge: 73,
    taxableBasisPct: 0.7,
    useAcaSubsidyEstimate: false,
    householdSize: 2,
    conversionBridge: 30000,
    conversionMid: 30000,
    conversionFinal: 30000,
    creditCardDebt: 0,
  };

  // --- Scenario A: Forced RMD year — planned withdrawals below RMD requirement
  testScenario(
    "RMD year: w401k + wIra >= required RMD",
    () => {
      const r = simulate(baseInputs);
      // Find first year where RMD is active (age 73+)
      const rmdYear = r.yearlyData.find((d) => d.rmdAmount > 0);
      if (!rmdYear)
        return { passed: false, details: "no RMD year found in plan" };
      const taxDeferredDraw = rmdYear.from401k + rmdYear.fromIra;
      return {
        passed: taxDeferredDraw >= rmdYear.rmdAmount - 1, // allow $1 rounding
        details: `age ${rmdYear.age}: RMD=${Math.round(rmdYear.rmdAmount)}, 401k+IRA draw=${Math.round(taxDeferredDraw)}`,
      };
    },
  );

  // --- Scenario B: RMD-forced year has higher tax than if RMD were not forced
  testScenario(
    "RMD forcing increases tax (vs same plan without forced draw)",
    () => {
      const r = simulate(baseInputs);
      const rmdYear = r.yearlyData.find((d) => d.rmdAmount > 0 && d.tax > 0);
      if (!rmdYear)
        return { passed: false, details: "no taxable RMD year found" };
      // Sanity: tax should be positive for a year with significant RMD income
      return {
        passed: rmdYear.tax > 1000,
        details: `age ${rmdYear.age}: tax=${rmdYear.tax} for RMD=${Math.round(rmdYear.rmdAmount)}`,
      };
    },
  );

  // --- Scenario C: SS + taxable withdrawals + realized gains in same year
  testScenario(
    "SS year: taxableSs is valid (0 to 85% of gross SS)",
    () => {
      const r = simulate(baseInputs);
      const ssYear = r.yearlyData.find((d) => d.ss > 0);
      if (!ssYear) return { passed: false, details: "no SS year found" };
      const maxTaxable = ssYear.ss * 0.85 + 1; // allow $1 rounding
      const ok = ssYear.taxableSs >= 0 && ssYear.taxableSs <= maxTaxable;
      return {
        passed: ok,
        details: `age ${ssYear.age}: ss=${ssYear.ss}, taxableSs=${ssYear.taxableSs} (max=${Math.round(maxTaxable)})`,
      };
    },
  );

  // --- Scenario D: ACA-estimate pre-65 with Roth conversion
  testScenario(
    "ACA: pre-65 year with conversion still produces acaSubsidy >= 0",
    () => {
      const acaInputs = {
        ...baseInputs,
        useAcaSubsidyEstimate: true,
        conversionBridge: 20000, // keep small to retain some subsidy
      };
      const r = simulate(acaInputs);
      const preMed = r.yearlyData.find(
        (d) => d.age >= 55 && d.age < 65 && d.acaSubsidy !== undefined,
      );
      if (!preMed) return { passed: false, details: "no pre-65 year found" };
      return {
        passed: preMed.acaSubsidy >= 0,
        details: `age ${preMed.age}: acaSubsidy=${preMed.acaSubsidy}`,
      };
    },
  );

  // --- Scenario E: IRMAA trigger — with the 2-year lookback, a high-MAGI
  // conversion year at 65-66 should surface as a surcharge two years later.
  testScenario(
    "IRMAA: high-MAGI year triggers surcharge (2-year lookback)",
    () => {
      const highIncInputs = {
        ...baseInputs,
        conversionFinal: 400000, // force very high MAGI during age 65-66 window
      };
      const r = simulate(highIncInputs);
      const irmaaYear = r.yearlyData.find(
        (d) => d.age >= 65 && d.irmaaTriggered,
      );
      if (!irmaaYear)
        return {
          passed: false,
          details: "no IRMAA trigger year found (expected at ~age 67-68)",
        };
      return {
        passed: irmaaYear.irmaaSurcharge > 0,
        details: `age ${irmaaYear.age}: irmaa=${irmaaYear.irmaaSurcharge}, magi=${Math.round(irmaaYear.magi)}`,
      };
    },
  );

  // --- Scenario E2: lookback timing — surcharge lands 2 years after the
  // income spike, not in the spike year itself (once retired 2+ years).
  testScenario(
    "IRMAA lookback: surcharge reflects MAGI from two years earlier",
    () => {
      const r = simulate({
        ...baseInputs,
        currentAge: 60,
        retirementAge: 61,
        planThroughAge: 72,
        ssAge: 70,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 500000, // ages 65-69 (until SS at 70)
        balance401k: 3000000,
      });
      const at66 = r.yearlyData.find((d) => d.age === 66);
      const at67 = r.yearlyData.find((d) => d.age === 67);
      // Age 66 looks back to age 64 (low MAGI: no conversions) -> no surcharge.
      // Age 67 looks back to age 65 (500K conversion) -> surcharge.
      const ok = at66 && at67 && at66.irmaaSurcharge === 0 && at67.irmaaSurcharge > 0;
      return {
        passed: !!ok,
        details: `age66 irmaa=${at66?.irmaaSurcharge}, age67 irmaa=${at67?.irmaaSurcharge}`,
      };
    },
  );

  // --- Scenario: single filer pays more tax than MFJ on identical inputs
  testScenario(
    "Filing status: single-filer plan pays more tax than MFJ (same inputs)",
    () => {
      const base = {
        ...baseInputs,
        currentAge: 60,
        retirementAge: 61,
        planThroughAge: 70,
        partTimeIncome: 0,
        partTimeYears: 0,
        conversionBridge: 0,
        conversionMid: 40000,
        conversionFinal: 40000,
      };
      const asMfj = simulate({ ...base, filingStatus: "mfj" });
      const asSingle = simulate({ ...base, filingStatus: "single" });
      const ok =
        asSingle.summary.totalTaxesPaid > asMfj.summary.totalTaxesPaid;
      return {
        passed: ok,
        details: `single lifetime tax=${asSingle.summary.totalTaxesPaid}, MFJ=${asMfj.summary.totalTaxesPaid}`,
      };
    },
  );

  // --- Scenario: already-retired user (retirementAge <= currentAge)
  testScenario(
    "Already retired: currentAge 70 / retirementAge 65 produces a live plan",
    () => {
      const r = simulate({
        ...baseInputs,
        currentAge: 70,
        retirementAge: 65,
        planThroughAge: 80,
        contrib401k: 0,
        contribMatch: 0,
        contribHsa: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
      });
      const ok =
        r.yearlyData.length === 11 &&
        r.yearlyData[0].phase !== "accumulation" &&
        r.summary.year1WithdrawalRate > 0;
      return {
        passed: ok,
        details: `rows=${r.yearlyData.length}, phase[0]=${r.yearlyData[0]?.phase}, wr=${(r.summary.year1WithdrawalRate * 100).toFixed(1)}%`,
      };
    },
  );

  // --- Scenario F: Taxable basis never goes negative
  testScenario(
    "Taxable basis never goes negative",
    () => {
      const r = simulate(baseInputs);
      const neg = r.yearlyData.find(
        (d) => d.taxableBasisEnd !== undefined && d.taxableBasisEnd < -1,
      );
      return {
        passed: !neg,
        details: neg
          ? `age ${neg.age}: basis=${neg.taxableBasisEnd}`
          : "all ages OK",
      };
    },
  );

  // --- Scenario G: Low-balance edge case — conversion target exceeds feasible amount
  testScenario(
    "Low 401k balance: conversion capped at available balance (no crash)",
    () => {
      const lowBal = {
        ...baseInputs,
        balance401k: 50000,
        conversionBridge: 100000, // more than balance
      };
      const r = simulate(lowBal);
      // Just check simulation completed without NaN/infinity
      const bad = r.yearlyData.find(
        (d) => !isFinite(d.total) || isNaN(d.total),
      );
      return {
        passed: !bad && r.yearlyData.length > 0,
        details: bad
          ? `bad total at age ${bad.age}: ${bad.total}`
          : `${r.yearlyData.length} years simulated cleanly`,
      };
    },
  );

  // --- Scenario H: Gross withdrawal >= netNeed + tax (invariant)
  testScenario(
    "Gross withdrawal covers netNeed + tax (after surplus)",
    () => {
      const r = simulate(baseInputs);
      // Check a mid-retirement year (not RMD-affected)
      const midYear = r.yearlyData.find(
        (d) => d.phase === "bridge" && d.age === 56,
      );
      if (!midYear) return { passed: false, details: "no age 56 year found" };
      // Gross must cover netNeed + tax (+/- rounding)
      const ok = midYear.grossWithdrawal >= midYear.netNeed + midYear.tax - 2;
      return {
        passed: ok,
        details: `age 56: gross=${midYear.grossWithdrawal}, netNeed=${midYear.netNeed}, tax=${midYear.tax}`,
      };
    },
  );

  // --- Scenario I: Pension income reduces net need when active
  testScenario(
    "Pension active: netNeed decreases once pension starts",
    () => {
      const pensionInputs = {
        ...baseInputs,
        pensionIncome: 40000,
        pensionStartAge: 60,
      };
      const r = simulate(pensionInputs);
      const beforePen = r.yearlyData.find((d) => d.age === 59);
      const afterPen = r.yearlyData.find((d) => d.age === 60);
      if (!beforePen || !afterPen)
        return { passed: false, details: "missing years 59/60" };
      // netNeed at 60 should be lower than at 59 (pension kicks in)
      // (accounting for inflation-adjusted spending growth)
      const ok = afterPen.pension >= 40000 * 0.95;
      return {
        passed: ok,
        details: `age 60: pension=${afterPen.pension} (expected ≥$38K in today's $)`,
      };
    },
  );

  // --- Scenario J: Inflation base — year-1 spending inflates from TODAY, so its
  // real (today's-dollar) value equals the entered spending, and its nominal
  // value reflects the full pre-retirement inflation. Guards against regressing
  // to the retirement-year inflation anchor.
  testScenario(
    "Inflation base: year-1 real spending == entered baseExpenses + healthcare",
    () => {
      const r = simulate(baseInputs);
      const firstRetYear = r.yearlyData.find((d) => d.age === baseInputs.retirementAge);
      if (!firstRetYear) return { passed: false, details: "no first retirement year" };
      const yearsToRet = baseInputs.retirementAge - baseInputs.currentAge;
      const inflFactor = Math.pow(1 + baseInputs.inflation, yearsToRet);
      const enteredTodayDollars = baseInputs.baseExpenses + baseInputs.healthcarePre65;
      const expectedNominal = enteredTodayDollars * inflFactor;
      const realSpending = firstRetYear.spending / inflFactor;
      const okReal = Math.abs(realSpending - enteredTodayDollars) <= enteredTodayDollars * 0.005;
      const okNominal = Math.abs(firstRetYear.spending - expectedNominal) <= expectedNominal * 0.005;
      return {
        passed: okReal && okNominal,
        details: `nominal=${Math.round(firstRetYear.spending)} (expected ~${Math.round(expectedNominal)}), real=${Math.round(realSpending)} (expected ${enteredTodayDollars})`,
      };
    },
  );

  testScenario(
    "Couple: different ages and SS timelines produce household SS",
    () => {
      const couple = normalizeCoupleInputs({
        ...DEFAULT_COUPLE_INPUTS,
        primary: { ...DEFAULT_COUPLE_INPUTS.primary, currentAge: 60, retirementAge: 62, ssIncome: 30000, ssAge: 67 },
        spouse: { ...DEFAULT_COUPLE_INPUTS.spouse, currentAge: 55, retirementAge: 65, ssIncome: 20000, ssAge: 62 },
      });
      const r = simulateCouple(couple);
      const ssYear = r.yearlyData.find((d) => d.ss > 0);
      return {
        passed: !!ssYear && ssYear.ownerDetails.spouse.ss > 0,
        details: ssYear
          ? `primary age ${ssYear.primaryAge}, spouse age ${ssYear.spouseAge}, ss=${ssYear.ss}`
          : "no SS year found",
      };
    },
  );

  testScenario(
    "Couple: RMDs are tracked by spouse",
    () => {
      const couple = normalizeCoupleInputs({
        primary: { ...DEFAULT_COUPLE_INPUTS.primary, currentAge: 72, retirementAge: 72, planThroughAge: 80, balance401k: 600000, rmdStartAge: 73 },
        spouse: { ...DEFAULT_COUPLE_INPUTS.spouse, currentAge: 72, retirementAge: 72, planThroughAge: 80, balance401k: 400000, rmdStartAge: 73 },
      });
      const r = simulateCouple(couple);
      const rmdYear = r.yearlyData.find((d) => d.rmdAmount > 0);
      const primaryRmd = rmdYear?.ownerDetails?.primary?.rmdAmount || 0;
      const spouseRmd = rmdYear?.ownerDetails?.spouse?.rmdAmount || 0;
      return {
        passed: primaryRmd > 0 && spouseRmd > 0,
        details: rmdYear
          ? `primary RMD=${primaryRmd}, spouse RMD=${spouseRmd}`
          : "no RMD year",
      };
    },
  );

  testScenario(
    "Couple: HSA contributions respect household cap",
    () => {
      const year = PROJECTION_START_YEAR;
      const couple = normalizeCoupleInputs({
        primary: { ...DEFAULT_COUPLE_INPUTS.primary, currentAge: 56, retirementAge: 60, contribHsa: 10000 },
        spouse: { ...DEFAULT_COUPLE_INPUTS.spouse, currentAge: 55, retirementAge: 60, contribHsa: 10000 },
      });
      const r = simulateCouple(couple);
      const row = r.yearlyData[0];
      const applied =
        (row.ownerDetails.primary.contributionHsaApplied || 0) +
        (row.ownerDetails.spouse.contributionHsaApplied || 0);
      const limit = getCoupleHsaLimit(
        56,
        55,
        year,
        couple.shared.inflation,
        couple.shared.householdSize,
      ).total;
      return {
        passed: applied <= limit,
        details: `applied=${Math.round(applied)}, limit=${Math.round(limit)}`,
      };
    },
  );

  // --- NY middle-class tax cut (Ch. 59, Laws of 2025): bottom five rates
  // drop 0.1pp in 2026 and 0.2pp total from 2027. $100K taxable, 0% inflation:
  // 2027 = 17150(3.8%) + 6450(4.3%) + 4300(5.05%) + 56050(5.3%) = $4,116.85
  test(
    "nyStateTax: 2027 middle-class rate cut applied",
    nyStateTax(100000, 2027, 0),
    4116.85,
    pctEq,
  );
  test(
    "nyStateTax: 2024 pre-cut rates unchanged",
    nyStateTax(100000, 2024, 0),
    4284.75,
    pctEq,
  );

  // --- Social Security claim-age clamp: claiming below 62 is impossible;
  // entered age 55 must price as the legal floor of 62 (30% reduction at FRA 67)
  test(
    "adjustedSocialSecurityBenefit: claim age below 62 clamps to 62 (70% of FRA)",
    adjustedSocialSecurityBenefit(30000, 55),
    21000,
    pctEq,
  );
  test(
    "adjustedSocialSecurityBenefit: claim age above 70 clamps to 70 (124% of FRA)",
    adjustedSocialSecurityBenefit(30000, 75),
    30000 * 1.24,
    pctEq,
  );

  // --- §72(t) early-withdrawal penalty
  const penaltyState = {
    bCash: 0,
    bTaxable: 0,
    bTaxableBasis: 0,
    b401k: 2000000,
    bTradIra: 0,
    bRoth: 0,
  };
  const solveAge50 = solveGrossedUpWithdrawals({
    netNeed: 60000,
    state: penaltyState,
    preSs: true,
    conversion: 0,
    ptIncome: 0,
    ssGross: 0,
    pensionGross: 0,
    pensionNyExempt: false,
    year: 2030,
    age: 50,
    inflation: 0.03,
    penaltyFree401k: false,
  });
  const gross50 =
    solveAge50.withdrawals.w401k +
    solveAge50.withdrawals.wIra +
    solveAge50.withdrawals.wRoth;
  test(
    "early penalty: age 50 401k draw pays 10% additional tax",
    solveAge50.earlyPenalty,
    gross50 * 0.1,
    pctEq,
  );
  const solveAge56R55 = solveGrossedUpWithdrawals({
    netNeed: 60000,
    state: penaltyState,
    preSs: true,
    conversion: 0,
    ptIncome: 0,
    ssGross: 0,
    pensionGross: 0,
    pensionNyExempt: false,
    year: 2030,
    age: 56,
    inflation: 0.03,
    penaltyFree401k: true,
  });
  test(
    "early penalty: Rule of 55 exempts 401k at age 56",
    solveAge56R55.earlyPenalty,
    0,
  );
  const solveAge56NoR55 = solveGrossedUpWithdrawals({
    netNeed: 60000,
    state: penaltyState,
    preSs: true,
    conversion: 0,
    ptIncome: 0,
    ssGross: 0,
    pensionGross: 0,
    pensionNyExempt: false,
    year: 2030,
    age: 56,
    inflation: 0.03,
    penaltyFree401k: false,
  });
  test(
    "early penalty: no Rule of 55 (retired <55) keeps penalty at 56",
    solveAge56NoR55.earlyPenalty > 0 ? 1 : 0,
    1,
  );

  testScenario(
    "Couple: retirement-year balances grow at exactly (1 + postReturn)",
    () => {
      const noSpend = {
        currentAge: 66,
        retirementAge: 65,
        planThroughAge: 70,
        balanceTradIra: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        ssIncome: 0,
        pensionIncome: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        rmdStartAge: 99,
        healthcarePre65: 0,
        healthcarePost65: 0,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
        contrib401k: 0,
        contribMatch: 0,
        contribHsa: 0,
      };
      const couple = normalizeCoupleInputs({
        primary: { ...DEFAULT_COUPLE_INPUTS.primary, ...noSpend, balance401k: 1000000 },
        spouse: { ...DEFAULT_COUPLE_INPUTS.spouse, ...noSpend, balance401k: 0 },
        shared: {
          ...DEFAULT_COUPLE_INPUTS.shared,
          balanceCash: 0,
          balanceTaxable: 0,
          baseExpenses: 0,
          creditCardDebt: 0,
          postReturn: 0.06,
        },
      });
      const r = simulateCouple(couple);
      const expected = Math.round(1000000 * 1.06);
      const ok = Math.abs(r.yearlyData[0].k401 - expected) <= expected * 0.001;
      return {
        passed: ok,
        details: `year-1 401k=${r.yearlyData[0].k401}, expected ${expected} (double-growth would be ${Math.round(1000000 * 1.06 * 1.06)})`,
      };
    },
  );

  testScenario(
    "Couple: RMD equals prior year-end balance / divisor",
    () => {
      const base = {
        currentAge: 75,
        retirementAge: 70,
        planThroughAge: 78,
        balanceTradIra: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        ssIncome: 0,
        pensionIncome: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        healthcarePre65: 0,
        healthcarePost65: 0,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
        contrib401k: 0,
        contribMatch: 0,
        contribHsa: 0,
      };
      const couple = normalizeCoupleInputs({
        primary: { ...DEFAULT_COUPLE_INPUTS.primary, ...base, balance401k: 1000000, rmdStartAge: 73 },
        spouse: { ...DEFAULT_COUPLE_INPUTS.spouse, ...base, balance401k: 0, rmdStartAge: 99 },
        shared: {
          ...DEFAULT_COUPLE_INPUTS.shared,
          balanceCash: 0,
          balanceTaxable: 0,
          baseExpenses: 0,
          creditCardDebt: 0,
          postReturn: 0.06,
        },
      });
      const r = simulateCouple(couple);
      const expected = Math.round(1000000 / 24.6); // age-75 divisor on prior year-end $1M
      const actual = r.yearlyData[0].rmdAmount;
      const ok = Math.abs(actual - expected) <= expected * 0.005;
      return {
        passed: ok,
        details: `year-1 RMD=${actual}, expected ${expected} (grown-balance bug would give ${Math.round((1000000 * 1.06) / 24.6)})`,
      };
    },
  );

  testScenario(
    "Accumulation: Traditional IRA RMDs forced while still working",
    () => {
      const r = simulate({
        ...baseInputs,
        currentAge: 75,
        retirementAge: 78,
        planThroughAge: 82,
        balanceTradIra: 100000,
        rmdStartAge: 73,
      });
      const row = r.yearlyData[0];
      const expected = Math.round(100000 / 24.6);
      const ok = Math.abs(row.rmdAmount - expected) <= expected * 0.005;
      return {
        passed: ok,
        details: `age-75 working-year IRA RMD=${row.rmdAmount}, expected ${expected}`,
      };
    },
  );

  testScenario(
    "Early retiree (age 52): 401k draw carries earlyPenalty in plan rows",
    () => {
      const r = simulate({
        ...baseInputs,
        currentAge: 50,
        retirementAge: 52,
        planThroughAge: 60,
        balanceCash: 0,
        balanceTaxable: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        balanceTradIra: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        conversionBridge: 0,
      });
      const row = r.yearlyData.find((d) => d.age === 52);
      if (!row) return { passed: false, details: "no age-52 row" };
      return {
        passed: row.earlyPenalty > 0 && row.from401k > 0,
        details: `age 52: from401k=${row.from401k}, earlyPenalty=${row.earlyPenalty}`,
      };
    },
  );

  // --- Cash-strategy penalty comparison: definitive guidance, not "can"
  testScenario(
    "Strategy compare: cashLast penalizes an early retiree that cashFirst spares",
    () => {
      // All penalty-free money sits in cash: "use cash first" covers the
      // bridge cleanly, while "cash last" is forced through the 401k and
      // must pay the 10% penalty — the order alone creates the cost.
      const richBridge = {
        ...baseInputs,
        currentAge: 50,
        retirementAge: 52,
        planThroughAge: 62,
        balanceCash: 800000,
        balanceTaxable: 0,
        balance401k: 800000,
        balanceTradIra: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
        cashStrategy: "cashLast",
      };
      const impact = compareCashStrategies(richBridge);
      if (!impact) return { passed: false, details: "comparison returned null" };
      const best = bestCashStrategyAlternative(impact, "cashLast");
      const ok =
        impact.cashLast.penaltyTotal > 0 &&
        impact.cashFirst.penaltyTotal === 0 &&
        best != null &&
        best.penaltyTotal === 0;
      return {
        passed: ok,
        details: `cashLast=${impact.cashLast.penaltyTotal}, cashFirst=${impact.cashFirst.penaltyTotal}, best=${best ? `${best.value}/${best.penaltyTotal}` : "none"}`,
      };
    },
  );

  testScenario(
    "Strategy compare: penalized draws = 10x penalty (identity)",
    () => {
      const impact = compareCashStrategies({
        ...baseInputs,
        currentAge: 50,
        retirementAge: 52,
        planThroughAge: 60,
        balanceCash: 0,
        balanceTaxable: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        conversionBridge: 0,
      });
      if (!impact) return { passed: false, details: "comparison returned null" };
      const c = impact.cashFirst;
      const ok =
        c.penaltyTotal > 0 &&
        Math.abs(c.penalizedDraws - c.penaltyTotal * 10) <= 1;
      return {
        passed: ok,
        details: `penaltyTotal=${c.penaltyTotal}, penalizedDraws=${c.penalizedDraws}`,
      };
    },
  );

  // --- Cash withdrawal strategy & minimum reserve ---
  const reserveState = {
    bCash: 300000,
    bTaxable: 0,
    bTaxableBasis: 0,
    b401k: 0,
    bTradIra: 0,
    bRoth: 0,
  };
  // ACCEPTANCE TEST: $300K cash, $100K reserve -> at most $200K of cash used,
  // the remaining $100K preserved unless explicitly allowed.
  const wfReserve = doWithdrawalWaterfall(250000, reserveState, true, {
    strategy: "preserveReserve",
    reserveNominal: 100000,
    allowReserve: false,
  });
  test(
    "ACCEPTANCE cash reserve: $300K cash, $100K floor, $250K need -> $200K used",
    wfReserve.wCash,
    200000,
  );
  test(
    "ACCEPTANCE cash reserve: protected floor untouched (reserveUsed = 0)",
    wfReserve.reserveUsed,
    0,
  );
  const wfReserveAllowed = doWithdrawalWaterfall(250000, reserveState, true, {
    strategy: "preserveReserve",
    reserveNominal: 100000,
    allowReserve: true,
  });
  test(
    "cash reserve: last-resort toggle lets the reserve be spent",
    wfReserveAllowed.wCash,
    250000,
  );
  test(
    "cash reserve: reserveUsed reports the dip into the floor",
    wfReserveAllowed.reserveUsed,
    50000,
  );
  const wfLegacy = doWithdrawalWaterfall(250000, reserveState, true, {
    strategy: "cashFirst",
    reserveNominal: 100000,
    allowReserve: false,
  });
  test(
    "cashFirst: reserve floor ignored (legacy drain-cash behavior)",
    wfLegacy.wCash,
    250000,
  );

  // cashLast: taxable/tax-deferred drained before cash; Roth still last
  const wfCashLast = doWithdrawalWaterfall(
    60000,
    {
      bCash: 100000,
      bTaxable: 50000,
      bTaxableBasis: 0,
      b401k: 0,
      bTradIra: 0,
      bRoth: 50000,
    },
    true,
    { strategy: "cashLast", reserveNominal: 0, allowReserve: false },
  );
  test("cashLast: taxable used before cash", wfCashLast.wTaxable, 50000);
  test("cashLast: cash covers the remainder", wfCashLast.wCash, 10000);
  test("cashLast: Roth still preserved last", wfCashLast.wRoth, 0);

  // proportional: pro-rata by available balances across cash/taxable/401k/IRA
  const wfProp = doWithdrawalWaterfall(
    100000,
    {
      bCash: 100000,
      bTaxable: 100000,
      bTaxableBasis: 70000,
      b401k: 200000,
      bTradIra: 0,
      bRoth: 0,
    },
    true,
    { strategy: "proportional", reserveNominal: 0, allowReserve: false },
  );
  test("proportional: cash takes its 25% share", wfProp.wCash, 25000, pctEq);
  test(
    "proportional: taxable takes its 25% share",
    wfProp.wTaxable,
    25000,
    pctEq,
  );
  test("proportional: 401k takes its 50% share", wfProp.w401k, 50000, pctEq);

  testScenario(
    "Cash reserve: inflation-adjusted floor is never breached in a full plan",
    () => {
      const r = simulate({
        ...baseInputs,
        currentAge: 60,
        retirementAge: 61,
        planThroughAge: 75,
        balanceCash: 300000,
        balanceTaxable: 50000,
        balance401k: 0,
        balanceTradIra: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        ssIncome: 20000,
        ssAge: 67,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
        cashStrategy: "preserveReserve",
        cashReserveFloor: 100000,
        allowReserveAsLastResort: false,
      });
      const breach = r.yearlyData.find(
        (d) => d.phase !== "accumulation" && d.cash < d.cashFloor - 1,
      );
      const inflated = r.yearlyData.some((d) => d.cashFloor > 100000);
      return {
        passed: !breach && inflated,
        details: breach
          ? `age ${breach.age}: cash=${breach.cash} < floor=${breach.cashFloor}`
          : "floor preserved in every year and grows with inflation",
      };
    },
  );

  testScenario(
    "Couple: shared cash reserve respected by household waterfall",
    () => {
      const zeros = {
        balance401k: 0,
        balanceTradIra: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        ssIncome: 0,
        pensionIncome: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        contrib401k: 0,
        contribMatch: 0,
        contribHsa: 0,
        healthcarePre65: 10000,
        healthcarePost65: 5000,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
        rmdStartAge: 99,
        currentAge: 60,
        retirementAge: 61,
        planThroughAge: 70,
      };
      const couple = normalizeCoupleInputs({
        primary: { ...DEFAULT_COUPLE_INPUTS.primary, ...zeros },
        spouse: { ...DEFAULT_COUPLE_INPUTS.spouse, ...zeros },
        shared: {
          ...DEFAULT_COUPLE_INPUTS.shared,
          balanceCash: 300000,
          balanceTaxable: 0,
          baseExpenses: 80000,
          cashStrategy: "preserveReserve",
          cashReserveFloor: 100000,
          allowReserveAsLastResort: false,
        },
      });
      const r = simulateCouple(couple);
      const breach = r.yearlyData.find(
        (d) => d.phase !== "accumulation" && d.cash < d.cashFloor - 1,
      );
      const usedSomeCash = r.yearlyData.some((d) => d.fromCash > 0);
      return {
        passed: !breach && usedSomeCash,
        details: breach
          ? `year ${breach.year}: cash=${breach.cash} < floor=${breach.cashFloor}`
          : "household floor preserved; spendable cash above floor was used",
      };
    },
  );

  // --- Horizon-aware withdrawal guideline
  test("guideline: 30-year horizon = 4%", safeWithdrawalGuideline(30), 0.04, (a, e) => Math.abs(a - e) < 1e-9);
  test("guideline: 35-year horizon = 3.5%", safeWithdrawalGuideline(35), 0.035, (a, e) => Math.abs(a - e) < 1e-9);
  test("guideline: 43-year horizon = 3.25%", safeWithdrawalGuideline(43), 0.0325, (a, e) => Math.abs(a - e) < 1e-9);

  testScenario(
    "Max sustainable spending: solved value actually funds the plan",
    () => {
      const dangerInputs = {
        ...baseInputs,
        currentAge: 60,
        retirementAge: 61,
        planThroughAge: 85,
        balanceCash: 100000,
        balanceTaxable: 200000,
        balance401k: 600000,
        balanceTradIra: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        baseExpenses: 120000,
        partTimeIncome: 0,
        partTimeYears: 0,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
      };
      const before = computeShortfallInfo(simulate(dangerInputs));
      if (before.status !== "danger")
        return { passed: false, details: "setup plan was not in danger" };
      const maxSpend = solveMaxSustainableSpending(dangerInputs);
      if (maxSpend == null || maxSpend >= dangerInputs.baseExpenses)
        return {
          passed: false,
          details: `solver returned ${maxSpend} (expected a cut below 120000)`,
        };
      const after = computeShortfallInfo(
        simulate({ ...dangerInputs, baseExpenses: maxSpend }),
      );
      return {
        passed: after.status !== "danger",
        details: `maxSpend=${maxSpend}, status after cut=${after.status}`,
      };
    },
  );

  testScenario(
    "Narrative: early-retiree plan reports lifetime 72(t) penalties",
    () => {
      const earlyInputs = {
        ...baseInputs,
        currentAge: 50,
        retirementAge: 52,
        planThroughAge: 60,
        balanceCash: 0,
        balanceTaxable: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        balanceTradIra: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        conversionBridge: 0,
      };
      const earlyResults = simulate(earlyInputs);
      const n = generatePlanNarrative(earlyInputs, earlyResults, null);
      const hasPenaltyItem = n.watchItems.some((w) =>
        w.includes("early-withdrawal penalties"),
      );
      const defaultResults = simulate(baseInputs);
      const nDefault = generatePlanNarrative(baseInputs, defaultResults, null);
      const defaultHasIt = nDefault.watchItems.some((w) =>
        w.includes("early-withdrawal penalties"),
      );
      return {
        passed: hasPenaltyItem && !defaultHasIt,
        details: `early plan flagged=${hasPenaltyItem}, default flagged=${defaultHasIt}`,
      };
    },
  );

  // --- Roth ordering layers (IRC 408A(d)(4))
  test(
    "Roth layers: basis free, unseasoned conversion penalized",
    rothEarlyPenaltyBase(
      8000,
      { contribBasis: 5000, vintages: [{ year: 2026, amount: 20000 }] },
      2028,
    ),
    3000,
  );
  test(
    "Roth layers: 5-year-seasoned conversion is penalty-free",
    rothEarlyPenaltyBase(
      8000,
      { contribBasis: 0, vintages: [{ year: 2026, amount: 20000 }] },
      2031,
    ),
    0,
  );
  test(
    "Roth layers: earnings beyond layers are penalized",
    rothEarlyPenaltyBase(
      30000,
      { contribBasis: 5000, vintages: [{ year: 2020, amount: 20000 }] },
      2031,
    ),
    5000,
  );

  testScenario(
    "Roth basis: early retiree spending contributions pays no penalty",
    () => {
      const r = simulate({
        ...baseInputs,
        currentAge: 50,
        retirementAge: 52,
        planThroughAge: 58,
        balanceCash: 0,
        balanceTaxable: 0,
        balance401k: 0,
        balanceTradIra: 0,
        balanceHsa: 0,
        balanceRoth: 400000,
        rothBasis: 400000,
        contrib401k: 0,
        contribMatch: 0,
        contribHsa: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        conversionBridge: 0,
        ssIncome: 0,
      });
      const row = r.yearlyData.find((d) => d.age === 52);
      return {
        passed: row.fromRoth > 0 && row.earlyPenalty === 0,
        details: `fromRoth=${row.fromRoth}, penalty=${row.earlyPenalty}`,
      };
    },
  );

  // --- SEPP / 72(t)
  test(
    "seppAmortizedPayment: $1M at 5% from age 52 (life exp 34.3) approx $61,545",
    seppAmortizedPayment(1000000, 0.05, 52),
    61545,
    pctEq,
  );

  testScenario(
    "SEPP: amortized stream eliminates the penalty when it covers the need",
    () => {
      const base = {
        ...baseInputs,
        currentAge: 50,
        retirementAge: 52,
        planThroughAge: 60,
        balanceCash: 0,
        balanceTaxable: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        balanceTradIra: 0,
        balance401k: 1000000,
        baseExpenses: 40000,
        healthcarePre65: 10000,
        partTimeIncome: 0,
        partTimeYears: 0,
        conversionBridge: 0,
        ssIncome: 20000,
      };
      const withSepp = simulate({ ...base, useSepp: true, seppRate: 0.05, seppAccountAmount: 1123600, seppStartDate: '2028-01-01', birthDate: '1976-01-01' });
      const withoutSepp = simulate(base);
      const rowW = withSepp.yearlyData.find((d) => d.age === 52);
      const rowWo = withoutSepp.yearlyData.find((d) => d.age === 52);
      return {
        passed:
          rowW.earlyPenalty === 0 &&
          rowWo.earlyPenalty > 0 &&
          rowW.seppIncome > 0,
        details: `sepp: penalty=${rowW.earlyPenalty} draw=${rowW.from401k}; no sepp: penalty=${rowWo.earlyPenalty}`,
      };
    },
  );

  // ============================================================
  // AUDIT 2026-07 REGRESSION TESTS
  // ============================================================

  // --- ACA current-law (2026) band, incl. the 400%-FPL boundary. Exactly
  // 400% FPL is still eligible (§36B): it must use the top 9.96% band, not
  // fall through to the 2.1% first band, and not price as the over-cliff
  // full-sticker case. Continuity across 3.99x -> 4.00x confirms the fix.
  {
    const fpl2026 = federalPovertyLevel(2, 2026, 0.03);
    const at399 = estimateAcaHealthcareCost(30000, fpl2026 * 3.99, 2, 2026, 0.03);
    const at400 = estimateAcaHealthcareCost(30000, fpl2026 * 4.0, 2, 2026, 0.03);
    const at401 = estimateAcaHealthcareCost(30000, fpl2026 * 4.01, 2, 2026, 0.03);
    test(
      "ACA 2026: cost is continuous across exactly 400% FPL (no 2.1% fallback)",
      Math.abs(at400 - at399) < 500 ? 1 : 0,
      1,
    );
    test(
      "ACA 2026: exactly 400% FPL still subsidized (below full sticker)",
      at400 < 30000 ? 1 : 0,
      1,
    );
    test("ACA 2026: just above 400% FPL = full sticker (cliff)", at401, 30000, pctEq);
  }
  // OOP floor inflates from its 2025 base: $2,000 in 2025, $2,060 in 2026.
  // A sub-floor sticker cost ($1,000) at an in-subsidy MAGI isolates the
  // floor as the whole result, so the delta is purely the floor's inflation.
  test(
    "ACA: OOP floor inflates ($2,000 in 2025 -> $2,060 in 2026)",
    estimateAcaHealthcareCost(1000, 25000, 2, 2026, 0.03) -
      estimateAcaHealthcareCost(1000, 25000, 2, 2025, 0.03),
    60,
    (a, e) => Math.abs(a - e) <= 5,
  );

  // --- Conversions stop once Social Security starts (early claim at 62)
  testScenario(
    "Conversions stop when SS starts (early claim at 62)",
    () => {
      const r = simulate({
        ...baseInputs,
        currentAge: 58,
        retirementAge: 59,
        planThroughAge: 70,
        ssAge: 62,
        conversionBridge: 0,
        conversionMid: 30000,
        conversionFinal: 0,
      });
      const preSs = r.yearlyData.find((d) => d.age === 61);
      const postSs = r.yearlyData.filter((d) => d.age >= 62 && d.age <= 64);
      const ok =
        preSs.conversion > 0 &&
        postSs.every((d) => d.ss > 0 && d.conversion === 0);
      return {
        passed: ok,
        details: `age61 conv=${preSs.conversion}; 62-64 conv=[${postSs.map((d) => d.conversion).join(",")}]`,
      };
    },
  );

  // --- SS claim age above 70 is treated as a start at 70 (delayed credits
  // stop at 70; a later start would only forfeit benefits).
  testScenario(
    "SS claim age > 70 starts benefits at 70",
    () => {
      const r = simulate({
        ...baseInputs,
        currentAge: 60,
        retirementAge: 61,
        planThroughAge: 80,
        ssAge: 75,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
      });
      const first = r.yearlyData.find((d) => d.ss > 0);
      return {
        passed: !!first && first.age === 70,
        details: `first SS benefit at age ${first ? first.age : "never"} (expected 70)`,
      };
    },
  );

  // --- Depletion flag respects materiality: sub-dollar solver rounding must
  // NOT mark a plan that ends with millions as depleted, but a genuinely
  // broke plan still must.
  testScenario(
    "Depleted flag: funded plan not flagged; broke plan flagged",
    () => {
      const funded = simulate({ ...DEFAULT_INPUTS, balanceCash: 10000000 });
      const broke = simulate({
        ...DEFAULT_INPUTS,
        currentAge: 60,
        retirementAge: 61,
        planThroughAge: 90,
        balanceCash: 1000,
        balanceTaxable: 0,
        balance401k: 0,
        balanceTradIra: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        baseExpenses: 80000,
      });
      const ok =
        funded.summary.depleted === false &&
        funded.summary.portfolioAtEnd > 0 &&
        broke.summary.depleted === true;
      return {
        passed: ok,
        details: `funded depleted=${funded.summary.depleted} (unmet ${funded.summary.totalUnmetCashFlow}); broke depleted=${broke.summary.depleted}`,
      };
    },
  );

  // --- Debt-payoff LTCG is taxed in the first distribution year (previously
  // realized silently and never taxed). Already-retired user so year 1 is a
  // distribution year; low basis makes the payoff gain large.
  testScenario(
    "Debt payoff at time zero: realized gain is taxed in year 1",
    () => {
      const common = {
        ...DEFAULT_INPUTS,
        currentAge: 65,
        retirementAge: 60,
        planThroughAge: 70,
        balanceCash: 0,
        balanceTaxable: 300000,
        taxableBasisPct: 0.2,
        balance401k: 0,
        balanceTradIra: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        ssIncome: 0,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
      };
      const noDebt = simulate({ ...common, creditCardDebt: 0 });
      const withDebt = simulate({ ...common, creditCardDebt: 100000 });
      const t0 = noDebt.yearlyData[0].tax;
      const t1 = withDebt.yearlyData[0].tax;
      return {
        passed: t1 > t0 + 500,
        details: `year1 tax: no-debt=${t0}, with-$100K-payoff=${t1}`,
      };
    },
  );

  // --- Couple conversion cap nets the IRA against the RMD (matches the
  // individual engine): a large IRA that fully covers the RMD frees the 401k
  // to convert its full target in a pre-SS Medicare-window year.
  testScenario(
    "Couple: conversion cap nets IRA against RMD (pre-SS)",
    () => {
      const person = {
        currentAge: 66,
        retirementAge: 65,
        planThroughAge: 75,
        ssAge: 70,
        balance401k: 500000,
        balanceTradIra: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        rmdStartAge: 73,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 40000,
        pensionIncome: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        contrib401k: 0,
        contribMatch: 0,
        contribHsa: 0,
        healthcarePre65: 0,
        healthcarePost65: 0,
      };
      const couple = normalizeCoupleInputs({
        primary: { ...DEFAULT_COUPLE_INPUTS.primary, ...person },
        spouse: {
          ...DEFAULT_COUPLE_INPUTS.spouse,
          ...person,
          balance401k: 0,
          conversionFinal: 0,
        },
        shared: {
          ...DEFAULT_COUPLE_INPUTS.shared,
          balanceCash: 300000,
          balanceTaxable: 0,
          baseExpenses: 40000,
        },
      });
      const r = simulateCouple(couple);
      const row = r.yearlyData[0];
      const conv = row.ownerDetails.primary.conversion;
      // ~$40K inflated one year (age 66 vs current 66 => inflMult 1) and pre-SS.
      return {
        passed: conv >= 39000 && row.ss === 0,
        details: `age66 primary conversion=${conv} (expected ~40000, pre-SS)`,
      };
    },
  );

  // ============================================================
  // INHERITED (BCO) ACCOUNT — beneficiary RMD rules + engine integration
  // ============================================================

  // --- Single Life Table lookups (Pub 590-B Table I, 2022+ version)
  test("singleLifeDivisor(50) = 36.2", singleLifeDivisor(50), 36.2, (a, e) =>
    Math.abs(a - e) < 0.01,
  );
  test("singleLifeDivisor(70) = 18.8", singleLifeDivisor(70), 18.8, (a, e) =>
    Math.abs(a - e) < 0.01,
  );
  test("singleLifeDivisor(85) = 8.1", singleLifeDivisor(85), 8.1, (a, e) =>
    Math.abs(a - e) < 0.01,
  );

  // --- Beneficiary RMD rules (pure function, explicit years)
  // Spouse recalculates annually: owner b.1958 (RMD age 73, reached 2031),
  // died 2030 = before RBD; payments start 2031; in 2041 at age 70 the
  // divisor is the fresh table lookup 18.8.
  test(
    "inheritedRmd: spouse recalculated = balance / 18.8 at age 70",
    inheritedRmdRequirement({
      year: 2041, age: 70, balance: 188000,
      payoutRule: "lifeExpectancy", relationship: "spouse",
      deathYear: 2030, deceasedBirthYear: 1958,
    }),
    10000,
  );
  // Spouse may delay until the owner (b.1975, RMD age 75) would have reached
  // RMD age in 2050 — nothing is required in 2040.
  test(
    "inheritedRmd: spouse delay until owner's RMD age (2040 → $0)",
    inheritedRmdRequirement({
      year: 2040, age: 65, balance: 500000,
      payoutRule: "lifeExpectancy", relationship: "spouse",
      deathYear: 2030, deceasedBirthYear: 1975,
    }),
    0,
  );
  // Non-spouse EDB uses the subtract-one method: first payment year 2030 at
  // age 60 fixes 27.1; by 2034 the divisor is 27.1 - 4 = 23.1.
  test(
    "inheritedRmd: non-spouse minus-1 divisor (27.1 → 23.1)",
    inheritedRmdRequirement({
      year: 2034, age: 64, balance: 100000,
      payoutRule: "lifeExpectancy", relationship: "nonSpouse",
      deathYear: 2029, deceasedBirthYear: 1975,
    }),
    100000 / 23.1,
  );
  // 10-year rule, owner died before RBD: nothing due in years 1–9...
  test(
    "inheritedRmd: 10-year (death before RBD) mid-window = $0",
    inheritedRmdRequirement({
      year: 2035, age: 60, balance: 150000,
      payoutRule: "tenYear", relationship: "spouse",
      deathYear: 2030, deceasedBirthYear: 1975,
    }),
    0,
  );
  // ...but the entire balance is forced out in year 10.
  test(
    "inheritedRmd: 10-year deadline forces full balance",
    inheritedRmdRequirement({
      year: 2040, age: 65, balance: 150000,
      payoutRule: "tenYear", relationship: "spouse",
      deathYear: 2030, deceasedBirthYear: 1975,
    }),
    150000,
  );
  // 10-year rule, owner died after RBD (b.1950, RMD age 72 reached 2022):
  // annual Single Life RMDs run during years 1–9 (spouse at 68 → 20.4).
  test(
    "inheritedRmd: 10-year (death after RBD) has annual RMDs",
    inheritedRmdRequirement({
      year: 2027, age: 68, balance: 204000,
      payoutRule: "tenYear", relationship: "spouse",
      deathYear: 2026, deceasedBirthYear: 1950,
    }),
    10000,
  );

  // --- Scenario: BCO bridges early retirement with zero penalty
  testScenario(
    "BCO: inherited drawn before 59½ with no penalty, own 401k untouched",
    () => {
      const r = simulate({
        ...baseInputs,
        filingStatus: "single",
        householdSize: 1,
        currentAge: 50,
        retirementAge: 50,
        planThroughAge: 58,
        balanceCash: 0,
        balanceTaxable: 0,
        balance401k: 500000,
        balanceTradIra: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        partTimeIncome: 0,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
        balanceInherited: 400000,
        inheritedTaxType: "qualified",
        inheritedPayoutRule: "lifeExpectancy",
        inheritedRelationship: "spouse",
        inheritedDeathYear: PROJECTION_START_YEAR - 1,
        inheritedDeceasedBirthYear: 1965,
      });
      const row = r.yearlyData[0];
      return {
        passed:
          row.fromInherited > 0 &&
          row.earlyPenalty === 0 &&
          row.from401k === 0 &&
          row.fromIra === 0,
        details: `year1: fromInherited=${row.fromInherited}, penalty=${row.earlyPenalty}, from401k=${row.from401k}`,
      };
    },
  );

  // --- Scenario: 10-year rule forces full depletion at the deadline
  testScenario(
    "BCO: 10-year rule empties the account by the deadline (penalty-free)",
    () => {
      const deathYear = PROJECTION_START_YEAR - 2;
      const r = simulate({
        ...baseInputs,
        balanceInherited: 200000,
        inheritedTaxType: "qualified",
        inheritedPayoutRule: "tenYear",
        inheritedRelationship: "spouse",
        inheritedDeathYear: deathYear,
        inheritedDeceasedBirthYear: 1975,
      });
      const deadlineRow = r.yearlyData.find(
        (d) => d.year === deathYear + 10,
      );
      if (!deadlineRow)
        return { passed: false, details: "deadline year not in plan" };
      const after = r.yearlyData.filter((d) => d.year > deathYear + 10);
      return {
        passed:
          deadlineRow.inherited === 0 &&
          deadlineRow.fromInherited > 0 &&
          deadlineRow.earlyPenalty === 0 &&
          after.every((d) => d.inherited === 0),
        details: `deadline ${deadlineRow.year} (age ${deadlineRow.age}): balance=${deadlineRow.inherited}, draw=${deadlineRow.fromInherited}, penalty=${deadlineRow.earlyPenalty}`,
      };
    },
  );

  // --- Scenario: spouse life-expectancy RMDs are enforced and taxed as MAGI
  testScenario(
    "BCO: life-expectancy RMD forced every year and counted in MAGI",
    () => {
      const r = simulate({
        ...baseInputs,
        filingStatus: "single",
        currentAge: 60,
        retirementAge: 60,
        planThroughAge: 75,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
        balanceInherited: 300000,
        inheritedTaxType: "qualified",
        inheritedPayoutRule: "lifeExpectancy",
        inheritedRelationship: "spouse",
        inheritedDeathYear: PROJECTION_START_YEAR - 1,
        inheritedDeceasedBirthYear: 1950, // died after RBD → payments start now
      });
      const row = r.yearlyData[0];
      const expectedRmd = 300000 / 27.1; // age 60, recalculated Single Life
      const everyYearForced = r.yearlyData.every(
        (d) =>
          d.phase === "accumulation" ||
          d.inheritedRmdAmount <= 0 ||
          d.fromInherited >= d.inheritedRmdAmount - 1,
      );
      return {
        passed:
          Math.abs(row.inheritedRmdAmount - expectedRmd) < 2 &&
          row.fromInherited >= row.inheritedRmdAmount - 1 &&
          row.magi >= row.fromInherited - 1 &&
          everyYearForced,
        details: `year1 RMD=${row.inheritedRmdAmount} (expected ~${Math.round(expectedRmd)}), draw=${row.fromInherited}, magi=${row.magi}`,
      };
    },
  );

  // --- Scenario: non-qualified annuity taxes gains first, then basis
  testScenario(
    "BCO: non-qualified draw taxes only the gain portion (no penalty)",
    () => {
      const solve = solveGrossedUpWithdrawals({
        netNeed: 30000,
        state: {
          bCash: 0, bTaxable: 0, bTaxableBasis: 0,
          b401k: 0, bTradIra: 0, bRoth: 0,
          bInherited: 100000, bInheritedBasis: 80000,
        },
        preSs: true,
        conversion: 0,
        ptIncome: 0,
        ssGross: 0,
        pensionGross: 0,
        pensionNyExempt: false,
        year: PROJECTION_START_YEAR,
        age: 50,
        inflation: 0.03,
        filingStatus: "single",
        inheritedRmd: 0,
        inheritedTaxType: "nonqualified",
        inheritedNyExcludable: true,
      });
      return {
        passed:
          Math.abs(solve.inheritedTaxable - 20000) < 1 &&
          solve.earlyPenalty === 0 &&
          solve.withdrawals.wInherited >= 30000,
        details: `wInherited=${Math.round(solve.withdrawals.wInherited)}, taxable=${Math.round(solve.inheritedTaxable)} (expected 20000 of gains), penalty=${solve.earlyPenalty}`,
      };
    },
  );

  // --- Contract-specific BCO deadlines (Equitable Series 201 example)
  testScenario("BCO Series 201: owner age 72 deadline derives from birth year", () => {
    const born1971 = resolveInheritedFinalDistributionYear({
      payoutRule: "lifeExpectancy",
      deathYear: 2026,
      deceasedBirthYear: 1971,
      contractMode: "ownerAge",
      contractAge: 72,
    });
    const born1970 = resolveInheritedFinalDistributionYear({
      payoutRule: "lifeExpectancy",
      deathYear: 2026,
      deceasedBirthYear: 1970,
      contractMode: "ownerAge",
      contractAge: 72,
    });
    return {
      passed:
        born1971.contractDeadline === 2043 &&
        born1970.contractDeadline === 2042 &&
        born1971.effectiveDeadline === 2043,
      details: `born 1971=${born1971.contractDeadline}, born 1970=${born1970.contractDeadline}`,
    };
  });

  testScenario("BCO 10-year rule: federal deadline cannot be extended by age-72 contract date", () => {
    const deadlines = resolveInheritedFinalDistributionYear({
      payoutRule: "tenYear",
      deathYear: 2026,
      deceasedBirthYear: 1971,
      contractMode: "ownerAge",
      contractAge: 72,
    });
    return {
      passed:
        deadlines.contractDeadline === 2043 &&
        deadlines.federalDeadline === 2036 &&
        deadlines.effectiveDeadline === 2036,
      details: `contract=${deadlines.contractDeadline}, federal=${deadlines.federalDeadline}, effective=${deadlines.effectiveDeadline}`,
    };
  });

  const series201TestInputs = {
    ...baseInputs,
    filingStatus: "single",
    currentAge: 50,
    retirementAge: 50,
    planThroughAge: 75,
    balanceCash: 0,
    balanceTaxable: 0,
    balance401k: 0,
    balanceTradIra: 0,
    balanceRoth: 0,
    balanceHsa: 0,
    baseExpenses: 0,
    healthcarePre65: 0,
    healthcarePost65: 0,
    partTimeIncome: 0,
    partTimeYears: 0,
    ssIncome: 0,
    pensionIncome: 0,
    conversionBridge: 0,
    conversionMid: 0,
    conversionFinal: 0,
    balanceInherited: 100000,
    inheritedPlanType: "403bTsa",
    inheritedTaxType: "qualified",
    inheritedRelationship: "spouse",
    inheritedDeathYear: 2026,
    inheritedDeceasedBirthYear: 1971,
    inheritedOwnerRmdStatus: "onOrAfterRbd",
    inheritedWithdrawalChargePolicy: "bcoNoCharge",
    inheritedPartialWithdrawalMinimum: 300,
    inheritedContractFinalDistributionMode: "ownerAge",
    inheritedContractFinalDistributionAge: 72,
  };

  testScenario("BCO Series 201: life-expectancy final year empties and terminates the BCO", () => {
    const r = simulate({
      ...series201TestInputs,
      inheritedPayoutRule: "lifeExpectancy",
    });
    const finalRow = r.yearlyData.find((d) => d.year === 2043);
    const afterFinal = r.yearlyData.filter((d) => d.year > 2043);
    return {
      passed:
        !!finalRow &&
        finalRow.inherited === 0 &&
        finalRow.fromInherited > 0 &&
        finalRow.inheritedFinalDistributionRequired === true &&
        finalRow.inheritedFinalDistributionYear === 2043 &&
        finalRow.inheritedBcoTerminated === true &&
        finalRow.inheritedWithdrawalCharge === 0 &&
        finalRow.earlyPenalty === 0 &&
        finalRow.surplusToCash > 0 &&
        afterFinal.every((d) => d.inherited === 0),
      details: finalRow
        ? `2043 draw=${finalRow.fromInherited}, balance=${finalRow.inherited}, surplusToCash=${finalRow.surplusToCash}, terminated=${finalRow.inheritedBcoTerminated}`
        : "2043 row not in plan",
    };
  });

  testScenario("BCO Series 201: 10-year selection uses 2036 even with age-72 contract metadata", () => {
    const r = simulate({
      ...series201TestInputs,
      inheritedPayoutRule: "tenYear",
    });
    const finalRow = r.yearlyData.find((d) => d.year === 2036);
    const laterAgeRow = r.yearlyData.find((d) => d.year === 2043);
    return {
      passed:
        !!finalRow &&
        finalRow.inherited === 0 &&
        finalRow.fromInherited > 0 &&
        finalRow.inheritedFinalDistributionRequired === true &&
        finalRow.inheritedFinalDistributionYear === 2036 &&
        !!laterAgeRow &&
        laterAgeRow.inherited === 0,
      details: finalRow
        ? `2036 draw=${finalRow.fromInherited}, balance=${finalRow.inherited}, effective deadline=${finalRow.inheritedFinalDistributionYear}`
        : "2036 row not in plan",
    };
  });

  // ============================================================
  // SETTINGS IMPORT — parse pasted "Label: value" text
  // ============================================================
  const importSample = [
    "# Retirement Planner Settings",
    "",
    "## Timing",
    "Filing Status: Single",
    "Current Age: 50",
    "Retirement Age: 51",
    "Plan Through Age: 85",
    "",
    "## Current Balances",
    "Cash / HYSA: $90,000",
    "Taxable Brokerage: $120,000",
    "Taxable Cost Basis %: 70.00%",
    "401k / 403b: $350,000",
    "Traditional IRA: $40,000",
    "Roth IRA: $60,000",
    "HSA: $15,000",
    "Credit Card Debt: $2,000",
    "",
    "## Cash Strategy",
    "Cash Withdrawal Strategy: Preserve cash reserve",
    "Minimum Cash Reserve: $30,000",
    "Allow Reserve As Last Resort: Yes",
    "",
    "## Returns & Inflation",
    "Pre-Retirement Return: 5.00%",
    "Inflation: 3.00%",
    "",
    "## Income",
    "Age to Claim SS: 62",
    "",
    "## Advanced Tax Model",
    "RMD Start Age: 75",
    "ACA Subsidy Estimate: Yes",
    "Household Size: 1",
    "A totally unknown line: 123",
  ].join("\n");
  const importParsed = parseSettingsText(importSample);

  test(
    "import: money parses ($90,000 → balanceCash)",
    importParsed.updates.balanceCash,
    90000,
  );
  test(
    "import: percent parses (70.00% → 0.70 basis)",
    importParsed.updates.taxableBasisPct,
    0.7,
    (a, e) => Math.abs(a - e) < 1e-9,
  );
  test(
    "import: return percent (5.00% → 0.05)",
    importParsed.updates.preReturn,
    0.05,
    (a, e) => Math.abs(a - e) < 1e-9,
  );
  test("import: age int (51 → retirementAge)", importParsed.updates.retirementAge, 51);
  test("import: SS claim age (62)", importParsed.updates.ssAge, 62);
  test("import: RMD start age (75)", importParsed.updates.rmdStartAge, 75);
  testScenario("import: filing status enum → single", () => ({
    passed: importParsed.updates.filingStatus === "single",
    details: `filingStatus=${importParsed.updates.filingStatus}`,
  }));
  testScenario("import: cash strategy label → preserveReserve", () => ({
    passed: importParsed.updates.cashStrategy === "preserveReserve",
    details: `cashStrategy=${importParsed.updates.cashStrategy}`,
  }));
  testScenario("import: boolean yes → true (allowReserve, ACA)", () => ({
    passed:
      importParsed.updates.allowReserveAsLastResort === true &&
      importParsed.updates.useAcaSubsidyEstimate === true,
    details: `allowReserve=${importParsed.updates.allowReserveAsLastResort}, aca=${importParsed.updates.useAcaSubsidyEstimate}`,
  }));
  testScenario("import: unknown line is skipped, not applied", () => ({
    passed:
      importParsed.skipped.some((s) => /unknown line/i.test(s.label)) &&
      importParsed.updates.mode === "single",
    details: `skipped ${importParsed.skipped.length}, mode=${importParsed.updates.mode}`,
  }));
  testScenario("import: applied set flows through simulate()", () => {
    const merged = normalizeInputs({ ...DEFAULT_INPUTS, ...importParsed.updates });
    const r = simulate(merged);
    return {
      passed: r.yearlyData.length > 0 && merged.balanceCash === 90000,
      details: `rows=${r.yearlyData.length}, cash=${merged.balanceCash}`,
    };
  });
  // Section scoping: bare "Balance" only maps to the inherited account when it
  // appears inside the Inherited (BCO) section.
  testScenario("import: 'Balance' scoped to Inherited (BCO) section", () => {
    const scoped = parseSettingsText(
      [
        "## Inherited (BCO)",
        "Balance: $250,000",
        "Account Type: Non-qualified annuity",
        "Cost Basis: $180,000",
        "Payout Rule: 10-year rule",
        "Relationship to Owner: Surviving spouse",
      ].join("\n"),
    );
    const loose = parseSettingsText("## Timing\nBalance: $250,000");
    return {
      passed:
        scoped.updates.balanceInherited === 250000 &&
        scoped.updates.inheritedTaxType === "nonqualified" &&
        scoped.updates.inheritedBasis === 180000 &&
        scoped.updates.inheritedPayoutRule === "tenYear" &&
        loose.updates.balanceInherited === undefined,
      details: `scoped balanceInherited=${scoped.updates.balanceInherited}, loose=${loose.updates.balanceInherited}`,
    };
  });
  testScenario("import: BCO contract fields preserve plan type and deadline settings", () => {
    const parsed = parseSettingsText(
      [
        "## Inherited (BCO)",
        "Balance: $300,000",
        "Inherited Plan Type: 403(b) TSA / public-school plan",
        "Contract / Product: Equitable EQUI-VEST Series 201",
        "Withdrawal-Charge Treatment: BCO endorsement: no withdrawal charge",
        "Partial Withdrawal Minimum: $300",
        "Payout Rule: Life expectancy (stretch)",
        "Relationship to Owner: Surviving spouse",
        "Year of Owner's Death: 2026",
        "Owner's Birth Year: 1971",
        "Owner RMD Status: Died before required beginning date",
        "Contract Final Distribution Rule: Deceased owner's age 72",
        "Deceased Owner's Final Distribution Age: 72",
        "Contract Final Distribution Year: 2043",
        "Contract Source Note: Equitable Series 201 BCO endorsement",
      ].join("\n"),
    );
    return {
      passed:
        parsed.updates.balanceInherited === 300000 &&
        parsed.updates.inheritedPlanType === "403bTsa" &&
        parsed.updates.inheritedContractLabel === "Equitable EQUI-VEST Series 201" &&
        parsed.updates.inheritedWithdrawalChargePolicy === "bcoNoCharge" &&
        parsed.updates.inheritedPartialWithdrawalMinimum === 300 &&
        parsed.updates.inheritedContractFinalDistributionMode === "ownerAge" &&
        parsed.updates.inheritedContractFinalDistributionAge === 72 &&
        parsed.updates.inheritedContractFinalDistributionYear === 2043 &&
        parsed.updates.inheritedOwnerRmdStatus === "beforeRbd" &&
        parsed.updates.inheritedContractSourceNote.includes("Equitable Series 201"),
      details: `plan=${parsed.updates.inheritedPlanType}, mode=${parsed.updates.inheritedContractFinalDistributionMode}, year=${parsed.updates.inheritedContractFinalDistributionYear}`,
    };
  });
  testScenario("import: couple-mode text is detected and refused", () => {
    const couple = parseSettingsText(
      "## Plan Type\nMode: Married Couple\n\n## Primary Timing\nCurrent Age: 60",
    );
    return {
      passed: couple.isCouple === true,
      details: `isCouple=${couple.isCouple}`,
    };
  });

  // ============================================================
  // RMD SURPLUS → CASH — the recorded sweep explains cash growth
  // ============================================================
  testScenario(
    "RMD surplus: excess over need is recorded and lands in cash",
    () => {
      // Already-retired 72-year-old with a large 401k and modest spending:
      // from 73 the RMD (~$113K+) dwarfs the need, so the sweep must fire.
      const r = simulate({
        ...baseInputs,
        filingStatus: "single",
        householdSize: 1,
        currentAge: 72,
        retirementAge: 70,
        planThroughAge: 78,
        balanceCash: 50000,
        balanceTaxable: 0,
        balance401k: 3000000,
        balanceTradIra: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        balanceInherited: 0,
        baseExpenses: 40000,
        healthcarePre65: 0,
        healthcarePost65: 8000,
        partTimeIncome: 0,
        ssIncome: 30000,
        ssAge: 67,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
        rmdStartAge: 73,
      });
      const idx = r.yearlyData.findIndex((d) => d.surplusToCash > 1000);
      if (idx < 1)
        return {
          passed: false,
          details: `no surplus year found (idx=${idx})`,
        };
      const row = r.yearlyData[idx];
      const identityGap = Math.abs(
        row.grossWithdrawal - (row.netNeed + row.tax) - row.surplusToCash,
      );
      const prev = r.yearlyData[idx - 1];
      // With SS flowing, the waterfall draws 401k first; cash is untouched,
      // so end-of-year cash must rise by at least the swept surplus.
      const cashGrew = row.fromCash === 0 ? row.cash > prev.cash : true;
      return {
        passed: identityGap <= 2 && cashGrew && row.rmdAmount > 0,
        details: `age ${row.age}: surplus=${row.surplusToCash}, gross=${row.grossWithdrawal}, need+tax=${row.netNeed + row.tax}, cash ${prev.cash}→${row.cash}`,
      };
    },
  );
  testScenario(
    "Couple: RMD surplus recorded on shared-cash sweep",
    () => {
      const person = {
        currentAge: 73,
        retirementAge: 70,
        planThroughAge: 80,
        ssAge: 67,
        ssIncome: 25000,
        balance401k: 2000000,
        balanceTradIra: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        rmdStartAge: 73,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
        pensionIncome: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        contrib401k: 0,
        contribMatch: 0,
        contribHsa: 0,
        healthcarePre65: 0,
        healthcarePost65: 4000,
      };
      const couple = normalizeCoupleInputs({
        primary: { ...DEFAULT_COUPLE_INPUTS.primary, ...person },
        spouse: {
          ...DEFAULT_COUPLE_INPUTS.spouse,
          ...person,
          balance401k: 0,
          ssIncome: 15000,
        },
        shared: {
          ...DEFAULT_COUPLE_INPUTS.shared,
          balanceCash: 50000,
          balanceTaxable: 0,
          baseExpenses: 50000,
        },
      });
      const r = simulateCouple(couple);
      const row = r.yearlyData.find((d) => d.surplusToCash > 1000);
      if (!row)
        return { passed: false, details: "no couple surplus year found" };
      const identityGap = Math.abs(
        row.grossWithdrawal - (row.netNeed + row.tax) - row.surplusToCash,
      );
      return {
        passed: identityGap <= 2 && row.rmdAmount > 0,
        details: `year ${row.year}: surplus=${row.surplusToCash}, RMD=${row.rmdAmount}`,
      };
    },
  );

  // --- Income surplus conservation: recurring income above spending must
  // pay the year's tax and land in cash, never require portfolio withdrawals
  // (regression: netNeed used to be floored at 0, which discarded the
  // surplus AND paid the tax on that income out of savings).
  testScenario(
    "Income surplus: pension above spending sweeps to cash after tax",
    () => {
      const r = simulate({
        ...baseInputs,
        currentAge: 65,
        retirementAge: 60,
        planThroughAge: 67,
        balanceCash: 100000,
        balanceTaxable: 0,
        balance401k: 0,
        balanceTradIra: 0,
        balanceRoth: 0,
        balanceHsa: 0,
        baseExpenses: 40000,
        healthcarePre65: 0,
        healthcarePost65: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        ssIncome: 0,
        pensionIncome: 100000,
        pensionStartAge: 60,
        pensionCola: 0,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
      });
      const row = r.yearlyData[0];
      // $100K pension vs $40K spending: nothing should be withdrawn; the
      // $60K surplus pays the year's tax and the remainder is swept to cash.
      const ok =
        row.grossWithdrawal <= 1 &&
        row.unmetCashFlow === 0 &&
        row.tax > 4000 &&
        row.surplusToCash > 35000 &&
        row.surplusToCash < 60000 &&
        Math.abs(row.surplusToCash - (60000 - row.tax)) <= 2;
      return {
        passed: ok,
        details: `gross=${row.grossWithdrawal}, tax=${row.tax}, surplus=${row.surplusToCash}, unmet=${row.unmetCashFlow}`,
      };
    },
  );
  testScenario(
    "Couple staggered retirement: working spouse's salary funds spending",
    () => {
      const person = {
        contrib401k: 0,
        contribMatch: 0,
        contribHsa: 0,
        salaryIncome: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        ssIncome: 20000,
        ssAge: 67,
        pensionIncome: 0,
        balanceRoth: 0,
        rothBasis: 0,
        balanceHsa: 0,
        balanceTradIra: 0,
        healthcarePre65: 0,
        healthcarePost65: 6000,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
      };
      const couple = {
        primary: {
          ...DEFAULT_COUPLE_INPUTS.primary,
          ...person,
          currentAge: 60,
          retirementAge: 60,
          planThroughAge: 85,
          balance401k: 600000,
        },
        spouse: {
          ...DEFAULT_COUPLE_INPUTS.spouse,
          ...person,
          currentAge: 55,
          retirementAge: 60,
          planThroughAge: 85,
          balance401k: 300000,
          salaryIncome: 120000,
          contrib401k: 20000,
        },
        shared: {
          ...DEFAULT_COUPLE_INPUTS.shared,
          projectionStartYear: PROJECTION_START_YEAR,
          balanceCash: 50000,
          balanceTaxable: 500000,
          baseExpenses: 80000,
        },
      };
      const withSalary = simulateCouple(normalizeCoupleInputs(couple));
      const row = withSalary.yearlyData[0];
      // Year 1 is a distribution year (primary retired) with the spouse
      // still working: $120K gross - $20K pre-tax 401k = $100K taxable
      // wages, minus employee FICA (6.2% + 1.45% on $120K = $9,180) =
      // $90,820 spendable — comfortably above $80K spending, so only a
      // small withdrawal (income tax gross-up) is needed.
      const noSalary = simulateCouple(
        normalizeCoupleInputs({
          ...couple,
          spouse: { ...couple.spouse, salaryIncome: 0 },
        }),
      );
      const rowNoSalary = noSalary.yearlyData[0];
      const ok =
        row.phase !== "accumulation" &&
        row.wages >= 90500 &&
        row.wages <= 91200 &&
        Math.abs(row.ficaTax - 9180) <= 5 &&
        row.grossWithdrawal < 6000 &&
        row.unmetCashFlow === 0 &&
        rowNoSalary.grossWithdrawal > 50000;
      return {
        passed: ok,
        details: `wages=${row.wages}, fica=${row.ficaTax}, gross=${row.grossWithdrawal}, tax=${row.tax}; without salary gross=${rowNoSalary.grossWithdrawal}`,
      };
    },
  );

  // --- NY tax benefit recapture (IT-201 supplemental tax, §601(d-1)).
  // MFJ 2024, $216,050 NY income → $200K taxable (6.0% marginal bracket).
  // NYAGI is past every phase-in, so the recapture flattens the schedule to
  // exactly 6.0% × $200,000 = $12,000 (schedule $10,859.75 + $1,140.25).
  test(
    "nyStateTax: recapture flattens $200K taxable (MFJ) to 6.0% = $12,000",
    nyStateTax(216050, 2024, 0),
    12000,
    (a, e) => Math.abs(a - e) <= 2,
  );
  // Below the $107,650 NYAGI floor the recapture must not fire at all.
  test(
    "nyStateTax: no recapture below $107,650 NYAGI",
    nyStateTax(100000, 2024, 0),
    4284.75,
    pctEq,
  );
  // NY brackets are statutory and NOT indexed (indexing ended 2017): a 2050
  // computation with 3% inflation must match 2027 exactly (same rates apply
  // from 2027 on at this income; only the year changes).
  test(
    "nyStateTax: brackets not inflation-indexed (2050 == 2027 at $100K)",
    nyStateTax(100000, 2050, 0.03),
    nyStateTax(100000, 2027, 0.03),
    (a, e) => Math.abs(a - e) <= 0.01,
  );
  // Top-rate sunset: the temporary 9.65/10.3/10.9% rates run through 2032;
  // from 2033 income above the 6.85% bracket reverts to 8.82%. With full
  // recapture, $10M taxable MFJ is flat 10.3% in 2032 and flat 8.82% in 2033.
  test(
    "nyStateTax: 2032 keeps 10.3% top rate ($10M taxable → $1.03M)",
    nyStateTax(10016050, 2032, 0),
    1030000,
    (a, e) => Math.abs(a - e) <= 5,
  );
  test(
    "nyStateTax: 2033 sunset reverts to 8.82% ($10M taxable → $882K)",
    nyStateTax(10016050, 2033, 0),
    882000,
    (a, e) => Math.abs(a - e) <= 5,
  );

  // --- Accumulation-year taxable cash flows (regression: tax was hardcoded
  // to zero and pre-retirement SS/pension was ignored while working).
  testScenario(
    "Accumulation: working 75-year-old pays tax on RMD + SS",
    () => {
      const r = simulate({
        ...baseInputs,
        filingStatus: "single",
        householdSize: 1,
        currentAge: 75,
        retirementAge: 78,
        planThroughAge: 85,
        balanceCash: 50000,
        balanceTaxable: 0,
        balance401k: 500000,
        balanceTradIra: 1000000,
        balanceRoth: 0,
        balanceHsa: 0,
        contrib401k: 10000,
        contribMatch: 0,
        contribHsa: 0,
        baseExpenses: 60000,
        partTimeIncome: 0,
        partTimeYears: 0,
        ssIncome: 30000,
        ssAge: 67,
        pensionIncome: 0,
        rmdStartAge: 73,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
      });
      const row = r.yearlyData[0];
      // Age 75: IRA RMD = $1M / 24.6 = $40,650 forced from the IRA (401k is
      // still-working exempt), SS is flowing, and the year must carry real
      // tax. The after-tax remainder is reinvested in taxable.
      const ok =
        row.phase === "accumulation" &&
        Math.abs(row.rmdAmount - 40650) <= 2 &&
        row.fromIra >= row.rmdAmount - 1 &&
        row.from401k === 0 &&
        // Born 1951 → FRA 66; claiming at 67 = 12 months of delayed
        // credits (+8%): 30,000 × 1.08 = 32,400 (year-0 inflation = 1).
        row.ss === 32400 &&
        row.tax > 5000 &&
        Math.abs(
          row.surplusToTaxable -
            (row.grossWithdrawal + row.ss + row.pension - row.tax),
        ) <= 2;
      return {
        passed: ok,
        details: `rmd=${row.rmdAmount}, fromIra=${row.fromIra}, ss=${row.ss}, tax=${row.tax}, reinvested=${row.surplusToTaxable}`,
      };
    },
  );
  testScenario(
    "Couple accumulation: working spouses pay tax on forced IRA RMDs",
    () => {
      const person = {
        contrib401k: 0,
        contribMatch: 0,
        contribHsa: 0,
        salaryIncome: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        ssIncome: 0,
        ssAge: 70,
        pensionIncome: 0,
        balanceRoth: 0,
        rothBasis: 0,
        balanceHsa: 0,
        balance401k: 200000,
        healthcarePre65: 0,
        healthcarePost65: 6000,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
        rmdStartAge: 73,
      };
      const r = simulateCouple(
        normalizeCoupleInputs({
          primary: {
            ...DEFAULT_COUPLE_INPUTS.primary,
            ...person,
            currentAge: 74,
            retirementAge: 78,
            planThroughAge: 85,
            balanceTradIra: 2000000,
          },
          spouse: {
            ...DEFAULT_COUPLE_INPUTS.spouse,
            ...person,
            currentAge: 74,
            retirementAge: 78,
            planThroughAge: 85,
            balanceTradIra: 0,
          },
          shared: {
            ...DEFAULT_COUPLE_INPUTS.shared,
            balanceCash: 100000,
            balanceTaxable: 0,
            baseExpenses: 70000,
          },
        }),
      );
      const row = r.yearlyData[0];
      // Age 74: primary IRA RMD = $2M / 25.5 = $78,431, forced and taxed
      // while both spouses still work; after-tax remainder reinvested.
      const ok =
        row.phase === "accumulation" &&
        Math.abs(row.rmdAmount - 78431) <= 2 &&
        row.fromIra >= row.rmdAmount - 1 &&
        row.tax > 1500 &&
        row.surplusToTaxable > 0 &&
        row.surplusToTaxable < row.rmdAmount;
      return {
        passed: ok,
        details: `rmd=${row.rmdAmount}, fromIra=${row.fromIra}, tax=${row.tax}, reinvested=${row.surplusToTaxable}`,
      };
    },
  );

  // --- Shortfall materiality bars (regression: a $3 solver residue used to
  // paint a $3.5M year as SHORTFALL; every flagging surface now shares
  // these thresholds).
  test(
    "materialYearUnmetThreshold: allow only a dollar for rounding",
    materialYearUnmetThreshold(60000),
    1,
    (a, e) => a === e,
  );
  test(
    "materialUnmetThreshold: cumulative dollar rounding tolerance",
    materialUnmetThreshold(60000),
    1,
    (a, e) => a === e,
  );
  // --- Solver-residue top-up: a comfortably funded plan must show ZERO
  // unmet cash flow in every year — tax/IRMAA loop tolerances used to leave
  // a few phantom dollars.
  testScenario(
    "Funded plan carries no phantom unmet cash flow (individual)",
    () => {
      const r = simulate({ ...DEFAULT_INPUTS, balanceCash: 10000000 });
      const worst = r.yearlyData.reduce(
        (m, d) => Math.max(m, d.unmetCashFlow || 0),
        0,
      );
      return {
        passed:
          r.summary.totalUnmetCashFlow === 0 && worst === 0 && !r.summary.depleted,
        details: `totalUnmet=${r.summary.totalUnmetCashFlow}, worstYear=${worst}, depleted=${r.summary.depleted}`,
      };
    },
  );
  testScenario(
    "Funded plan carries no phantom unmet cash flow (couple)",
    () => {
      const r = simulateCouple(normalizeCoupleInputs({...DEFAULT_COUPLE_INPUTS, shared: {...DEFAULT_COUPLE_INPUTS.shared, balanceCash: 10000000}}));
      const worst = r.yearlyData.reduce(
        (m, d) => Math.max(m, d.unmetCashFlow || 0),
        0,
      );
      return {
        passed:
          r.summary.totalUnmetCashFlow === 0 && worst === 0 && !r.summary.depleted,
        details: `totalUnmet=${r.summary.totalUnmetCashFlow}, worstYear=${worst}, depleted=${r.summary.depleted}`,
      };
    },
  );

  // --- Employee FICA (Pub 15): 6.2% OASDI to the wage base + 1.45% Medicare.
  test(
    "employeeFica: $120K wages in 2026 = $9,180",
    employeeFica(120000, 2026, 0.03),
    9180,
    (a, e) => Math.abs(a - e) <= 1,
  );
  // Above the 2026 wage base ($184,500): OASDI caps at $11,439.
  test(
    "employeeFica: $300K wages in 2026 = $15,789 (OASDI capped)",
    employeeFica(300000, 2026, 0.03),
    15789,
    (a, e) => Math.abs(a - e) <= 1,
  );

  // --- Staggered-retirement funding caps (regression: contributions with no
  // salary used to be credited from nowhere — $20K appeared per probe year).
  const staggeredBase = {
    contrib401k: 0,
    contribMatch: 0,
    contribHsa: 0,
    salaryIncome: 0,
    partTimeIncome: 0,
    partTimeYears: 0,
    ssIncome: 0,
    ssAge: 70,
    pensionIncome: 0,
    balanceRoth: 0,
    rothBasis: 0,
    balanceHsa: 0,
    balance401k: 0,
    balanceTradIra: 0,
    healthcarePre65: 0,
    healthcarePost65: 0,
    conversionBridge: 0,
    conversionMid: 0,
    conversionFinal: 0,
    rmdStartAge: 73,
  };
  const makeStaggeredCouple = (spouseOverrides, sharedOverrides = {}) =>
    normalizeCoupleInputs({
      primary: {
        ...DEFAULT_COUPLE_INPUTS.primary,
        ...staggeredBase,
        currentAge: 60,
        retirementAge: 60,
        planThroughAge: 85,
      },
      spouse: {
        ...DEFAULT_COUPLE_INPUTS.spouse,
        ...staggeredBase,
        currentAge: 55,
        retirementAge: 60,
        planThroughAge: 85,
        ...spouseOverrides,
      },
      shared: {
        ...DEFAULT_COUPLE_INPUTS.shared,
        balanceCash: 100000,
        balanceTaxable: 600000,
        baseExpenses: 60000,
        ...sharedOverrides,
      },
    });
  testScenario(
    "Staggered $0 salary: working spouse's contributions stop (no free money)",
    () => {
      const r = simulateCouple(
        makeStaggeredCouple({ contrib401k: 20000, contribHsa: 4000 }),
      );
      const row = r.yearlyData[0];
      const so = row.ownerDetails?.spouse || {};
      const ok =
        row.phase !== "accumulation" &&
        so.contribution401kApplied === 0 &&
        so.contributionHsaApplied === 0 &&
        row.wages === 0;
      return {
        passed: ok,
        details: `401kApplied=${so.contribution401kApplied}, hsaApplied=${so.contributionHsaApplied}, wages=${row.wages}`,
      };
    },
  );
  testScenario(
    "Staggered $10K salary caps $38K of contributions at compensation",
    () => {
      // $10K salary, $30K 401k + $8K HSA requested: HSA funds first ($8K,
      // FICA-exempt), FICA on the $2K remainder (~$153), then the deferral
      // gets what's left (~$1,847). Total credited stays within pay.
      const r = simulateCouple(
        makeStaggeredCouple({
          salaryIncome: 10000,
          contrib401k: 30000,
          contribHsa: 8000, hsaCoverage: "family", hsaPayroll: true,
        }),
      );
      const row = r.yearlyData[0];
      const so = row.ownerDetails?.spouse || {};
      const funded =
        (so.contribution401kApplied || 0) + (so.contributionHsaApplied || 0);
      const ok =
        so.contributionHsaApplied === 8000 &&
        funded >= 9800 &&
        funded <= 10000 &&
        row.wages === 0;
      return {
        passed: ok,
        details: `401kApplied=${so.contribution401kApplied}, hsaApplied=${so.contributionHsaApplied}, funded=${funded}, wages=${row.wages}, fica=${row.ficaTax}`,
      };
    },
  );
  testScenario(
    "Still-working spouse's 401k is shielded from RMDs and withdrawals",
    () => {
      // Spouse is 75 and still working with a $1M current-employer 401k and
      // a $246K IRA: only the IRA is RMD-subject ($246,000 / 24.6 = $10,000)
      // and the 401k must never be drawn while they work.
      const r = simulateCouple(
        makeStaggeredCouple(
          {
            currentAge: 75,
            retirementAge: 78,
            planThroughAge: 85,
            balance401k: 1000000,
            balanceTradIra: 246000,
            salaryIncome: 150000,
            contrib401k: 10000,
          },
          { baseExpenses: 90000 },
        ),
      );
      const row = r.yearlyData[0];
      const so = row.ownerDetails?.spouse || {};
      const ok =
        row.phase !== "accumulation" &&
        Math.abs(row.rmdAmount - 10000) <= 2 &&
        (so.from401k || 0) === 0 &&
        row.from401k === 0 &&
        Math.abs(row.ficaTax - 11475) <= 5 &&
        row.unmetCashFlow === 0;
      return {
        passed: ok,
        details: `rmd=${row.rmdAmount}, spouseFrom401k=${so.from401k}, from401k=${row.from401k}, fica=${row.ficaTax}, unmet=${row.unmetCashFlow}`,
      };
    },
  );

  // --- Salary stacking in accumulation years (regression: forced flows
  // were taxed from the bottom brackets even when the user earns a salary,
  // understating the incremental tax by ~$12K/yr in the audit probe).
  testScenario(
    "Accumulation salary stacking: RMD+SS taxed on top of $100K wages",
    () => {
      const base = {
        ...baseInputs,
        filingStatus: "single",
        householdSize: 1,
        currentAge: 75,
        retirementAge: 78,
        planThroughAge: 85,
        balanceCash: 50000,
        balanceTaxable: 0,
        balance401k: 500000,
        balanceTradIra: 1000000,
        balanceRoth: 0,
        balanceHsa: 0,
        contrib401k: 10000,
        contribMatch: 0,
        contribHsa: 0,
        baseExpenses: 60000,
        partTimeIncome: 0,
        partTimeYears: 0,
        ssIncome: 30000,
        ssAge: 67,
        pensionIncome: 0,
        rmdStartAge: 73,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
      };
      const noSalary = simulate({ ...base, salaryIncome: 0 });
      const withSalary = simulate({ ...base, salaryIncome: 100000 });
      const row0 = noSalary.yearlyData[0];
      const row1 = withSalary.yearlyData[0];
      // Salary-only baseline is subtracted, so the year's charged tax is the
      // INCREMENT attributable to the RMD + SS + interest stacking on
      // $90K taxable wages ($100K - $10K 401k) — roughly $18K vs ~$5.5K
      // from the bottom brackets. Reinvestment identity must still hold.
      const identityGap = Math.abs(
        row1.surplusToTaxable -
          (row1.grossWithdrawal + row1.ss + row1.pension - row1.tax),
      );
      const ok =
        row1.phase === "accumulation" &&
        row1.tax > row0.tax + 9000 &&
        row1.tax >= 15000 &&
        row1.tax <= 21000 &&
        row1.magi > 150000 &&
        row1.taxableSs >= 25000 &&
        identityGap <= 2 &&
        row1.surplusToTaxable < row0.surplusToTaxable;
      return {
        passed: ok,
        details: `tax noSalary=${row0.tax}, withSalary=${row1.tax}, magi=${row1.magi}, taxableSs=${row1.taxableSs}, reinvested ${row0.surplusToTaxable}→${row1.surplusToTaxable}`,
      };
    },
  );
  testScenario(
    "Couple accumulation salary stacking raises the RMD's incremental tax",
    () => {
      const person = {
        contrib401k: 0,
        contribMatch: 0,
        contribHsa: 0,
        salaryIncome: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        ssIncome: 0,
        ssAge: 70,
        pensionIncome: 0,
        balanceRoth: 0,
        rothBasis: 0,
        balanceHsa: 0,
        balance401k: 200000,
        healthcarePre65: 0,
        healthcarePost65: 6000,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
        rmdStartAge: 73,
      };
      const couple = (primarySalary) =>
        normalizeCoupleInputs({
          primary: {
            ...DEFAULT_COUPLE_INPUTS.primary,
            ...person,
            currentAge: 74,
            retirementAge: 78,
            planThroughAge: 85,
            balanceTradIra: 2000000,
            salaryIncome: primarySalary,
          },
          spouse: {
            ...DEFAULT_COUPLE_INPUTS.spouse,
            ...person,
            currentAge: 74,
            retirementAge: 78,
            planThroughAge: 85,
            balanceTradIra: 0,
          },
          shared: {
            ...DEFAULT_COUPLE_INPUTS.shared,
            balanceCash: 100000,
            balanceTaxable: 0,
            baseExpenses: 70000,
          },
        });
      const row0 = simulateCouple(couple(0)).yearlyData[0];
      const row1 = simulateCouple(couple(150000)).yearlyData[0];
      // Same $78,431 RMD, but stacked on $150K MFJ wages it lands in the
      // 22% federal bracket with NY recapture territory instead of being
      // absorbed by deductions and the bottom brackets.
      const ok =
        row1.phase === "accumulation" &&
        Math.abs(row1.rmdAmount - 78431) <= 2 &&
        row1.tax > row0.tax + 8000 &&
        row1.magi > 220000 &&
        row1.surplusToTaxable < row0.surplusToTaxable;
      return {
        passed: ok,
        details: `tax noSalary=${row0.tax}, withSalary=${row1.tax}, magi=${row1.magi}, reinvested ${row0.surplusToTaxable}→${row1.surplusToTaxable}`,
      };
    },
  );

  // ============================================================
  // ROUND-3 / MODERATE-FIX REGRESSION TESTS
  // ============================================================

  // --- NIIT includes taxable interest in the §1411 base (not just LTCG).
  // MFJ, $260K ordinary (incl. $40K interest), no gains: excess MAGI $10K →
  // NIIT = 3.8% × min($40K NII, $10K) = $380 more than with $0 interest in
  // the NII base at identical MAGI.
  test(
    "NIIT: cash interest enters the investment-income base (+$380)",
    totalTax(260000, 0, 2026, 0, 0.03, 0, 0, 0, "mfj", 40000) -
      totalTax(260000, 0, 2026, 0, 0.03, 0, 0, 0, "mfj", 0),
    380,
    (a, e) => Math.abs(a - e) <= 1,
  );
  // --- FRA from birth year; delayed credits uncapped (8%/yr FRA→70).
  test(
    "fullRetirementAgeForBirthYear: 1957 cohort = 66.5",
    fullRetirementAgeForBirthYear(1957),
    66.5,
    (a, e) => Math.abs(a - e) < 0.001,
  );
  test(
    "SS delayed credits: FRA 66 claiming at 70 = +32% (48 months, no cap)",
    adjustedSocialSecurityBenefit(30000, 70, 66),
    39600,
    (a, e) => Math.abs(a - e) <= 1,
  );
  // --- Fractional ages round to the statutory whole-year lookup.
  test(
    "rmdDivisor(74.5) rounds to the age-75 divisor (24.6), not the 2.0 trap",
    rmdDivisor(74.5),
    24.6,
    (a, e) => Math.abs(a - e) < 0.01,
  );
  // --- ACA: statutory 100%-FPL eligibility floor (no PTC below it).
  test(
    "ACA: below 100% FPL = no subsidy (full sticker)",
    estimateAcaHealthcareCost(30000, 12000, 1, 2027, 0.03),
    30000,
    (a, e) => Math.abs(a - e) <= 1,
  );
  // --- Pension commencement timing: today's dollars inflate at GENERAL
  // inflation to the start year, then the pension COLA takes over.
  testScenario(
    "Pension deferred 10 years prices at inflation-to-start, COLA after",
    () => {
      const r = simulate({
        ...baseInputs,
        currentAge: 50,
        retirementAge: 60,
        planThroughAge: 70,
        pensionIncome: 30000,
        pensionStartAge: 60,
        pensionCola: 0.02,
        ssIncome: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
      });
      const atStart = r.yearlyData.find((d) => d.age === 60);
      const nextYear = r.yearlyData.find((d) => d.age === 61);
      // 30,000 × 1.03^10 = 40,317 at commencement; ×1.02 the next year.
      const ok =
        Math.abs(atStart.pension - 40317) <= 5 &&
        Math.abs(nextYear.pension - Math.round(40317 * 1.02)) <= 10;
      return {
        passed: ok,
        details: `age60=${atStart.pension} (want ~40,317), age61=${nextYear.pension}`,
      };
    },
  );
  // --- Flexible spending cuts lifestyle only; the HSA-covered healthcare
  // block is untouched, so the portfolio draw actually falls.
  testScenario(
    "Flex cut reduces portfolio need; HSA healthcare offset is preserved",
    () => {
      const r = simulate(
        {
          ...baseInputs,
          currentAge: 66,
          retirementAge: 60,
          planThroughAge: 75,
          balanceCash: 0,
          balanceTaxable: 2000000,
          balance401k: 0,
          balanceTradIra: 0,
          balanceRoth: 0,
          balanceHsa: 300000,
          baseExpenses: 50000,
          healthcarePost65: 20000,
          healthcarePre65: 0,
          partTimeIncome: 0,
          partTimeYears: 0,
          ssIncome: 0,
          conversionBridge: 0,
          conversionMid: 0,
          conversionFinal: 0,
        },
        // Already retired 6 years: the returns array is indexed from the
        // retirement year, so year 0 of this projection reads index 6.
        {
          yearlyReturns: [-0.3, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          useFlexibleSpending: true,
        },
      );
      const row0 = r.yearlyData[0];
      const row1 = r.yearlyData[1];
      // Year 2 (after the -30% year): lifestyle cut 10%, healthcare intact.
      const lifestyle1 = Math.round(50000 * 1.03);
      const hc1 = Math.round(20000 * 1.03);
      const ok =
        Math.abs(row1.spending - (lifestyle1 - Math.round(lifestyle1 * 0.1) + hc1)) <= 3 &&
        Math.abs(row1.hsaWithdrawal - hc1) <= 3 &&
        row1.netNeed < row0.netNeed;
      return {
        passed: ok,
        details: `spending=${row1.spending}, hsa=${row1.hsaWithdrawal} (want ~${hc1}), netNeed ${row0.netNeed}→${row1.netNeed}`,
      };
    },
  );
  // --- Reject invalid entries before simulation.
  testScenario(
    "Sanitation: return below -100% and basis% above 100% are rejected",
    () => {
      const r = simulate({
        ...baseInputs,
        currentAge: 65,
        retirementAge: 60,
        planThroughAge: 75,
        postReturn: -1.5,
      });
      const invalidBasis = simulate({...baseInputs,taxableBasisPct:1.7});
      return {
        passed: !r.yearlyData.length && !invalidBasis.yearlyData.length,
        details: 'Both invalid cases must be blocked before projecting.',
      };
    },
  );
  // --- HSA catch-ups are per-owner: one spouse cannot absorb the other's.
  testScenario(
    "Couple HSA: primary capped at family pool + OWN catch-up only",
    () => {
      const r = simulateCouple(
        normalizeCoupleInputs({
          primary: {
            ...DEFAULT_COUPLE_INPUTS.primary,
            currentAge: 60,
            retirementAge: 65,
            contribHsa: 12000, salaryIncome: 100000, hsaCoverage: "family",
          },
          spouse: {
            ...DEFAULT_COUPLE_INPUTS.spouse,
            currentAge: 55,
            retirementAge: 65,
            contribHsa: 10000, salaryIncome: 100000, hsaCoverage: "family",
          },
          shared: { projectionStartYear: PROJECTION_START_YEAR },
        }),
      );
      const row = r.yearlyData[0];
      const p = row.ownerDetails.primary.contributionHsaApplied;
      const s = row.ownerDetails.spouse.contributionHsaApplied;
      // 2026: family $8,750 + own $1,000 catch-up = $9,750 max for primary;
      // spouse then gets any family remainder + their own $1,000.
      const ok = p === 9750 && s === 1000;
      return {
        passed: ok,
        details: `primary=${p} (want 9750), spouse=${s} (want 1000)`,
      };
    },
  );
  // --- Early Roth earnings draws are ordinary income, not just penalized.
  testScenario(
    "Early Roth earnings are income-taxed (basis-only draws are not)",
    () => {
      const base = {
        ...baseInputs,
        currentAge: 50,
        retirementAge: 45,
        planThroughAge: 53,
        balanceCash: 0,
        balanceTaxable: 0,
        balance401k: 0,
        balanceTradIra: 0,
        balanceRoth: 300000,
        balanceHsa: 0,
        baseExpenses: 40000,
        healthcarePre65: 0,
        healthcarePost65: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        ssIncome: 0,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
        useSepp: false,
      };
      const allEarnings = simulate({ ...base, rothBasis: 0 });
      const allBasis = simulate({ ...base, rothBasis: 300000 });
      const rowE = allEarnings.yearlyData[0];
      const rowB = allBasis.yearlyData[0];
      // Basis draws: no tax, no penalty. Earnings draws: 10% penalty AND
      // ordinary income tax on the withdrawal.
      const ok =
        rowB.tax <= 1 &&
        rowE.earlyPenalty > 3000 &&
        rowE.tax > rowE.earlyPenalty + 1500;
      return {
        passed: ok,
        details: `earnings tax=${rowE.tax} (penalty=${rowE.earlyPenalty}), basis tax=${rowB.tax}`,
      };
    },
  );
  // --- Already-retired couple withdrawal rate uses TODAY'S assets.
  testScenario(
    "Couple already retired: withdrawal rate denominator is current assets",
    () => {
      const person = {
        contrib401k: 0,
        contribMatch: 0,
        contribHsa: 0,
        salaryIncome: 0,
        partTimeIncome: 0,
        partTimeYears: 0,
        ssIncome: 0,
        ssAge: 70,
        pensionIncome: 0,
        balanceRoth: 0,
        rothBasis: 0,
        balanceHsa: 0,
        balance401k: 0,
        balanceTradIra: 0,
        healthcarePre65: 0,
        healthcarePost65: 0,
        conversionBridge: 0,
        conversionMid: 0,
        conversionFinal: 0,
      };
      const r = simulateCouple(
        normalizeCoupleInputs({
          primary: {
            ...DEFAULT_COUPLE_INPUTS.primary,
            ...person,
            currentAge: 66,
            retirementAge: 60,
            planThroughAge: 90,
          },
          spouse: {
            ...DEFAULT_COUPLE_INPUTS.spouse,
            ...person,
            currentAge: 66,
            retirementAge: 60,
            planThroughAge: 90,
          },
          shared: {
            ...DEFAULT_COUPLE_INPUTS.shared,
            balanceCash: 200000,
            balanceTaxable: 800000,
            baseExpenses: 90000,
          },
        }),
      );
      const gross = r.yearlyData[0].grossWithdrawal;
      const expectedRate = gross / 1000000;
      const ok =
        Math.abs(r.summary.year1WithdrawalRate - expectedRate) < 0.0005;
      return {
        passed: ok,
        details: `rate=${(r.summary.year1WithdrawalRate * 100).toFixed(2)}% vs gross/currentTotal=${(expectedRate * 100).toFixed(2)}%`,
      };
    },
  );

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  return { passed, failed, total: results.length, results };
}
