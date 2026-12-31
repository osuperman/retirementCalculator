import { inheritanceSchedule, inheritedPositions, migrateCashInheritance, openingInheritance } from './inheritances.js';
import { emptyProjection, fundingStatus, firstFullYear, withdrawalRateForYear, scaledBudget, fundingBounds, meetsPortfolioGoal } from './fundingStatus.js';
import { inputError } from './inputValidation.js';
import { fieldLabel, withdrawalOrders } from './fieldLabels.js';
import { restoreAccounts } from './accountList.js';
import { budgetAtAge, firstLifestyle } from './lifestyle.js';
import { solveCoverage } from './coverageSolve.js';
import { irmaaStatus, eligibleExpenses, marriedBenefits, partTimePay, pensionPay, workingLedger, debtTracking } from './household.js';
import { accountDivisor, basisSold, iraRecovery, contributionScale, extraSaving, creditExtraSaving } from './accountRules.js';
import { annualSchedule, accountReturns, medicalSchedule, acaCoverage, charitableGift } from './schedule.js';
import { chatPath } from './chatFields.js';
import { benefitClaimAge, fullRetirementAgeForBirthYear, POLICY_DEFAULTS, initialRothLayers, rothQualified, historicalMagi, distributionYears, annualReturn, hsaEligibleFraction, qualifiedHsaExpenses, socialSecurityPaid, catchupSplit, planRothEarnings, aliveFraction, transferSpousalAccounts, seppSchedule, financialNotices, employerPlanRmd, coupleQualifiedHsa, coupleHsaRooms } from "./policy.js";
import { solveTaxClosure, provisionalRothLayers, commitRothConversion } from './numerics.js';
import { fundingAccount, fundingOrder } from './fundingTrace.js';
import { marketGenerator, withHorizon } from './risk.js';

const PROJECTION_START_YEAR = new Date().getFullYear();

// IRS Rev. Proc. 2024-40, 2025-32 and 2026-35. Dollar amounts by tax year.
function taxSchedule(standardDeduction, breaks, ltcgZeroTop, ltcgFifteenTop) {
  const edges = [0, ...breaks, Infinity];
  return {standardDeduction, ltcgZeroTop, ltcgFifteenTop,
    ordinaryBrackets:[.10,.12,.22,.24,.32,.35,.37].map((rate,i)=>[edges[i],edges[i+1],rate])};
}
const FEDERAL_TAX_TABLES = {
  mfj: {
    2025: taxSchedule(31500,[23850,96950,206700,394600,501050,751600],96700,600050),
    2027: taxSchedule(33200,[25600,104050,218250,416650,529100,793650],102100,633600),
    2024: {
      standardDeduction: 29200,
      ordinaryBrackets: [
        [0, 23200, 0.1],
        [23200, 94300, 0.12],
        [94300, 201050, 0.22],
        [201050, 383900, 0.24],
        [383900, 487450, 0.32],
        [487450, 731200, 0.35],
        [731200, Infinity, 0.37],
      ],
      ltcgZeroTop: 94050,
      ltcgFifteenTop: 583750,
    },
    2026: {
      standardDeduction: 32200,
      ordinaryBrackets: [
        [0, 24800, 0.1],
        [24800, 100800, 0.12],
        [100800, 211400, 0.22],
        [211400, 403550, 0.24],
        [403550, 512450, 0.32],
        [512450, 768700, 0.35],
        [768700, Infinity, 0.37],
      ],
      ltcgZeroTop: 98900,
      ltcgFifteenTop: 613700,
    },
  },
  single: {
    2025: taxSchedule(15750,[11925,48475,103350,197300,250525,626350],48350,533400),
    2027: taxSchedule(16600,[12800,52025,109125,208325,264550,661375],51050,563200),
    2024: {
      standardDeduction: 14600,
      ordinaryBrackets: [
        [0, 11600, 0.1],
        [11600, 47150, 0.12],
        [47150, 100525, 0.22],
        [100525, 191950, 0.24],
        [191950, 243725, 0.32],
        [243725, 609350, 0.35],
        [609350, Infinity, 0.37],
      ],
      ltcgZeroTop: 47025,
      ltcgFifteenTop: 518900,
    },
    2026: {
      standardDeduction: 16100,
      ordinaryBrackets: [
        [0, 12400, 0.1],
        [12400, 50400, 0.12],
        [50400, 105700, 0.22],
        [105700, 201775, 0.24],
        [201775, 256225, 0.32],
        [256225, 640600, 0.35],
        [640600, Infinity, 0.37],
      ],
      ltcgZeroTop: 49450,
      ltcgFifteenTop: 545500,
    },
  },
};

const FILING_STATUS_PARAMS = {
  mfj: {
    ssThreshold1: 32000,
    ssThreshold2: 44000,
    niitThreshold: 250000,
    // Age-65+ additional standard deduction per person (2026 base, indexed)
    seniorExtraStdDed2026: 1650,
    // OBBBA senior deduction MAGI phase-out start (2025-2028, not indexed)
    obbbaPhaseOutStart: 150000,
  },
  single: {
    ssThreshold1: 25000,
    ssThreshold2: 34000,
    niitThreshold: 200000,
    seniorExtraStdDed2026: 2050,
    obbbaPhaseOutStart: 75000,
  },
};

// IRS Notice 2026-66 and Rev. Proc. 2026-24.
const LIMIT_TABLES = {
  2025: {k401Employee:23500,k401CatchUp50:7500,k401CatchUp60To63:11250,k401AnnualAdditions:70000,hsaSelf:4300,hsaFamily:8550,hsaCatchUp55:1000},
  2027: {k401Employee:25500,k401CatchUp50:8500,k401CatchUp60To63:11750,k401AnnualAdditions:75000,hsaSelf:4500,hsaFamily:9000,hsaCatchUp55:1000},
  2026: {
    k401Employee: 24500,
    k401CatchUp50: 8000,
    k401CatchUp60To63: 11250,
    k401AnnualAdditions: 72000,
    hsaSelf: 4400,
    hsaFamily: 8750,
    hsaCatchUp55: 1000,
  },
};

const ACA_APPLICABLE_PERCENTAGES_2026 = [
  [0, 1.33, 0.021, 0.021],
  [1.33, 1.5, 0.0314, 0.0419],
  [1.5, 2.0, 0.0419, 0.066],
  [2.0, 2.5, 0.066, 0.0844],
  [2.5, 3.0, 0.0844, 0.0996],
  [3.0, 4.0, 0.0996, 0.0996],
];

// IRS Bulletin 2026-31, section 36B.
const ACA_APPLICABLE_PERCENTAGES_2027 = [
  [0,1.33,.0215,.0215],[1.33,1.5,.0323,.043],[1.5,2,.043,.0678],
  [2,2.5,.0678,.0866],[2.5,3,.0866,.1022],[3,4,.1022,.1022],
];

// SSA POMS HI 01101.020. Monthly amounts exclude the base premium.
function surchargeTable(single, joint, b, d) {
  const make = tops => [...tops,Infinity].map((top,i)=>({top,monthlyPartB:b[i],monthlyPartD:d[i]}));
  return {single:make(single),mfj:make(joint)};
}
const IRMAA_2027 = surchargeTable([112000,141000,177000,212000,500000],
  [224000,282000,354000,424000,750000],[0,83.7,209.4,335,460.6,502.4],[0,15.4,39.7,64,88.3,96.4]);
const IRMAA_2025 = surchargeTable([106000,133000,167000,200000,500000],
  [212000,266000,334000,400000,750000],[0,74,185,295.9,406.9,443.9],[0,13.7,35.3,57,78.6,85.8]);
const IRMAA_2026 = {
  mfj: [
    { top: 218000, monthlyPartB: 0, monthlyPartD: 0 },
    { top: 274000, monthlyPartB: 81.2, monthlyPartD: 14.5 },
    { top: 342000, monthlyPartB: 202.9, monthlyPartD: 37.5 },
    { top: 410000, monthlyPartB: 324.6, monthlyPartD: 60.4 },
    { top: 750000, monthlyPartB: 446.3, monthlyPartD: 83.3 },
    { top: Infinity, monthlyPartB: 487, monthlyPartD: 91 },
  ],
  single: [
    { top: 109000, monthlyPartB: 0, monthlyPartD: 0 },
    { top: 137000, monthlyPartB: 81.2, monthlyPartD: 14.5 },
    { top: 171000, monthlyPartB: 202.9, monthlyPartD: 37.5 },
    { top: 205000, monthlyPartB: 324.6, monthlyPartD: 60.4 },
    { top: 500000, monthlyPartB: 446.3, monthlyPartD: 83.3 },
    { top: Infinity, monthlyPartB: 487, monthlyPartD: 91 },
  ],
};

function projectedFromKnownTable(table, year, inflation) {
  if (table[year]) return { baseYear: year, base: table[year], factor: 1 };
  const knownYears = Object.keys(table)
    .map(Number)
    .sort((a, b) => a - b);
  const baseYear = knownYears.filter((y) => y <= year).pop() ?? knownYears[0];
  const base = table[baseYear];
  const factor = Math.pow(1 + inflation, Math.max(0, year - baseYear));
  return { baseYear, base, factor };
}

function getFederalTaxParams(year, inflation = 0.03, filingStatus = "mfj") {
  const table = FEDERAL_TAX_TABLES[filingStatus] || FEDERAL_TAX_TABLES.mfj;
  const projected = projectedFromKnownTable(table, year, inflation);
  const { base, factor } = projected;
  return {
    standardDeduction: base.standardDeduction * factor,
    ordinaryBrackets: base.ordinaryBrackets.map(([low, high, rate]) => [
      low * factor,
      high === Infinity ? Infinity : high * factor,
      rate,
    ]),
    ltcgZeroTop: base.ltcgZeroTop * factor,
    ltcgFifteenTop: base.ltcgFifteenTop * factor,
  };
}

function getContributionLimits(age, year, inflation = 0.03, householdSize = 2) {
  const { base, factor } = projectedFromKnownTable(LIMIT_TABLES, year, inflation);
  const roundTo = (value, increment) =>
    Math.round((value * factor) / increment) * increment;
  const catchUp401k =
    age >= 60 && age <= 63
      ? roundTo(base.k401CatchUp60To63, 250)
      : age >= 50
        ? roundTo(base.k401CatchUp50, 500)
        : 0;
  const hsaBase =
    householdSize > 1 ? roundTo(base.hsaFamily, 50) : roundTo(base.hsaSelf, 50);
  return {
    regular401k: roundTo(base.k401Employee, 500),
    k401Employee: roundTo(base.k401Employee, 500) + catchUp401k,
    k401AnnualAdditions: roundTo(base.k401AnnualAdditions, 1000),
    k401Total: roundTo(base.k401AnnualAdditions, 1000) + catchUp401k,
    hsa: hsaBase + (age >= 55 ? base.hsaCatchUp55 : 0),
  };
}

function rmdStartAgeForBirthYear(birthYear) {
  if (birthYear >= 1960) return 75;
  if (birthYear >= 1951) return 73;
  if (birthYear >= 1950) return 72;
  return 72;
}

function defaultRmdStartAge(currentAge, currentYear = PROJECTION_START_YEAR) {
  return rmdStartAgeForBirthYear(currentYear - currentAge);
}

const SS_MIN_CLAIM_AGE = 62;

const SS_MAX_CREDIT_AGE = 70;

function effectiveSsClaimAge(ssAge) {
  return Math.min(SS_MAX_CREDIT_AGE, Math.max(SS_MIN_CLAIM_AGE, ssAge));
}

const SS_WAGE_BASE_2026 = 184500;

function employeeFica(coveredWages, year, inflation = 0.03) {
  if (coveredWages <= 0) return 0;
  const wageBase = year >= 2027 ? 192300 * (1 + inflation) ** (year - 2027) :
    year === 2025 ? 176100 : SS_WAGE_BASE_2026;
  return 0.062 * Math.min(coveredWages, wageBase) + 0.0145 * coveredWages;
}

function adjustedSocialSecurityBenefit(fraBenefit, claimAge, fullRetirementAge = 67) {
  const effectiveClaimAge = Math.min(
    SS_MAX_CREDIT_AGE,
    Math.max(SS_MIN_CLAIM_AGE, claimAge),
  );
  const months = Math.round((effectiveClaimAge - fullRetirementAge) * 12);
  if (months === 0) return fraBenefit;
  if (months > 0) {
    return fraBenefit * (1 + months * (0.08 / 12));
  }
  const earlyMonths = Math.abs(months);
  const first36Reduction = Math.min(earlyMonths, 36) * (5 / 9 / 100);
  const extraReduction = Math.max(0, earlyMonths - 36) * (5 / 12 / 100);
  return fraBenefit * Math.max(0, 1 - first36Reduction - extraReduction);
}

function fedOrdinaryTax(taxableIncome, year, inflation = 0.03, filingStatus = "mfj") {
  if (taxableIncome <= 0) return 0;
  const { ordinaryBrackets: brackets } = getFederalTaxParams(
    year,
    inflation,
    filingStatus,
  );
  let tax = 0;
  for (const [low, high, rate] of brackets) {
    if (taxableIncome > low) {
      tax += (Math.min(taxableIncome, high) - low) * rate;
    }
    if (taxableIncome <= high) break;
  }
  return tax;
}

function fedLtcgTax(
  ltcg,
  ordinaryTaxable,
  year,
  inflation = 0.03,
  filingStatus = "mfj",
) {
  if (ltcg <= 0) return 0;
  const { ltcgZeroTop: zeroTop, ltcgFifteenTop: fifteenTop } =
    getFederalTaxParams(year, inflation, filingStatus);
  let start = Math.max(0, ordinaryTaxable);
  let tax = 0;
  let remaining = ltcg;
  if (start < zeroTop) {
    const atZero = Math.min(remaining, zeroTop - start);
    remaining -= atZero;
    start += atZero;
  }
  if (remaining > 0 && start < fifteenTop) {
    const atFifteen = Math.min(remaining, fifteenTop - start);
    tax += atFifteen * 0.15;
    remaining -= atFifteen;
    start += atFifteen;
  }
  if (remaining > 0) tax += remaining * 0.2;
  return tax;
}

const NY_TAX_PARAMS = {
  mfj: {
    standardDeduction: 16050,
    brackets: [
      [0, 17150, 0.04],
      [17150, 23600, 0.045],
      [23600, 27900, 0.0525],
      [27900, 161550, 0.055],
      [161550, 323200, 0.06],
      [323200, 2155350, 0.0685],
      [2155350, 5000000, 0.0965],
      [5000000, 25000000, 0.103],
      [25000000, Infinity, 0.109],
    ],
  },
  single: {
    standardDeduction: 8000,
    brackets: [
      [0, 8500, 0.04],
      [8500, 11700, 0.045],
      [11700, 13900, 0.0525],
      [13900, 80650, 0.055],
      [80650, 215400, 0.06],
      [215400, 1077550, 0.0685],
      [1077550, 5000000, 0.0965],
      [5000000, 25000000, 0.103],
      [25000000, Infinity, 0.109],
    ],
  },
};

const NY_RECAPTURE_AGI_FLOOR = 107650;

const NY_RECAPTURE_PHASE_IN = 50000;

function nyTaxBenefitRecapture(nyagi, nyTaxable, brackets) {
  if (nyagi <= NY_RECAPTURE_AGI_FLOOR) return 0;
  let recapture = 0;
  for (let k = 1; k < brackets.length; k++) {
    const [floorK, , rateK] = brackets[k];
    if (nyTaxable <= floorK) break; // marginal rate is below this step
    const prevRate = brackets[k - 1][2];
    const phaseStart = Math.max(NY_RECAPTURE_AGI_FLOOR, floorK);
    const frac = Math.min(
      1,
      Math.max(0, (nyagi - phaseStart) / NY_RECAPTURE_PHASE_IN),
    );
    recapture += (rateK - prevRate) * floorK * frac;
  }
  return recapture;
}

function nyStateTax(
  taxableIncome,
  year = 2024,
  _inflation = 0.03,
  filingStatus = "mfj",
) {
  if (taxableIncome <= 0) return 0;
  const params = NY_TAX_PARAMS[filingStatus] || NY_TAX_PARAMS.mfj;
  const stdDed = params.standardDeduction;
  const nyTaxable = Math.max(0, taxableIncome - stdDed);
  // IT-201-I worksheets 6 and 11 apply immediately above the NYAGI cutoff.
  // The temporary top rate is scheduled to end after the 2032 tax year.
  if (year < 2033 && taxableIncome > 25000000) return nyTaxable * .109;
  // FY2026 NY budget (Ch. 59, Laws of 2025) cuts the bottom five rates by
  // 0.1pp in tax year 2026 and 0.2pp total from 2027 onward (permanent).
  const midClassCut = year >= 2027 ? 0.002 : year >= 2026 ? 0.001 : 0;
  // The temporary 9.65% / 10.3% / 10.9% top rates (2021 budget) run through
  // tax year 2032 (FY2026 budget extension). From 2033 the statute reverts
  // income above the 6.85% bracket to the prior 8.82% top rate. These rates
  // have been extended repeatedly — revisit if Albany moves again.
  const brackets = params.brackets.map(([low, high, rate], index) => [
    low,
    high,
    index < 5
      ? rate - midClassCut
      : year >= 2033 && rate > 0.0882
        ? 0.0882
        : rate,
  ]);
  let tax = 0;
  for (const [low, high, rate] of brackets) {
    if (nyTaxable > low) {
      tax += (Math.min(nyTaxable, high) - low) * rate;
    }
    if (nyTaxable <= high) break;
  }
  return tax + nyTaxBenefitRecapture(taxableIncome, nyTaxable, brackets);
}

function taxableSocialSecurity(ssGross, otherIncome, filingStatus = "mfj") {
  if (ssGross <= 0) return 0;
  const { ssThreshold1: threshold1, ssThreshold2: threshold2 } =
    FILING_STATUS_PARAMS[filingStatus] || FILING_STATUS_PARAMS.mfj;
  const halfSs = ssGross * 0.5;
  const provisional = Math.max(0, otherIncome) + halfSs;
  if (provisional <= threshold1) return 0;
  let taxable;
  if (provisional <= threshold2) {
    // Up to 50% of SS taxable (lesser of half SS or half the excess)
    taxable = Math.min(halfSs, (provisional - threshold1) * 0.5);
  } else {
    // Above the second threshold: 85% of that excess, plus the lesser of the
    // first-tier maximum (half the threshold span: $6K MFJ / $4.5K single)
    // or half the benefit.
    const excess85 = (provisional - threshold2) * 0.85;
    const firstTierCap = (threshold2 - threshold1) * 0.5;
    const plus = Math.min(firstTierCap, halfSs);
    taxable = excess85 + plus;
  }
  return Math.max(0, Math.min(taxable, ssGross * 0.85));
}

// IRS Publication 590-B, Appendix B, Table I. The youngest ages do not
// increase by exactly one year of life expectancy per year of age.
const SINGLE_LIFE_EXPECTANCY = {
  0: 84.6, 1: 83.7, 2: 82.8, 3: 81.8, 4: 80.8, 5: 79.8, 6: 78.8,
  7: 77.9, 8: 76.9, 9: 75.9, 10: 74.9, 11: 73.9, 12: 72.9,
  13: 71.9, 14: 70.9, 15: 69.9, 16: 69.0, 17: 68.0,
  18: 67.0, 19: 66.0,
  20: 65.0, 21: 64.1, 22: 63.1, 23: 62.1, 24: 61.1, 25: 60.2, 26: 59.2,
  27: 58.2, 28: 57.3, 29: 56.3, 30: 55.3, 31: 54.4, 32: 53.4, 33: 52.5,
  34: 51.5, 35: 50.5, 36: 49.6, 37: 48.6, 38: 47.7, 39: 46.7,
  40: 45.7, 41: 44.8, 42: 43.8, 43: 42.9, 44: 41.9, 45: 41.0, 46: 40.0,
  47: 39.0, 48: 38.1, 49: 37.1, 50: 36.2, 51: 35.3, 52: 34.3, 53: 33.4,
  54: 32.5, 55: 31.6, 56: 30.6, 57: 29.8, 58: 28.9, 59: 28.0,
  60: 27.1, 61: 26.2, 62: 25.4, 63: 24.5, 64: 23.7, 65: 22.9, 66: 22.0,
  67: 21.2, 68: 20.4, 69: 19.6, 70: 18.8, 71: 18.0, 72: 17.2, 73: 16.4,
  74: 15.6, 75: 14.8, 76: 14.1, 77: 13.3, 78: 12.6, 79: 11.9, 80: 11.2,
  81: 10.5, 82: 9.9, 83: 9.3, 84: 8.7, 85: 8.1, 86: 7.6, 87: 7.1,
  88: 6.6, 89: 6.1, 90: 5.7, 91: 5.3, 92: 4.9, 93: 4.6, 94: 4.3,
  95: 4.0, 96: 3.7, 97: 3.4, 98: 3.2, 99: 3.0, 100: 2.8, 101: 2.6,
  102: 2.5, 103: 2.3, 104: 2.2, 105: 2.1, 106: 2.1, 107: 2.1, 108: 2.0,
  109: 2.0, 110: 2.0, 111: 2.0, 112: 2.0, 113: 1.9, 114: 1.9, 115: 1.8,
  116: 1.8, 117: 1.6, 118: 1.4, 119: 1.1, 120: 1.0,
};

function singleLifeDivisor(age) {
  return SINGLE_LIFE_EXPECTANCY[Math.min(120, Math.max(0, Math.round(age)))];
}

function seppAmortizedPayment(balance, rate, startAge) {
  if (balance <= 0) return 0;
  const n = singleLifeDivisor(startAge);
  if (rate <= 0) return balance / n;
  return (balance * rate) / (1 - Math.pow(1 + rate, -n));
}

function rmdDivisor(age) {
  const table = {
    72: 27.4, 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9,
    78: 22.0, 79: 21.1, 80: 20.2, 81: 19.4, 82: 18.5, 83: 17.7,
    84: 16.8, 85: 16.0, 86: 15.2, 87: 14.4, 88: 13.7, 89: 12.9,
    90: 12.2, 91: 11.5, 92: 10.8, 93: 10.1, 94: 9.5, 95: 8.9,
    96: 8.4, 97: 7.8, 98: 7.3, 99: 6.8, 100: 6.4,
    101: 6.0, 102: 5.6, 103: 5.2, 104: 4.9, 105: 4.6, 106: 4.3,
    107: 4.1, 108: 3.9, 109: 3.7, 110: 3.5, 111: 3.4, 112: 3.3,
    113: 3.1, 114: 3.0, 115: 2.9, 116: 2.8, 117: 2.7, 118: 2.5,
    119: 2.3, 120: 2.0,
  };
  const a = Math.round(age);
  if (table[a] != null) return table[a];
  if (a < 72) return null;
  return 2.0;
}

function resolveInheritedFinalDistributionYear({
  payoutRule,
  deathYear,
  deceasedBirthYear,
  contractMode = "none",
  contractAge = 72,
  contractYear = 0,
}) {
  const contractDeadline =
    contractMode === "ownerAge"
      ? deceasedBirthYear + contractAge
      : contractMode === "explicitYear" && contractYear > 0
        ? contractYear
        : null;
  const federalDeadline = payoutRule === "tenYear" ? deathYear + 10 : null;
  const effectiveDeadline =
    payoutRule === "tenYear"
      ? contractDeadline != null
        ? Math.min(federalDeadline, contractDeadline)
        : federalDeadline
      : contractDeadline;
  return { contractDeadline, federalDeadline, effectiveDeadline };
}

// IRS Notice 2022-6, Appendix A. Only a confirmed spousal election can
// invoke the extended uniform table before an owner's usual RMD age.
const EARLY_UNIFORM_DIVISORS = [80.2,79.2,78.2,77.2,76.2,75.2,74.2,73.3,72.3,71.3,70.3,69.3,68.3,67.3,66.3,65.3,64.3,63.3,62.3,61.3,60.3,59.4,58.4,57.4,56.4,55.4,54.4,53.4,52.4,51.5,50.5,49.5,48.5,47.5,46.5,45.6,44.6,43.6,42.6,41.6,40.7,39.7,38.7,37.7,36.8,35.8,34.9,33.9,33,32,31.1,30.1,29.2,28.3];
function inheritedRmdRequirement({
  year,
  age, // beneficiary's age attained in `year`
  balance, // start-of-year balance (prior Dec 31)
  payoutRule, // "lifeExpectancy" | "tenYear"
  relationship, // "spouse" | "nonSpouse"
  deathYear,
  deceasedBirthYear,
  // Layer-B contract overlay: the EFFECTIVE final distribution year from
  // resolveInheritedFinalDistributionYear (contract deadline, federal
  // 10-year deadline, or the earlier of the two). null = no forced
  // liquidation year beyond what the payout rule itself imposes.
  finalDistributionYear = null,
  // "auto" infers the owner's RBD status from birth/death years (whole-
  // calendar-year approximation); "beforeRbd" / "onOrAfterRbd" override it —
  // exact RBDs can turn on the owner's birthday, retirement status, and
  // plan provisions the model cannot see.
  ownerRmdStatus = "auto",
  spouseUniform = false,
}) {
  if (balance <= 0 || year <= deathYear) return 0;
  // Contract/effective liquidation deadline: the ENTIRE remaining balance
  // must be distributed in (or after) that year.
  if (finalDistributionYear != null && year >= finalDistributionYear) {
    return balance;
  }
  const isSpouse = relationship === "spouse";
  const deceasedRmdAge = rmdStartAgeForBirthYear(deceasedBirthYear);
  // Annual-model RBD: April 1 of the year after the owner's RMD-age year, so
  // a death in any later year is "on or after" the RBD.
  const diedAfterRbd =
    ownerRmdStatus === "onOrAfterRbd"
      ? true
      : ownerRmdStatus === "beforeRbd"
        ? false
        : deathYear > deceasedBirthYear + deceasedRmdAge;
  const firstPaymentYear = deathYear + 1;
  const ownerRemaining = diedAfterRbd ? singleLifeDivisor(deathYear-deceasedBirthYear)-(year-deathYear) : 0;
  function payment(beneficiaryDivisor) {
    const chosen = isSpouse && spouseUniform && age >= 18
      ? (rmdDivisor(age) ?? EARLY_UNIFORM_DIVISORS[age-18]) : beneficiaryDivisor;
    return balance/Math.max(1,chosen,ownerRemaining);
  }

  if (payoutRule === "tenYear") {
    if (year >= deathYear + 10) return balance; // depletion deadline
    if (!diedAfterRbd) return 0; // death before RBD: nothing due in years 1–9
    const yearsSinceFirst = year - firstPaymentYear;
    const divisor = isSpouse
      ? singleLifeDivisor(age)
      : singleLifeDivisor(age - yearsSinceFirst) - yearsSinceFirst;
    return payment(divisor);
  }

  // Life-expectancy stretch.
  let startYear = firstPaymentYear;
  if (isSpouse && !diedAfterRbd) {
    startYear = Math.max(
      firstPaymentYear,
      deceasedBirthYear + deceasedRmdAge,
    );
  }
  if (year < startYear) return 0;
  const yearsSinceStart = year - startYear;
  const divisor = isSpouse
    ? singleLifeDivisor(age)
    : singleLifeDivisor(age - yearsSinceStart) - yearsSinceStart;
  return payment(divisor);
}

const FPL_GUIDELINES = {
  2024: { first: 15060, additional: 5380 },
  2025: { first: 15650, additional: 5500 },
  2026: { first: 15960, additional: 5680 },
};

const FPL_LAST_KNOWN_YEAR = 2026;

const FPL_FIRST_KNOWN_YEAR = 2024;

// Flag potential state coverage for review without assuming eligibility.
// NY's expanded Essential Plan ended June 30, 2026.
function reviewMarketplaceIncome(schedule, income, size, year, inflation) {
  const expanded = schedule.stateRate == null && (year===2025 ||
    (year===2026 && schedule.medical.some(m=>m.pre>0 && m.start<=6)));
  return income <= (expanded ? 2.5 : 2)*federalPovertyLevel(size,year,inflation);
}

function federalPovertyLevel(householdSize, coverageYear, inflation = 0.03) {
  const guidelineYear = coverageYear - 1;
  const clampedYear = Math.min(
    FPL_LAST_KNOWN_YEAR,
    Math.max(FPL_FIRST_KNOWN_YEAR, guidelineYear),
  );
  const g = FPL_GUIDELINES[clampedYear];
  const base =
    g.first + g.additional * Math.max(0, Math.max(1, householdSize) - 1);
  // Outside the known table, approximate the annual HHS update by inflation
  // (guidelines are actually CPI-U-based; the input rate is a fair proxy).
  return base * Math.pow(1 + inflation, guidelineYear - clampedYear);
}

function estimateAcaHealthcareCost(baseHealthcareCost, magi, householdSize, year, inflation = 0.03, coverage = null) {
  if (coverage && !coverage.acaEligible) return baseHealthcareCost;
  if (baseHealthcareCost <= 0) return 0;
  const fpl = federalPovertyLevel(householdSize, year, inflation);
  // Form 8962 worksheet 2 drops the fractional percentage. Compare the
  // income ceiling separately before truncation. Integer cents avoid dropping
  // an exact 133% into the preceding bracket (e.g. $21,226.80 in 2027).
  const cents = Math.round(magi * 100);
  const guideline = Math.round(fpl * 100);
  const percentage = Math.floor(cents * 100 / guideline);
  const fplRatio = percentage / 100;
  // §36B statutory floor: household income below 100% FPL is not
  // PTC-eligible (limited immigrant exceptions aside — those would be
  // Medicaid-gap situations this model can't price). The old code granted
  // near-full subsidies at any income above zero.
  if (fplRatio < 1.0) return baseHealthcareCost;
  let expectedPct;
  if (year <= 2025) {
    // Enhanced credits suspended the 400% FPL cliff through 2025.
    if (fplRatio <= 1.5) expectedPct = 0.0;
    else if (fplRatio <= 2.0) expectedPct = 0.02 * ((fplRatio - 1.5) / 0.5);
    else if (fplRatio <= 2.5) expectedPct = 0.02 + 0.02 * ((fplRatio - 2.0) / 0.5);
    else if (fplRatio <= 3.0) expectedPct = 0.04 + 0.02 * ((fplRatio - 2.5) / 0.5);
    else if (fplRatio <= 4.0) expectedPct = 0.06 + 0.025 * ((fplRatio - 3.0) / 1.0);
    else expectedPct = 0.085;
  } else {
    // Current 2026 law: original ACA cliff is back; no PTC above 400% FPL.
    // Exactly 400% is still eligible (§36B: household income "does not
    // exceed" 400%), so the top band is inclusive at its upper edge — the
    // lookup must not fall through to the first band at fplRatio == 4.0.
    if (cents > 4 * guideline) return baseHealthcareCost;
    const bands = year >= 2027 ? ACA_APPLICABLE_PERCENTAGES_2027 : ACA_APPLICABLE_PERCENTAGES_2026;
    const band = bands.find(([low, high]) => fplRatio >= low && fplRatio < high) ?? bands.at(-1);
    const [low, high, startPct, endPct] = band;
    const span = high - low || 1;
    expectedPct = startPct + ((fplRatio - low) / span) * (endPct - startPct);
  }
  // The applicable figure is rounded to four decimal places. Preserve the
  // unrounded dollar product for the projection's monthly funding solver.
  const expectedContribution = magi * (Math.round(expectedPct * 10000 + 1e-9) / 10000);
  if (coverage?.monthlyPrices) {
    const credit = coverage.monthlyPrices.reduce((sum, {premium, benchmark, cost}) =>
      sum + Math.min(cost, premium / 12, Math.max(0, benchmark - expectedContribution) / 12), 0);
    return Math.max(0,baseHealthcareCost - credit);
  }
  if (coverage) {
    const months = Math.max(0,Math.min(12,coverage.acaCoverageMonths ?? 12));
    const index = Math.pow(1+inflation,year-(coverage.projectionStartYear ?? PROJECTION_START_YEAR));
    const annualCredit = Math.min(Math.max(0,coverage.acaAnnualPremium || 0),
      Math.max(0,(coverage.acaBenchmarkPremium || 0)-expectedContribution/index));
    return Math.max(0,baseHealthcareCost - annualCredit*index*months/12);
  }
  // User pays the lesser of sticker or expected contribution, plus a
  // non-premium out-of-pocket floor (deductibles, copays, dental) that is
  // entered in ~2025 dollars and inflates on the same clock as the FPL.
  const oopFloor = 2000 * Math.pow(1 + inflation, Math.max(0, year - 2025));
  const premiumPortion = Math.max(0, baseHealthcareCost - oopFloor);
  const subsidizedPremium = Math.min(premiumPortion, Math.max(0, expectedContribution));
  return subsidizedPremium + oopFloor;
}

function totalTax(
  ordinaryIncome,
  ltcg,
  year,
  nyExemptAmount = 0,
  inflation = 0.03,
  nySocialSecurityExempt = 0,
  nyPensionAnnuityExclusion = 0,
  seniors65 = 0,
  filingStatus = "mfj",
  // Taxable interest (already inside ordinaryIncome/MAGI) that also belongs
  // in the §1411 net-investment-income base. NIIT applies to interest,
  // dividends, and gains — not just the LTCG the old code counted.
  investmentInterest = 0,
  stateRate = null,
  breakdown = null,
  jointReturn = filingStatus === 'mfj',
) {
  const statusParams =
    FILING_STATUS_PARAMS[filingStatus] || FILING_STATUS_PARAMS.mfj;
  const { standardDeduction: baseStdDed } = getFederalTaxParams(
    year,
    inflation,
    filingStatus,
  );
  const magi = ordinaryIncome + ltcg;
  // Age-65+ additional standard deduction (permanent law): $1,650 per MFJ
  // spouse / $2,050 unmarried in 2026, indexed on the bracket clock.
  const single = filingStatus === 'single';
  const seniorDeduction = year >= 2027 ? (single ? 2100 : 1700) * (1+inflation)**(year-2027)
    : year === 2025 ? (single ? 2000 : 1600) : statusParams.seniorExtraStdDed2026;
  const extraStdDed65 = seniors65 * seniorDeduction;
  // OBBBA senior deduction: $6,000 per person 65+ for tax years 2025-2028
  // only (not indexed), phased out at 6% of MAGI above $150K MFJ / $75K single.
  let seniorBonusDeduction = 0;
  if (seniors65 > 0 && year >= 2025 && year <= 2028) {
    // Schedule 1-A line 38. Qualifying survivors use joint brackets,
    // but only joint returns receive the larger phase-out threshold.
    const threshold = FILING_STATUS_PARAMS[jointReturn ? 'mfj' : 'single'].obbbaPhaseOutStart;
    const phaseOut = 0.06 * Math.max(0, magi - threshold);
    seniorBonusDeduction = seniors65 * Math.max(0, 6000 - phaseOut);
  }
  const stdDed = baseStdDed + extraStdDed65 + seniorBonusDeduction;
  const taxableOrdinary = Math.max(0, ordinaryIncome - stdDed);
  // Apply any unused standard deduction to reduce taxable LTCG
  const unusedStdDed = Math.max(0, stdDed - ordinaryIncome);
  const taxableLtcg = Math.max(0, ltcg - unusedStdDed);
  const fedOrd = fedOrdinaryTax(taxableOrdinary, year, inflation, filingStatus);
  const fedLtcg = fedLtcgTax(
    taxableLtcg,
    taxableOrdinary,
    year,
    inflation,
    filingStatus,
  );
  // NIIT (§1411): 3.8% on the lesser of net investment income (LTCG + cash
  // interest here) or MAGI above $250K MFJ / $200K single (thresholds not
  // indexed by statute).
  const niitThreshold = statusParams.niitThreshold;
  const netInvestmentIncome = Math.max(0, ltcg) + Math.max(0, investmentInterest);
  const niit =
    magi > niitThreshold
      ? Math.min(netInvestmentIncome, magi - niitThreshold) * 0.038
      : 0;
  const nyOrdinary = Math.max(
    0,
    ordinaryIncome -
      nyExemptAmount -
      nySocialSecurityExempt -
      nyPensionAnnuityExclusion,
  );
  const ny = stateRate == null ? nyStateTax(nyOrdinary + ltcg, year, inflation, filingStatus) : Math.max(0, magi) * stateRate;
  if (breakdown) {
    breakdown.ordinaryAfterDeduction = ordinaryIncome - stdDed;
    breakdown.federalOrdinary = fedOrd;
    breakdown.federalGains = fedLtcg;
    breakdown.investmentTax = niit;
    breakdown.stateTax = ny;
  }
  return fedOrd + fedLtcg + niit + ny;
}

function rothTaxableEarnings(wRoth, layers) {
  if (!layers || wRoth <= 0) return 0;
  const nonEarnings =
    Math.max(0, layers.contribBasis) +
    layers.vintages.reduce((sum, v) => sum + Math.max(0, v.amount), 0);
  return Math.max(0, wRoth - nonEarnings);
}

function rothEarlyPenaltyBase(wRoth, layers, currentYear) {
  if (!layers) return wRoth;
  let remaining = wRoth;
  let penalized = 0;
  remaining -= Math.min(remaining, Math.max(0, layers.contribBasis));
  for (const v of layers.vintages) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, v.amount);
    if (currentYear - v.year < 5) penalized += Math.min(take, v.taxableAmount ?? v.amount);
    remaining -= take;
  }
  penalized += Math.max(0, remaining);
  return penalized;
}

function consumeRothLayers(wRoth, layers) {
  if (!layers || wRoth <= 0) return;
  let remaining = wRoth;
  const fromBasis = Math.min(remaining, Math.max(0, layers.contribBasis));
  layers.contribBasis -= fromBasis;
  remaining -= fromBasis;
  for (const v of layers.vintages) {
    if (remaining <= 0) break;
    const take = Math.min(remaining, v.amount);
    v.taxableAmount = Math.max(0, (v.taxableAmount ?? v.amount) - take);
    v.amount -= take;
    remaining -= take;
  }
  layers.vintages = layers.vintages.filter((v) => v.amount > 0);
}

const CASH_POLICY_DEFAULT = {
  strategy: "cashFirst", // cashFirst | preserveReserve | proportional | cashLast
  reserveNominal: 0, // this year's reserve floor in nominal dollars
  allowReserve: false, // may the reserve be spent when everything else is empty?
};

function doWithdrawalWaterfall(grossNeed, state, preSs, cashPolicy = CASH_POLICY_DEFAULT) {
  // The inherited (BCO) bucket sits immediately ahead of the owner's own
  // 401k/IRA in every order: its draws carry the same ordinary-income tax but
  // are penalty-free at any age (death exception) and the account is already
  // on a forced-distribution clock, so it should empty before own deferred.
  const w = { wCash: 0, wTaxable: 0, wInherited: 0, w401k: 0, wIra: 0, wRoth: 0, reserveUsed: 0 };
  let rem = grossNeed;
  const take = (bucketKey, available) => {
    const t = Math.min(rem, Math.max(0, available));
    w[bucketKey] += t;
    rem -= t;
    return t;
  };
  const strategy = cashPolicy.strategy || "cashFirst";
  // "Use cash first" is the legacy mode: the reserve floor is not applied.
  const reserve =
    strategy === "cashFirst" ? 0 : Math.max(0, cashPolicy.reserveNominal || 0);
  const spendableCash = () => Math.max(0, state.bCash - reserve - w.wCash);

  if (strategy === "proportional") {
    // Split the need across cash-above-reserve, taxable, and tax-deferred in
    // proportion to available balances; Roth stays preserved until last.
    const buckets = [
      ["wCash", spendableCash()],
      ["wTaxable", Math.max(0, state.bTaxable)],
      ["wInherited", Math.max(0, state.bInherited || 0)],
      ["w401k", Math.max(0, state.b401k)],
      ["wIra", Math.max(0, state.bTradIra)],
    ];
    const totalAvail = buckets.reduce((sum, [, b]) => sum + b, 0);
    if (totalAvail > 0 && rem > 0) {
      const target = Math.min(rem, totalAvail);
      for (const [key, bal] of buckets) {
        const share = Math.min((bal / totalAvail) * target, bal, rem);
        w[key] += share;
        rem -= share;
      }
      // Sweep float residue through the same buckets in order.
      take("wCash", spendableCash());
      take("wTaxable", state.bTaxable - w.wTaxable);
      take("wInherited", (state.bInherited || 0) - w.wInherited);
      take("w401k", state.b401k - w.w401k);
      take("wIra", state.bTradIra - w.wIra);
    }
    take("wRoth", state.bRoth);
  } else if (strategy === "cashLast") {
    // Cash is used only when other spendable sources are exhausted, but still
    // ahead of Roth (Roth preservation is the model's standing philosophy).
    if (preSs) {
      take("wTaxable", state.bTaxable);
      take("wInherited", state.bInherited || 0);
      take("w401k", state.b401k);
      take("wIra", state.bTradIra);
    } else {
      take("wInherited", state.bInherited || 0);
      take("w401k", state.b401k);
      take("wIra", state.bTradIra);
      take("wTaxable", state.bTaxable);
    }
    take("wCash", spendableCash());
    take("wRoth", state.bRoth);
  } else if (preSs) {
    // cashFirst (reserve = 0) and preserveReserve share this order.
    take("wCash", spendableCash());
    take("wTaxable", state.bTaxable);
    take("wInherited", state.bInherited || 0);
    take("w401k", state.b401k);
    take("wIra", state.bTradIra);
    take("wRoth", state.bRoth);
  } else {
    take("wInherited", state.bInherited || 0);
    take("w401k", state.b401k);
    take("wIra", state.bTradIra);
    take("wTaxable", state.bTaxable);
    take("wCash", spendableCash());
    take("wRoth", state.bRoth);
  }

  // Last resort: dip into the protected reserve only if explicitly allowed.
  if (rem > 0 && reserve > 0 && cashPolicy.allowReserve) {
    const fromReserve = Math.min(rem, Math.max(0, state.bCash - w.wCash));
    w.wCash += fromReserve;
    w.reserveUsed = fromReserve;
    rem -= fromReserve;
  }
  return w;
}

function computeRealizedGain(wTaxable, bTaxable, bTaxableBasis) {
  if (wTaxable <= 0 || bTaxable <= 0) return 0;
  const gainRatio = Math.max(0, (bTaxable - bTaxableBasis) / bTaxable);
  return wTaxable * gainRatio;
}

function solveGrossedUpWithdrawals({
  netNeed,
  state,
  preSs,
  conversion,
  ptIncome,
  ssGross,
  pensionGross,
  pensionNyExempt,
  year,
  age,
  inflation,
  minimumRmd = 0,
  accountRmds = null,
  penaltyFree401k = false,
  cashPolicy = CASH_POLICY_DEFAULT,
  // Taxable interest earned on the Cash/HYSA balance this year. Ordinary
  // income for federal + NY, and part of provisional income and MAGI.
  interestIncome = 0,
  cashRate = null,
  taxableOrdinaryYield = 0,
  surplusEarnsCashInterest = true,
  // Number of household members 65+ (drives the extra standard deduction
  // and the 2025-2028 OBBBA senior deduction).
  seniors65 = 0,
  // Tax filing status: "mfj" or "single".
  filingStatus = "mfj",
  // Roth ordering layers (contribution basis + conversion vintages).
  rothLayers = null,
  // Annual SEPP/72(t) payment amount - tax-deferred draws up to this are
  // exempt from the early-withdrawal penalty.
  seppExempt = 0,
  // Extra long-term capital gain to tax this year that is NOT produced by a
  // taxable withdrawal (e.g. gain realized when selling taxable assets at
  // time zero to clear debt). It is added to the tax base and provisional
  // income only; the account basis is already reduced by the caller, so it
  // is deliberately excluded from the returned `realizedGain` used for basis.
  stateRate = null,
  bequests,
  additionalRealizedGain = 0,
  // Inherited (BCO) account: required distribution this year (forced like an
  // RMD, from the inherited balance only), tax character of its draws, and
  // whether its taxable income can use NY's $20K pension/annuity exclusion
  // through the decedent's eligibility (beneficiary rule).
  inheritedRmd = 0,
  inheritedTaxType = "qualified",
  inheritedNyExcludable = false,
  inheritedNyEligible = true,
  taxableHsaAvailable = 0,
  planRothAccount = null,
  seppIncome = 0,
  recaptureTax = 0,
}) {
  let tax = 0;
  let withdrawals = { wCash: 0, wTaxable: 0, wInherited: 0, w401k: 0, wIra: 0, wRoth: 0, reserveUsed: 0 };
  let realizedGain = 0;
  let taxableSs = 0;
  let ordIncome = 0;
  let earlyPenalty = 0;
  let inheritedTaxable = 0;
  let brokerageIncome = 0;
  let taxLayers = provisionalRothLayers(rothLayers, conversion, year);
  let recovered = 0;
  const breakdown = { recaptureTax };
  const closure = solveTaxClosure((assumedTax) => {
    tax = assumedTax;
    const grossNeed = Math.max(0, netNeed + tax);
    const mandatory = {
      w401k: Math.min(state.b401k,accountRmds?.k401 || 0),
      wIra: Math.min(state.bTradIra,accountRmds?.ira || 0),
      wInherited: Math.min(state.bInherited || 0,inheritedRmd),
    };
    const forced = mandatory.w401k+mandatory.wIra+mandatory.wInherited;
    withdrawals = doWithdrawalWaterfall(Math.max(0,grossNeed-forced), {
      ...state,b401k:state.b401k-mandatory.w401k,bTradIra:state.bTradIra-mandatory.wIra,
      bInherited:(state.bInherited || 0)-mandatory.wInherited,bRoth:state.bRoth+conversion,
    },preSs,cashPolicy);
    for (const key of Object.keys(mandatory)) withdrawals[key]+=mandatory[key];

    // Enforce RMD inside the convergence loop so tax reflects forced withdrawals.
    // If w401k + wIra < minimumRmd, force additional withdrawal from tax-deferred
    // accounts. Extra money (beyond netNeed+tax) becomes surplus cash, handled
    // by the caller.
    if (accountRmds) {
      withdrawals.w401k = Math.max(withdrawals.w401k, Math.min(state.b401k, accountRmds.k401));
      withdrawals.wIra = Math.max(withdrawals.wIra, Math.min(state.bTradIra, accountRmds.ira));
    } else if (minimumRmd > 0) {
      const taxDeferredDraw = withdrawals.w401k + withdrawals.wIra;
      if (taxDeferredDraw < minimumRmd) {
        const needed = minimumRmd - taxDeferredDraw;
        const avail401k = Math.max(0, state.b401k - withdrawals.w401k);
        const extra401k = Math.min(needed, avail401k);
        withdrawals.w401k += extra401k;
        const stillNeeded = needed - extra401k;
        if (stillNeeded > 0) {
          const availIra = Math.max(0, state.bTradIra - withdrawals.wIra);
          withdrawals.wIra += Math.min(stillNeeded, availIra);
        }
      }
    }

    // Enforce the inherited (BCO) required distribution the same way: if the
    // waterfall drew less than the beneficiary schedule demands, force the
    // difference out of the inherited balance. Surplus beyond netNeed + tax
    // becomes cash in the caller, exactly like an RMD surplus.
    if (inheritedRmd > 0) {
      const availInherited = Math.max(
        0,
        (state.bInherited || 0) - withdrawals.wInherited,
      );
      if (withdrawals.wInherited < inheritedRmd) {
        withdrawals.wInherited += Math.min(
          inheritedRmd - withdrawals.wInherited,
          availInherited,
        );
      }
    }

    const alreadyDrawn = withdrawals.wCash + withdrawals.wTaxable + withdrawals.wInherited + withdrawals.w401k + withdrawals.wIra + withdrawals.wRoth;
    withdrawals.wPlanRoth = Math.min(planRothAccount?.balance || 0,Math.max(0,grossNeed-alreadyDrawn));
    withdrawals.wHsa = age >= 65 ? Math.min(taxableHsaAvailable, Math.max(0,grossNeed-alreadyDrawn-withdrawals.wPlanRoth)) : 0;
    const designatedEarnings = planRothEarnings(withdrawals.wPlanRoth,planRothAccount,age,year);

    // Taxable portion of inherited (BCO) draws: qualified accounts (inherited
    // IRA/401k/403b) are fully taxable ordinary income; non-qualified
    // annuities distribute earnings first (LIFO, IRC §72(e)) — fully taxable
    // until only cost basis (investment in the contract) remains.
    inheritedTaxable =
      inheritedTaxType === "nonqualified"
        ? Math.min(
            withdrawals.wInherited,
            Math.max(0, (state.bInherited || 0) - (state.bInheritedBasis || 0)),
          )
        : withdrawals.wInherited;

    realizedGain = computeRealizedGain(
      withdrawals.wTaxable,
      state.bTaxable,
      state.bTaxableBasis,
    );
    // Gain taxed this year = withdrawal gain + any caller-supplied extra gain
    // (debt-payoff sale). Basis for the extra gain is already handled upstream.
    const taxableRealizedGain = realizedGain + Math.max(0, additionalRealizedGain);
    // Pre-59½ Roth earnings draws are ordinary income (and penalized below).
    const earlyRothEarnings =
      !rothQualified(age, year, taxLayers) ? rothTaxableEarnings(withdrawals.wRoth, taxLayers) : 0;
    if (cashRate !== null) {
      const drawn = withdrawals.wCash + withdrawals.wTaxable + withdrawals.w401k + withdrawals.wIra + withdrawals.wRoth + withdrawals.wInherited + withdrawals.wHsa + withdrawals.wPlanRoth;
      const surplus = surplusEarnsCashInterest ? Math.max(0, drawn - netNeed - tax) : 0;
      interestIncome = Math.max(0, (state.bCash - withdrawals.wCash + surplus) * cashRate);
    }
    brokerageIncome = Math.max(0,state.bTaxable-withdrawals.wTaxable)*Math.max(0,taxableOrdinaryYield);
    const regular = withdrawals.wIra+(state.iraConversion || 0);
    const distributed = regular + seppIncome;
    recovered = iraRecovery(state.bTradIra+(state.iraConversion||0),state.iraBasis||0,regular,
      state.iraRate,state.iraDeposit,seppIncome,state.seppEnd);
    if(state.iraConversion && age < 59.5)
      taxLayers=provisionalRothLayers(rothLayers,conversion,year,recovered*state.iraConversion/distributed);
    const incomeBeforeSs =
      ptIncome +
      pensionGross + seppIncome +
      interestIncome + brokerageIncome + (bequests?.ordinary || 0) +
      earlyRothEarnings + designatedEarnings + withdrawals.wHsa +
      withdrawals.w401k +
      withdrawals.wIra - recovered +
      inheritedTaxable +
      conversion +
      taxableRealizedGain; // LTCG counts in provisional income
    taxableSs = taxableSocialSecurity(ssGross, incomeBeforeSs, filingStatus);
    ordIncome =
      ptIncome +
      taxableSs +
      pensionGross + seppIncome +
      interestIncome + brokerageIncome + (bequests?.ordinary || 0) +
      earlyRothEarnings + designatedEarnings + withdrawals.wHsa +
      withdrawals.w401k +
      withdrawals.wIra - recovered +
      inheritedTaxable +
      conversion;
    const nyExemptAmount = pensionNyExempt ? pensionGross : 0;
    const privateRetirementIncome = seppIncome +
      withdrawals.w401k +
      withdrawals.wIra - recovered +
      conversion +
      (pensionNyExempt ? 0 : pensionGross);
    // NY pension/annuity exclusion applies from age 59½ (annual model: 60).
    // Inherited (BCO) income also qualifies through the DECEDENT's
    // eligibility: a beneficiary may claim the exclusion for inherited
    // pension/annuity income once the decedent was (or would have been) 59½,
    // regardless of the beneficiary's own age. Combined cap stays $20K.
    const nyEligibleRetirementIncome =
      (age >= 59.5 ? privateRetirementIncome : 0) +
      (bequests?.nyEligible?.primary || 0) + (bequests?.nyEligible?.spouse || 0) +
      (inheritedNyEligible && inheritedNyExcludable ? inheritedTaxable : 0);
    const nyPensionAnnuityExclusion = Math.min(
      20000,
      nyEligibleRetirementIncome,
    );
    // IRC §72(t): 10% additional tax on early distributions before age 59½.
    // - 401k: exempt when the Rule of 55 applies (separation at 55+), and only
    //   from age 55 onward.
    // - Traditional IRA: always penalized before 59½ (Rule of 55 never applies).
    // - Roth: §408A(d)(4) ordering layers — contribution basis and 5-year
    //   seasoned conversions are penalty-free; only unseasoned conversion
    //   principal and earnings are penalized (rothEarlyPenaltyBase). Callers
    //   that pass no layer data fall back to penalizing early Roth draws in
    //   full, as a conservative approximation.
    // RMDs cannot coexist with age < 59½, so forced RMD draws are never hit.
    // Inherited (BCO) draws are deliberately absent from every penalized sum:
    // distributions to a beneficiary are exempt from the 10% additional tax
    // at any age (death exception — IRC §72(t)(2)(A)(ii) for qualified plans
    // and §72(q)(2)(A) for non-qualified annuities). This exception is lost
    // if a surviving spouse instead elects spousal continuation (treating the
    // account as their own), which this model does not do.
    if (age < 59.5) {
      const penalized401k =
        penaltyFree401k && age >= 55 ? 0 : withdrawals.w401k + designatedEarnings;
      const penalizedRoth = taxLayers
        ? rothEarlyPenaltyBase(withdrawals.wRoth, taxLayers, year)
        : withdrawals.wRoth;
      const penalizedTaxDeferred = Math.max(
        0,
        penalized401k + withdrawals.wIra*(1-recovered/(distributed || 1)) - Math.max(0, seppExempt),
      );
      earlyPenalty = 0.1 * (penalizedTaxDeferred + penalizedRoth);
    } else {
      earlyPenalty = 0;
    }
    const newTax =
      totalTax(
        ordIncome,
        taxableRealizedGain,
        year,
        nyExemptAmount,
        inflation,
        taxableSs,
        nyPensionAnnuityExclusion,
        seniors65,
        filingStatus,
        interestIncome + brokerageIncome + (bequests?.investmentIncome || 0) + (inheritedTaxType === 'nonqualified' ? inheritedTaxable : 0),
        stateRate, breakdown,
      ) + recaptureTax + earlyPenalty;
    return { tax: newTax };
  });
  tax = closure.tax;
  return {
    withdrawals,
    tax,
    realizedGain,
    taxableSs,
    ordIncome,
    breakdown,
    earlyPenalty: Math.round(earlyPenalty),
    inheritedTaxable,
    iraRecovered:recovered,
    interestIncome, brokerageIncome,
    converged: closure.converged,
    residual: closure.residual,
  };
}

function computeIrmaaSurcharge(
  magi,
  year,
  inflation = 0.03,
  medicareEnrollees = 2,
  filingStatus = "mfj",
) {
  const table = year >= 2027 ? IRMAA_2027 : year === 2025 ? IRMAA_2025 : IRMAA_2026;
  const tiers = table[filingStatus] || table.mfj;
  const factor = Math.pow(1 + inflation, Math.max(0, year - 2027));
  const coveredPeople = Math.max(0, Math.min(2, medicareEnrollees));
  for (let i = 0; i < tiers.length; i++) {
    const tier = tiers[i];
    const threshold = tier.top === Infinity ? Infinity : tier.top * factor;
    // The boundary into the top tier ($750K MFJ / $500K single) is exclusive:
    // a MAGI at or above it belongs to the highest tier.
    const atExclusiveTopTierBoundary =
      i === tiers.length - 2 && magi >= threshold;
    if (!atExclusiveTopTierBoundary && magi <= threshold) {
      return (tier.monthlyPartB + tier.monthlyPartD) * 12 * coveredPeople * factor;
    }
  }
  return 0;
}

function sanitizeEngineInputs(inputs) {
  if (!inputs) return inputs;
  const out = { ...inputs };
  // inputError validates rates before simulation. Preserve accepted rates,
  // including a total investment loss and inflation strictly above -100%.
  if (typeof out.taxableBasisPct === "number")
    out.taxableBasisPct = Math.min(1, Math.max(0, out.taxableBasisPct));
  if (typeof out.taxableAnnualTaxDrag === "number")
    out.taxableAnnualTaxDrag = Math.max(0, out.taxableAnnualTaxDrag);
  if (typeof out.portfolioVolatility === "number")
    out.portfolioVolatility = Math.max(0, out.portfolioVolatility);
  // Whole-year ages: statutory lookups (RMD tables, catch-up eligibility,
  // FRA months) are defined on integer ages attained in the year.
  for (const key of [
    "currentAge",
    "retirementAge",
    "planThroughAge",
    "ssAge",
    "pensionStartAge",
    "rmdStartAge",
    "partTimeYears",
  ]) {
    if (typeof out[key] === "number" && Number.isFinite(out[key]))
      out[key] = Math.round(out[key]);
  }
  return out;
}

function workingFraction(person, age, alive = 1) {
  if (age < person.retirementAge) return alive;
  if (age > person.retirementAge) return 0;
  return Math.min(alive, (Math.max(1, Math.min(12, person.retirementMonth || 1)) - 1) / 12);
}

function medicareFraction(person, age, year, alive = 1) {
  const start = person.medicareStartYear ?? year + 65 - age;
  if (year < start) return 0;
  if (year > start) return alive;
  return Math.max(0, alive - ((person.medicareStartMonth || 1) - 1) / 12);
}

// If actual monthly earnings are unavailable, spread each job's pay over its own months.
function retirementEarnings(person, year, work, salary, partTime) {
  if (!work || work >= 1 || person.ssMonthlyEarnings?.[year]) return person;
  const months = Math.round(work * 12);
  const earnings = Array.from({ length: 12 }, (_, month) =>
    month < months ? salary / months : partTime / (12 - months));
  return { ...person, ssMonthlyEarnings: { [year]: earnings } };
}

function incrementalTaxes(breakdown, baseline) {
  return {
    federalOrdinary: breakdown.federalOrdinary - (baseline.federalOrdinary || 0),
    federalGains: breakdown.federalGains,
    investmentTax: breakdown.investmentTax,
    stateTax: breakdown.stateTax - (baseline.stateTax || 0),
    recaptureTax: breakdown.recaptureTax,
  };
}

function applyInvestmentFee(rawReturn, fee) {
  if (!fee) return rawReturn;
  return (1 + rawReturn) * (1 - Math.min(1, Math.max(0, fee))) - 1;
}

function simulate(inputs, options = {}) {
  const problem = inputError(inputs);
  if (problem) return emptyProjection(problem);
  inputs = migrateCashInheritance(sanitizeEngineInputs(inputs));
  const {
    yearlyReturns = null,
    useFlexibleSpending = false,
  } = options;
  const {
    currentAge,
    retirementAge,
    planThroughAge,
    balanceCash,
    balanceTaxable,
    balance401k,
    balanceTradIra,
    balanceRoth,
    balanceHsa,
    creditCardDebt = 0,
    preReturn,
    postReturn,
    cashReturn: defaultCashReturn,
    inflation,
    contrib401k,
    contribMatch,
    contribHsa,
    baseExpenses,
    salaryIncome = 0,
    ssIncome,
    ssAge,
    pensionIncome = 0,
    pensionStartAge = 60,
    pensionCola = 0.02,
    pensionNyExempt = true,
    rmdStartAge,
    taxableBasisPct = 0.7,
    taxableAnnualTaxDrag = 0.005,
    useAcaSubsidyEstimate = false,
    householdSize = 2,
    conversionBridge,
    conversionMid,
    conversionFinal,
    cashStrategy = "cashFirst",
    cashReserveFloor = 0,
    allowReserveAsLastResort = false,
    rothBasis: _rothBasis = 0,
    useSepp: _useSepp = false,
    seppRate: _seppRate = 0.05,
    // Inherited (BCO) account — an inherited IRA/403(b)/annuity kept in
    // beneficiary form under a Beneficiary Continuation Option.
    balanceInherited = 0,
    inheritedTaxType = "qualified",
    inheritedBasis = 0,
    inheritedPayoutRule = "lifeExpectancy",
    inheritedRelationship = "spouse",
    inheritedDeathYear = PROJECTION_START_YEAR,
    inheritedDeceasedBirthYear = 1965,
    // Layer-B contract overlay (see resolveInheritedFinalDistributionYear).
    // Defaults reproduce pure federal behavior for legacy inputs.
    inheritedPlanType = "",
    inheritedWithdrawalChargePolicy = "unknown",
    inheritedPartialWithdrawalMinimum = 0,
    inheritedContractFinalDistributionMode = "none",
    inheritedContractFinalDistributionAge = 72,
    inheritedContractFinalDistributionYear = 0,
    inheritedOwnerRmdStatus = "auto",
  } = inputs;

  // Guard against invalid inputs during manual typing. A retirement age at or
  // below the current age is VALID — it means the user is retiring this year
  // or is already retired, and year 1 of the projection is a retirement year.
  if (
    !retirementAge ||
    !currentAge ||
    !planThroughAge ||
    planThroughAge < Math.max(currentAge, retirementAge)
  ) {
    // Return empty result if inputs are clearly invalid
    return {
      yearlyData: [],
      summary: {
        portfolioAtRetirement: 0,
        portfolioAtEnd: 0,
        year1WithdrawalRate: null,
        year1Spending: 0,
        totalTaxesPaid: 0,
        totalConverted: 0,
        totalUnmetCashFlow: 0,
        depleted: false,
        rmdStartAge: 0,
        currentTotal: 0,
      },
    };
  }

  const currentYear = inputs.projectionStartYear ?? PROJECTION_START_YEAR;
  const retirementYear = currentYear + (retirementAge - currentAge);
  const endYear = currentYear + (planThroughAge - currentAge);
  // Filing status drives federal/NY brackets and deductions, SS taxation
  // thresholds, NIIT, senior deductions, and IRMAA tiers. Defaults to MFJ
  // for backward compatibility with direct engine calls.
  const filingStatus = inputs.filingStatus === "single" ? "single" : "mfj";
  const effectiveRmdStartAge =
    rmdStartAge ?? defaultRmdStartAge(currentAge, currentYear);
  // Benefits start within the legal 62–70 window (clamped both ways).
  const ssClaimAge = effectiveSsClaimAge(ssAge);
  // FRA derived from birth year (66 for 1943-54 cohorts rising to 67 for
  // 1960+) — the old hardcoded 67 shortchanged older claimants' delayed
  // credits and overstated their early-claim reductions.
  const ssFra = fullRetirementAgeForBirthYear(currentYear - currentAge);
  // Pension timing: the input is today's dollars AT BENEFIT START, so a
  // not-yet-started pension inflates at GENERAL inflation until
  // commencement and the pension COLA applies only once payments begin.
  // (The old code grew it at the COLA from today: a $30K pension starting
  // in 10 years at 2% COLA / 3% inflation priced at $36,570 instead of
  // $40,317.) A pension already in pay COLAs from today, unchanged.
  const pensionStartYear =
    currentYear + Math.max(0, pensionStartAge - currentAge);
  // Rule of 55: separating from service in/after the year you turn 55 makes
  // withdrawals from THAT employer's 401k penalty-free (never IRAs). Retiring
  // before 55 forfeits it permanently for this model.
  const penaltyFree401k = inputs.currentEmployerPlan !== false && retirementAge >= 55;
  const taxableReturn = ret => Math.max(-1, ret-taxableAnnualTaxDrag);

  let bCash = balanceCash;
  let bTaxable = balanceTaxable;
  // Cost basis tracks what was paid in (vs. current market value).
  // Only the gain portion (value - basis) is taxable on sale.
  let bTaxableBasis = balanceTaxable * taxableBasisPct;
  let b401k = balance401k;
  let bTradIra = balanceTradIra;
  let iraBasis = inputs.tradIraBasis || 0;
  let bRoth = balanceRoth;
  const planRoth = {balance: inputs.balanceRoth401k || 0, basis: inputs.roth401kBasis || 0, firstYear: inputs.roth401kFirstYear};
  let bHsa = balanceHsa;
  const applyInheritances = inheritanceSchedule(inputs,currentYear,inheritedRmdRequirement);
  let bInherited = Math.max(0, balanceInherited);
  // Plan-type classification (backward compatible): legacy inputs carry only
  // inheritedTaxType — "qualified" maps to a GENERIC qualified inherited
  // retirement plan (never assumed to be an IRA), "nonqualified" to a
  // nonqualified annuity. When inheritedPlanType is present it wins, and the
  // tax character follows from it: 403(b)/TSA, IRA, and other qualified
  // plans are ordinary-income accounts; only "nonqualifiedAnnuity" keeps the
  // earnings-first/basis treatment.
  const effectiveInheritedPlanType =
    inheritedPlanType ||
    (inheritedTaxType === "nonqualified"
      ? "nonqualifiedAnnuity"
      : "qualifiedOther");
  const effectiveInheritedTaxType =
    effectiveInheritedPlanType === "nonqualifiedAnnuity"
      ? "nonqualified"
      : "qualified";
  // Layer A (federal) vs layer B (contract) deadlines. The effective
  // deadline forces the ENTIRE remaining balance out in that year; a
  // contract deadline can only shorten the federal 10-year deadline.
  const inheritedDeadlines = resolveInheritedFinalDistributionYear({
    payoutRule: inheritedPayoutRule,
    deathYear: inheritedDeathYear,
    deceasedBirthYear: inheritedDeceasedBirthYear,
    contractMode: inheritedContractFinalDistributionMode,
    contractAge: inheritedContractFinalDistributionAge,
    contractYear: inheritedContractFinalDistributionYear,
  });
  // Non-qualified annuity cost basis ("investment in the contract"): the
  // portion of the balance that returns tax-free after gains distribute
  // first. Qualified inherited accounts have no after-tax basis here.
  let bInheritedBasis =
    effectiveInheritedTaxType === "nonqualified"
      ? Math.max(0, inheritedBasis)
      : 0;
  const inheritedConfig = {
    spouseUniform:inputs.inheritedSpouseUniform,
    payoutRule: inheritedPayoutRule,
    relationship: inheritedRelationship,
    deathYear: inheritedDeathYear,
    deceasedBirthYear: inheritedDeceasedBirthYear,
    finalDistributionYear: inheritedDeadlines.effectiveDeadline,
    ownerRmdStatus: inheritedOwnerRmdStatus,
  };
  // Contract execution state: a full withdrawal terminates the BCO.
  let inheritedBcoTerminated = false;
  let unpaidDebt = Math.max(0, creditCardDebt);
  const initialCashPayoff = Math.min(bCash, unpaidDebt);
  bCash -= initialCashPayoff;
  unpaidDebt -= initialCashPayoff;
  // A sale to pay off card debt realizes its gain in the first tax year.
  let pendingDebtPayoffGain = 0;
  if (unpaidDebt > 0 && bTaxable > 0) {
    const taxablePayoff = Math.min(bTaxable, unpaidDebt);
    const payoffGain = computeRealizedGain(taxablePayoff, bTaxable, bTaxableBasis);
    bTaxableBasis -= basisSold(taxablePayoff,bTaxable,bTaxableBasis);
    bTaxable -= taxablePayoff;
    unpaidDebt -= taxablePayoff;
    pendingDebtPayoffGain = payoffGain;
  }

  const yearlyData = [];
  let totalTaxesPaid = 0;
  let totalConverted = 0;
  let totalUnmetCashFlow = 0;
  // Projected MAGI by year — real IRMAA is based on MAGI from two years
  // earlier, so retirement years look back where a projected MAGI exists.
  const magiByYear = historicalMagi(inputs);
  const trackDebt = debtTracking();
  // Roth ordering layers: user-entered contribution basis + conversion
  // vintages created below. Basis is capped at the starting balance.
  const rothLayers = initialRothLayers(inputs,currentYear);
  const ssHistory = {withheldMonths: inputs.ssPriorWithheldMonths || 0};
  const seppState = {balance:0,initialized:false,allocation:0};
  let priorYearEndTotal =
    bCash + bTaxable + b401k + bTradIra + bRoth + planRoth.balance + seppState.balance + bHsa + bInherited - unpaidDebt
    + openingInheritance(inputs,currentYear);
  let priorPriorYearEndTotal = 0;

  for (let year = currentYear; year <= endYear; year++) {
    const age = currentAge + (year - currentYear);
    const isAccumulation = age < retirementAge;
    const yearsFromRetirement = Math.max(0, year - retirementYear);
    // Inflation multiplier is anchored to TODAY (currentYear), not the retirement
    // year, so that spending, healthcare, part-time income, and Roth-conversion
    // targets — all entered in today's dollars — inflate on the same clock as
    // Social Security, pensions, and the real-dollar display toggle. Anchoring to
    // the retirement year previously understated these by (1+inflation)^(years to
    // retirement) and overstated plan success for anyone not retiring this year.
    const market = options.marketPath?.[year - currentYear];
    const inflMult = market?.inflationFactor ?? Math.pow(1 + inflation, year - currentYear);
    const ssFactor = (inputs.ssCola == null ? market?.ssIndex ?? Math.max(1,inflMult)
      : (1 + inputs.ssCola) ** (year - currentYear)) *
      (year >= (inputs.ssReductionYear ?? Infinity) ? 1-(inputs.ssReductionRate ?? 0) : 1);
    const cashReturn = market?.cashRate ?? defaultCashReturn;
    let extraGain = pendingDebtPayoffGain;
    pendingDebtPayoffGain = 0;
    const debtInterest = unpaidDebt * Math.max(0, inputs.creditCardApr || 0);
    unpaidDebt += debtInterest;
    const debtDue = Math.min(unpaidDebt, Math.max(0, inputs.debtAnnualPayment || 0) || unpaidDebt);
    const upfrontPayment = year === currentYear ? (inputs.creditCardDebt || 0) - unpaidDebt + debtInterest : 0;
    seppState.available = bTradIra + (isAccumulation ? 0 : b401k);
    const priorAllocation = seppState.allocation;
    const seppFlow = seppSchedule(inputs,year,seppState,seppAmortizedPayment);
    if (seppState.allocation>priorAllocation) {
      const allocated = seppState.allocation-priorAllocation;
      const fromIra=Math.min(bTradIra,allocated);bTradIra-=fromIra;b401k-=allocated-fromIra;
    }
    bTradIra += seppFlow.release;
    const rawReturn = market?.returnRate ?? (isAccumulation
      ? preReturn
      : annualReturn(yearlyReturns, year - Math.max(currentYear, retirementYear), postReturn, inputs.retirementShockRate));
    const marketReturn = applyInvestmentFee(rawReturn, inputs.investmentFee);
    const rates = accountReturns(inputs, market, marketReturn);
    const schedule = annualSchedule(inputs, year, currentYear, inflMult, 12, options.explainCalendar);
    if (schedule.calendar) Object.assign(schedule.calendar,{debtDue,working:1,retirement:0});
    bCash += schedule.proceeds;
    applyInheritances(schedule, year, age, marketReturn);
    const gifts = schedule.bequests;
    if (gifts) {
      bCash += gifts.cash;
      bTaxable += gifts.taxable;
      bTaxableBasis += gifts.taxable;
      extraGain += gifts.gain;
    }
    if (schedule.additional) bCash += schedule.additional.inflows;

    if (isAccumulation) {
      const limits = getContributionLimits(age, year, inflation, householdSize);
      const scale = contributionScale(inputs,inflMult);
      const { applied401k: requested401k, appliedMatch, appliedHsa, regularRoom } = fundPersonContributions({
        retired: false, salaryFunded: true, salaryNominal: salaryIncome * inflMult,
        contrib401k:contrib401k*scale, contribMatch:contribMatch*scale, contribHsa:contribHsa*scale, limits, hsaPayroll: inputs.hsaPayroll,
        hsaLimitRemaining: getContributionLimits(age, year, inflation, inputs.hsaCoverage === "family" ? 2 : 1).hsa * hsaEligibleFraction(inputs, age, year),
        year, inflation,
      });
      const contributionSplit = catchupSplit({...inputs,priorEmployerWages:year===currentYear ? inputs.priorEmployerWages : salaryIncome*Math.pow(1+inflation,year-currentYear-1)},age,year,requested401k,inflation,regularRoom);
      const applied401k = contributionSplit.pretax;
      const appliedRoth401k = contributionSplit.roth;
      const savings = extraSaving(inputs,age,year,1,scale,salaryIncome*inflMult,
        {applied401k:requested401k,appliedHsa,fica:employeeFica(salaryIncome*inflMult,year,inflation)},inflation);
      const additionalSavings = savings.total;
      // Taxable cash flows exist BEFORE retirement too, and run through the
      // same tax engine as retirement years:
      //  - Traditional IRA RMDs are required even while still working (the
      //    still-working exception covers only the current employer's 401k,
      //    which is therefore hidden from the solver's balance view).
      //  - Inherited (BCO) required distributions never get a still-working
      //    exception.
      //  - Social Security claimed before retirement and a pension that has
      //    already commenced are real, taxable income.
      //  - Cash/HYSA interest is ordinary income.
      // Salaries enter ordinary income first. Separate salary tax from
      // incremental tax to show how much of take-home pay reaches the budget.
      const accumPlanRmd = employerPlanRmd({...inputs,rmdStartAge:effectiveRmdStartAge},age,year,b401k,rmdDivisor);
      const accumIraRmd =
        age >= effectiveRmdStartAge && bTradIra > 0
          ? bTradIra / (rmdDivisor(age) || Infinity)
          : 0;
      const accumInheritedRmd =
        bInherited > 0
          ? Math.min(
              bInherited,
              inheritedRmdRequirement({
                year,
                age,
                balance: bInherited,
                ...inheritedConfig,
              }),
            )
          : 0;
      const accumInheritedNyExcludable =
        bInherited > 0 && year - inheritedDeceasedBirthYear >= 60;
      let ssGrossAccum =
        age >= ssClaimAge
          ? Math.round(
              adjustedSocialSecurityBenefit(ssIncome, benefitClaimAge(inputs), ssFra) *
                ssFactor,
            )
          : 0;
      ssGrossAccum = socialSecurityPaid(inputs,age,year,ssFra,ssGrossAccum,salaryIncome*inflMult,inflation,ssHistory).paid;
      const pensionGrossAccum =
        age >= pensionStartAge && pensionIncome > 0
          ? Math.round(
              pensionIncome *
                Math.pow(1 + inflation, pensionStartYear - currentYear) *
                Math.pow(1 + pensionCola, Math.max(0, year - pensionStartYear)),
            )
          : 0;
      const accumSeniors65 =
        age >= 65
          ? filingStatus === "single"
            ? 1
            : Math.max(1, Math.min(2, householdSize))
          : 0;
      // Gross wages less pretax deferrals. Payroll taxes are paid from cash.
      const salaryTaxableAccum = Math.max(
        0,
        Math.round(Math.max(0, salaryIncome || 0) * inflMult) -
          applied401k -
          appliedHsa,
      );
      const salaryBreakdown = {};
      const baselineSalaryTax =
        salaryTaxableAccum > 0
          ? totalTax(
              salaryTaxableAccum,
              0,
              year,
              0,
              inflation,
              0,
              0,
              accumSeniors65,
              filingStatus, 0, schedule.stateRate, salaryBreakdown,
            )
          : 0;
      const grossSalary = Math.round(salaryIncome * inflMult);
      const payrollBase = grossSalary - (inputs.hsaPayroll ? appliedHsa : 0);
      const ficaTax = employeeFica(payrollBase, year, inflation) +
        .009 * Math.max(0, payrollBase - (filingStatus === "single" ? 200000 : 250000));
      const ledger = workingLedger(inputs, salaryTaxableAccum - appliedRoth401k - ficaTax,
        baselineSalaryTax, additionalSavings, debtDue + schedule.costs, 0, inflMult, 1, 1, true);
      const workingSpend = ledger.workingCosts + debtDue + schedule.costs;
      const wageCash = ledger.wagesAvailable - baselineSalaryTax;
      const solve = solveGrossedUpWithdrawals({
        stateRate: schedule.stateRate,
        bequests: schedule.bequests, additionalRealizedGain: extraGain,
        netNeed: workingSpend - (ssGrossAccum + pensionGrossAccum + seppFlow.payment + ledger.wagesAvailable),
        state: {
          bCash,
          bTaxable: Math.max(0, bTaxable),
          bTaxableBasis,
          // Still-working: the current employer's 401k is RMD-exempt and
          // not withdrawable, so the solver never sees it.
          b401k: inputs.currentEmployerPlan===false ? b401k : accumPlanRmd,
          bTradIra,
          iraBasis,iraRate:rates.ira,iraDeposit:savings.ira,seppEnd:seppState.balance*(1+marketReturn),
          bRoth,
          bInherited: Math.max(0, bInherited),
          bInheritedBasis,
        },
        preSs:ssGrossAccum<=0,
        conversion: 0,
        // Taxable wages ride the part-time channel: pure ordinary income
        // (federal + NY, provisional income, MAGI), no penalties.
        ptIncome: salaryTaxableAccum,
        seppIncome: seppFlow.payment, recaptureTax: seppFlow.recapture,
        ssGross: ssGrossAccum,
        pensionGross: pensionGrossAccum,
        pensionNyExempt,
        year,
        age,
        inflation: market?.indexRate ?? inflation,
        minimumRmd: accumIraRmd,
        accountRmds: { k401: accumPlanRmd, ira: accumIraRmd },
        penaltyFree401k: false,
        cashPolicy: {
          strategy: cashStrategy,
          reserveNominal:
            cashStrategy === "cashFirst"
              ? 0
              : Math.round(Math.max(0, cashReserveFloor) * inflMult),
          allowReserve: allowReserveAsLastResort,
        },
        interestIncome: Math.max(0, bCash * cashReturn),
        cashRate: cashReturn, taxableOrdinaryYield: inputs.taxableOrdinaryYield || 0, surplusEarnsCashInterest: false,
        inheritedNyEligible: inputs.inheritedNyEligible ?? effectiveInheritedTaxType !== "nonqualified",
        seniors65: accumSeniors65,
        filingStatus,
        rothLayers,
        inheritedRmd: accumInheritedRmd,
        inheritedTaxType: effectiveInheritedTaxType,
        inheritedNyExcludable: accumInheritedNyExcludable,
      });
      const { wCash, wTaxable, wInherited = 0, w401k, wIra, wRoth } =
        solve.withdrawals;
      const tax = solve.tax;
      // Execute withdrawals exactly like a retirement year.
      const basisReduction = basisSold(wTaxable,bTaxable,bTaxableBasis);
      const inheritedStartBalance = bInherited;
      bCash = Math.max(0, bCash - wCash);
      bTaxable = Math.max(0, bTaxable - wTaxable);
      bTaxableBasis = Math.max(0, bTaxableBasis - basisReduction);
      b401k = Math.max(0,b401k-w401k);
      bTradIra = Math.max(0, bTradIra - wIra);
      consumeRothLayers(wRoth, rothLayers);
      bRoth = Math.max(0, bRoth - wRoth);
      bInherited = Math.max(0, bInherited - wInherited);
      bInheritedBasis = Math.max(
        0,
        bInheritedBasis -
          Math.max(0, wInherited - (solve.inheritedTaxable || 0)),
      );
      // Contract (layer-B) execution overlay: the projection NEVER deducts a
      // withdrawal charge — "bcoNoCharge" because the endorsement waives it,
      // other policies because no schedule is modeled (the UI warns that
      // zero is not proof the real contract charges nothing). The partial-
      // withdrawal minimum is an execution constraint only: it flags, it
      // never alters the federal RMD math. A withdrawal that empties the
      // account is a FULL withdrawal (exempt from the minimum) and
      // terminates the BCO.
      const inheritedFinalDistributionRequired =
        inheritedDeadlines.effectiveDeadline != null &&
        year >= inheritedDeadlines.effectiveDeadline &&
        inheritedStartBalance > 0.5;
      const inheritedPartialMinimumWarning =
        wInherited > 0 &&
        wInherited < Math.max(0, inheritedPartialWithdrawalMinimum || 0) &&
        wInherited < inheritedStartBalance - 0.5;
      if (inheritedStartBalance > 0.5 && bInherited <= 0.5) {
        inheritedBcoTerminated = true;
      }
      // The projection's tax for the year is the INCREMENT over the
      // salary-only baseline (equal to the full tax when no salary is
      // entered). Reinvest the forced flows net of that increment.
      const incrementalTax = Math.max(0, Math.round(tax - baselineSalaryTax));
      const grossWithdrawal = wCash + wTaxable + wInherited + w401k + wIra + wRoth;
      const accumSurplus = Math.max(
        0,
        grossWithdrawal + ssGrossAccum + pensionGrossAccum + seppFlow.payment + wageCash - incrementalTax - workingSpend,
      );
      const accumUnmet = Math.max(
        0,
        incrementalTax + workingSpend - wageCash - ssGrossAccum - pensionGrossAccum - seppFlow.payment - grossWithdrawal,
      );
      const debtPayment = Math.max(0, debtDue - accumUnmet);
      unpaidDebt -= debtPayment;
      const debt = trackDebt(debtDue, accumUnmet, unpaidDebt);
      totalUnmetCashFlow += debt.newGap < 0.51 ? 0 : debt.newGap;
      bTaxable += accumSurplus;
      bTaxableBasis += accumSurplus + (solve.brokerageIncome || 0);
      // Cash flow already deducts the salary baseline. Lifetime tax includes it once.
      totalTaxesPaid += tax;
      // IRMAA's 2-year lookback: with a salary entered, this year's MAGI
      // (wages + forced flows) is complete enough to record. Without one,
      // keep the lookback's same-year fallback — recording a salary-less
      // MAGI would understate surcharges even worse.
      if (salaryIncome > 0 || inputs.salaryConfirmed)
        magiByYear[year] = solve.ordIncome + solve.realizedGain + extraGain;

      b401k = b401k * (1 + rates.employer) + applied401k + appliedMatch;
      if (accumUnmet < 0.51) b401k += schedule.additional?.primaryRepayment || 0;
      bTaxable = bTaxable * (1 + taxableReturn(rates.taxable));
      bTradIra = bTradIra * (1 + rates.ira);
      bRoth = bRoth * (1 + rates.roth);
      bTaxable += savings.taxable;
      bTaxableBasis += savings.taxable;
      const accounts = {bTradIra,bRoth,iraBasis};
      creditExtraSaving(savings,accounts,rothLayers,year,solve.iraRecovered);
      ({bTradIra,bRoth,iraBasis}=accounts);
      planRoth.balance = planRoth.balance * (1 + rates.roth) + appliedRoth401k;
      planRoth.basis += appliedRoth401k;
      if (appliedRoth401k > 0 && planRoth.firstYear == null) planRoth.firstYear = year;
      bHsa = bHsa * (1 + rates.hsa) + appliedHsa;
      seppState.balance *= 1+marketReturn;
      bInherited = bInherited * (1 + marketReturn);
      bCash = bCash * (1 + cashReturn);
      if (gifts) {
        bCash += gifts.closingCash;
        bTaxable += gifts.closingTaxable;
        bTaxableBasis += gifts.closingTaxable;
      }
      const total =
        bCash + bTaxable + b401k + bTradIra + bRoth + planRoth.balance + seppState.balance + bHsa + bInherited - unpaidDebt
        + (gifts?.stocks || 0) + (gifts?.retirement || 0);
      priorPriorYearEndTotal = priorYearEndTotal;
      priorYearEndTotal = total;

      yearlyData.push({
        year,
        age,
        phase: "accumulation",
        inheritanceReceived: schedule.inheritance,
        spending: workingSpend,
        schedule, ...ledger, grossSalary, ficaTax, wages:wageCash,
        partTime: 0,
        ss: ssGrossAccum,
        pension: pensionGrossAccum,
        netNeed: workingSpend - wageCash - ssGrossAccum - pensionGrossAccum,
        grossWithdrawal: Math.round(grossWithdrawal + seppFlow.payment),
        fromCash: Math.round(wCash),
        fromTaxable: Math.round(wTaxable),
        from401k: Math.round(w401k),
        fromIra: Math.round(wIra + seppFlow.payment),
        fromRoth: Math.round(wRoth),
        fromInherited: Math.round(wInherited),
        conversion: 0,
        // Incremental over the salary-only baseline; full-year MAGI (incl.
        // taxable wages) is in `magi`.
        tax: incrementalTax, fullYearTax: tax,
        ...incrementalTaxes(solve.breakdown, salaryBreakdown),
        strategy: "Accumulating",
        calculationValid: solve.converged,
        calculationNotice: solve.converged ? null : "We could not work out the exact tax for this year.",
        cash: Math.round(bCash),
        taxable: Math.round(bTaxable + (gifts?.stocks || 0)),
        k401: Math.round(b401k),
        tradIra: Math.round(bTradIra + seppState.balance),
      seppBalance: Math.round(seppState.balance),
      seppIncome: Math.round(seppFlow.payment),
        roth: Math.round(bRoth + planRoth.balance),
      roth401k: Math.round(planRoth.balance),
        hsa: Math.round(bHsa),
        inherited: Math.round(bInherited + (gifts?.retirement || 0)),
        total: Math.round(total),
        rmdAmount: Math.round(accumIraRmd + accumPlanRmd),
        inheritedRmdAmount: Math.round(accumInheritedRmd + (gifts?.required || 0)),
        inheritedWithdrawalCharge: 0,
        inheritedWithdrawalChargePolicy,
        inheritedPartialMinimumWarning,
        inheritedBcoTerminated,
        inheritedFinalDistributionRequired,
        inheritedFinalDistributionYear: inheritedDeadlines.effectiveDeadline,
        realizedGain: Math.round(solve.realizedGain + extraGain),
        taxableSs: Math.round(solve.taxableSs),
        magi: Math.round(solve.ordIncome + solve.realizedGain + extraGain),
        taxableBasisEnd: Math.round(bTaxableBasis + (gifts?.stockBasis || 0)),
        additionalSavings, additionalSavingsRequested:savings.requested,
        realizedLoss:Math.max(0,basisReduction-wTaxable), iraBasis,
        inheritedBasisEnd:Math.min(bInheritedBasis,bInherited) + (gifts?.annuityBasis || 0),
        inheritedContracts:inheritedPositions(gifts,bInherited,bInheritedBasis),
        irmaaSurcharge: 0,
        irmaaTriggered: false,
        acaSubsidy: 0,
        hsaWithdrawal: 0,
        earlyPenalty: solve.earlyPenalty,
        cashFloor: 0,
        reserveUsed: Math.round(solve.withdrawals.reserveUsed || 0),
        debtPayment: Math.round(upfrontPayment + debtPayment),
        debtInterest: Math.round(debtInterest),
        debtBalance: Math.round(unpaidDebt),
        unpaidInstallment: Math.round(debt.unpaidInstallment),
        unmetCashFlow: Math.round(debt.newGap),
        // After-tax forced-flow remainder reinvested into Taxable (not Cash).
        surplusToTaxable: Math.round(accumSurplus),
        contribution401kApplied: Math.round(applied401k + appliedRoth401k),
        contributionRoth401kApplied: Math.round(appliedRoth401k),
        taxableWages: Math.round(salaryTaxableAccum),
        contributionMatchApplied: Math.round(appliedMatch),
        contributionHsaApplied: Math.round(appliedHsa),
      });
      continue;
    }

    // Retirement year
    const medical = medicalSchedule(inputs, age, year, schedule.healthFactor);
    schedule.medical = [medical];
    const healthcareNominal = medical.total;
    const work = workingFraction(inputs, age);
    const budget = budgetAtAge(inputs,age);
    const lifestyleSpending = Math.round((budget?.amount ?? baseExpenses) * inflMult * (1-work));
    if (schedule.calendar) Object.assign(schedule.calendar,{working:work,retirement:lifestyleSpending});
    const workingCosts = Math.round((inputs.workingExpenses || 0) * inflMult * work);
    const spendingBase = Math.round(lifestyleSpending + workingCosts + healthcareNominal + schedule.costs);
    // Flexible spending cuts DISCRETIONARY lifestyle only (10%), never the
    // healthcare block. The old whole-spending cut was absorbed by the HSA
    // offset (the healthcare portion shrank by the entire cut), so the
    // portfolio draw didn't fall in exactly the bad-market years the
    // guardrail exists for — Monte Carlo overstated its benefit.
    let flexCut = 0;
    if (useFlexibleSpending && priorPriorYearEndTotal > 0 && yearsFromRetirement > 0) {
      const yoyChange =
        (priorYearEndTotal - priorPriorYearEndTotal) / priorPriorYearEndTotal;
      if (yoyChange < -(inputs.flexibleTriggerRate ?? .15)) {
        flexCut = Math.round(lifestyleSpending * (inputs.flexibleCutRate ?? .1));
      }
    }
    if (budget && flexCut) flexCut = Math.min(flexCut, Math.max(0,
      lifestyleSpending - Math.round(budget.essential * inflMult * (1-work))));
    const lifestyleAfterFlex = lifestyleSpending + workingCosts - flexCut + debtDue + schedule.costs;
    let spending = spendingBase - flexCut + debtDue;

    const retirementSalary = Math.round(salaryIncome * inflMult * work);
    const limits = getContributionLimits(age, year, inflation, inputs.hsaCoverage === "family" ? 2 : 1);
    const scale = contributionScale(inputs,inflMult);
    const finalFunding = fundPersonContributions({
      retired: !work, salaryNominal: retirementSalary, hsaPayroll: inputs.hsaPayroll,
      contrib401k: contrib401k * work * scale, contribMatch: contribMatch * work * scale, contribHsa: contribHsa * work * scale,
      limits, hsaLimitRemaining: limits.hsa * hsaEligibleFraction(inputs, age, year), year, inflation,
    });
    const priorEmployerWages = year === currentYear ? inputs.priorEmployerWages :
      salaryIncome * Math.pow(1 + inflation, year - currentYear - 1);
    const split = catchupSplit({ priorEmployerWages, rothCatchupAvailable: inputs.rothCatchupAvailable },
      age, year, finalFunding.applied401k, inflation, finalFunding.regularRoom);
    const taxableWages = retirementSalary - finalFunding.appliedHsa - split.pretax;
    const savings = extraSaving(inputs,age,year,work,scale,retirementSalary,finalFunding,inflation);
    const additionalSavings = savings.total;
    const ptIncome = partTimePay(inputs, age, year, inflMult);
    const payrollBase = finalFunding.ficaBase + ptIncome;
    const payrollTax = employeeFica(payrollBase, year, inflation) +
      .009 * Math.max(0, payrollBase - (filingStatus === "single" ? 200000 : 250000));
    const salaryFica = finalFunding.fica +
      .009 * Math.max(0, finalFunding.ficaBase - (filingStatus === "single" ? 200000 : 250000));
    const ptFica = payrollTax - salaryFica;
    const salaryOnlyTax = taxableWages > 0 ? totalTax(taxableWages, 0, year, 0, inflation, 0, 0,
      age >= 65 ? 1 : 0, filingStatus, 0, schedule.stateRate) : 0;
    const ledger = workingLedger(inputs, taxableWages - split.roth - salaryFica, salaryOnlyTax,
      additionalSavings, debtDue + schedule.costs, spending - debtDue - schedule.costs, inflMult, work, work);
    const retirementWages = ledger.wagesAvailable;
    const retiredPartTime = ptIncome - ptFica;
    const ssClaimBenefit = adjustedSocialSecurityBenefit(
      ssIncome,
      benefitClaimAge(inputs),
      ssFra,
    );
    let ssGross =
      age >= ssClaimAge
        ? Math.round(ssClaimBenefit * ssFactor)
        : 0;
    ssGross = socialSecurityPaid(retirementEarnings(inputs, year, work, retirementSalary, ptIncome),
      age, year, ssFra, ssGross, ptIncome + retirementSalary, inflation, ssHistory).paid;
    // Pension: general inflation to commencement, COLA only after (see the
    // pensionStartYear note above).
    const pensionGross =
      age >= pensionStartAge && pensionIncome > 0
          ? Math.round(
              (age === pensionStartAge && age === retirementAge ? 1-work : 1) *
            pensionIncome *
              Math.pow(1 + inflation, pensionStartYear - currentYear) *
              Math.pow(1 + pensionCola, Math.max(0, year - pensionStartYear)),
          )
        : 0;

    // A reviewed schedule in today's dollars can extend beyond the manual windows.
    let conversion = 0;
    let strategy = "";
    if (inputs.rothSchedule?.amounts) {
      const target = inputs.rothSchedule.amounts[age];
      conversion = Number.isFinite(target) ? Math.max(0, Math.min(Math.round(target * inflMult), b401k+bTradIra)) : 0;
      strategy = conversion ? "Scheduled Roth conversion" : "No scheduled conversion";
    } else if (age >= ssClaimAge) {
      conversion = 0;
      strategy = "SS active | Roth preserved";
    } else if (age < 60) {
      conversion = Math.max(
        0,
        Math.min(Math.round(conversionBridge * inflMult), b401k+bTradIra),
      );
      strategy = `Bridge (R55/cash) | Convert $${Math.round(conversionBridge / 1000)}K`;
    } else if (age < 65) {
      conversion = Math.max(
        0,
        Math.min(Math.round(conversionMid * inflMult), b401k+bTradIra),
      );
      strategy = `Flex | Convert $${Math.round(conversionMid / 1000)}K`;
    } else {
      conversion = Math.max(
        0,
        Math.min(Math.round(conversionFinal * inflMult), b401k+bTradIra),
      );
      strategy = `Medicare | Final convert $${Math.round(conversionFinal / 1000)}K`;
    }

    // Calculate RMD requirement (if applicable)
    let rmdAmount = 0;
    if (age >= effectiveRmdStartAge) {
      const divisor = rmdDivisor(age);
      if (divisor) {
        rmdAmount = Math.max(0, (b401k + bTradIra) / divisor);
      }
    }
    const qcd = charitableGift(inputs, age, bTradIra-iraBasis, inputs.annualQcd,year,inflation);
    const iraDue = Math.max(0, (age >= effectiveRmdStartAge ? bTradIra / rmdDivisor(age) : 0) - qcd);
    bTradIra -= qcd;
    const planDue = age>=effectiveRmdStartAge ? b401k/rmdDivisor(age) : 0;
    const planConversion = Math.min(conversion,Math.max(0,b401k-planDue));
    const iraConversion = Math.min(conversion-planConversion,Math.max(0,bTradIra-iraDue));
    conversion = planConversion+iraConversion;

    // Inherited (BCO) required distribution for this year. Forced in the
    // solver like an RMD; any excess beyond spending + tax sweeps to cash.
    const inheritedRmd =
      bInherited > 0
        ? Math.min(
            bInherited,
            inheritedRmdRequirement({
              year,
              age,
              balance: bInherited,
              ...inheritedConfig,
            }),
          )
        : 0;
    // NY beneficiary rule: inherited pension/annuity income can use the $20K
    // exclusion through the DECEDENT's age eligibility (59½+, actual or
    // would-have-been), regardless of the beneficiary's own age.
    const inheritedNyExcludable =
      bInherited > 0 && year - inheritedDeceasedBirthYear >= 60;

    // Available balance for conversion (can't convert more than remains after expected draw)
    // Reserve conversion amount from 401k pool for the waterfall
    const state = {
      bCash,
      bTaxable: Math.max(0, bTaxable),
      bTaxableBasis,
      b401k: Math.max(0, b401k-planConversion),
      bTradIra:Math.max(0,bTradIra-iraConversion),
      iraConversion,iraBasis,iraRate:rates.ira,iraDeposit:savings.ira,seppEnd:seppState.balance*(1+marketReturn),
      bRoth,
      bInherited: Math.max(0, bInherited),
      bInheritedBasis,
    };

    const preSs = ssGross<=0;
    // Reserve floor is entered in today's dollars and inflates on the same
    // clock as spending, so it keeps its purchasing power across the plan.
    const cashPolicy = {
      strategy: cashStrategy,
      reserveNominal:
        cashStrategy === "cashFirst"
          ? 0
          : Math.round(Math.max(0, cashReserveFloor) * inflMult),
      allowReserve: allowReserveAsLastResort,
    };

    // Taxable interest on the Cash/HYSA balance (start-of-year balance).
    // Counted as ordinary income, provisional income, and MAGI.
    const cashInterestIncome = Math.max(0, bCash * cashReturn);
    // People 65+ for the senior standard deductions. A single filer counts
    // only themselves; MFJ mirrors the IRMAA enrollee assumption (household
    // members share the modeled age).
    const seniors65 =
      age >= 65
        ? filingStatus === "single"
          ? 1
          : Math.max(1, Math.min(2, householdSize))
        : 0;
    const medicareEnrollees = medicareFraction(inputs, age, year) *
      (filingStatus === "single" ? 1 : Math.min(2, householdSize));

    const coverage = useAcaSubsidyEstimate && medical.pre > 0 ? acaCoverage(inputs, medical) : null;
    const priced = solveCoverage({
      ceiling: coverage?.acaEligible ? medical.pre : 0,
      evaluate: (credit, extra) => {
        const effectiveSpending = Math.max(0, Math.round(spending + extra - credit));
        const hsaOffset = Math.min(bHsa, qualifiedHsaExpenses(eligibleExpenses(inputs, medical), age, inflMult,
          Math.max(0, effectiveSpending - lifestyleAfterFlex)));
        const netNeed = effectiveSpending - hsaOffset - retirementWages - ptIncome - ssGross - pensionGross - seppFlow.payment + ptFica;
        const solve = solveGrossedUpWithdrawals({
          netNeed,
          taxableHsaAvailable: Math.max(0, bHsa - hsaOffset),
          planRothAccount: planRoth,
          state,
          preSs,
          conversion,
          ptIncome: ptIncome + taxableWages,
          ssGross,
          pensionGross,
          pensionNyExempt,
          year,
          age,
          inflation: market?.indexRate ?? inflation,
          minimumRmd: Math.max(0, rmdAmount - qcd),
          accountRmds: { k401: age >= effectiveRmdStartAge ? b401k / rmdDivisor(age) : 0, ira: iraDue },
          penaltyFree401k,
          cashPolicy,
          interestIncome: cashInterestIncome,
          cashRate: cashReturn, taxableOrdinaryYield: inputs.taxableOrdinaryYield || 0,
          surplusEarnsCashInterest: !inputs.reinvestSurplus,
          inheritedNyEligible: inputs.inheritedNyEligible ?? effectiveInheritedTaxType !== "nonqualified",
          seniors65,
          filingStatus,
          rothLayers,
          seppExempt: 0,
          seppIncome: seppFlow.payment,
          recaptureTax: seppFlow.recapture,
          stateRate: schedule.stateRate,
          bequests: schedule.bequests, additionalRealizedGain: extraGain,
          inheritedRmd,
          inheritedTaxType: effectiveInheritedTaxType,
          inheritedNyExcludable,
        });
        const magi = solve.ordIncome + solve.realizedGain + extraGain;
        return {solve, finalSpending:effectiveSpending, hsaWithdrawal:hsaOffset, magi,
          acaIncome:magi + Math.max(0, ssGross - solve.taxableSs)};
      },
      surcharge: ({magi}) => medicareEnrollees ? computeIrmaaSurcharge(
        inputs.irmaaApprovedMagi?.[year] ?? magiByYear[year-2] ?? magi,
        year, inflation, medicareEnrollees, irmaaStatus(inputs,year,Infinity,filingStatus)) : 0,
      credit: ({acaIncome}) => coverage ? Math.max(0, medical.pre - estimateAcaHealthcareCost(
        medical.pre, acaIncome, householdSize, year, inflation, coverage)) : 0,
    });
    const { solve, finalSpending, hsaWithdrawal, irmaaSurcharge, acaSubsidy, acaConverged, irmaaConverged } = priced;
    const irmaaTriggered = irmaaSurcharge > 0;

    // Update displayed spending to include IRMAA (shows true economic cost)
    spending = finalSpending;

    let { wCash, wTaxable, wInherited = 0, w401k, wIra, wRoth } =
      solve.withdrawals;
    const tax = solve.tax;
    const realizedGain = solve.realizedGain;
    const taxableSs = solve.taxableSs;
    const inheritedTaxable = solve.inheritedTaxable || 0;

    const wHsa = solve.withdrawals.wHsa || 0;
    const wPlanRoth = solve.withdrawals.wPlanRoth || 0;
    const netNeedFinal = finalSpending - hsaWithdrawal - retirementWages - ptIncome - ssGross - pensionGross - seppFlow.payment + ptFica;

    const fundingTrace = options.explainFunding ? {
      strategy: cashPolicy.strategy, preSs, couple: false,
      order: fundingOrder(cashPolicy.strategy, preSs),
      reserve: cashPolicy.reserveNominal, reserveAllowed: cashPolicy.allowReserve,
      cashBefore: bCash, configuredReserve: Math.max(0, cashReserveFloor) * inflMult,
      spending: finalSpending, healthcare: Math.max(0, finalSpending - lifestyleAfterFlex), tax,
      income: [['Salary after contributions and payroll tax',retirementWages],['Part-time pay after payroll tax',retiredPartTime],['Social Security',ssGross],['Pension',pensionGross]],
      accounts: [
        fundingAccount('cash','Cash / HYSA',Math.max(0,bCash-cashPolicy.reserveNominal),wCash,0,'reserve'),
        fundingAccount('taxable','Taxable brokerage',state.bTaxable,wTaxable),
        fundingAccount('inherited','Inherited account',state.bInherited,wInherited,inheritedRmd),
        fundingAccount('k401','401k',state.b401k,w401k,age >= effectiveRmdStartAge ? b401k / rmdDivisor(age) : 0),
        fundingAccount('ira','Traditional IRA',state.bTradIra,wIra,iraDue),
        fundingAccount('roth','Roth IRA',state.bRoth+conversion,wRoth),
        fundingAccount('planRoth','Employer Roth',planRoth.balance,wPlanRoth),
        fundingAccount('taxableHsa','HSA for other costs',age >= 65 ? Math.max(0,bHsa-hsaWithdrawal) : 0,wHsa,0,age < 65 ? 'hsa-age' : ''),
        fundingAccount('medicalHsa','HSA for eligible healthcare',hsaWithdrawal,hsaWithdrawal,hsaWithdrawal,'medical'),
        fundingAccount('sepp','Scheduled SEPP withdrawal',seppFlow.payment,seppFlow.payment,seppFlow.payment,'scheduled'),
      ],
    } : null;

    // Apply realized gain to basis tracking BEFORE executing withdrawal
    const basisReduction = basisSold(wTaxable,bTaxable,bTaxableBasis);
    const inheritedStartBalance = bInherited;

    // Execute withdrawals (balances updated)
    bCash = Math.max(0, bCash - wCash);
    bTaxable = Math.max(0, bTaxable - wTaxable);
    bTaxableBasis = Math.max(0, bTaxableBasis - basisReduction);
    b401k = Math.max(0, b401k-w401k-planConversion);
    commitRothConversion(rothLayers,conversion,year,solve.iraRecovered*iraConversion/(wIra+iraConversion+seppFlow.payment||1));
    consumeRothLayers(wRoth, rothLayers);
    bRoth = bRoth + conversion;
    bTradIra = Math.max(0,bTradIra-wIra-iraConversion);
    bRoth = Math.max(0, bRoth - wRoth);
    bHsa = Math.max(0, bHsa - hsaWithdrawal - wHsa);
    // Inherited (BCO): the non-taxable slice of a non-qualified draw is
    // returned cost basis — reduce basis by exactly that amount.
    bInherited = Math.max(0, bInherited - wInherited);
    bInheritedBasis = Math.max(
      0,
      bInheritedBasis - Math.max(0, wInherited - inheritedTaxable),
    );
    // Contract (layer-B) execution overlay — see the accumulation branch:
    // no withdrawal charge is ever deducted; the partial minimum only
    // flags; emptying the account terminates the BCO.
    const inheritedFinalDistributionRequired =
      inheritedDeadlines.effectiveDeadline != null &&
      year >= inheritedDeadlines.effectiveDeadline &&
      inheritedStartBalance > 0.5;
    const inheritedPartialMinimumWarning =
      wInherited > 0 &&
      wInherited < Math.max(0, inheritedPartialWithdrawalMinimum || 0) &&
      wInherited < inheritedStartBalance - 0.5;
    if (inheritedStartBalance > 0.5 && bInherited <= 0.5) {
      inheritedBcoTerminated = true;
    }

    // Anything received or withdrawn beyond spending + tax goes to cash
    // (reinvested in HYSA-equivalent): forced RMD/SEPP/inherited draws above
    // the need, AND after-tax recurring-income surplus (netNeedFinal < 0;
    // netNeedFinal is signed and computed above the residue top-up).
    const surplusFromRmd = Math.max(
      0,
      (wCash + wTaxable + wInherited + w401k + wIra + wRoth + wHsa + wPlanRoth) -
        (netNeedFinal + tax),
    );
    if (surplusFromRmd > 0) {
      if(inputs.reinvestSurplus) {bTaxable += surplusFromRmd; bTaxableBasis += surplusFromRmd;}
      else bCash += surplusFromRmd;
    }
    const unmetCashFlow = Math.max(
      0,
      netNeedFinal + tax - (wCash + wTaxable + wInherited + w401k + wIra + wRoth + wHsa + wPlanRoth),
    );
    const debtPayment = Math.max(0, debtDue - unmetCashFlow);
    unpaidDebt -= debtPayment;
    const debt = trackDebt(debtDue, unmetCashFlow, unpaidDebt);
    totalUnmetCashFlow += debt.newGap < 0.51 ? 0 : debt.newGap;

    // MAGI for display/debug (reflects final withdrawals)
    const finalOrdIncome = solve.ordIncome;
    const magi = finalOrdIncome + realizedGain + extraGain;
    magiByYear[year] = magi;

    // Grow balances
    bCash *= 1 + cashReturn;
    bTaxable *= 1 + taxableReturn(rates.taxable);
    bTaxableBasis += solve.brokerageIncome || 0; // Reinvested taxable distributions add basis.
    b401k = b401k * (1 + rates.employer) + split.pretax + finalFunding.appliedMatch;
    if (unmetCashFlow < 0.51) b401k += schedule.additional?.primaryRepayment || 0;
    bTradIra *= 1 + rates.ira;
    bRoth *= 1 + rates.roth;
    bTaxable += savings.taxable;
    bTaxableBasis += savings.taxable;
    const accounts = {bTradIra,bRoth,iraBasis};
    creditExtraSaving(savings,accounts,rothLayers,year,solve.iraRecovered);
    ({bTradIra,bRoth,iraBasis}=accounts);
    planRoth.basis *= 1 - wPlanRoth/Math.max(1,planRoth.balance);
    planRoth.balance = Math.max(0,planRoth.balance-wPlanRoth)*(1+rates.roth);
    planRoth.balance += split.roth;
    planRoth.basis += split.roth;
    if (split.roth && planRoth.firstYear == null) planRoth.firstYear = year;
    bHsa = bHsa * (1 + rates.hsa) + finalFunding.appliedHsa;
    seppState.balance *= 1+marketReturn;
    bInherited *= 1 + marketReturn;
    if (gifts) {
      bCash += gifts.closingCash;
      bTaxable += gifts.closingTaxable;
      bTaxableBasis += gifts.closingTaxable;
    }

    totalTaxesPaid += tax;
    totalConverted += conversion;

    const total =
      bCash + bTaxable + b401k + bTradIra + bRoth + planRoth.balance + seppState.balance + bHsa + bInherited - unpaidDebt
        + (gifts?.stocks || 0) + (gifts?.retirement || 0);
    const grossWithdrawal = wCash + wTaxable + wInherited + w401k + wIra + wRoth + wHsa + wPlanRoth;
    priorPriorYearEndTotal = priorYearEndTotal;
    priorYearEndTotal = total;

    // Depletion: total portfolio hits zero (consistent with Monte Carlo).
    // Unmet cash flow is evaluated cumulatively after the loop.

    let phase = "bridge";
    if (age >= 60 && age < 65) phase = "mid";
    else if (age >= 65 && age < ssClaimAge) phase = "medicare";
    else if (age >= ssClaimAge) phase = "ss";

    yearlyData.push({
      year,
      age,
      phase,
      schedule, qcd,
      inheritanceReceived: schedule.inheritance,
      ...solve.breakdown,
      spending: finalSpending,
      medicalCost: Math.max(0, finalSpending - lifestyleAfterFlex),
      flexCut,
      retirementWages, retiredPartTime, taxableWages,
      ...ledger, grossSalary:retirementSalary,
      contribution401kApplied: Math.round(split.pretax + split.roth),
      contributionMatchApplied: Math.round(finalFunding.appliedMatch),
      contributionHsaApplied: Math.round(finalFunding.appliedHsa),
      contributionRoth401kApplied: Math.round(split.roth),
      wages: retirementWages,
      partTime: retiredPartTime,
      partTimeGross: ptIncome,
      ficaTax: Math.round(payrollTax),
      ss: ssGross,
      pension: pensionGross,
      netNeed: netNeedFinal,
      grossWithdrawal: Math.round(grossWithdrawal + seppFlow.payment + hsaWithdrawal),
      fromCash: Math.round(wCash),
      fromTaxable: Math.round(wTaxable),
      from401k: Math.round(w401k),
      fromIra: Math.round(wIra + seppFlow.payment),
      fromRoth: Math.round(wRoth + wPlanRoth),
      fromRoth401k: Math.round(wPlanRoth),
      fromInherited: Math.round(wInherited),
      hsaWithdrawal: Math.round(hsaWithdrawal + wHsa),
      taxableHsaWithdrawal: Math.round(wHsa),
      conversion: Math.round(conversion),
      tax,
      strategy,
      cash: Math.round(bCash),
      taxable: Math.round(bTaxable + (gifts?.stocks || 0)),
      k401: Math.round(b401k),
      tradIra: Math.round(bTradIra + seppState.balance),
      seppBalance: Math.round(seppState.balance),
      seppIncome: Math.round(seppFlow.payment),
      roth: Math.round(bRoth + planRoth.balance),
      roth401k: Math.round(planRoth.balance),
      hsa: Math.round(bHsa),
      inherited: Math.round(bInherited + (gifts?.retirement || 0)),
      total: Math.round(total),
      // Debug/validation fields
      rmdAmount: Math.round(rmdAmount),
      inheritedRmdAmount: Math.round(inheritedRmd + (gifts?.required || 0)),
      inheritedTaxable: Math.round(inheritedTaxable),
      inheritedWithdrawalCharge: 0,
      inheritedWithdrawalChargePolicy,
      inheritedPartialMinimumWarning,
      inheritedBcoTerminated,
      inheritedFinalDistributionRequired,
      inheritedFinalDistributionYear: inheritedDeadlines.effectiveDeadline,
      // Forced withdrawals (RMDs / SEPP / inherited payouts) above spending +
      // tax are deposited into Cash — recorded so the UI can explain why the
      // cash balance grows in RMD years instead of silently swelling.
      surplusToCash:inputs.reinvestSurplus ? 0 : Math.round(surplusFromRmd),
      surplusToTaxable:inputs.reinvestSurplus ? Math.round(surplusFromRmd) : 0,
      iraConversion, planConversion, iraRecovered:solve.iraRecovered,
      realizedGain: Math.round(realizedGain + extraGain),
      taxableSs: Math.round(taxableSs),
      magi: Math.round(magi),
      taxableBasisEnd: Math.round(bTaxableBasis + (gifts?.stockBasis || 0)),
      additionalSavings, additionalSavingsRequested:savings.requested,
      realizedLoss:Math.max(0,basisReduction-wTaxable), iraBasis,
      inheritedBasisEnd:Math.min(bInheritedBasis,bInherited) + (gifts?.annuityBasis || 0),
      inheritedContracts:inheritedPositions(gifts,bInherited,bInheritedBasis),
      irmaaSurcharge: Math.round(irmaaSurcharge),
      irmaaTriggered,
      acaSubsidy: Math.round(acaSubsidy),
      taxStep: solve.residual < -.01,
      multipleCredits: priced.multiple,
      lowMarketplaceIncome: !!coverage && reviewMarketplaceIncome(schedule,priced.acaIncome,householdSize,year,inputs.inflation),
      calculationValid: solve.converged && acaConverged && irmaaConverged,
      calculationNotice: !irmaaConverged ? "We could not work out the Medicare surcharge for this year." : !acaConverged ? "We could not work out Marketplace premium assistance for this year, so we used the full premium." : !solve.converged ? "We could not work out the exact tax for this year." : null,
      earlyPenalty: solve.earlyPenalty,
      cashFloor: cashPolicy.reserveNominal,
      reserveUsed: Math.round(solve.withdrawals.reserveUsed || 0),
      debtPayment: Math.round(upfrontPayment + debtPayment),
      debtInterest: Math.round(debtInterest),
      debtBalance: Math.round(unpaidDebt),
      unpaidInstallment: Math.round(debt.unpaidInstallment),
      unmetCashFlow: Math.round(debt.newGap),
      ...(fundingTrace ? {fundingTrace: {...fundingTrace, surplus: surplusFromRmd}} : {}),
    });
  }

  const currentTotal =
    openingInheritance(inputs,currentYear) +
    inputs.balanceCash +
    inputs.balanceTaxable +
    inputs.balance401k +
    inputs.balanceTradIra +
    inputs.balanceRoth +
    (inputs.balanceRoth401k || 0) +
    inputs.balanceHsa +
    (inputs.balanceInherited || 0) -
    (inputs.creditCardDebt || 0);
  // First retirement-year row. For an already-retired user (retirementAge <=
  // currentAge) there is no row at exactly retirementAge, so fall back to the
  // first distribution row (year 1 of the projection).
  const retirementData =
    yearlyData.find((d) => d.age === retirementAge) ??
    yearlyData.find((d) => d.phase !== "accumulation") ??
    null;
  const endData = yearlyData[yearlyData.length - 1];
  const year1Data = retirementData;
  // Start-of-retirement balance: use accumulation year end (age = retirementAge - 1).
  // Already-retired users have no accumulation years — use today's balances.
  const startOfRetirement =
    retirementAge > currentAge
      ? yearlyData.find((d) => d.age === retirementAge - 1)
      : null;
  const startBalance = startOfRetirement?.total ?? currentTotal;

  const depleted = fundingFailed(yearlyData, year1Data, totalUnmetCashFlow);

  return {
    yearlyData,
    summary: {
      ...fundingStatus(inputs,yearlyData,financialNotices(inputs,yearlyData)),
      ...firstFullYear(yearlyData,currentTotal,[inputs]),
      openingRetirementBalance: startBalance,
      portfolioAtRetirement: retirementData ? retirementData.total : 0,
      portfolioAtEnd: endData.total,
      year1WithdrawalRate: withdrawalRateForYear(year1Data,startBalance),
      year1Spending: year1Data ? year1Data.spending : 0,
      totalTaxesPaid: Math.round(totalTaxesPaid),
      totalConverted: Math.round(totalConverted),
      totalUnmetCashFlow: Math.round(totalUnmetCashFlow),
      depleted,
      rmdStartAge: effectiveRmdStartAge,
      currentTotal,
    },
  };
}

function getCoupleHsaLimit(primaryAge, spouseAge, year, inflation, householdSize) {
  const { base, factor } = projectedFromKnownTable(LIMIT_TABLES, year, inflation);
  const roundTo = (value, increment) =>
    Math.round((value * factor) / increment) * increment;
  const familyBase =
    householdSize > 1 ? roundTo(base.hsaFamily, 50) : roundTo(base.hsaSelf, 50);
  const primaryCatchUp = primaryAge >= 55 ? base.hsaCatchUp55 : 0;
  const spouseCatchUp =
    spouseAge >= 55 && householdSize > 1 ? base.hsaCatchUp55 : 0;
  return {
    familyBase,
    primaryCatchUp,
    spouseCatchUp,
    total: familyBase + primaryCatchUp + spouseCatchUp,
  };
}

function fundPersonContributions({
  retired,
  salaryFunded: _salaryFunded,
  hsaPayroll = false,
  salaryNominal,
  contrib401k,
  contribMatch,
  contribHsa,
  limits,
  hsaLimitRemaining,
  year,
  inflation,
}) {
  const none = { applied401k: 0, appliedMatch: 0, appliedHsa: 0, fica: 0, ficaBase: 0, regularRoom: 0 };
  if (retired) return none;
  const want401k = Math.max(0, contrib401k);
  const wantMatch = Math.max(0, contribMatch);
  const wantHsa = Math.max(0, contribHsa);
  const hsaRoom = Math.max(0, hsaLimitRemaining);
  const appliedHsa = Math.min(wantHsa, hsaRoom, Math.max(0, salaryNominal - (hsaPayroll ? 0 : employeeFica(salaryNominal,year,inflation))));
  const ficaBase = Math.max(0, salaryNominal - (hsaPayroll ? appliedHsa : 0));
  const fica = employeeFica(ficaBase, year, inflation);
  const applied401k = Math.min(
    want401k,
    limits.k401Employee,
    Math.max(0, salaryNominal - appliedHsa - fica),
  );
  // IRC 414(v) excludes eligible employee catch-ups from annual additions.
  // Either the deferral limit or the combined 415(c) limit can trigger them.
  const regularLimit = limits.regular401k ?? limits.k401Employee;
  const catchUpRoom = limits.k401Employee - regularLimit;
  const annualLimit = Math.min(salaryNominal,limits.k401AnnualAdditions ?? limits.k401Total);
  const requiredRegular = Math.max(0,applied401k-catchUpRoom);
  const appliedMatch = Math.min(wantMatch, Math.max(0,annualLimit-requiredRegular));
  const regularRoom = Math.min(regularLimit,annualLimit-appliedMatch);
  return { applied401k, appliedMatch, appliedHsa, fica, ficaBase, regularRoom };
}

function personConversionTarget(person, age, inflMult, year) {
  if (age < person.retirementAge) return 0;
  if (person.rothSchedule?.amounts) {
    if (person.deathYear != null && year > person.deathYear) return 0;
    return Math.max(0,Math.round((person.rothSchedule.amounts[age] || 0)*inflMult));
  }
  // Conversions stop in every window once this spouse's Social Security
  // starts, matching the individual engine (SS stacks with conversion income).
  if (age >= effectiveSsClaimAge(person.ssAge)) return 0;
  let target = 0;
  if (age < 60) target = person.conversionBridge;
  else if (age < 65) target = person.conversionMid;
  else target = person.conversionFinal;
  return Math.max(0,Math.round((target || 0)*inflMult));
}

function takeFromBalance(withdrawals, key, available, remaining) {
  const taken = Math.min(remaining, Math.max(0, available - (withdrawals[key] || 0)));
  withdrawals[key] = (withdrawals[key] || 0) + taken;
  return remaining - taken;
}

function enforcePersonRmd(withdrawals, prefix, state, rmdAmount) {
  if (typeof rmdAmount === 'object' && rmdAmount !== null) {
    takeFromBalance(withdrawals, `${prefix}Ira`, state[`${prefix}TradIra`], Math.max(0, rmdAmount.ira - (withdrawals[`${prefix}Ira`] || 0)));
    takeFromBalance(withdrawals, `${prefix}401k`, state[`${prefix}401k`], Math.max(0, rmdAmount.k401 - (withdrawals[`${prefix}401k`] || 0)));
    return;
  }
  let remainingRmd = Math.max(0, rmdAmount);
  if (remainingRmd <= 0) return;
  remainingRmd = takeFromBalance(
    withdrawals,
    `${prefix}Ira`,
    state[`${prefix}TradIra`],
    remainingRmd,
  );
  takeFromBalance(
    withdrawals,
    `${prefix}401k`,
    state[`${prefix}401k`],
    remainingRmd,
  );
}

function doCoupleWithdrawalWaterfall(
  grossNeed,
  state,
  preHouseholdSs,
  rmds,
  cashPolicy = CASH_POLICY_DEFAULT,
) {
  const withdrawals = {
    cash: 0,
    taxable: 0,
    primary401k: 0,
    primaryIra: 0,
    primaryRoth: 0,
    spouse401k: 0,
    spouseIra: 0,
    spouseRoth: 0,
  };
  enforcePersonRmd(withdrawals, "primary", state, rmds.primary);
  enforcePersonRmd(withdrawals, "spouse", state, rmds.spouse);

  let remaining = Math.max(
    0,
    grossNeed -
      Object.values(withdrawals).reduce((sum, value) => sum + value, 0),
  );
  const take = (key, available) => {
    remaining = takeFromBalance(withdrawals, key, available, remaining);
  };
  const strategy = cashPolicy.strategy || "cashFirst";
  // "Use cash first" is the legacy mode: the reserve floor is not applied.
  const reserve =
    strategy === "cashFirst" ? 0 : Math.max(0, cashPolicy.reserveNominal || 0);
  // Cap passed to takeFromBalance: cash balance minus the protected floor.
  const spendableCashCap = Math.max(0, state.cash - reserve);
  let reserveUsed = 0;

  if (strategy === "proportional") {
    // Pro-rata across cash-above-reserve, taxable, and both spouses'
    // tax-deferred accounts; Roth stays preserved until last.
    const buckets = [
      ["cash", spendableCashCap],
      ["taxable", Math.max(0, state.taxable)],
      ["primary401k", Math.max(0, state.primary401k)],
      ["spouse401k", Math.max(0, state.spouse401k)],
      ["primaryIra", Math.max(0, state.primaryTradIra)],
      ["spouseIra", Math.max(0, state.spouseTradIra)],
    ];
    const avail = buckets.map(([key, cap]) =>
      Math.max(0, cap - (withdrawals[key] || 0)),
    );
    const totalAvail = avail.reduce((sum, b) => sum + b, 0);
    if (totalAvail > 0 && remaining > 0) {
      const target = Math.min(remaining, totalAvail);
      buckets.forEach(([key], i) => {
        const share = Math.min((avail[i] / totalAvail) * target, avail[i], remaining);
        withdrawals[key] += share;
        remaining -= share;
      });
      // Sweep float residue through the same buckets in order.
      take("cash", spendableCashCap);
      take("taxable", state.taxable);
      take("primary401k", state.primary401k);
      take("spouse401k", state.spouse401k);
      take("primaryIra", state.primaryTradIra);
      take("spouseIra", state.spouseTradIra);
    }
    take("primaryRoth", state.primaryRoth);
    take("spouseRoth", state.spouseRoth);
  } else {
    if (preHouseholdSs && strategy!=='cashLast') take('cash',spendableCashCap);
    if (preHouseholdSs) take('taxable',state.taxable);
    const ranking = state.priority || ['primary401k','spouse401k','primaryIra','spouseIra'];
    for (const key of ranking) take(key,state[key.replace('Ira','TradIra')]);
    if (!preHouseholdSs) take('taxable',state.taxable);
    if (!preHouseholdSs || strategy==='cashLast') take('cash',spendableCashCap);
    for(const key of (state.rothOrder || ['primaryRoth','spouseRoth'])) take(key,state[key]);
  }

  // Last resort: dip into the protected reserve only if explicitly allowed.
  if (remaining > 0 && reserve > 0 && cashPolicy.allowReserve) {
    const fromReserve = Math.min(
      remaining,
      Math.max(0, state.cash - withdrawals.cash),
    );
    withdrawals.cash += fromReserve;
    reserveUsed = fromReserve;
    remaining -= fromReserve;
  }
  withdrawals.reserveUsed = reserveUsed;
  return withdrawals;
}

function solveCoupleGrossedUpWithdrawals({
  netNeed,
  filingStatus = "mfj",
  seppIncomes = {primary:0,spouse:0},
  recaptureTax = 0,
  alive = {primary: true, spouse: true},
  planRothAccounts = {primary:null,spouse:null},
  taxableHsaAvailable = {primary: 0, spouse: 0},
  state,
  preHouseholdSs,
  conversions,
  rmds,
  incomes,
  year,
  ages,
  inflation,
  penaltyFree401k = { primary: false, spouse: false },
  cashPolicy = CASH_POLICY_DEFAULT,
  // Taxable interest earned on the shared Cash/HYSA balance this year.
  interestIncome = 0,
  cashRate = null,
  taxableOrdinaryYield = 0,
  surplusEarnsCashInterest = true,
  // Per-spouse Roth ordering layers (IRC 408A(d)(4)).
  rothLayers = { primary: null, spouse: null },
  // Extra LTCG to tax this year not produced by a withdrawal (debt-payoff
  // sale at time zero). Added to the tax base and provisional income only.
  stateRate = null,
  bequests,
  additionalRealizedGain = 0,
  ssTaxStatus=filingStatus,
}) {
  const seniors65 =
    (alive.primary && ages.primary >= 65 ? 1 : 0) + (alive.spouse && ages.spouse >= 65 ? 1 : 0);
  let tax = 0;
  let withdrawals = doCoupleWithdrawalWaterfall(0, state, preHouseholdSs, rmds, cashPolicy);
  let realizedGain = 0;
  let taxableSs = 0;
  let ordIncome = 0;
  let earlyPenalty = 0;
  let brokerageIncome = 0;

  const taxLayers = {
    primary: provisionalRothLayers(rothLayers.primary, conversions.primary, year),
    spouse: provisionalRothLayers(rothLayers.spouse, conversions.spouse, year),
  };
  const deferred = ['primary401k','spouse401k','primaryIra','spouseIra'];
  const owner = key => key.startsWith('primary')?'primary':'spouse';
  const penalty = key => ages[owner(key)]>=59.5 || (key.endsWith('401k') && ages[owner(key)]>=55 && penaltyFree401k[owner(key)]) ? 0 : 1;
  const priority = deferred.sort((a,b)=>penalty(a)-penalty(b)||ages[owner(b)]-ages[owner(a)]);
  const rothOrder = ages.spouse>ages.primary ? ['spouseRoth','primaryRoth'] : ['primaryRoth','spouseRoth'];
  const recovered = {};
  const breakdown = { recaptureTax };
  const closure = solveTaxClosure((assumedTax) => {
    tax = assumedTax;
    const grossNeed = Math.max(0, netNeed + tax);
    withdrawals = doCoupleWithdrawalWaterfall(
      grossNeed,
      {...state, priority,rothOrder, primaryRoth: state.primaryRoth+conversions.primary, spouseRoth: state.spouseRoth+conversions.spouse},
      preHouseholdSs,
      rmds,
      cashPolicy,
    );
    realizedGain = computeRealizedGain(
      withdrawals.taxable,
      state.taxable,
      state.taxableBasis,
    );
    const taxableRealizedGain = realizedGain + Math.max(0, additionalRealizedGain);

    let hsaNeed = Math.max(0, netNeed + tax - Object.entries(withdrawals).filter(([key])=>key !== 'reserveUsed').reduce((sum,[,value])=>sum+value,0));
    for(const account of rothOrder) {
      const key=owner(account);
      const use=Math.min(planRothAccounts[key]?.balance || 0,hsaNeed);
      withdrawals[key+'PlanRoth']=use;
      hsaNeed-=use;
    }
    const primaryPlanEarnings = planRothEarnings(withdrawals.primaryPlanRoth,planRothAccounts.primary,ages.primary,year);
    const spousePlanEarnings = planRothEarnings(withdrawals.spousePlanRoth,planRothAccounts.spouse,ages.spouse,year);
    const planEarnings = primaryPlanEarnings + spousePlanEarnings;
    withdrawals.primaryHsa = ages.primary >= 65 ? Math.min(taxableHsaAvailable.primary, hsaNeed) : 0;
    hsaNeed -= withdrawals.primaryHsa;
    withdrawals.spouseHsa = ages.spouse >= 65 ? Math.min(taxableHsaAvailable.spouse, hsaNeed) : 0;
    const taxableHsa = withdrawals.primaryHsa + withdrawals.spouseHsa;
    const taxDeferredWithdrawals =
      withdrawals.primary401k +
      withdrawals.spouse401k +
      withdrawals.primaryIra +
      withdrawals.spouseIra;
    const totalConversions = conversions.primary + conversions.spouse;
    for (const key of ['primary','spouse']) {
      const conversion = state.iraConversion?.[key]||0;
      recovered[key] = iraRecovery(state[key+'TradIra']+conversion,state.iraBasis?.[key]||0,
        withdrawals[key+'Ira']+conversion,state.iraRate,state.iraDeposit?.[key],seppIncomes[key],state.seppEnd?.[key]);
      if(conversion && ages[key]<59.5)
        taxLayers[key] = provisionalRothLayers(rothLayers[key],conversions[key],year,recovered[key]*conversion/(withdrawals[key+'Ira']+conversion+seppIncomes[key]));
    }
    const pensionGross = incomes.primaryPension + incomes.spousePension + seppIncomes.primary + seppIncomes.spouse;
    const partTimeGross = incomes.primaryPartTime + incomes.spousePartTime;
    // Working-spouse wages during staggered retirement, already net of that
    // spouse's pre-tax 401k/HSA contributions. Taxed as ordinary income and
    // counted in provisional income and MAGI, like part-time income.
    const wageGross =
      (incomes.primaryWage || 0) + (incomes.spouseWage || 0);
    const ssGross = incomes.primarySs + incomes.spouseSs;
    // Pre-59½ Roth earnings draws are ordinary income (and penalized below).
    const earlyRothEarnings =
      (!rothQualified(ages.primary, year, taxLayers.primary)
        ? rothTaxableEarnings(withdrawals.primaryRoth, taxLayers.primary)
        : 0) +
      (!rothQualified(ages.spouse, year, taxLayers.spouse)
        ? rothTaxableEarnings(withdrawals.spouseRoth, taxLayers.spouse)
        : 0);
    if (cashRate !== null) {
      const drawn = withdrawals.cash + withdrawals.taxable + taxDeferredWithdrawals + withdrawals.primaryRoth + withdrawals.spouseRoth + taxableHsa + withdrawals.primaryPlanRoth + withdrawals.spousePlanRoth;
      const surplus = surplusEarnsCashInterest ? Math.max(0, drawn - netNeed - tax) : 0;
      interestIncome = Math.max(0, (state.cash - withdrawals.cash + surplus) * cashRate);
    }
    brokerageIncome = Math.max(0,state.taxable-withdrawals.taxable)*Math.max(0,taxableOrdinaryYield);
    const incomeBeforeSs =
      wageGross +
      partTimeGross +
      pensionGross +
      interestIncome + brokerageIncome + (bequests?.ordinary || 0) +
      earlyRothEarnings + planEarnings + taxableHsa +
      taxDeferredWithdrawals +
      totalConversions - recovered.primary - recovered.spouse +
      taxableRealizedGain;
    taxableSs = taxableSocialSecurity(ssGross,incomeBeforeSs,ssTaxStatus);
    ordIncome =
      wageGross +
      partTimeGross +
      taxableSs +
      pensionGross +
      interestIncome + brokerageIncome + (bequests?.ordinary || 0) +
      earlyRothEarnings + planEarnings + taxableHsa +
      taxDeferredWithdrawals +
      totalConversions - recovered.primary - recovered.spouse;

    const nyExemptAmount =
      (incomes.primaryPensionNyExempt ? incomes.primaryPension : 0) +
      (incomes.spousePensionNyExempt ? incomes.spousePension : 0);
    const primaryPrivateRetirement = seppIncomes.primary - recovered.primary +
      withdrawals.primary401k +
      withdrawals.primaryIra +
      conversions.primary +
      (incomes.primaryPensionNyExempt ? 0 : incomes.primaryPension);
    const spousePrivateRetirement = seppIncomes.spouse - recovered.spouse +
      withdrawals.spouse401k +
      withdrawals.spouseIra +
      conversions.spouse +
      (incomes.spousePensionNyExempt ? 0 : incomes.spousePension);
    // NY pension/annuity exclusion applies from age 59½ (annual model: 60).
    let primaryNyEligible = (ages.primary>=59.5 ? primaryPrivateRetirement : 0) + (bequests?.nyEligible?.primary || 0);
    let spouseNyEligible = (ages.spouse>=59.5 ? spousePrivateRetirement : 0) + (bequests?.nyEligible?.spouse || 0);
    if (!alive.primary) {spouseNyEligible+=primaryNyEligible;primaryNyEligible=0;}
    if (!alive.spouse) {primaryNyEligible+=spouseNyEligible;spouseNyEligible=0;}
    const nyPensionAnnuityExclusion=Math.min(20000,primaryNyEligible)+Math.min(20000,spouseNyEligible);

    // IRC §72(t) 10% early-distribution penalty, applied per spouse.
    // See solveGrossedUpWithdrawals for the Rule-of-55 / IRA / Roth treatment.
    const personPenalty = (age, ruleOf55, w401k, wIra, wRoth, layers) => {
      if (age >= 59.5) return 0;
      const penalized401k = ruleOf55 && age >= 55 ? 0 : w401k;
      const penalizedRoth = layers
        ? rothEarlyPenaltyBase(wRoth, layers, year)
        : wRoth;
      return 0.1 * (penalized401k + wIra + penalizedRoth);
    };
    earlyPenalty =
      personPenalty(
        ages.primary,
        penaltyFree401k.primary,
        withdrawals.primary401k + primaryPlanEarnings,
        withdrawals.primaryIra*(1-recovered.primary/((withdrawals.primaryIra+seppIncomes.primary+(state.iraConversion?.primary||0))||1)),
        withdrawals.primaryRoth,
        taxLayers.primary,
      ) +
      personPenalty(
        ages.spouse,
        penaltyFree401k.spouse,
        withdrawals.spouse401k + spousePlanEarnings,
        withdrawals.spouseIra*(1-recovered.spouse/((withdrawals.spouseIra+seppIncomes.spouse+(state.iraConversion?.spouse||0))||1)),
        withdrawals.spouseRoth,
        taxLayers.spouse,
      );

    const newTax =
      totalTax(
        ordIncome,
        taxableRealizedGain,
        year,
        nyExemptAmount,
        inflation,
        taxableSs,
        nyPensionAnnuityExclusion,
        seniors65,
        filingStatus,
        interestIncome + brokerageIncome + (bequests?.investmentIncome || 0),
        stateRate, breakdown, ssTaxStatus === 'mfj',
      ) + recaptureTax + earlyPenalty;
    return { tax: newTax };
  });
  tax = closure.tax;

  return {
    withdrawals,
    tax,
    realizedGain,
    taxableSs,
    ordIncome,
    iraRecovered:recovered,
    priority,rothOrder,
    breakdown,
    earlyPenalty: Math.round(earlyPenalty),
    interestIncome, brokerageIncome,
    converged: closure.converged,
    residual: closure.residual,
  };
}

function simulateCouple(coupleInputs, options = {}) {
  const problem = inputError({mode:'couple',couple:coupleInputs});
  if (problem) return emptyProjection(problem);
  const { yearlyReturns = null, useFlexibleSpending = false } = options;
  const { primary, spouse, shared } = normalizeCoupleInputs(coupleInputs);
  const currentYear = shared.projectionStartYear ?? PROJECTION_START_YEAR;
  // Per-spouse FRA from birth year, and pension commencement years (input is
  // today's dollars at benefit start: general inflation to start, COLA
  // after) — see the individual-engine notes.
  const primaryFra = fullRetirementAgeForBirthYear(
    currentYear - primary.currentAge,
  );
  const spouseFra = fullRetirementAgeForBirthYear(
    currentYear - spouse.currentAge,
  );
  const endYear = Math.max(
    currentYear + (primary.planThroughAge - primary.currentAge),
    currentYear + (spouse.planThroughAge - spouse.currentAge),
  );
  const taxableReturn = (ret) =>
    Math.max(-1, ret - (shared.taxableAnnualTaxDrag ?? 0.005));

  const applyInheritances = inheritanceSchedule(shared,currentYear,inheritedRmdRequirement);
  let cash = shared.balanceCash;
  let taxable = shared.balanceTaxable;
  let taxableBasis = shared.balanceTaxable * shared.taxableBasisPct;
  let unpaidDebt = Math.max(0, shared.creditCardDebt || 0);
  const primarySeppState = {balance:0,initialized:false,allocation:0}, spouseSeppState = {balance:0,initialized:false,allocation:0};
  const primaryPlanRoth = {balance: primary.balanceRoth401k || 0, basis: primary.roth401kBasis || 0, firstYear: primary.roth401kFirstYear};
  const spousePlanRoth = {balance: spouse.balanceRoth401k || 0, basis: spouse.roth401kBasis || 0, firstYear: spouse.roth401kFirstYear};
  const primaryState = {
    b401k: primary.balance401k,
    bTradIra: primary.balanceTradIra,
    bRoth: primary.balanceRoth,
    bHsa: primary.balanceHsa,
  };
  const spouseState = {
    b401k: spouse.balance401k,
    bTradIra: spouse.balanceTradIra,
    bRoth: spouse.balanceRoth,
    bHsa: spouse.balanceHsa,
  };

  const initialCashPayoff = Math.min(cash, unpaidDebt);
  cash -= initialCashPayoff;
  unpaidDebt -= initialCashPayoff;
  // LTCG realized selling taxable assets to clear debt at time zero, taxed in
  // the first distribution year (see the individual engine for rationale).
  let pendingDebtPayoffGain = 0;
  if (unpaidDebt > 0 && taxable > 0) {
    const taxablePayoff = Math.min(taxable, unpaidDebt);
    const payoffGain = computeRealizedGain(taxablePayoff, taxable, taxableBasis);
    taxableBasis -= basisSold(taxablePayoff,taxable,taxableBasis);
    taxable -= taxablePayoff;
    unpaidDebt -= taxablePayoff;
    pendingDebtPayoffGain = payoffGain;
  }

  const yearlyData = [];
  let totalTaxesPaid = 0;
  let totalConverted = 0;
  let totalUnmetCashFlow = 0;
  // Projected household MAGI by year, for the IRMAA two-year lookback.
  const coupleMagiByYear = historicalMagi(shared);
  const trackDebt = debtTracking();
  let excludedEstate = 0;
  // Per-spouse Roth ordering layers (IRC 408A(d)(4)).
  const primarySsHistory = {withheldMonths: primary.ssPriorWithheldMonths || 0}, spouseSsHistory = {withheldMonths: spouse.ssPriorWithheldMonths || 0};
  const coupleRothLayers = {primary: initialRothLayers(primary,currentYear), spouse: initialRothLayers(spouse,currentYear)};
  // The combined balance is for display. Preserve each taxpayer's own
  // year-end balance and remaining basis for estate and Roth comparisons.
  const iraOwners = () => [
    {owner:'primary',balance:primaryState.bTradIra+primarySeppState.balance,basis:primaryState.iraBasis},
    {owner:'spouse',balance:spouseState.bTradIra+spouseSeppState.balance,basis:spouseState.iraBasis},
  ];
  primaryState.iraBasis = primary.tradIraBasis || 0;
  spouseState.iraBasis = spouse.tradIraBasis || 0;
  let priorPriorYearEndTotal = 0;
  let priorYearEndTotal =
    openingInheritance(shared,currentYear) +
    cash + primarySeppState.balance + spouseSeppState.balance +
    taxable +
    primaryState.b401k +
    spouseState.b401k +
    primaryState.bTradIra +
    spouseState.bTradIra +
    primaryState.bRoth + primaryPlanRoth.balance +
    spouseState.bRoth + spousePlanRoth.balance +
    primaryState.bHsa +
    spouseState.bHsa -
    unpaidDebt;

  const totalAssets = () =>
    cash + primarySeppState.balance + spouseSeppState.balance +
    taxable +
    primaryState.b401k +
    spouseState.b401k +
    primaryState.bTradIra +
    spouseState.bTradIra +
    primaryState.bRoth + primaryPlanRoth.balance +
    spouseState.bRoth + spousePlanRoth.balance +
    primaryState.bHsa +
    spouseState.bHsa -
    unpaidDebt;

  for (let year = currentYear; year <= endYear; year++) {
    const yearIndex = year - currentYear;
    const primaryAge = primary.currentAge + yearIndex;
    const spouseAge = spouse.currentAge + yearIndex;
    const primaryAlive = aliveFraction(primary,year), spouseAlive = aliveFraction(spouse,year);
    // The terminal row is the last household year, not an estate projection.
    if (!primaryAlive && !spouseAlive) break;
    const deathYear = Math.min(primary.deathYear ?? Infinity,spouse.deathYear ?? Infinity);
    const jointReturn = year <= deathYear;
    const filingStatus = jointReturn || (shared.qualifyingSurvivingSpouse && year <= deathYear+2) ? 'mfj' : 'single';
    // Form 8959 uses the individual threshold even when the survivor
    // qualifies for the joint income tax rate schedule.
    const additionalMedicareThreshold = jointReturn ? 250000 : 200000;
    const alive = {primary: primaryAlive>0,spouse:spouseAlive>0};
    if (year===deathYear+1 && shared.stepUpShare>0)
      taxableBasis += Math.min(1,shared.stepUpShare)*(taxable-taxableBasis);
    const primaryDivisor = plan => accountDivisor(primary,primaryAge,spouseAlive ? spouseAge:Infinity,plan,rmdDivisor);
    const spouseDivisor = plan => accountDivisor(spouse,spouseAge,primaryAlive ? primaryAge:Infinity,plan,rmdDivisor);
    if (primary.deathYear != null && year === primary.deathYear+1 && primary.spouseInheritance === 'own')
      transferSpousalAccounts(primaryState,spouseState,coupleRothLayers.primary,coupleRothLayers.spouse,primaryPlanRoth,spousePlanRoth);
    if (spouse.deathYear != null && year === spouse.deathYear+1 && spouse.spouseInheritance === 'own')
      transferSpousalAccounts(spouseState,primaryState,coupleRothLayers.spouse,coupleRothLayers.primary,spousePlanRoth,primaryPlanRoth);
    const primaryRetired = primaryAge >= primary.retirementAge || primaryAlive===0;
    const spouseRetired = spouseAge >= spouse.retirementAge || spouseAlive===0;
    const seppFlows = {};
    for (const [key,person,state,retired,schedule] of [
      ['primary',primary,primaryState,primaryRetired,primarySeppState],
      ['spouse',spouse,spouseState,spouseRetired,spouseSeppState]]) {
      schedule.available = state.bTradIra+(retired ? state.b401k : 0);
      const prior=schedule.allocation;
      seppFlows[key] = seppSchedule(person,year,schedule,seppAmortizedPayment);
      if (schedule.allocation>prior) {
        const allocated=schedule.allocation-prior,fromIra=Math.min(state.bTradIra,allocated);
        state.bTradIra-=fromIra;state.b401k-=allocated-fromIra;
      }
      state.bTradIra+=seppFlows[key].release;
    }
    if (primaryAlive===0 && primary.spouseInheritance==="own" && seppFlows.primary.release>0) {spouseState.bTradIra+=seppFlows.primary.release;primaryState.bTradIra-=seppFlows.primary.release;}
    if (spouseAlive===0 && spouse.spouseInheritance==="own" && seppFlows.spouse.release>0) {primaryState.bTradIra+=seppFlows.spouse.release;spouseState.bTradIra-=seppFlows.spouse.release;}
    for (const [owner, fraction, state, employer] of [
      [primary, primaryAlive, primaryState, primaryPlanRoth],
      [spouse, spouseAlive, spouseState, spousePlanRoth],
    ]) {
      if (fraction || owner.spouseInheritance === 'own') continue;
      excludedEstate += state.b401k + state.bTradIra + state.bRoth + state.bHsa + employer.balance;
      state.b401k = state.bTradIra = state.bRoth = state.bHsa = employer.balance = 0;
    }
    const seppIncomes={primary:seppFlows.primary.payment,spouse:seppFlows.spouse.payment};
    const recaptureTax=seppFlows.primary.recapture+seppFlows.spouse.recapture;
    const householdRetired = primaryAge >= primary.retirementAge || spouseAge >= spouse.retirementAge;
    const firstRetirementYear =
      currentYear +
      Math.min(
        primary.retirementAge - primary.currentAge,
        spouse.retirementAge - spouse.currentAge,
      );
    const yearsFromRetirement = Math.max(0, year - firstRetirementYear);
    // Anchor inflation to TODAY (currentYear), matching SS, pensions, and the
    // real-dollar display. See the individual-engine note above. yearsFromRetirement
    // is retained only for the flexible-spending year-over-year guard below.
    const market = options.marketPath?.[year - currentYear];
    const inflMult = market?.inflationFactor ?? Math.pow(1 + shared.inflation, year - currentYear);
    const ssFactor = (shared.ssCola == null ? market?.ssIndex ?? Math.max(1,inflMult)
      : (1 + shared.ssCola) ** (year - currentYear)) *
      (year >= (shared.ssReductionYear ?? Infinity) ? 1-(shared.ssReductionRate ?? 0) : 1);
    const cashReturn = market?.cashRate ?? shared.cashReturn;
    let extraGain = pendingDebtPayoffGain;
    pendingDebtPayoffGain = 0;
    const debtInterest = unpaidDebt * Math.max(0, shared.creditCardApr || 0);
    unpaidDebt += debtInterest;
    const debtDue = Math.min(unpaidDebt, Math.max(0, shared.debtAnnualPayment || 0) || unpaidDebt);
    const upfrontPayment = year === currentYear ? (shared.creditCardDebt || 0) - unpaidDebt + debtInterest : 0;
    const rawReturn = market?.returnRate ?? (householdRetired
      ? annualReturn(yearlyReturns, year - Math.max(currentYear, firstRetirementYear), shared.postReturn, shared.retirementShockRate)
      : shared.preReturn);
    const marketReturn = applyInvestmentFee(rawReturn, shared.investmentFee);
    const rates = accountReturns(shared, market, marketReturn);
    const schedule = annualSchedule(shared, year, currentYear, inflMult, Math.round(12*Math.max(primaryAlive,spouseAlive)), options.explainCalendar);
    cash += schedule.proceeds;
    applyInheritances(schedule, year, primaryAge, marketReturn, spouseAge);
    const gifts = schedule.bequests;
    if (gifts) {
      cash += gifts.cash;
      taxable += gifts.taxable;
      taxableBasis += gifts.taxable;
      extraGain += gifts.gain;
    }
    if (schedule.additional) cash += schedule.additional.inflows;

    const primary401kLimit = getContributionLimits(
      primaryAge,
      year,
      shared.inflation,
      shared.householdSize,
    );
    const spouse401kLimit = getContributionLimits(
      spouseAge,
      year,
      shared.inflation,
      shared.householdSize,
    );
    const hsaSelfBase=getContributionLimits(49,year,shared.inflation,1).hsa;
    const hsaFamilyBase=getContributionLimits(49,year,shared.inflation,2).hsa;
    const hsaRooms=coupleHsaRooms(primary,spouse,primaryAge,spouseAge,year,hsaSelfBase,hsaFamilyBase);
    // Contribution funding (see fundPersonContributions): statutory caps only
    // during joint accumulation; salary-funded caps (HSA → FICA → deferral →
    // match, all within compensation) once the household is drawing down.
    const primaryWork = workingFraction(primary, primaryAge, primaryAlive);
    const primarySalaryNominal = Math.round(
      Math.max(0, primary.salaryIncome || 0) * inflMult * primaryWork,
    );
    const spouseWork = workingFraction(spouse, spouseAge, spouseAlive);
    const spouseSalaryNominal = Math.round(
      Math.max(0, spouse.salaryIncome || 0) * inflMult * spouseWork,
    );
    const primaryScale = contributionScale(primary,inflMult);
    const spouseScale = contributionScale(spouse,inflMult);
    const primaryFunding = fundPersonContributions({
      retired: !primaryWork,
      salaryFunded: true,
      salaryNominal: primarySalaryNominal,
      contrib401k: primary.contrib401k * primaryWork * primaryScale,
      contribMatch: primary.contribMatch * primaryWork * primaryScale,
      contribHsa: primary.contribHsa * primaryWork * primaryScale,
      limits: primary401kLimit,
      // Family pool + own catch-up only (catch-ups are never poolable).
      hsaLimitRemaining: hsaRooms.primary,
      hsaPayroll: primary.hsaPayroll,
      year,
      inflation: shared.inflation,
    });
    const spouseFunding = fundPersonContributions({
      retired: !spouseWork,
      salaryFunded: true,
      salaryNominal: spouseSalaryNominal,
      contrib401k: spouse.contrib401k * spouseWork * spouseScale,
      contribMatch: spouse.contribMatch * spouseWork * spouseScale,
      contribHsa: spouse.contribHsa * spouseWork * spouseScale,
      hsaPayroll: spouse.hsaPayroll,
      limits: spouse401kLimit,
      // Remaining family pool (primary's draw beyond their own catch-up
      // consumed it) + the spouse's own catch-up.
      hsaLimitRemaining: coupleHsaRooms(primary,spouse,primaryAge,spouseAge,year,hsaSelfBase,hsaFamilyBase,primaryFunding.appliedHsa).spouse,
      year,
      inflation: shared.inflation,
    });
    const primarySplit = catchupSplit({...primary,priorEmployerWages:year===currentYear ? primary.priorEmployerWages : primary.salaryIncome*Math.pow(1+shared.inflation,year-currentYear-1)},primaryAge,year,primaryFunding.applied401k,shared.inflation,primaryFunding.regularRoom);
    const spouseSplit = catchupSplit({...spouse,priorEmployerWages:year===currentYear ? spouse.priorEmployerWages : spouse.salaryIncome*Math.pow(1+shared.inflation,year-currentYear-1)},spouseAge,year,spouseFunding.applied401k,shared.inflation,spouseFunding.regularRoom);
    const primary401kApplied = primarySplit.pretax;
    const primaryMatchApplied = primaryFunding.appliedMatch;
    const primaryHsaApplied = primaryFunding.appliedHsa;
    const spouse401kApplied = spouseSplit.pretax;
    const spouseMatchApplied = spouseFunding.appliedMatch;
    const spouseHsaApplied = spouseFunding.appliedHsa;
    const primarySaving = extraSaving(primary,primaryAge,year,primaryWork,primaryScale,primarySalaryNominal,primaryFunding,shared.inflation);
    const spouseSaving = extraSaving(spouse,spouseAge,year,spouseWork,spouseScale,spouseSalaryNominal,spouseFunding,shared.inflation);
    const primaryAdditionalSavings = primarySaving.total;
    const spouseAdditionalSavings = spouseSaving.total;
    const depositSavings = recovered => {
      creditExtraSaving(primarySaving,primaryState,coupleRothLayers.primary,year,recovered.primary);
      creditExtraSaving(spouseSaving,spouseState,coupleRothLayers.spouse,year,recovered.spouse);
      taxable += primarySaving.taxable + spouseSaving.taxable;
      taxableBasis += primarySaving.taxable + spouseSaving.taxable;
    };

    const primaryPartTime = partTimePay(primary, primaryAge, year, inflMult);
    const spousePartTime = partTimePay(spouse, spouseAge, year, inflMult);
    const [primaryBenefit, spouseBenefit] = marriedBenefits(
      {person:retirementEarnings(primary, year, primaryWork, primarySalaryNominal, primaryPartTime),
        fra:primaryFra,wages:primarySalaryNominal + primaryPartTime,history:primarySsHistory},
      {person:retirementEarnings(spouse, year, spouseWork, spouseSalaryNominal, spousePartTime),
        fra:spouseFra,wages:spouseSalaryNominal + spousePartTime,history:spouseSsHistory},
      year, currentYear, ssFactor, shared.inflation, adjustedSocialSecurityBenefit);
    const primarySs = primaryBenefit.total, spouseSs = spouseBenefit.total;
    const primaryPension = pensionPay(primary, primaryAge, year, currentYear, shared.inflation, spouse);
    const spousePension = pensionPay(spouse, spouseAge, year, currentYear, shared.inflation, primary);
    const bothAlive = Math.min(primaryAlive, spouseAlive);
    const survivorFraction = Math.max(primaryAlive, spouseAlive) - bothAlive;
    const beforeFirstRetirement = Math.min(primaryWork, spouseWork);
    const budget = budgetAtAge(shared,primaryAge);
    const annualLifestyle = budget?.amount ?? shared.baseExpenses;
    const survivorSpending = (shared.survivorBaseExpenses ?? annualLifestyle) * survivorFraction;
    if (schedule.calendar) Object.assign(schedule.calendar,{
      debtDue,working:beforeFirstRetirement,survivorSpending,survivorFraction,
      together:householdRetired ? annualLifestyle*(bothAlive-beforeFirstRetirement) : 0,
    });
    const grossSalary = primarySalaryNominal + spouseSalaryNominal;
    const salariesKnown = (!primaryWork || primary.salaryIncome > 0 || primary.salaryConfirmed) &&
      (!spouseWork || spouse.salaryIncome > 0 || spouse.salaryConfirmed);
    if (!householdRetired) {
      const spouseAccumPlanRmd = employerPlanRmd(spouse,spouseAge,year,spouseState.b401k,()=>spouseDivisor(true));
      const primaryAccumPlanRmd = employerPlanRmd(primary,primaryAge,year,primaryState.b401k,()=>primaryDivisor(true));
      // The same salary budget applies while both spouses work and during
      // staggered retirement. Required draws and benefits stack above wages.
      const primaryAccumRmd =
        primaryAge >= primary.rmdStartAge && primaryState.bTradIra > 0
          ? primaryState.bTradIra / (primaryDivisor(false) || Infinity)
          : 0;
      const spouseAccumRmd =
        spouseAge >= spouse.rmdStartAge && spouseState.bTradIra > 0
          ? spouseState.bTradIra / (spouseDivisor(false) || Infinity)
          : 0;
      const ssPrimaryAccum = primaryBenefit.total;
      const ssSpouseAccum = spouseBenefit.total;
      const pensionPrimaryAccum = primaryPension;
      const pensionSpouseAccum = spousePension;
      const accumIncome =
        ssPrimaryAccum + ssSpouseAccum + pensionPrimaryAccum + pensionSpouseAccum + seppIncomes.primary + seppIncomes.spouse;
      // Salary cash reaches the solver after payroll costs and savings.
      const primarySalaryTaxAccum = Math.max(
        0,
        primarySalaryNominal - primary401kApplied - primaryHsaApplied,
      );
      const spouseSalaryTaxAccum = Math.max(
        0,
        spouseSalaryNominal - spouse401kApplied - spouseHsaApplied,
      );
      const accumSeniors65 =
        (primaryAlive>0 && primaryAge >= 65 ? 1 : 0) + (spouseAlive>0 && spouseAge >= 65 ? 1 : 0);
      const salaryBreakdown = {};
      const baselineSalaryTax =
        primarySalaryTaxAccum + spouseSalaryTaxAccum > 0
          ? totalTax(
              primarySalaryTaxAccum + spouseSalaryTaxAccum,
              0,
              year,
              0,
              shared.inflation,
              0,
              0,
              accumSeniors65,
              filingStatus, 0, schedule.stateRate, salaryBreakdown, jointReturn,
            )
          : 0;
      const ficaTax = primaryFunding.fica + spouseFunding.fica + .009 *
        Math.max(0, primaryFunding.ficaBase + spouseFunding.ficaBase - additionalMedicareThreshold);
      const ledger = workingLedger(shared,
        primarySalaryTaxAccum + spouseSalaryTaxAccum - primarySplit.roth - spouseSplit.roth - ficaTax,
        baselineSalaryTax, primaryAdditionalSavings + spouseAdditionalSavings, debtDue + schedule.costs,
        survivorSpending * inflMult, inflMult, Math.max(primaryWork, spouseWork), beforeFirstRetirement, true);
      const workingSpend = ledger.workingCosts + debtDue + schedule.costs + Math.round(survivorSpending * inflMult);
      if (schedule.calendar) schedule.calendar.retirement = Math.round(survivorSpending * inflMult);
      const wageCash = ledger.wagesAvailable - baselineSalaryTax;
      const solve = solveCoupleGrossedUpWithdrawals({
        filingStatus, alive, seppIncomes, recaptureTax,
        stateRate: schedule.stateRate,
        bequests: schedule.bequests, additionalRealizedGain: extraGain,
        netNeed: workingSpend - (accumIncome + ledger.wagesAvailable),
        state: {
          cash,
          taxable,
          taxableBasis,
          primary401k: primary.currentEmployerPlan===false ? primaryState.b401k : primaryAccumPlanRmd,
          spouse401k: spouse.currentEmployerPlan===false ? spouseState.b401k : spouseAccumPlanRmd,
          primaryTradIra: primaryState.bTradIra,
          spouseTradIra: spouseState.bTradIra,
          iraBasis:{primary:primaryState.iraBasis,spouse:spouseState.iraBasis},iraRate:rates.ira,
          iraDeposit:{primary:primarySaving.ira,spouse:spouseSaving.ira},
          seppEnd:{primary:primarySeppState.balance*(1+marketReturn),spouse:spouseSeppState.balance*(1+marketReturn)},
          primaryRoth: primaryState.bRoth,
          spouseRoth: spouseState.bRoth,
        },
        preHouseholdSs: ssPrimaryAccum + ssSpouseAccum <= 0,
        ssTaxStatus:jointReturn ? 'mfj':'single',
        conversions: { primary: 0, spouse: 0 },
        rmds: { primary: {ira: primaryAccumRmd, k401: primaryAccumPlanRmd}, spouse: {ira: spouseAccumRmd, k401: spouseAccumPlanRmd} },
        incomes: {
          // Gross taxable amounts are distinct from spendable wages.
          primaryWage: primarySalaryTaxAccum,
          spouseWage: spouseSalaryTaxAccum,
          primaryPartTime: 0,
          spousePartTime: 0,
          primarySs: ssPrimaryAccum,
          spouseSs: ssSpouseAccum,
          primaryPension: pensionPrimaryAccum,
          spousePension: pensionSpouseAccum,
          primaryPensionNyExempt: primary.pensionNyExempt,
          spousePensionNyExempt: spouse.pensionNyExempt,
        },
        year,
        ages: { primary: primaryAge, spouse: spouseAge },
        inflation: market?.indexRate ?? shared.inflation,
        penaltyFree401k: {
          primary: primary.currentEmployerPlan !== false && primary.retirementAge >= 55,
          spouse: spouse.currentEmployerPlan !== false && spouse.retirementAge >= 55,
        },
        cashPolicy: {
          strategy: shared.cashStrategy || "cashFirst",
          reserveNominal:
            (shared.cashStrategy || "cashFirst") === "cashFirst"
              ? 0
              : Math.round(
                  Math.max(0, shared.cashReserveFloor || 0) * inflMult,
                ),
          allowReserve: !!shared.allowReserveAsLastResort,
        },
        rothLayers: coupleRothLayers,
        interestIncome: Math.max(0, cash * cashReturn),
        cashRate: cashReturn, taxableOrdinaryYield: shared.taxableOrdinaryYield || 0, surplusEarnsCashInterest: false,
      });
      const w = solve.withdrawals;
      const tax = solve.tax;
      const basisReduction = basisSold(w.taxable,taxable,taxableBasis);
      cash = Math.max(0, cash - w.cash);
      taxable = Math.max(0, taxable - w.taxable);
      taxableBasis = Math.max(0, taxableBasis - basisReduction);
      primaryState.b401k = Math.max(0,primaryState.b401k-w.primary401k);
      spouseState.b401k = Math.max(0,spouseState.b401k-w.spouse401k);
      primaryState.bTradIra = Math.max(0, primaryState.bTradIra - w.primaryIra);
      spouseState.bTradIra = Math.max(0, spouseState.bTradIra - w.spouseIra);
      consumeRothLayers(w.primaryRoth, coupleRothLayers.primary);
      consumeRothLayers(w.spouseRoth, coupleRothLayers.spouse);
      primaryState.bRoth = Math.max(0, primaryState.bRoth - w.primaryRoth);
      spouseState.bRoth = Math.max(0, spouseState.bRoth - w.spouseRoth);
      const grossWithdrawal =
        w.cash +
        w.taxable +
        w.primary401k +
        w.spouse401k +
        w.primaryIra +
        w.spouseIra +
        w.primaryRoth +
        w.spouseRoth;
      // The projection's tax is the INCREMENT over the salary-only baseline
      // (equal to the full tax when no salaries are entered). Reinvest the
      // forced flows net of that increment in taxable at full basis.
      const incrementalTax = Math.max(0, Math.round(tax - baselineSalaryTax));
      const accumSurplus = Math.max(
        0,
        grossWithdrawal + accumIncome + wageCash - incrementalTax - workingSpend,
      );
      const accumUnmet = Math.max(
        0,
        incrementalTax + workingSpend - wageCash - accumIncome - grossWithdrawal,
      );
      const debtPayment = Math.max(0, debtDue - accumUnmet);
      unpaidDebt -= debtPayment;
      const debt = trackDebt(debtDue, accumUnmet, unpaidDebt);
      totalUnmetCashFlow += debt.newGap < 0.51 ? 0 : debt.newGap;
      taxable += accumSurplus;
      taxableBasis += accumSurplus + (solve.brokerageIncome || 0);
      totalTaxesPaid += tax;
      // IRMAA's 2-year lookback: record MAGI only when salaries make it
      // complete; otherwise keep the same-year fallback (see the individual
      // engine note).
      if (salariesKnown)
        coupleMagiByYear[year] = solve.ordIncome + solve.realizedGain + extraGain;

      primaryState.b401k =
        primaryState.b401k * (1 + rates.employer) +
        primary401kApplied +
        primaryMatchApplied;
      spouseState.b401k =
        spouseState.b401k * (1 + rates.employer) +
        spouse401kApplied +
        spouseMatchApplied;
      if (accumUnmet < 0.51) {
        primaryState.b401k += schedule.additional?.primaryRepayment || 0;
        spouseState.b401k += schedule.additional?.spouseRepayment || 0;
      }
      primaryState.bTradIra *= 1 + rates.ira;
      spouseState.bTradIra *= 1 + rates.ira;
      primarySeppState.balance *= 1+marketReturn; spouseSeppState.balance *= 1+marketReturn;
    primaryState.bRoth *= 1 + rates.roth;
      primaryPlanRoth.balance = primaryPlanRoth.balance*(1+rates.roth)+primarySplit.roth;
      primaryPlanRoth.basis += primarySplit.roth;
      if (primarySplit.roth > 0 && primaryPlanRoth.firstYear == null) primaryPlanRoth.firstYear=year;
      spouseState.bRoth *= 1 + rates.roth;
      spousePlanRoth.balance = spousePlanRoth.balance*(1+rates.roth)+spouseSplit.roth;
      spousePlanRoth.basis += spouseSplit.roth;
      if (spouseSplit.roth > 0 && spousePlanRoth.firstYear == null) spousePlanRoth.firstYear=year;
      primaryState.bHsa = primaryState.bHsa * (1 + rates.hsa) + primaryHsaApplied;
      spouseState.bHsa = spouseState.bHsa * (1 + rates.hsa) + spouseHsaApplied;
      cash *= 1 + cashReturn;
      taxable = taxable * (1 + taxableReturn(rates.taxable));
      depositSavings(solve.iraRecovered);

      if (gifts) {
        cash += gifts.closingCash;
        taxable += gifts.closingTaxable;
        taxableBasis += gifts.closingTaxable;
      }
      const total = totalAssets() + (gifts?.stocks || 0) + (gifts?.retirement || 0);
      priorPriorYearEndTotal = priorYearEndTotal;
      priorYearEndTotal = total;
      yearlyData.push({
        year,
        age: primaryAge,
        primaryAge,
        spouseAge,
        phase: "accumulation",
        inheritanceReceived: schedule.inheritance,
        spending: workingSpend,
        schedule, ...ledger, grossSalary, ficaTax, wages:wageCash, excludedEstate, filingStatus,
        partTime: 0,
        ss: ssPrimaryAccum + ssSpouseAccum,
        taxableWages: Math.round(primarySalaryTaxAccum+spouseSalaryTaxAccum),
        pension: pensionPrimaryAccum + pensionSpouseAccum,
        netNeed: workingSpend - wageCash - accumIncome + seppIncomes.primary + seppIncomes.spouse,
        grossWithdrawal: Math.round(grossWithdrawal + seppIncomes.primary + seppIncomes.spouse),
        fromCash: Math.round(w.cash),
        fromTaxable: Math.round(w.taxable),
        from401k: Math.round(w.primary401k + w.spouse401k),
        fromIra: Math.round(w.primaryIra + w.spouseIra + seppIncomes.primary + seppIncomes.spouse),
        fromRoth: Math.round(w.primaryRoth + w.spouseRoth),
        hsaWithdrawal: 0,
        conversion: 0,
        // Incremental over the salary-only baseline; full-year MAGI (incl.
        // taxable wages) is in `magi`.
        tax: incrementalTax, fullYearTax: tax,
        ...incrementalTaxes(solve.breakdown, salaryBreakdown),
        strategy: "Accumulating",
        calculationValid: solve.converged,
        calculationNotice: solve.converged ? null : "We could not work out the exact tax for this year.",
        cash: Math.round(cash),
        taxable: Math.round(taxable + (gifts?.stocks || 0)),
        ...(gifts && {inherited: Math.round(gifts.retirement), inheritedBasisEnd:gifts.annuityBasis, inheritedContracts:inheritedPositions(gifts),
          inheritedRmdAmount:Math.round(gifts.required)}),
        k401: Math.round(primaryState.b401k + spouseState.b401k),
        tradIra: Math.round(primaryState.bTradIra + spouseState.bTradIra + primarySeppState.balance + spouseSeppState.balance),
        iraBasis:primaryState.iraBasis+spouseState.iraBasis,
        iraOwners:iraOwners(),
      seppIncome: Math.round(seppIncomes.primary + seppIncomes.spouse),
      seppBalance: Math.round(primarySeppState.balance + spouseSeppState.balance),
        roth: Math.round(primaryState.bRoth + spouseState.bRoth + primaryPlanRoth.balance + spousePlanRoth.balance),
        hsa: Math.round(primaryState.bHsa + spouseState.bHsa),
        total: Math.round(total),
        rmdAmount: Math.round(primaryAccumRmd + spouseAccumRmd + primaryAccumPlanRmd + spouseAccumPlanRmd),
        realizedGain: Math.round(solve.realizedGain + extraGain),
        taxableSs: Math.round(solve.taxableSs),
        magi: Math.round(solve.ordIncome + solve.realizedGain + extraGain),
        taxableBasisEnd: Math.round(taxableBasis + (gifts?.stockBasis || 0)),
        additionalSavings:primaryAdditionalSavings+spouseAdditionalSavings,
        additionalSavingsRequested:primarySaving.requested+spouseSaving.requested,
        realizedLoss:Math.max(0,basisReduction-w.taxable),
        irmaaSurcharge: 0,
        irmaaTriggered: false,
        acaSubsidy: 0,
        earlyPenalty: solve.earlyPenalty,
        cashFloor: 0,
        reserveUsed: Math.round(w.reserveUsed || 0),
        debtPayment: Math.round(upfrontPayment + debtPayment),
        debtInterest: Math.round(debtInterest),
        debtBalance: Math.round(unpaidDebt),
        unpaidInstallment: Math.round(debt.unpaidInstallment),
        unmetCashFlow: Math.round(debt.newGap),
        // After-tax forced-flow remainder reinvested into Taxable (not Cash).
        surplusToTaxable: Math.round(accumSurplus),
        ownerDetails: {
          primary: {
            name: primary.name,
            employerPlanLabel: primary.employerPlanLabel || "401k",
            from401k: Math.round(w.primary401k),
            fromIra: Math.round(w.primaryIra + seppIncomes.primary),
            fromRoth: Math.round(w.primaryRoth),
            contribution401kApplied: Math.round(primary401kApplied + primarySplit.roth),
          contributionRoth401kApplied: Math.round(primarySplit.roth),
            contributionMatchApplied: Math.round(primaryMatchApplied),
            contributionHsaApplied: Math.round(primaryHsaApplied),
            rmdAmount: Math.round(primaryAccumRmd + primaryAccumPlanRmd),
            ss: ssPrimaryAccum,
            benefits: primaryBenefit,
            pension: pensionPrimaryAccum,
          },
          spouse: {
            name: spouse.name,
            employerPlanLabel: spouse.employerPlanLabel || "403b",
            from401k: Math.round(w.spouse401k),
            fromIra: Math.round(w.spouseIra + seppIncomes.spouse),
            fromRoth: Math.round(w.spouseRoth),
            contribution401kApplied: Math.round(spouse401kApplied + spouseSplit.roth),
          contributionRoth401kApplied: Math.round(spouseSplit.roth),
            contributionMatchApplied: Math.round(spouseMatchApplied),
            contributionHsaApplied: Math.round(spouseHsaApplied),
            rmdAmount: Math.round(spouseAccumRmd + spouseAccumPlanRmd),
            ss: ssSpouseAccum,
            benefits: spouseBenefit,
            pension: pensionSpouseAccum,
          },
        },
      });
      continue;
    }

    const primaryMedical = medicalSchedule(primary, primaryAge, year, schedule.healthFactor, primaryAlive);
    const spouseMedical = medicalSchedule(spouse, spouseAge, year, schedule.healthFactor, spouseAlive);
    schedule.medical = [primaryMedical, spouseMedical];
    const lifestyleSpending = Math.round((annualLifestyle * (bothAlive - beforeFirstRetirement)
      + survivorSpending) * inflMult);
    if (schedule.calendar) schedule.calendar.retirement = lifestyleSpending;
    const workingCosts = Math.round((shared.workingExpenses || 0) * beforeFirstRetirement * inflMult);
    // Flexible spending cuts discretionary lifestyle only — see the
    // individual-engine note (a whole-spending cut was absorbed by the HSA
    // offset and never reduced the portfolio draw).
    let flexCut = 0;
    if (useFlexibleSpending && priorPriorYearEndTotal > 0 && yearsFromRetirement > 0) {
      const yoyChange =
        (priorYearEndTotal - priorPriorYearEndTotal) / priorPriorYearEndTotal;
      if (yoyChange < -(shared.flexibleTriggerRate ?? .15)) flexCut = Math.round(lifestyleSpending * (shared.flexibleCutRate ?? .1));
    }
    if (budget && flexCut) {
      const floor = budget.essential * (bothAlive - beforeFirstRetirement)
        + (shared.survivorBaseExpenses ?? budget.essential) * survivorFraction;
      flexCut = Math.min(flexCut,Math.max(0,lifestyleSpending - Math.round(floor * inflMult)));
    }
    const lifestyleAfterFlex = lifestyleSpending + workingCosts - flexCut + debtDue + schedule.costs;
    let spending = Math.round(
      lifestyleAfterFlex + primaryMedical.total + spouseMedical.total,
    );

    // Staggered retirement: a spouse who has not yet retired keeps earning
    // while the household is already in distribution mode. Gross salary is
    // entered in today's dollars and inflates with household inflation.
    // Two wage figures per spouse:
    //  - TAXABLE wages (primaryWage/spouseWage): gross minus pre-tax 401k/
    //    HSA contributions. Feeds the solver's ordinary income, provisional
    //    income, and MAGI. Employee FICA is NOT income-tax-deductible, so it
    //    stays inside this base.
    //  - SPENDABLE wages (…WageCash): taxable wages minus employee FICA
    //    (6.2% OASDI to the wage base + 1.45% Medicare, computed in
    //    fundPersonContributions) minus this household's 0.9% Additional
    //    Medicare Tax above $250K joint or $200K survivor (statutory,
    //    not indexed), allocated pro-rata. Feeds household income available
    //    for spending. Contributions were already capped so that
    //    HSA + FICA + deferral never exceed salary — spendable cash is
    //    exact, not floored.
    const primaryFicaBase = primaryFunding.ficaBase + primaryPartTime;
    const spouseFicaBase = spouseFunding.ficaBase + spousePartTime;
    const combinedFicaBase = primaryFicaBase + spouseFicaBase;
    const additionalMedicare =
      0.009 * Math.max(0, combinedFicaBase - additionalMedicareThreshold);
    const primaryFica =
      employeeFica(primaryFicaBase, year, shared.inflation) +
      (combinedFicaBase > 0
        ? additionalMedicare * (primaryFicaBase / combinedFicaBase)
        : 0);
    const spouseFica =
      employeeFica(spouseFicaBase, year, shared.inflation) +
      (combinedFicaBase > 0
        ? additionalMedicare * (spouseFicaBase / combinedFicaBase)
        : 0);
    const primaryWage = primaryWork
      ? Math.max(
          0,
          primarySalaryNominal - primary401kApplied - primaryHsaApplied,
        )
      : 0;
    const spouseWage = spouseWork
      ? Math.max(0, spouseSalaryNominal - spouse401kApplied - spouseHsaApplied)
      : 0;
    const additionalRate = combinedFicaBase > 0 ? additionalMedicare / combinedFicaBase : 0;
    const primarySalaryTax = primaryFunding.fica + primaryFunding.ficaBase * additionalRate;
    const spouseSalaryTax = spouseFunding.fica + spouseFunding.ficaBase * additionalRate;
    const primaryAvailable = primaryWage - primarySalaryTax - primarySplit.roth;
    const primaryPartTimeCash = primaryPartTime - (primaryFica - primarySalaryTax);
    const spouseAvailable = spouseWage - spouseSalaryTax - spouseSplit.roth;
    const spousePartTimeCash = spousePartTime - (spouseFica - spouseSalaryTax);

    const salaryOnlyTax = primaryWage + spouseWage > 0 ? totalTax(primaryWage + spouseWage, 0, year,
      0, shared.inflation, 0, 0, Number(primaryAge>=65 && !!primaryAlive) + Number(spouseAge>=65 && !!spouseAlive),
      filingStatus, 0, schedule.stateRate, null, jointReturn) : 0;
    const ledger = workingLedger(shared, primaryAvailable + spouseAvailable, salaryOnlyTax,
      primaryAdditionalSavings + spouseAdditionalSavings, debtDue + schedule.costs,
      spending - debtDue - schedule.costs, inflMult, Math.max(primaryWork, spouseWork), beforeFirstRetirement);
    const retirementWages = ledger.wagesAvailable;
    const available = primaryAvailable + spouseAvailable - primaryAdditionalSavings - spouseAdditionalSavings;
    const primaryWageCash = available > 0 ? retirementWages * (primaryAvailable - primaryAdditionalSavings) / available : 0;
    const spouseWageCash = retirementWages - primaryWageCash;
    const retiredPartTime = primaryPartTimeCash + spousePartTimeCash;

    // RMDs use start-of-year balances, which equal the prior December 31
    // balances now that growth is applied once at the end of each year.
    // Still-working exception (per spouse): the current employer's 401k has
    // no RMD until the year that spouse retires — only the Traditional IRA
    // is RMD-subject while they work. (Not modeled: 5% owners, who get no
    // exception.) Matches the accumulation-branch treatment.
    const primaryPlanDue = employerPlanRmd(primary,primaryAge,year,primaryState.b401k,()=>primaryDivisor(true));
    const spousePlanDue = employerPlanRmd(spouse,spouseAge,year,spouseState.b401k,()=>spouseDivisor(true));
    const primaryIraDue = primaryAge>=primary.rmdStartAge ? primaryState.bTradIra/primaryDivisor(false):0;
    const spouseIraDue = spouseAge>=spouse.rmdStartAge ? spouseState.bTradIra/spouseDivisor(false):0;
    const primaryRmd = primaryPlanDue+primaryIraDue;
    const spouseRmd = spousePlanDue+spouseIraDue;
    const primaryGift = primaryAlive ? charitableGift(primary,primaryAge,primaryState.bTradIra-primaryState.iraBasis,shared.annualQcd,year,shared.inflation) : 0;
    const spouseGift = spouseAlive ? charitableGift(spouse,spouseAge,spouseState.bTradIra-spouseState.iraBasis,shared.spouseQcd,year,shared.inflation) : 0;
    const qcd = primaryGift + spouseGift;
    const iraDue = {
      primary: Math.max(0,primaryIraDue-primaryGift),
      spouse: Math.max(0,spouseIraDue-spouseGift),
    };
    primaryState.bTradIra -= primaryGift;
    spouseState.bTradIra -= spouseGift;
    const primaryTarget = personConversionTarget(primary,primaryAge,inflMult,year);
    const spouseTarget = personConversionTarget(spouse,spouseAge,inflMult,year);
    const primaryPlanConversion = Math.min(primaryTarget,Math.max(0,primaryState.b401k-primaryPlanDue));
    const spousePlanConversion = Math.min(spouseTarget,Math.max(0,spouseState.b401k-spousePlanDue));
    const iraConversion = {
      primary:Math.min(primaryTarget-primaryPlanConversion,Math.max(0,primaryState.bTradIra-iraDue.primary)),
      spouse:Math.min(spouseTarget-spousePlanConversion,Math.max(0,spouseState.bTradIra-iraDue.spouse)),
    };
    const primaryConversion = primaryPlanConversion + iraConversion.primary;
    const spouseConversion = spousePlanConversion + iraConversion.spouse;

    const hsaPrimary = eligibleExpenses(primary, primaryMedical);
    const hsaSpouse = eligibleExpenses(spouse, spouseMedical);
    let hsaAllocation = coupleQualifiedHsa(primaryState.bHsa,spouseState.bHsa,hsaPrimary,hsaSpouse,primaryAge,spouseAge,inflMult,Math.max(0,spending-lifestyleAfterFlex));
    let totalPrimaryHsaWithdrawal = hsaAllocation.primary;
    let totalSpouseHsaWithdrawal = hsaAllocation.spouse;
    let hsaWithdrawal = hsaAllocation.total;

    const incomeTotal = seppIncomes.primary + seppIncomes.spouse +
      primaryWageCash +
      spouseWageCash +
      primaryPartTimeCash +
      spousePartTimeCash +
      primarySs +
      spouseSs +
      primaryPension +
      spousePension;
    // Rule of 55 per spouse: separation from service at 55+ exempts that
    // spouse's 401k (never IRAs) from the §72(t) early-withdrawal penalty.
    const couplePenaltyFree401k = {
      primary: primary.currentEmployerPlan !== false && primary.retirementAge >= 55,
      spouse: spouse.currentEmployerPlan !== false && spouse.retirementAge >= 55,
    };
    // Cash is a shared bucket, so the cash strategy and inflation-adjusted
    // reserve floor come from shared household settings.
    const coupleCashPolicy = {
      strategy: shared.cashStrategy || "cashFirst",
      reserveNominal:
        (shared.cashStrategy || "cashFirst") === "cashFirst"
          ? 0
          : Math.round(Math.max(0, shared.cashReserveFloor || 0) * inflMult),
      allowReserve: !!shared.allowReserveAsLastResort,
    };
    // Taxable interest on the shared Cash/HYSA balance (start-of-year).
    const coupleCashInterest = Math.max(0, cash * cashReturn);
    // Debt-payoff LTCG (time zero) is taxed in this first distribution year,
    // then cleared so it applies only once.

    // Withdrawal-eligible employer-plan balances: a still-working spouse's
    // current-employer 401k is not withdrawable (in-service withdrawals are
    // not modeled), so the waterfall must never see it — mirrors the RMD
    // still-working exception above. Their Traditional IRA and Roth remain
    // reachable.
    const primary401kAvailable = primaryRetired || primary.currentEmployerPlan===false
      ? Math.max(0, primaryState.b401k - primaryPlanConversion)
      : employerPlanRmd(primary,primaryAge,year,primaryState.b401k,rmdDivisor);
    const spouse401kAvailable = spouseRetired || spouse.currentEmployerPlan===false
      ? Math.max(0, spouseState.b401k - spousePlanConversion)
      : employerPlanRmd(spouse,spouseAge,year,spouseState.b401k,rmdDivisor);
    // Signed net cash flow (see the individual engine): negative when
    // recurring household income exceeds spending. The solver floors the
    // withdrawal at zero; the after-tax surplus is swept to shared cash below.
    const sticker = primaryMedical.pre + spouseMedical.pre;
    const coverage = shared.useAcaSubsidyEstimate && sticker > 0 ? acaCoverage(shared, primaryMedical, spouseMedical) : null;
    const medicareEnrollees = medicareFraction(primary, primaryAge, year, primaryAlive) +
      medicareFraction(spouse, spouseAge, year, spouseAlive);
    const priced = solveCoverage({
      ceiling: coverage?.acaEligible ? sticker : 0,
      evaluate: (credit, extra) => {
        const cost = Math.max(0, Math.round(spending + extra - credit));
        const allocation = coupleQualifiedHsa(primaryState.bHsa,spouseState.bHsa,hsaPrimary,hsaSpouse,
          primaryAge,spouseAge,inflMult,Math.max(0,cost-lifestyleAfterFlex));
        const netNeed = cost - allocation.total - incomeTotal;
        const solve = solveCoupleGrossedUpWithdrawals({
            filingStatus, alive, seppIncomes, recaptureTax,
            planRothAccounts: {primary: primaryRetired ? primaryPlanRoth : null, spouse: spouseRetired ? spousePlanRoth : null},
            taxableHsaAvailable: {primary: Math.max(0,primaryState.bHsa-allocation.primary), spouse: Math.max(0,spouseState.bHsa-allocation.spouse)},
          netNeed,
          state: {
            cash,
            taxable,
            taxableBasis,
            primary401k: primary401kAvailable,
            spouse401k: spouse401kAvailable,
            primaryTradIra: primaryState.bTradIra-iraConversion.primary,
            spouseTradIra: spouseState.bTradIra-iraConversion.spouse,
            iraBasis:{primary:primaryState.iraBasis,spouse:spouseState.iraBasis},iraRate:rates.ira,
            iraDeposit:{primary:primarySaving.ira,spouse:spouseSaving.ira},iraConversion,
            seppEnd:{primary:primarySeppState.balance*(1+marketReturn),spouse:spouseSeppState.balance*(1+marketReturn)},
            primaryRoth: primaryState.bRoth,
            spouseRoth: spouseState.bRoth,
          },
          preHouseholdSs: primarySs + spouseSs <= 0,
          conversions: { primary: primaryConversion, spouse: spouseConversion },
          rmds:{primary:{ira:iraDue.primary,k401:primaryPlanDue},spouse:{ira:iraDue.spouse,k401:spousePlanDue}},
          ssTaxStatus:jointReturn ? 'mfj':'single',
          incomes: {
            primaryWage,
            spouseWage,
            primaryPartTime,
            spousePartTime,
            primarySs,
            spouseSs,
            primaryPension,
            spousePension,
            primaryPensionNyExempt: primary.pensionNyExempt,
            spousePensionNyExempt: spouse.pensionNyExempt,
          },
          year,
          ages: { primary: primaryAge, spouse: spouseAge },
          inflation: market?.indexRate ?? shared.inflation,
          penaltyFree401k: couplePenaltyFree401k,
          cashPolicy: coupleCashPolicy,
          rothLayers: coupleRothLayers,
          interestIncome: coupleCashInterest,
          cashRate: cashReturn, taxableOrdinaryYield: shared.taxableOrdinaryYield || 0,
          surplusEarnsCashInterest: !shared.reinvestSurplus,
          stateRate: schedule.stateRate,
          bequests: schedule.bequests, additionalRealizedGain: extraGain,
        });
        const magi = solve.ordIncome + solve.realizedGain + extraGain;
        return {solve, allocation, cost, netNeed, magi, acaIncome:magi+Math.max(0,primarySs+spouseSs-solve.taxableSs)};
      },
      surcharge: ({magi}) => medicareEnrollees ? computeIrmaaSurcharge(
        shared.irmaaApprovedMagi?.[year] ?? coupleMagiByYear[year-2] ?? magi, year,
        shared.inflation, medicareEnrollees, irmaaStatus(shared,year,deathYear)) : 0,
      credit: ({acaIncome}) => coverage ? Math.max(0,sticker-estimateAcaHealthcareCost(
        sticker, acaIncome, year > deathYear ? Math.max(1,shared.householdSize-1) : shared.householdSize,
        year, shared.inflation, coverage)) : 0,
    });
    const { solve, netNeed, irmaaSurcharge, acaSubsidy, acaConverged, irmaaConverged } = priced;
    spending = priced.cost;
    hsaAllocation = priced.allocation;
    totalPrimaryHsaWithdrawal = hsaAllocation.primary;
    totalSpouseHsaWithdrawal = hsaAllocation.spouse;
    hsaWithdrawal = hsaAllocation.total;

    const { withdrawals } = solve;
    const tax = solve.tax;
    const realizedGain = solve.realizedGain;
    const basisReduction = basisSold(withdrawals.taxable,taxable,taxableBasis);

    const fundingTrace = options.explainFunding ? {
      strategy: coupleCashPolicy.strategy, preSs: primarySs + spouseSs <= 0, couple: true,
      order: fundingOrder(coupleCashPolicy.strategy, primarySs + spouseSs <= 0, true,solve),
      reserve: coupleCashPolicy.reserveNominal, reserveAllowed: coupleCashPolicy.allowReserve,
      cashBefore: cash, configuredReserve: Math.max(0, shared.cashReserveFloor || 0) * inflMult,
      spending, healthcare: Math.max(0, spending-lifestyleAfterFlex), tax,
      income: [['Salary after contributions and payroll tax',primaryWageCash+spouseWageCash],
        ['Part-time pay after payroll tax',retiredPartTime],
        ['Social Security',primarySs+spouseSs],['Pension',primaryPension+spousePension]],
      accounts: [
        fundingAccount('cash','Shared cash / HYSA',Math.max(0,cash-coupleCashPolicy.reserveNominal),withdrawals.cash,0,'reserve'),
        fundingAccount('taxable','Shared taxable brokerage',taxable,withdrawals.taxable),
        ...[
          ['primary',primary,primaryAge,primaryState,primary401kAvailable,primaryConversion,primaryRetired,primaryPlanRoth,totalPrimaryHsaWithdrawal,seppIncomes.primary],
          ['spouse',spouse,spouseAge,spouseState,spouse401kAvailable,spouseConversion,spouseRetired,spousePlanRoth,totalSpouseHsaWithdrawal,seppIncomes.spouse],
        ].flatMap(([key,person,personAge,personState,planAvailable,converted,retired,planRoth,medicalHsa,sepp]) => {
          const owner = `${key === 'primary' ? 'Primary' : 'Spouse'}${person.name && !['Primary','Spouse'].includes(person.name) ? ` (${person.name})` : ''}`;
          return [
            fundingAccount(`${key}401k`,`${owner} ${person.employerPlanLabel || 'employer plan'}`,planAvailable,withdrawals[`${key}401k`],key==='primary'?primaryPlanDue:spousePlanDue,!retired && person.currentEmployerPlan !== false ? 'working-plan' : ''),
            fundingAccount(`${key}Ira`,`${owner} traditional IRA`,personState.bTradIra-iraConversion[key],withdrawals[`${key}Ira`],iraDue[key]),
            fundingAccount(`${key}Roth`,`${owner} Roth IRA`,personState.bRoth+converted,withdrawals[`${key}Roth`]),
            fundingAccount(`${key}PlanRoth`,`${owner} employer Roth`,retired ? planRoth.balance : 0,withdrawals[`${key}PlanRoth`] || 0,0,!retired ? 'working-roth' : ''),
            fundingAccount(`${key}TaxableHsa`,`${owner} HSA for other costs`,personAge >= 65 ? Math.max(0,personState.bHsa-medicalHsa) : 0,withdrawals[`${key}Hsa`] || 0,0,personAge < 65 ? 'hsa-age' : ''),
            fundingAccount(`${key}MedicalHsa`,`${owner} HSA for eligible healthcare`,medicalHsa,medicalHsa,medicalHsa,'medical'),
            fundingAccount(`${key}Sepp`,`${owner} scheduled SEPP`,sepp,sepp,sepp,'scheduled'),
          ];
        }),
      ],
    } : null;

    cash = Math.max(0, cash - withdrawals.cash);
    taxable = Math.max(0, taxable - withdrawals.taxable);
    taxableBasis = Math.max(0, taxableBasis - basisReduction);
    primaryState.b401k = Math.max(
      0,
      primaryState.b401k - withdrawals.primary401k - primaryPlanConversion,
    );
    spouseState.b401k = Math.max(
      0,
      spouseState.b401k - withdrawals.spouse401k - spousePlanConversion,
    );
    primaryState.bTradIra = Math.max(0,primaryState.bTradIra-withdrawals.primaryIra-iraConversion.primary);
    spouseState.bTradIra = Math.max(0,spouseState.bTradIra-withdrawals.spouseIra-iraConversion.spouse);
    commitRothConversion(coupleRothLayers.primary,primaryConversion,year,
      solve.iraRecovered.primary*iraConversion.primary/(withdrawals.primaryIra+iraConversion.primary+seppIncomes.primary || 1));
    commitRothConversion(coupleRothLayers.spouse,spouseConversion,year,
      solve.iraRecovered.spouse*iraConversion.spouse/(withdrawals.spouseIra+iraConversion.spouse+seppIncomes.spouse || 1));
    consumeRothLayers(withdrawals.primaryRoth, coupleRothLayers.primary);
    consumeRothLayers(withdrawals.spouseRoth, coupleRothLayers.spouse);
    primaryState.bRoth = Math.max(
      0,
      primaryState.bRoth + primaryConversion - withdrawals.primaryRoth,
    );
    spouseState.bRoth = Math.max(
      0,
      spouseState.bRoth + spouseConversion - withdrawals.spouseRoth,
    );
    primaryState.bHsa = Math.max(0, primaryState.bHsa - totalPrimaryHsaWithdrawal - (withdrawals.primaryHsa || 0));
    spouseState.bHsa = Math.max(0, spouseState.bHsa - totalSpouseHsaWithdrawal - (withdrawals.spouseHsa || 0));

    const grossWithdrawal =
      withdrawals.cash +
      withdrawals.taxable +
      withdrawals.primary401k +
      withdrawals.spouse401k +
      withdrawals.primaryIra +
      withdrawals.spouseIra +
      withdrawals.primaryRoth +
      withdrawals.spouseRoth + (withdrawals.primaryHsa || 0) + (withdrawals.spouseHsa || 0) + (withdrawals.primaryPlanRoth || 0) + (withdrawals.spousePlanRoth || 0);
    // Forced draws above the need AND after-tax recurring-income surplus
    // (netNeed < 0) both land in shared cash — matches the individual engine.
    const surplusFromRmd = Math.max(0, grossWithdrawal - (netNeed + tax));
    if (shared.reinvestSurplus) { taxable += surplusFromRmd; taxableBasis += surplusFromRmd; }
    else cash += surplusFromRmd;
    const unmetCashFlow = Math.max(0, netNeed + tax - grossWithdrawal);
    const debtPayment = Math.max(0, debtDue - unmetCashFlow);
    unpaidDebt -= debtPayment;
    const debt = trackDebt(debtDue, unmetCashFlow, unpaidDebt);
    totalUnmetCashFlow += debt.newGap < 0.51 ? 0 : debt.newGap;

    for (const [key,account] of [['primary',primaryPlanRoth],['spouse',spousePlanRoth]]) {
      const amount = withdrawals[`${key}PlanRoth`] || 0;
      account.basis *= 1-amount/Math.max(1,account.balance);
      account.balance = Math.max(0,account.balance-amount);
    }
    cash *= 1 + cashReturn;
    taxable *= 1 + taxableReturn(rates.taxable);
    taxableBasis += solve.brokerageIncome || 0;
    primaryState.b401k =
      primaryState.b401k * (1 + rates.employer) +
      primary401kApplied +
      primaryMatchApplied;
    spouseState.b401k =
      spouseState.b401k * (1 + rates.employer) +
      spouse401kApplied +
      spouseMatchApplied;
    if (unmetCashFlow < 0.51) {
      primaryState.b401k += schedule.additional?.primaryRepayment || 0;
      spouseState.b401k += schedule.additional?.spouseRepayment || 0;
    }
    primaryState.bTradIra *= 1 + rates.ira;
    spouseState.bTradIra *= 1 + rates.ira;
    primarySeppState.balance *= 1+marketReturn; spouseSeppState.balance *= 1+marketReturn;
    primaryState.bRoth *= 1 + rates.roth;
      primaryPlanRoth.balance = primaryPlanRoth.balance*(1+rates.roth)+primarySplit.roth;
      primaryPlanRoth.basis += primarySplit.roth;
      if (primarySplit.roth > 0 && primaryPlanRoth.firstYear == null) primaryPlanRoth.firstYear=year;
    spouseState.bRoth *= 1 + rates.roth;
      spousePlanRoth.balance = spousePlanRoth.balance*(1+rates.roth)+spouseSplit.roth;
      spousePlanRoth.basis += spouseSplit.roth;
      if (spouseSplit.roth > 0 && spousePlanRoth.firstYear == null) spousePlanRoth.firstYear=year;
    primaryState.bHsa = primaryState.bHsa * (1 + rates.hsa) + primaryHsaApplied;
    spouseState.bHsa = spouseState.bHsa * (1 + rates.hsa) + spouseHsaApplied;
    depositSavings(solve.iraRecovered);

    totalTaxesPaid += tax;
    totalConverted += primaryConversion + spouseConversion;
    if (salariesKnown) coupleMagiByYear[year] = solve.ordIncome + realizedGain + extraGain;

    if (gifts) {
      cash += gifts.closingCash;
      taxable += gifts.closingTaxable;
      taxableBasis += gifts.closingTaxable;
    }
    const total = totalAssets() + (gifts?.stocks || 0) + (gifts?.retirement || 0);
    priorPriorYearEndTotal = priorYearEndTotal;
    priorYearEndTotal = total;
    // Unmet cash flow is evaluated cumulatively after the loop.

    let phase = "bridge";
    if (primarySs + spouseSs > 0) phase = "ss";
    else if (primaryAge >= 65 || spouseAge >= 65) phase = "medicare";
    else if (primaryAge >= 60 || spouseAge >= 60) phase = "mid";

    yearlyData.push({
      year,
      filingStatus,
      primaryAlive: primaryAlive>0, spouseAlive: spouseAlive>0,
      age: primaryAge,
      primaryAge,
      spouseAge,
      phase,
      schedule, qcd,
      inheritanceReceived: schedule.inheritance,
      ...solve.breakdown,
      spending,
      // Spendable (after employee FICA); taxable wages appear inside magi.
      retirementWages, retiredPartTime,
      ...ledger, grossSalary, excludedEstate,
      taxableWages: primaryWage + spouseWage,
      wages: Math.round(retirementWages),
      ficaTax: Math.round(primaryFica + spouseFica),
      partTime: retiredPartTime,
      partTimeGross: primaryPartTime + spousePartTime,
      ss: primarySs + spouseSs,
      pension: primaryPension + spousePension,
      netNeed,
      grossWithdrawal: Math.round(grossWithdrawal + seppIncomes.primary + seppIncomes.spouse + hsaWithdrawal),
      fromCash: Math.round(withdrawals.cash),
      fromTaxable: Math.round(withdrawals.taxable),
      from401k: Math.round(withdrawals.primary401k + withdrawals.spouse401k),
      fromIra: Math.round(withdrawals.primaryIra + withdrawals.spouseIra + seppIncomes.primary + seppIncomes.spouse),
      fromRoth: Math.round(withdrawals.primaryRoth + withdrawals.spouseRoth + (withdrawals.primaryPlanRoth || 0) + (withdrawals.spousePlanRoth || 0)),
      fromRoth401k: Math.round(withdrawals.primaryPlanRoth + withdrawals.spousePlanRoth),
      hsaWithdrawal: Math.round(hsaWithdrawal + (withdrawals.primaryHsa || 0) + (withdrawals.spouseHsa || 0)),
      taxableHsaWithdrawal: Math.round((withdrawals.primaryHsa || 0) + (withdrawals.spouseHsa || 0)),
      conversion: Math.round(primaryConversion + spouseConversion),
      tax,
      strategy: "Couple household plan",
      cash: Math.round(cash),
      taxable: Math.round(taxable + (gifts?.stocks || 0)),
      ...(gifts && {inherited: Math.round(gifts.retirement), inheritedBasisEnd:gifts.annuityBasis, inheritedContracts:inheritedPositions(gifts),
        inheritedRmdAmount:Math.round(gifts.required)}),
      k401: Math.round(primaryState.b401k + spouseState.b401k),
      tradIra: Math.round(primaryState.bTradIra + spouseState.bTradIra + primarySeppState.balance + spouseSeppState.balance),
      iraBasis:primaryState.iraBasis+spouseState.iraBasis,
      iraOwners:iraOwners(),
      seppIncome: Math.round(seppIncomes.primary + seppIncomes.spouse),
      seppBalance: Math.round(primarySeppState.balance + spouseSeppState.balance),
      roth: Math.round(primaryState.bRoth + spouseState.bRoth + primaryPlanRoth.balance + spousePlanRoth.balance),
      hsa: Math.round(primaryState.bHsa + spouseState.bHsa),
      total: Math.round(total),
      rmdAmount: Math.round(primaryRmd + spouseRmd),
      realizedGain: Math.round(realizedGain + extraGain),
      taxableSs: Math.round(solve.taxableSs),
      magi: Math.round(solve.ordIncome + realizedGain + extraGain),
      taxableBasisEnd: Math.round(taxableBasis + (gifts?.stockBasis || 0)),
      additionalSavings:primaryAdditionalSavings+spouseAdditionalSavings,
      additionalSavingsRequested:primarySaving.requested+spouseSaving.requested,
      realizedLoss:Math.max(0,basisReduction-withdrawals.taxable),
      irmaaSurcharge: Math.round(irmaaSurcharge),
      irmaaTriggered: irmaaSurcharge > 0,
      acaSubsidy: Math.round(acaSubsidy),
      taxStep: solve.residual < -.01,
      multipleCredits: priced.multiple,
      lowMarketplaceIncome: !!coverage && reviewMarketplaceIncome(schedule,priced.acaIncome,
        year>deathYear ? Math.max(1,shared.householdSize-1) : shared.householdSize,year,shared.inflation),
      flexCut, medicalCost: Math.max(0,spending-lifestyleAfterFlex),
      calculationValid: solve.converged && acaConverged && irmaaConverged,
      calculationNotice: !irmaaConverged ? "We could not work out the Medicare surcharge for this year." : !acaConverged ? "We could not work out Marketplace premium assistance for this year, so we used the full premium." : !solve.converged ? "We could not work out the exact tax for this year." : null,
      earlyPenalty: solve.earlyPenalty,
      cashFloor: coupleCashPolicy.reserveNominal,
      reserveUsed: Math.round(withdrawals.reserveUsed || 0),
      debtPayment: Math.round(upfrontPayment + debtPayment),
      debtInterest: Math.round(debtInterest),
      debtBalance: Math.round(unpaidDebt),
      unpaidInstallment: Math.round(debt.unpaidInstallment),
      unmetCashFlow: Math.round(debt.newGap),
      // RMD excess over spending + tax, deposited into shared cash (same
      // sweep as the single engine) — surfaced so cash growth is explainable.
      surplusToCash:shared.reinvestSurplus ? 0 : Math.round(surplusFromRmd),
      surplusToTaxable:shared.reinvestSurplus ? Math.round(surplusFromRmd) : 0,
      iraConversion, iraRecovered:solve.iraRecovered,
      ownerDetails: {
        primary: {
          name: primary.name,
          employerPlanLabel: primary.employerPlanLabel || "401k",
          from401k: Math.round(withdrawals.primary401k),
          fromIra: Math.round(withdrawals.primaryIra + seppIncomes.primary),
          fromRoth: Math.round(withdrawals.primaryRoth + withdrawals.primaryPlanRoth),
          fromRoth401k: Math.round(withdrawals.primaryPlanRoth),
          hsaWithdrawal: Math.round(totalPrimaryHsaWithdrawal + withdrawals.primaryHsa),
          taxableHsaWithdrawal: Math.round(withdrawals.primaryHsa),
          conversion: Math.round(primaryConversion),
          rmdAmount: Math.round(primaryRmd),
          ss: primarySs,
          benefits: primaryBenefit,
          pension: primaryPension,
          partTime: primaryPartTime,
          retirementWages: primaryWageCash,
          retiredPartTime: primaryPartTimeCash,
          wages: Math.round(primaryWageCash),
          fica: Math.round(primaryFica),
          // Still-working spouse contributions continue during staggered
          // years (funded from salary; see fundPersonContributions).
          contribution401kApplied: Math.round(primary401kApplied + primarySplit.roth),
          contributionRoth401kApplied: Math.round(primarySplit.roth),
          contributionMatchApplied: Math.round(primaryMatchApplied),
          contributionHsaApplied: Math.round(primaryHsaApplied),
        },
        spouse: {
          name: spouse.name,
          employerPlanLabel: spouse.employerPlanLabel || "403b",
          from401k: Math.round(withdrawals.spouse401k),
          fromIra: Math.round(withdrawals.spouseIra + seppIncomes.spouse),
          fromRoth: Math.round(withdrawals.spouseRoth + withdrawals.spousePlanRoth),
          fromRoth401k: Math.round(withdrawals.spousePlanRoth),
          hsaWithdrawal: Math.round(totalSpouseHsaWithdrawal + withdrawals.spouseHsa),
          taxableHsaWithdrawal: Math.round(withdrawals.spouseHsa),
          conversion: Math.round(spouseConversion),
          rmdAmount: Math.round(spouseRmd),
          ss: spouseSs,
          benefits: spouseBenefit,
          pension: spousePension,
          partTime: spousePartTime,
          retirementWages: spouseWageCash,
          retiredPartTime: spousePartTimeCash,
          wages: Math.round(spouseWageCash),
          fica: Math.round(spouseFica),
          contribution401kApplied: Math.round(spouse401kApplied + spouseSplit.roth),
          contributionRoth401kApplied: Math.round(spouseSplit.roth),
          contributionMatchApplied: Math.round(spouseMatchApplied),
          contributionHsaApplied: Math.round(spouseHsaApplied),
        },
      },
      ...(fundingTrace ? {fundingTrace: {...fundingTrace, surplus: surplusFromRmd}} : {}),
    });
  }

  const displayInputs = getDisplayInputs({ mode: "couple", couple: { primary, spouse, shared } });
  const retirementData = yearlyData.find((d) => d.phase !== "accumulation");
  const endData = yearlyData[yearlyData.length - 1];
  const startOfRetirement =
    retirementData &&
    yearlyData
      .slice()
      .reverse()
      .find((d) => d.year < retirementData.year);
  const coupleCurrentTotal =
    openingInheritance(shared,currentYear) +
    shared.balanceCash +
    shared.balanceTaxable +
    primary.balance401k +
    spouse.balance401k +
    primary.balanceTradIra +
    spouse.balanceTradIra +
    primary.balanceRoth + (primary.balanceRoth401k || 0) +
    spouse.balanceRoth + (spouse.balanceRoth401k || 0) +
    primary.balanceHsa +
    spouse.balanceHsa -
    (shared.creditCardDebt || 0);
  // Already-retired couples have no pre-retirement row: use TODAY'S assets
  // as the withdrawal-rate denominator (matching the individual engine).
  // Falling back to the first year's END-of-year total overstated the rate
  // ($100K from $1M displayed as 11.1% instead of 10%).
  const startBalance = startOfRetirement?.total ?? coupleCurrentTotal;

  const depleted = fundingFailed(yearlyData, retirementData, totalUnmetCashFlow);

  return {
    yearlyData,
    summary: {
      ...fundingStatus({mode:"couple",couple:{primary,spouse,shared}},yearlyData,financialNotices({mode:"couple",couple:{primary,spouse,shared}},yearlyData)),
      ...firstFullYear(yearlyData,coupleCurrentTotal,[primary,spouse]),
      openingRetirementBalance: startBalance,
      portfolioAtRetirement: retirementData ? retirementData.total : 0,
      portfolioAtEnd: endData ? endData.total : 0,
      year1WithdrawalRate: withdrawalRateForYear(retirementData,startBalance),
      year1Spending: retirementData ? retirementData.spending : 0,
      totalTaxesPaid: Math.round(totalTaxesPaid),
      totalConverted: Math.round(totalConverted),
      totalUnmetCashFlow: Math.round(totalUnmetCashFlow),
      depleted,
      rmdStartAge: Math.min(primary.rmdStartAge, spouse.rmdStartAge),
      currentTotal: coupleCurrentTotal,
      planThroughAge: displayInputs.planThroughAge,
    },
  };
}

function simulatePlan(inputs, options = {}) {
  return isCoupleMode(inputs) ? simulateCouple(inputs.couple, options) : simulate(inputs, options);
}

function fmtMoney(n) {
  if (n === null || n === undefined || isNaN(n)) return "—";
  if (Math.abs(n) >= 1_000_000) return "$" + (n / 1_000_000).toFixed(2) + "M";
  if (Math.abs(n) >= 10_000) return "$" + Math.round(n / 1000) + "K";
  return "$" + Math.round(n).toLocaleString();
}

function fmtMoneyFull(n) {
  if (n === null || n === undefined || isNaN(n)) return "—";
  return "$" + Math.round(n).toLocaleString();
}

function fmtPct(n) {
  return (n * 100).toFixed(1) + "%";
}

const inheritanceDefaults = { inheritances: [], inheritanceAmount: 0, inheritanceYear: null, includeInheritance: true };

// The personal template is also the fallback for every missing field on import or reload.
const PERSONAL_DEFAULTS = {
  ...inheritanceDefaults,
  ...POLICY_DEFAULTS,
  projectionStartYear: PROJECTION_START_YEAR,
  mode: "single",
  // Tax filing status for Individual mode: "single" or "mfj".
  // Individual plans default to single-filer taxes; a married person modeling
  // only their own accounts can switch to MFJ. Couple mode is always MFJ.
  filingStatus: "single",
  currentAge: 45,
  retirementAge: 60,
  planThroughAge: 95,
  // Cash accounts (checking + savings + cash reserves)
  balanceCash: 0,
  // Taxable brokerage
  balanceTaxable: 0,
  // Employer retirement plan (401k / 403b / etc.)
  balance401k: 0,
  // Traditional IRA
  balanceTradIra: 0,
  // Roth IRA
  balanceRoth: 0,
  // Total Roth *contributions* to date (not conversions, not growth) -
  // withdrawable anytime tax- and penalty-free. 0 = conservative default.
  rothBasis: 0,
  // HSA cash + HSA investment
  balanceHsa: 0,
  // Credit card debt (subtracted from net worth)
  creditCardDebt: 0,
  creditCardApr: 0,
  debtAnnualPayment: 0,
  preReturn: 0.06,
  postReturn: 0.055,
  cashReturn: 0.04,
  inflation: 0.03,
  contrib401k: 0,
  contribMatch: 0,
  contribHsa: 0,
  baseExpenses: 0,
  healthcarePre65: 0,
  healthcarePost65: 0,
  // Annual gross salary in today’s dollars, before contributions and taxes.
  salaryIncome: 0,
  partTimeIncome: 0,
  partTimeYears: 0,
  ssIncome: 0,
  ssAge: 67,
  // Pension (for defined-benefit plans like teacher pensions)
  // Leave Annual Pension at 0 if none. When you set a pension, the UI
  // auto-fills Pension Start Age to your retirement age (override if needed).
  pensionIncome: 0, // Annual pension in today's dollars
  pensionStartAge: 60, // Gets auto-synced to retirementAge when pension is enabled
  pensionCola: 0.02, // Cost-of-living adjustment (NY teacher ~2%)
  pensionNyExempt: true, // NY public pensions (teacher, fed, military) are fully state-exempt
  // RMD (Required Minimum Distribution) configuration
  rmdStartAge: defaultRmdStartAge(45), // SECURE 2.0 derived from current age/start year
  // Taxable account cost basis as % of current value
  // Example: if you've contributed $130K and account is worth $190K, basis% ≈ 68%
  // Lower % = more embedded gain = higher tax when withdrawing
  taxableBasisPct: 0.7,
  // Estimated annual dividend/turnover tax drag in taxable brokerage.
  taxableAnnualTaxDrag: 0.005,
  // ACA subsidy estimation (pre-65 healthcare cost sensitivity to MAGI)
  useAcaSubsidyEstimate: false, // Off by default — opt-in
  householdSize: 1, // For FPL calculation
  // Cash drawdown strategy:
  //   cashFirst       — legacy: spend cash before anything else (no reserve)
  //   preserveReserve — cash first, but never below the reserve floor
  //   proportional    — split draws across cash/taxable/tax-deferred pro-rata
  //   cashLast        — touch cash only when other sources (except Roth) are empty
  cashStrategy: "cashFirst",
  // Minimum cash to keep on hand, in today's dollars (inflation-adjusted in
  // the projection). Ignored under the "cashFirst" strategy.
  cashReserveFloor: 0,
  // If true, the reserve may be spent when every other account is empty
  // (flagged in the year-by-year table). If false, the plan shows a shortfall
  // instead of touching the reserve.
  allowReserveAsLastResort: false,
  // 72(t) SEPP program (individual mode): fixed-amortization payments from
  // tax-deferred accounts, penalty-free, from retirement until the later of
  // 5 years or 59.5. Rate must not exceed 120% of the federal mid-term rate.
  useSepp: false,
  seppRate: 0.05,
  // Inherited account under a Beneficiary Continuation Option (BCO) — an
  // inherited IRA/403(b)/401(k) or non-qualified annuity kept in beneficiary
  // form (e.g. EQUI-VEST BCO). Withdrawals at ANY age are exempt from the
  // 10% early-withdrawal penalty (death exception, IRC §72(t)/(q)), but the
  // taxable portion is ordinary income, and beneficiary required
  // distributions apply. $0 = no inherited account.
  balanceInherited: 0,
  // "qualified" (inherited IRA/403b/401k — fully taxable) or "nonqualified"
  // (annuity — earnings taxed first, then cost basis returns tax-free).
  inheritedTaxType: "qualified",
  // Non-qualified only: investment in the contract (cost basis).
  inheritedBasis: 0,
  // "lifeExpectancy" (eligible designated beneficiary stretch) or "tenYear"
  // (empty by Dec 31 of the 10th year after death).
  inheritedPayoutRule: "lifeExpectancy",
  // "spouse" (recalculated divisor + RMD-delay option) or "nonSpouse"
  // (fixed-term divisor, minus 1 each year).
  inheritedRelationship: "spouse",
  // Year the original owner died.
  inheritedDeathYear: PROJECTION_START_YEAR,
  // Original owner's birth year — sets when required payouts must begin
  // (a spouse may wait until the owner would have reached RMD age) and
  // whether annual RMDs apply during the 10-year rule.
  inheritedDeceasedBirthYear: 1965,
  // --- Layer-B contract-specific BCO terms (see
  // resolveInheritedFinalDistributionYear). Generic defaults are
  // deliberately neutral: no contract deadline, unknown charge treatment.
  // A real endorsement (e.g. Equitable EQUI-VEST Series 201 TSA under a
  // BCO: no withdrawal charge, $300 partial minimum, full distribution at
  // the deceased owner's age 72) is entered by the user — never assumed.
  // "403bTsa" | "ira" | "qualifiedOther" | "nonqualifiedAnnuity". Drives
  // the qualified-vs-nonqualified tax treatment; a 403(b)/TSA is a
  // qualified inherited PLAN account, not an inherited IRA.
  inheritedPlanType: "qualifiedOther",
  // Free-text contract/product label, e.g.
  // "Equitable EQUI-VEST Series 201 — TSA Public School".
  inheritedContractLabel: "",
  // "bcoNoCharge" (endorsement waives withdrawal charges) |
  // "standardContract" (schedule exists but is NOT modeled) | "unknown".
  // The projection never deducts a charge; anything but "bcoNoCharge"
  // surfaces a verify-your-contract warning instead.
  inheritedWithdrawalChargePolicy: "unknown",
  // Contract minimum for PARTIAL withdrawals (execution constraint only —
  // never changes federal RMD math; a full withdrawal is exempt).
  inheritedPartialWithdrawalMinimum: 0,
  // "none" | "ownerAge" (deceased owner's age at final distribution) |
  // "explicitYear". "none" keeps pure federal behavior.
  inheritedContractFinalDistributionMode: "none",
  inheritedContractFinalDistributionAge: 72,
  inheritedContractFinalDistributionYear: 0,
  // "auto" (infer from birth/death years) | "beforeRbd" | "onOrAfterRbd".
  inheritedOwnerRmdStatus: "auto",
  // Where the contract terms came from, e.g. "Equitable Series 201 BCO
  // endorsement" — documentation only, not used in math.
  inheritedContractSourceNote: "",
  conversionBridge: 0,
  conversionMid: 0,
  conversionFinal: 0,
  // Portfolio volatility (std dev of annual returns)
  // ~9% = diversified 60/40 retirement portfolio (typical target-date fund)
  // ~11% = moderately aggressive
  // ~15% = 100% equities
  portfolioVolatility: 0.09,
  // Flexible spending: reduce withdrawals 10% when portfolio declines >15% YoY
  // Reflects real-world retiree behavior; significantly improves success rates
  flexibleSpending: true,
};

// Keep the original calculation fixtures stable when the example plan changes.
const DEFAULT_INPUTS = {
  ...PERSONAL_DEFAULTS,
  balanceCash: 50000,
  balanceTaxable: 200000,
  balance401k: 500000,
  balanceTradIra: 50000,
  balanceRoth: 75000,
  balanceHsa: 25000,
  contrib401k: 23500,
  contribMatch: 5000,
  contribHsa: 4300,
  baseExpenses: 60000,
  healthcarePre65: 18000,
  healthcarePost65: 8000,
  ssIncome: 24000,
};

const SAMPLE_INPUTS = {
  ...DEFAULT_INPUTS,
  balanceCash: 25000,
  balanceTaxable: 100000,
  balance401k: 250000,
  balanceTradIra: 25000,
  balanceRoth: 37500,
  balanceHsa: 12500,
};

function householdTemplate(base) {
  return {
    primary: {
      name: "Primary",
      employerPlanLabel: "401k",
      currentAge: base.currentAge,
      retirementAge: base.retirementAge,
      planThroughAge: base.planThroughAge,
      balance401k: base.balance401k,
      balanceTradIra: base.balanceTradIra,
      balanceRoth: base.balanceRoth,
      rothBasis: base.rothBasis,
      balanceHsa: base.balanceHsa,
      contrib401k: base.contrib401k,
      contribMatch: base.contribMatch,
      contribHsa: base.contribHsa,
      // Gross salary in today’s dollars, governed by the household budget.
      salaryIncome: 0,
      partTimeIncome: base.partTimeIncome,
      partTimeYears: base.partTimeYears,
      ssIncome: base.ssIncome,
      ssAge: base.ssAge,
      pensionIncome: base.pensionIncome,
      pensionStartAge: base.pensionStartAge,
      pensionCola: base.pensionCola,
      pensionNyExempt: base.pensionNyExempt,
      rmdStartAge: base.rmdStartAge,
      conversionBridge: base.conversionBridge,
      conversionMid: base.conversionMid,
      conversionFinal: base.conversionFinal,
      healthcarePre65: base.healthcarePre65,
      healthcarePost65: base.healthcarePost65,
    },
    spouse: {
      name: "Spouse",
      employerPlanLabel: "403b",
      currentAge: base.currentAge + 5,
      retirementAge: base.retirementAge + 5,
      planThroughAge: base.planThroughAge + 5,
      balance401k: 0,
      balanceTradIra: 0,
      balanceRoth: 0,
      rothBasis: 0,
      balanceHsa: 0,
      contrib401k: 0,
      contribMatch: 0,
      contribHsa: 0,
      salaryIncome: 0,
      partTimeIncome: 0,
      partTimeYears: 0,
      ssIncome: 0,
      ssAge: 67,
      pensionIncome: 0,
      pensionStartAge: base.retirementAge + 5,
      pensionCola: base.pensionCola,
      pensionNyExempt: base.pensionNyExempt,
      rmdStartAge: defaultRmdStartAge(base.currentAge + 5),
      conversionBridge: 0,
      conversionMid: 0,
      conversionFinal: 0,
      healthcarePre65: base.healthcarePre65,
      healthcarePost65: base.healthcarePost65,
    },
    shared: {
      ...inheritanceDefaults,
      workingBudgetVersion: 2,
      projectionStartYear: PROJECTION_START_YEAR,
      balanceCash: base.balanceCash,
      balanceTaxable: base.balanceTaxable,
      taxableBasisPct: base.taxableBasisPct,
      creditCardDebt: base.creditCardDebt,
      creditCardApr: 0,
      debtAnnualPayment: 0,
      baseExpenses: base.baseExpenses,
      preReturn: base.preReturn,
      postReturn: base.postReturn,
      cashReturn: base.cashReturn,
      inflation: base.inflation,
      taxableAnnualTaxDrag: base.taxableAnnualTaxDrag,
      useAcaSubsidyEstimate: base.useAcaSubsidyEstimate,
      // Tax household for Marketplace eligibility, independent of coverage.
      householdSize: 2,
      portfolioVolatility: base.portfolioVolatility,
      flexibleSpending: base.flexibleSpending,
      cashStrategy: base.cashStrategy,
      cashReserveFloor: base.cashReserveFloor,
      allowReserveAsLastResort: base.allowReserveAsLastResort,
    },
  };
}

const DEFAULT_COUPLE_INPUTS = householdTemplate(DEFAULT_INPUTS);
const PERSONAL_COUPLE_DEFAULTS = householdTemplate(PERSONAL_DEFAULTS);

function normalizeCouplePerson(person, fallback, startYear=PROJECTION_START_YEAR) {
  const merged = { ...POLICY_DEFAULTS, ...fallback, ...(person || {}) };
  const computedRmdStartAge = defaultRmdStartAge(
    merged.currentAge,
    startYear,
  );
  return {
    ...merged,
    rmdOverride: person?.rmdOverride ?? (person?.rmdStartAge != null && person.rmdStartAge !== computedRmdStartAge),
    rmdStartAge: person?.rmdStartAge ?? computedRmdStartAge,
  };
}

function normalizeCoupleInputs(coupleInputs) {
  const shared = {
    ...POLICY_DEFAULTS,
    ...PERSONAL_COUPLE_DEFAULTS.shared,
    ...restoreAccounts(coupleInputs?.shared,'shared'),
  };
  // Couple mode always models at least a 2-person household; stored scenarios
  // from before this floor existed may carry a stale householdSize of 1,
  // which silently capped the household HSA at the self-only limit.
  shared.householdSize = Math.max(2, shared.householdSize || 2);
  shared.projectionStartYear ??= PROJECTION_START_YEAR;
  if (coupleInputs?.shared && coupleInputs.shared.workingBudgetVersion == null)
    shared.workingBudgetVersion = 1;
  return {
    primary: normalizeCouplePerson(
      restoreAccounts(coupleInputs?.primary,'primary'),
      PERSONAL_COUPLE_DEFAULTS.primary, shared.projectionStartYear ?? PROJECTION_START_YEAR,
    ),
    spouse: normalizeCouplePerson(
      restoreAccounts(coupleInputs?.spouse,'spouse'),
      PERSONAL_COUPLE_DEFAULTS.spouse, shared.projectionStartYear ?? PROJECTION_START_YEAR,
    ),
    shared: migrateCashInheritance(shared),
  };
}

function isCoupleMode(inputs) {
  return inputs?.mode === "couple";
}

function getDisplayInputs(inputs) {
  if (!isCoupleMode(inputs)) return inputs;
  const couple = normalizeCoupleInputs(inputs.couple);
  const { primary, spouse, shared } = couple;
  const firstRetirementAge = Math.min(primary.retirementAge, primary.currentAge + spouse.retirementAge - spouse.currentAge);
  const finalPrimaryAge = Math.max(
    primary.planThroughAge,
    primary.currentAge + (spouse.planThroughAge - spouse.currentAge),
  );
  return {
    ...PERSONAL_DEFAULTS,
    ...shared,
    mode: "couple",
    filingStatus: "mfj",
    currentAge: primary.currentAge,
    retirementAge: firstRetirementAge,
    planThroughAge: finalPrimaryAge,
    balance401k: primary.balance401k + spouse.balance401k,
    balanceTradIra: primary.balanceTradIra + spouse.balanceTradIra,
    balanceRoth: primary.balanceRoth + spouse.balanceRoth,
    balanceRoth401k: (primary.balanceRoth401k || 0) + (spouse.balanceRoth401k || 0),
    balanceHsa: primary.balanceHsa + spouse.balanceHsa,
    contrib401k: primary.contrib401k + spouse.contrib401k,
    contribMatch: primary.contribMatch + spouse.contribMatch,
    contribHsa: primary.contribHsa + spouse.contribHsa,
    healthcarePre65: primary.healthcarePre65 + spouse.healthcarePre65,
    healthcarePost65: primary.healthcarePost65 + spouse.healthcarePost65,
    partTimeIncome: primary.partTimeIncome + spouse.partTimeIncome,
    partTimeYears: Math.max(primary.partTimeYears, spouse.partTimeYears),
    ssIncome: primary.ssIncome + spouse.ssIncome,
    ssAge: Math.min(primary.ssAge, spouse.ssAge),
    pensionIncome: primary.pensionIncome + spouse.pensionIncome,
    pensionStartAge: Math.min(primary.pensionStartAge, spouse.pensionStartAge),
    pensionCola: Math.max(primary.pensionCola, spouse.pensionCola),
    rmdStartAge: Math.min(primary.rmdStartAge, spouse.rmdStartAge),
    conversionBridge: primary.conversionBridge + spouse.conversionBridge,
    conversionMid: primary.conversionMid + spouse.conversionMid,
    conversionFinal: primary.conversionFinal + spouse.conversionFinal,
    spouseCurrentAge: spouse.currentAge,
    spouseRetirementAge: spouse.retirementAge,
    spousePlanThroughAge: spouse.planThroughAge,
  };
}

function normalizeInputs(rawInputs) {
  const merged = migrateCashInheritance({ ...PERSONAL_DEFAULTS, ...restoreAccounts(rawInputs) });
  merged.projectionStartYear ??= PROJECTION_START_YEAR;
  if (rawInputs && rawInputs.workingBudgetVersion == null) merged.workingBudgetVersion = 1;
  const computedRmdStartAge = defaultRmdStartAge(
    merged.currentAge,
    merged.projectionStartYear ?? PROJECTION_START_YEAR,
  );
  return {
    ...merged,
    mode: merged.mode === "couple" ? "couple" : "single",
    filingStatus: merged.filingStatus === "mfj" ? "mfj" : "single",
    couple: normalizeCoupleInputs(merged.couple),
    rmdOverride: rawInputs?.rmdOverride ?? (rawInputs?.rmdStartAge != null && rawInputs.rmdStartAge !== computedRmdStartAge),
    rmdStartAge: rawInputs?.rmdStartAge ?? computedRmdStartAge,
    taxableAnnualTaxDrag: merged.taxableAnnualTaxDrag ?? 0.005,
  };
}

function parseInputValue(value, currentValue) {
  if (typeof currentValue === "number") {
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    const raw = String(value).trim();
    const isPercent = raw.endsWith("%");
    const numeric = Number(raw.replace(/[$,%\s]/g, ""));
    if (!Number.isFinite(numeric)) return null;
    return isPercent ? numeric / 100 : numeric;
  }
  if (typeof currentValue === "boolean") {
    if (typeof value === "boolean") return value;
    const normalized = String(value).trim().toLowerCase();
    if (["true", "yes", "1", "on"].includes(normalized)) return true;
    if (["false", "no", "0", "off"].includes(normalized)) return false;
    return null;
  }
  if (typeof currentValue === "string") return String(value);
  return null;
}

export function updatePerson(person, edits, year) {
  const result = {...person,...edits};
  if (Object.hasOwn(edits,'salaryIncome')) {
    result.salaryConfirmed = edits.salaryIncome != null;
    result.salaryIncome = edits.salaryIncome ?? 0;
  }
  for (const key of ['healthcarePre65','healthcarePost65']) if (Object.hasOwn(edits,key)) {
    result[key+'Zero'] = edits[key] === 0;
    result[key] = edits[key] ?? 0;
  }
  if (Object.hasOwn(edits,'rmdStartAge')) result.rmdOverride = edits.rmdStartAge != null;
  // A confirmation covers the entry it was given for, so a new entry asks again.
  for (const [key,box] of [['currentEmployerPlan','pastPlanPenaltyChecked'],['ssMonthlyEarnings','evenPayChecked'],
    ['rmdStartAge','rmdAgeChecked'],['currentAge','rmdAgeChecked']]) if (result[box] && Object.hasOwn(edits,key)) result[box] = false;
  if (!result.rmdOverride && result.currentAge!=null) {
    result.rmdStartAge=defaultRmdStartAge(result.currentAge,year ?? result.projectionStartYear ?? PROJECTION_START_YEAR);
  }
  return result;
}

function buildAppliedInputChanges(currentInputs, changes) {
  const edits = {individual:{},primary:{},spouse:{},shared:{}};
  const applied = [];
  const skip = message => ({updates:{}, applied:[], skipped:[message]});
  if (!Array.isArray(changes) || !changes.length) return skip('No changes');
  for (const change of changes) {
    const path = chatPath(currentInputs.mode,change?.field);
    if (!path) return skip('Choose a supported field and specify which spouse to change.');
    const [section,key]=path;
    const person=section ? currentInputs.couple[section] : currentInputs;
    if (!['number','boolean','string'].includes(typeof change.value) || (typeof change.value==='string' && !change.value.trim())) return skip('Missing value');
    if (typeof change.value==='string' && change.value.includes('%') &&
        !['inflation','cashReturn','preReturn','postReturn','pensionCola','taxableBasisPct','taxableAnnualTaxDrag','portfolioVolatility'].includes(key)) return skip('Unexpected percentage for '+key);
    const value = parseInputValue(change.value, person[key] ?? 0);
    if (value===null || (key==='ssAge' && value>70)) return skip('Invalid '+key);
    edits[section || 'individual'][key]=value;
    applied.push({field:section ? section+'.'+key : key,previousValue:person[key],value});
  }
  let updates;
  if (isCoupleMode(currentInputs)) {
    const shared={...currentInputs.couple.shared,...edits.shared};
    const couple={shared};
    for (const key of ['primary','spouse']) couple[key]=updatePerson(currentInputs.couple[key],edits[key],shared.projectionStartYear ?? PROJECTION_START_YEAR);
    updates={couple};
  } else updates=updatePerson(currentInputs,edits.individual);
  const failure=inputError({...currentInputs,...updates});
  return failure ? skip(failure) : {updates,applied,skipped:[]};
}

const normImportLabel = (s) =>
  String(s)
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

const parseImportMoney = (v) => {
  const n = Number(String(v).replace(/[$,%\s]/g, ""));
  return Number.isFinite(n) ? n : null;
};

const parseImportPct = (v) => {
  const raw = String(v).trim();
  const n = Number(raw.replace(/[$,%\s]/g, ""));
  if (!Number.isFinite(n)) return null;
  // Without a % sign, "1" could mean 1% or 100%, so ask instead of guessing.
  if (!raw.includes("%") && n !== 0 && Math.abs(n) <= 1) return null;
  return n / 100;
};

const parseImportInt = (v) => {
  const n = Number(String(v).replace(/[$,%\s]/g, ""));
  return Number.isInteger(n) ? n : null;
};

const parseImportBool = (v) => {
  const s = String(v).toLowerCase().trim();
  if (["yes", "true", "1", "on", "y"].includes(s)) return true;
  if (["no", "false", "0", "off", "n"].includes(s)) return false;
  return null;
};

const SETTINGS_IMPORT_SPECS = [
  // --- Timing
  {
    field: "filingStatus",
    labels: ["filing status"],
    parseEnum: (v) => {
      const s = v.toLowerCase();
      if (s.includes("married") || s.includes("mfj") || s.includes("joint"))
        return "mfj";
      if (s.includes("single")) return "single";
      return null;
    },
  },
  { field: "currentAge", kind: "int", labels: ["current age"] },
  { field: "retirementAge", kind: "int", labels: ["retirement age"] },
  { field: "planThroughAge", kind: "int", labels: ["plan through age"] },
  // --- Current Balances
  {
    field: "balanceCash",
    kind: "money",
    labels: ["cash / hysa", "cash/hysa", "cash / hysa balance"],
  },
  {
    field: "balanceTaxable",
    kind: "money",
    labels: ["taxable brokerage", "taxable"],
  },
  {
    field: "taxableBasisPct",
    kind: "pct",
    labels: ["taxable cost basis %", "taxable cost basis"],
  },
  {
    field: "balance401k",
    kind: "money",
    labels: ["401k / 403b", "401k/403b", "401k", "403b"],
  },
  {
    field: "balanceTradIra",
    kind: "money",
    labels: ["traditional ira", "trad ira"],
  },
  { field: "balanceRoth", kind: "money", labels: ["roth ira"] },
  {
    field: "rothBasis",
    kind: "money",
    labels: ["roth contributions to date"],
  },
  { field: "balanceHsa", kind: "money", labels: ["hsa"] },
  {
    field: "creditCardDebt",
    kind: "money",
    labels: ["credit card debt"],
  },
  // --- Inherited (BCO) — section-scoped so bare "Balance"/"Cost Basis" only
  // apply here, never colliding with taxable/other balances.
  {
    field: "balanceInherited",
    kind: "money",
    requireSection: "inherited",
    labels: ["balance", "inherited account balance", "inherited balance"],
  },
  {
    field: "inheritedTaxType",
    requireSection: "inherited",
    labels: ["account type"],
    parseEnum: (v) => {
      const s = v.toLowerCase();
      if (s.includes("non-qualified") || s.includes("nonqualified") || s.includes("annuity"))
        return "nonqualified";
      if (s.includes("qualified")) return "qualified";
      return null;
    },
  },
  {
    field: "inheritedBasis",
    kind: "money",
    requireSection: "inherited",
    labels: ["cost basis", "inherited cost basis"],
  },
  {
    field: "inheritedPayoutRule",
    requireSection: "inherited",
    labels: ["payout rule"],
    parseEnum: (v) => {
      const s = v.toLowerCase();
      if (s.includes("10-year") || s.includes("10 year") || s.includes("ten"))
        return "tenYear";
      if (s.includes("life")) return "lifeExpectancy";
      return null;
    },
  },
  {
    field: "inheritedRelationship",
    requireSection: "inherited",
    labels: ["relationship to owner", "your relationship to the owner"],
    parseEnum: (v) => {
      const s = v.toLowerCase();
      if (s.includes("other") || s.includes("non-spouse") || s.includes("nonspouse"))
        return "nonSpouse";
      if (s.includes("spouse")) return "spouse";
      return null;
    },
  },
  {
    field: "inheritedDeathYear",
    kind: "int",
    requireSection: "inherited",
    labels: ["year of owner's death", "year of owners death"],
  },
  {
    field: "inheritedDeceasedBirthYear",
    kind: "int",
    requireSection: "inherited",
    labels: ["owner's birth year", "owners birth year"],
  },
  {
    field: "inheritedPlanType",
    requireSection: "inherited",
    labels: ["inherited plan type", "plan type"],
    parseEnum: (v) => {
      const s = v.toLowerCase();
      if (
        s.includes("403") ||
        s.includes("tsa") ||
        s.includes("public-school") ||
        s.includes("public school")
      )
        return "403bTsa";
      if (s.includes("ira")) return "ira";
      if (s.includes("nonqualified") || s.includes("non-qualified") || s.includes("annuity"))
        return "nonqualifiedAnnuity";
      if (s.includes("qualified")) return "qualifiedOther";
      return null;
    },
  },
  {
    field: "inheritedContractLabel",
    requireSection: "inherited",
    labels: ["contract / product", "contract/product", "contract product", "product"],
  },
  {
    field: "inheritedWithdrawalChargePolicy",
    requireSection: "inherited",
    labels: ["withdrawal-charge treatment", "withdrawal charge treatment", "withdrawal charge policy"],
    parseEnum: (v) => {
      const s = v.toLowerCase();
      if (s.includes("no charge") || s.includes("no withdrawal") || s.includes("bco endorsement"))
        return "bcoNoCharge";
      if (s.includes("standard") || s.includes("surrender")) return "standardContract";
      if (s.includes("unknown") || s.includes("verify")) return "unknown";
      return null;
    },
  },
  {
    field: "inheritedPartialWithdrawalMinimum",
    kind: "money",
    requireSection: "inherited",
    labels: ["partial withdrawal minimum", "partial minimum"],
  },
  {
    field: "inheritedContractFinalDistributionMode",
    requireSection: "inherited",
    labels: ["contract final distribution rule", "final distribution rule"],
    parseEnum: (v) => {
      const s = v.toLowerCase();
      if (s.includes("none") || s.includes("no contract")) return "none";
      if (s.includes("age") || s.includes("deceased owner") || s.includes("72"))
        return "ownerAge";
      if (s.includes("specific") || s.includes("calendar") || s.includes("year"))
        return "explicitYear";
      return null;
    },
  },
  {
    field: "inheritedContractFinalDistributionAge",
    kind: "int",
    requireSection: "inherited",
    labels: [
      "deceased owner's final distribution age",
      "deceased owners final distribution age",
      "final distribution age",
      "contract final distribution age",
    ],
  },
  {
    field: "inheritedContractFinalDistributionYear",
    kind: "int",
    requireSection: "inherited",
    labels: ["contract final distribution year", "final distribution year"],
  },
  {
    field: "inheritedOwnerRmdStatus",
    requireSection: "inherited",
    labels: ["owner rmd status", "owner rmd timing"],
    parseEnum: (v) => {
      const s = v.toLowerCase();
      if (s.includes("before") || s.includes("pre-rbd")) return "beforeRbd";
      if (s.includes("after") || s.includes("on or") || s.includes("post-rbd"))
        return "onOrAfterRbd";
      if (s.includes("auto") || s.includes("infer")) return "auto";
      return null;
    },
  },
  {
    field: "inheritedContractSourceNote",
    requireSection: "inherited",
    labels: ["contract source note", "source note"],
  },
  // --- Cash Strategy
  {
    field: "cashStrategy",
    labels: ["cash withdrawal strategy", "cash strategy"],
    parseEnum: (v) => {
      const s = v.toLowerCase().trim();
      const byLabel = CASH_STRATEGY_OPTIONS.find(
        (o) => o.label.toLowerCase() === s,
      );
      if (byLabel) return byLabel.value;
      const byValue = CASH_STRATEGY_OPTIONS.find(
        (o) => o.value.toLowerCase() === s,
      );
      if (byValue) return byValue.value;
      if (s === 'keep some cash untouched') return 'preserveReserve';
      if (s === 'use a bit from each account' || s.includes("proportion")) return "proportional";
      if (s.includes("only if") || s.includes("last")) return "cashLast";
      if (s.includes("preserve") || s.includes("reserve"))
        return "preserveReserve";
      if (s.includes("first")) return "cashFirst";
      return null;
    },
  },
  {
    field: "cashReserveFloor",
    kind: "money",
    labels: ["minimum cash reserve"],
  },
  {
    field: "allowReserveAsLastResort",
    kind: "bool",
    labels: ["allow reserve as last resort"],
  },
  // --- Returns & Inflation
  { field: "preReturn", kind: "pct", labels: ["pre-retirement return"] },
  { field: "postReturn", kind: "pct", labels: ["post-retirement return"] },
  {
    field: "cashReturn",
    kind: "pct",
    labels: ["cash return", "cash / hysa return", "cash/hysa return"],
  },
  { field: "inflation", kind: "pct", labels: ["inflation", "inflation rate"] },
  // --- Risk Assumptions
  {
    field: "portfolioVolatility",
    kind: "pct",
    labels: ["portfolio volatility"],
  },
  {
    field: "taxableAnnualTaxDrag",
    kind: "pct",
    labels: ["taxable annual tax drag"],
  },
  { field: "flexibleSpending", kind: "bool", labels: ["flexible spending"] },
  // --- Contributions
  { field: "contrib401k", kind: "money", labels: ["401k employee"] },
  { field: "contribMatch", kind: "money", labels: ["employer match"] },
  { field: "contribHsa", kind: "money", labels: ["hsa contribution"] },
  // --- Spending
  {
    field: "baseExpenses",
    kind: "money",
    labels: ["base expenses", "base lifestyle expenses"],
  },
  {
    field: "healthcarePre65",
    kind: "money",
    labels: ["yearly healthcare costs before medicare", "healthcare pre-65", "healthcare before 65", "healthcare pre 65"],
  },
  {
    field: "healthcarePost65",
    kind: "money",
    labels: ["yearly healthcare costs with medicare", "yearly healthcare costs from medicare enrollment", "healthcare post-65", "healthcare 65+", "healthcare post 65"],
  },
  // --- Income
  {
    field: "salaryIncome",
    kind: "money",
    labels: ["annual salary (gross)", "annual salary", "gross salary"],
  },
  {
    field: "partTimeIncome",
    kind: "money",
    labels: ["part-time income / year", "part-time income/year"],
  },
  {
    field: "partTimeYears",
    kind: "int",
    labels: ["years of part-time work"],
  },
  {
    field: "ssIncome",
    kind: "money",
    labels: ["social security at fra / year", "social security at fra/year"],
  },
  { field: "ssAge", kind: "int", labels: ["age to claim ss"] },
  // --- Pension
  { field: "pensionIncome", kind: "money", labels: ["annual pension"] },
  { field: "pensionStartAge", kind: "int", labels: ["pension start age"] },
  { field: "pensionCola", kind: "pct", labels: ["pension cola"] },
  {
    field: "pensionNyExempt",
    kind: "bool",
    labels: ["ny state tax exempt", "ny state tax exempt pension"],
  },
  // --- Roth Conversions
  {
    field: "conversionBridge",
    kind: "money",
    labels: ["retirement through 59 / year", "retirement through 59/year"],
  },
  {
    field: "conversionMid",
    kind: "money",
    labels: ["ages 60-64 / year", "ages 60-64/year"],
  },
  {
    field: "conversionFinal",
    kind: "money",
    labels: ["age 65 until ss / year", "age 65 until ss/year"],
  },
  // --- Advanced Tax Model
  { field: "rmdStartAge", kind: "int", labels: ["rmd start age"] },
  {
    field: "useAcaSubsidyEstimate",
    kind: "bool",
    labels: ["aca subsidy estimate"],
  },
  { field: "householdSize", kind: "int", labels: ["household size"] },
];

function parseValueForImportSpec(spec, value) {
  if (spec.parseEnum) return spec.parseEnum(value);
  switch (spec.kind) {
    case "money":
      return parseImportMoney(value);
    case "pct":
      return parseImportPct(value);
    case "int":
      return parseImportInt(value);
    case "bool":
      return parseImportBool(value);
    default:
      return value;
  }
}

function findImportSpec(label, section) {
  for (const spec of SETTINGS_IMPORT_SPECS) {
    if (spec.requireSection && !section.includes(spec.requireSection)) continue;
    // Accept the current form/export label as well as labels in older text exports.
    if (normImportLabel(fieldLabel(spec.field)) === label ||
        spec.labels.some((l) => normImportLabel(l) === label)) return spec;
  }
  return null;
}

function parseSettingsText(text, currentInputs = null) {
  const invalid = reason => ({isCouple:false,updates:{},applied:[],skipped:[{label:'Scenario data',reason}]});
  const source = String(text).trim();
  const payload = source.startsWith('{') ? 'Scenario data v2: '+source :
    source.split(/\r?\n/).find(line=>line.startsWith('Scenario data v2: '));
  if (payload) {
    try {
      const document=JSON.parse(payload.slice('Scenario data v2: '.length));
      const raw=Array.isArray(document?.scenarios)
        ? (document.scenarios.find(s=>s.id===document.activeScenarioId) ?? document.scenarios[0])?.inputs
        : document;
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Invalid scenario');
      if (raw.currentAge==null && !raw.couple && !Object.keys(raw).some(key=>Object.hasOwn(DEFAULT_INPUTS,key))) return invalid('Unrecognized scenario');
      if (raw.mode==='couple' && (!raw.couple?.primary || !raw.couple?.spouse || !raw.couple?.shared)) return invalid('Incomplete household');
      const problem=inputError(raw);
      if (problem) return invalid(problem);
      const updates=normalizeInputs(raw);
      if (inputError(updates)) return invalid(inputError(updates));
      return {completeScenario:true,isCouple:updates.mode==='couple',updates,applied:[{field:'scenario',label:'Complete scenario',value:'Imported'}],skipped:[]};
    } catch { return {isCouple:false,updates:{},applied:[],skipped:[{label:'Scenario data',reason:'Invalid scenario JSON or financial history'}]}; }
  }

  const isCouple =
    /mode\s*:\s*married couple/i.test(text) ||
    /^\s*#+\s*(primary|spouse|household)\b/im.test(text);
  const updates = {};
  const applied = [];
  const skipped = [];
  let section = "";
  for (const rawLine of String(text).split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith("#")) {
      section = normImportLabel(line.replace(/^#+\s*/, ""));
      continue;
    }
    const sep = line.indexOf(":");
    if (sep < 0) continue;
    const rawLabel = line.slice(0, sep).trim();
    const rawValue = line.slice(sep + 1).trim();
    if (!rawValue) continue;
    const label = normImportLabel(rawLabel);
    const spec = findImportSpec(label, section);
    if (!spec) {
      skipped.push({ label: rawLabel, reason: "not recognized" });
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(updates, spec.field)) continue;
    const parsed = parseValueForImportSpec(spec, rawValue);
    if (parsed === null || parsed === undefined) {
      skipped.push({ label: rawLabel, reason: spec.kind === "pct" ? "needs a percentage" : "could not read value" });
      continue;
    }
    updates[spec.field] = parsed;
    applied.push({ field: spec.field, label: rawLabel, value: parsed });
  }
  // A recognized individual-mode plan should govern display, so switch out of
  // couple mode when flat fields were parsed.
  if (!isCouple && applied.length > 0) {
    const person=updatePerson(currentInputs || {},updates);
    const error=inputError(person);
    if (error) return invalid(error);
    for (const key of ['rmdStartAge','rmdOverride','rmdAgeChecked','salaryConfirmed','healthcarePre65Zero','healthcarePost65Zero']) {
      if (person[key]!==undefined && person[key]!==currentInputs?.[key]) updates[key]=person[key];
    }
    updates.mode = "single";
  }
  return { isCouple, updates, applied, skipped };
}

function simulateWithReturns(inputs, yearlyReturns, options = {}) {
  const result = simulatePlan(inputs, {
    yearlyReturns,
    useFlexibleSpending: getDisplayInputs(inputs).flexibleSpending !== false,
    ...options,
  });
  const funding = computeShortfallInfo(result);
  return {
    history: result.yearlyData.map(row => ({ age: row.age, total: row.total })),
    finalTotal: result.summary.portfolioAtEnd,
    cuts: result.yearlyData.filter(row=>row.flexCut>0).map(row=>row.flexCut),
    firstGap: funding.firstShortfallAge,
    depleted: funding.status === "danger",
    blockers: result.summary.blockers ?? [],
    invalid: result.summary.blocked || !result.yearlyData.length ||
      result.yearlyData.some(row => row.calculationValid === false || !Number.isFinite(row.total)),
    depletedAge: funding.firstShortfallAge,
    gap: funding.totalUnmet,
    duration: funding.shortfallYearCount,
  };
}

function runMonteCarlo(inputs, numSims = 500, settings = {}) {
  if (!Number.isInteger(numSims) || numSims < 1) throw new RangeError('Invalid simulation count');
  settings = {seed:721, ...settings};
  const display = getDisplayInputs(inputs);
  const years = Math.max(0, display.planThroughAge - display.currentAge + 1);
  const working = years - distributionYears(inputs, display.projectionStartYear ?? PROJECTION_START_YEAR);
  const draw = marketGenerator(display, settings, working);
  const modelNotices = financialNotices(inputs);
  const ages = new Map();
  const finalValues = [], realFinals = [], cutDollars = [], cutYears = [], gapAges = [];
  const depletionAges = [];
  let blockers = [];
  let successCount = 0;
  let legacyCount = 0;
  let gap = 0;
  let duration = 0;
  for (let i = 0; i < numSims; i++) {
    const { marketPath, extension, deflator } = draw(years);
    const scenario = withHorizon(inputs, extension);
    const result = simulateWithReturns(scenario, undefined, { marketPath });
    if (result.invalid) {
      if (!blockers.length) blockers = result.blockers;
      continue;
    }
    for (const point of result.history) {
      if (!ages.has(point.age)) ages.set(point.age, []);
      ages.get(point.age).push(point.total);
    }
    finalValues.push(result.finalTotal);
    const closingPrice = marketPath[result.history.length]?.inflationFactor ?? deflator;
    const realEnd = result.finalTotal / closingPrice;
    realFinals.push(realEnd);
    cutDollars.push(result.cuts.reduce((sum,cost)=>sum+cost,0));
    cutYears.push(result.cuts.length);
    if (result.firstGap != null) gapAges.push(result.firstGap);
    if (result.depleted) {
      if (Number.isFinite(result.depletedAge)) depletionAges.push(result.depletedAge);
      gap += result.gap;
      duration += result.duration;
    } else {
      successCount++;
      if (meetsPortfolioGoal(realEnd, settings.legacy ?? 0)) legacyCount++;
    }
  }
  const sorted = values => values.sort((a,b) => a-b);
  const percentile = (values, p) => values[Math.floor(values.length*p)] ?? null;
  const percentiles = [...ages].sort(([a],[b]) => a-b).map(([age, values]) => {
    sorted(values);
    return {
      age, sampleCount: values.length,
      p10: percentile(values,.1), p25: percentile(values,.25), p50: percentile(values,.5),
      p75: percentile(values,.75), p90: percentile(values,.9),
    };
  });
  sorted(finalValues);
  const invalidRunCount = numSims - finalValues.length;
  const failed = finalValues.length - successCount;
  const cutCount = cutYears.filter(Boolean).length;
  const avgCut = values => cutCount ? values.reduce((a,b)=>a+b,0)/cutCount : 0;
  const complete = invalidRunCount === 0;
  const endPercentile = p=>complete ? percentile(finalValues,p) : null;
  return {
    bounds: fundingBounds(successCount, invalidRunCount, numSims),
    legacyBounds: fundingBounds(legacyCount, invalidRunCount, numSims),
    cutCount, avgCutYears:avgCut(cutYears), avgCutDollars:avgCut(cutDollars),
    realMedianEnd:complete ? percentile(sorted(realFinals),.5) : null,
    medianFirstGap:complete ? percentile(sorted(gapAges),.5) : null,
    seed:settings.seed,
    successRate: invalidRunCount ? null : successCount / numSims,
    legacyRate: invalidRunCount ? null : legacyCount / numSims,
    avgFailureGap: failed ? gap / failed : 0,
    avgFailureYears: failed ? duration / failed : 0,
    invalidRunCount, blockers, percentiles:complete ? percentiles : [],
    finalP10: endPercentile(.1),
    finalP50: endPercentile(.5),
    finalP90: endPercentile(.9),
    modelNotices,
    isEstimate: modelNotices.length > 0 || invalidRunCount > 0,
    avgDepletionAge: depletionAges.length
      ? depletionAges.reduce((a,b) => a+b,0) / depletionAges.length : null,
    numSims,
  };
}

function diagnoseSuccessRate(inputs, results, mcResults) {
  const factors = [];
  const s = results.summary;

  // Factor 1: Withdrawal rate (guideline scales with the plan's horizon)
  const {testedWithdrawalRate:wdRate, withdrawalYear, retirementYears:horizonYears, guideline:wdGuideline} = computeShortfallInfo(results);
  const wdGuidelinePct = `${(wdGuideline * 100).toFixed(2)}`.replace(/\.?0+$/u, "");
  const withdrawalDetail = Number.isFinite(wdRate)
    ? `In ${withdrawalYear}, projected withdrawals use ${fmtPct(wdRate)} of the portfolio at the start of that year. The planner uses ${wdGuidelinePct}% as a guide for ${horizonYears} retirement years. Actual withdrawals can vary each year.`
    : null;
  if (!Number.isFinite(wdRate)) {
    factors.push({
      impact: "neutral",
      severity: "low",
      title: "Withdrawal rate unavailable",
      detail: "A withdrawal rate needs a positive portfolio value at the start of the year. You can still review withdrawals in dollars in Year by year.",
      fix: null,
    });
  } else if (wdRate > wdGuideline + 0.02) {
    factors.push({
      impact: "negative",
      severity: "high",
      title: "High early withdrawal",
      detail: withdrawalDetail, withdrawalYear,
      fix: "Try a market loss early in retirement to see how it affects your plan.",
    });
  } else if (wdRate > wdGuideline + 0.005) {
    factors.push({
      impact: "negative",
      severity: "medium",
      title: "Early withdrawal above the planning guideline",
      detail: withdrawalDetail, withdrawalYear,
      fix: "Even small spending cuts or a little part-time income can help.",
    });
  } else if (wdRate < wdGuideline) {
    factors.push({
      impact: "positive",
      severity: "high",
      title: "Early withdrawal below the planning guideline",
      detail: withdrawalDetail, withdrawalYear,
      fix: null,
    });
  } else {
    factors.push({
      impact: "neutral",
      severity: "medium",
      title: "Early withdrawal near the planning guideline",
      detail: withdrawalDetail, withdrawalYear,
      fix: null,
    });
  }

  // Factor 2: Retirement length
  const retYears = horizonYears;
  if (retYears > 40) {
    factors.push({
      impact: "negative",
      severity: "medium",
      title: "Your money has to last a very long time",
      detail: `Your plan covers ${retYears} years of retirement. Most research on safe spending looks at 30 years. Over a longer time, small problems grow.`,
      fix: "Try to take out less than about 3.5% of your starting portfolio a year, or retire later.",
    });
  } else if (retYears > 35) {
    factors.push({
      impact: "negative",
      severity: "low",
      title: "Your money has to last a long time",
      detail: `Your plan covers ${retYears} years of retirement. Most research on safe spending looks at 30 years.`,
      fix: null,
    });
  }

  // Count only projected retirement years before the first household payment.
  const retirement = results.yearlyData.filter(row => row.phase !== "accumulation");
  const gapYears = retirement.findIndex(row => row.ss > 0);
  if (gapYears > 12) {
    factors.push({
      impact: "negative",
      severity: "medium",
      title: `A long wait for Social Security (${gapYears} years)`,
      detail: `Your portfolio and income must pay your bills for ${gapYears} years before Social Security starts. Bad markets in those years do more harm.`,
      fix: "Try a different Social Security start age in Compare strategies → When to start Social Security. Starting earlier means smaller checks for life.",
    });
  } else if (gapYears >= 0 && gapYears <= 7) {
    factors.push({
      impact: "positive",
      severity: "low",
      title: "Social Security helps cover retirement costs",
      detail: gapYears === 0
        ? "Your plan includes Social Security in the first retirement year shown."
        : `Your plan includes Social Security after ${gapYears} year${gapYears === 1 ? '' : 's'} of projected retirement expenses.`,
      fix: null,
    });
  }

  // Factor 4: Part-time income
  const spendingFirst = firstLifestyle(inputs) + inputs.healthcarePre65;
  const ptCoverage = spendingFirst > 0 ? inputs.partTimeIncome / spendingFirst : 0;
  if (ptCoverage >= 0.25) {
    factors.push({
      impact: "positive",
      severity: "medium",
      title: "Part-time work pays a good share of your bills",
      detail: `Your $${inputs.partTimeIncome.toLocaleString()} a year of part-time income covers ${(ptCoverage * 100).toFixed(0)}% of your early spending, so you take less out of your portfolio.`,
      fix: null,
    });
  } else if (spendingFirst > 0 && ptCoverage < 0.1 && inputs.partTimeIncome < 10000) {
    factors.push({
      impact: "negative",
      severity: "low",
      title: "Little or no part-time income",
      detail: `Part-time income covers ${(ptCoverage * 100).toFixed(0)}% of your spending. Earning a little in bad market years helps your portfolio last longer.`,
      fix: "If you can work, even $15,000 to $25,000 a year in the first years makes a real difference.",
    });
  }

  // Factor 5: Portfolio composition (cash drag vs growth)
  const total = s.currentTotal;
  const cashPct = inputs.balanceCash / (total + (inputs.creditCardDebt || 0));
  if (cashPct > 0.15) {
    factors.push({
      impact: "negative",
      severity: "low",
      title: "A lot of your portfolio is in cash",
      detail: `${(cashPct * 100).toFixed(0)}% of your portfolio is in cash, which earns about ${(inputs.cashReturn * 100).toFixed(1)}% a year in your plan. Over many years, cash usually grows more slowly than investments.`,
      fix: "A common rule of thumb is to keep 2 to 3 years of spending in cash. See what a smaller cash amount does to your results.",
    });
  }

  // Factor 6: Spending-to-portfolio ratio
  const totalSpending = firstLifestyle(inputs) + inputs.healthcarePre65;
  const spendingRatio = totalSpending / total;
  if (spendingRatio > 0.05 && spendingRatio <= 0.06) {
    factors.push({
      impact: "neutral",
      severity: "medium",
      title: "Your spending is high relative to your portfolio",
      detail: `You plan to spend about $${totalSpending.toLocaleString()} a year. That is ${(spendingRatio * 100).toFixed(1)}% of the portfolio you have today, which is close to the limit of what usually lasts.`,
      fix: null,
    });
  }

  // Factor 7: Roth conversion benefit
  if (s.totalConverted > 500000) {
    factors.push({
      impact: "positive",
      severity: "low",
      title: "Moving money to a Roth lowers later required withdrawals",
      detail: `Your plan moves ${fmtMoneyFull(s.totalConverted)} from 401(k) and traditional IRA accounts to a Roth. The law makes you take money out of those accounts each year from age ${s.rmdStartAge || inputs.rmdStartAge || defaultRmdStartAge(inputs.currentAge)}. A smaller balance means smaller required withdrawals, which can lower your taxes later.`,
      fix: null,
    });
  }

  // Factor 8: Healthcare cost sensitivity
  if (inputs.healthcarePre65 > 30000 && Math.max(62, inputs.ssAge) - inputs.retirementAge > 5) {
    factors.push({
      impact: "negative",
      severity: "low",
      title: "Healthcare before Medicare",
      detail: `Your estimate for healthcare before Medicare is $${inputs.healthcarePre65.toLocaleString()} a year. You may qualify for Marketplace premium assistance depending on your income and coverage.`,
      fix: "Check HealthCare.gov or your state’s Marketplace to see if you could get help with the cost.",
    });
  }

  // Summary verdict
  let verdict = "";
  let verdictTone = "neutral";
  const sr = mcResults.successRate;
  if (sr >= 0.95) {
    verdict = "Your plan looks strong. Your money lasted in almost every test.";
    verdictTone = "good";
  } else if (sr >= 0.85) {
    verdict = "Your plan looks good. Your money lasted in most tests. It ran short mainly in unlucky markets.";
    verdictTone = "good";
  } else if (sr >= 0.75) {
    verdict = "Your plan could work, but it has weak spots. Fixing the items marked “!” would help.";
    verdictTone = "warn";
  } else if (sr >= 0.6) {
    verdict = "Your plan has real risk. Your money ran short in many tests, often because markets did badly early on.";
    verdictTone = "warn";
  } else {
    verdict = "Your plan is likely to run short if markets do badly. The items marked “!” add up, so you may need to fix more than one.";
    verdictTone = "bad";
  }

  return { factors, verdict, verdictTone };
}

// A withdrawal cliff can leave holes in the feasible set. Search down a
// bounded grid in a worker. Never discard a higher interval after a failed trial.
export function spendingSearch(inputs, limit = 250000) {
  const base = simulatePlan(inputs);
  if (!base.yearlyData.length || base.summary.blocked)
    return {status:'missing', amount:null, zeroFailed:false};
  const couple = isCoupleMode(inputs) ? normalizeCoupleInputs(inputs.couple) : null;
  const budget = couple?.shared ?? inputs;
  // A target cannot scale an empty schedule, an inactive level or a phase
  // with no applicable costs. A positive probe also handles a slider at $0.
  if (budget.lifestyleBudget?.enabled) {
    const probe = {...budget, baseExpenses:1};
    if (!base.yearlyData.some(row => row.phase !== 'accumulation' && budgetAtAge(probe, row.age).amount > 0))
      return {status:'missing', amount:null, zeroFailed:false};
  }
  const test = value => {
    const changes = scaledBudget(budget,value);
    const scenario = couple ? {...inputs,couple:{...couple,shared:{...budget,...changes}}} : {...inputs,...changes};
    const result = simulatePlan(scenario);
    if (!result.yearlyData.length || !result.summary.calculationValid) return 'unresolved';
    return result.summary.depleted ? 'unfunded' : 'funded';
  };
  const cap = Math.floor(limit/500)*500;
  const zero = test(0);
  let unresolved = 0;
  for (let value=cap;value>=0;value-=500) {
    const state = value===0 ? zero : test(value);
    if (state==='unresolved') unresolved++;
    if (state==='funded') return {status:value===cap?'capped':unresolved?'bounded':'grid',
      amount:value, cap, unresolved, zeroFailed:zero==='unfunded'};
  }
  return {status:unresolved?'unresolved':'unfunded', amount:null, cap, unresolved, zeroFailed:zero==='unfunded'};
}

function solveMaxSustainableSpending(inputs) {
  const search = spendingSearch(inputs);
  return search.status==='grid' ? search.amount : null;
}

const CASH_STRATEGY_VALUES = [
  "cashFirst",
  "preserveReserve",
  "proportional",
  "cashLast",
];

function summarizeCashStrategyRun(results) {
  let penaltyTotal = 0;
  let penaltyYears = 0;
  let firstPenaltyAge = null;
  let lastPenaltyAge = null;
  for (const d of results.yearlyData) {
    if ((d.earlyPenalty || 0) > 0) {
      penaltyTotal += d.earlyPenalty;
      penaltyYears += 1;
      if (firstPenaltyAge == null) firstPenaltyAge = d.age;
      lastPenaltyAge = d.age;
    }
  }
  return {
    penaltyTotal: Math.round(penaltyTotal),
    // The §72(t) penalty is exactly 10% of the penalized withdrawals.
    penalizedDraws: Math.round(penaltyTotal * 10),
    penaltyYears,
    firstPenaltyAge,
    lastPenaltyAge,
    totalTaxes: results.summary.totalTaxesPaid,
    endBalance: results.summary.portfolioAtEnd,
    unmet: results.summary.totalUnmetCashFlow,
  };
}

function compareCashStrategies(inputs) {
  const withStrategy = (strategy) => {
    if (!isCoupleMode(inputs)) return { ...inputs, cashStrategy: strategy };
    const couple = normalizeCoupleInputs(inputs.couple);
    return {
      ...inputs,
      couple: {
        ...couple,
        shared: { ...couple.shared, cashStrategy: strategy },
      },
    };
  };
  const impact = {};
  for (const strategy of CASH_STRATEGY_VALUES) {
    const run = simulatePlan(withStrategy(strategy));
    if (run.yearlyData.length === 0 || !run.summary.calculationValid) return null; // invalid inputs mid-typing
    impact[strategy] = summarizeCashStrategyRun(run);
  }
  return impact;
}

function bestCashStrategyAlternative(impact, currentStrategy) {
  const current = impact?.[currentStrategy];
  if (!current) return null;
  const shortfallTolerance = 0;
  const candidates = CASH_STRATEGY_VALUES.filter(
    (value) => value !== currentStrategy,
  )
    .map((value) => ({ value, ...impact[value] }))
    .filter((alt) => alt.unmet <= current.unmet + shortfallTolerance)
    .sort(
      (a, b) =>
        a.penaltyTotal - b.penaltyTotal || b.endBalance - a.endBalance,
    );
  const best = candidates[0];
  if (!best || best.penaltyTotal >= current.penaltyTotal - 1) return null;
  return best;
}

function safeWithdrawalGuideline(retirementYears) {
  if (retirementYears > 40) return 0.0325;
  if (retirementYears > 30) return 0.035;
  return 0.04;
}

// The annual ledger rounds to dollars. Do not waive real bills based on a
// percentage of the household's spending or its remaining assets.
function materialUnmetThreshold() { return 1; }
function materialYearUnmetThreshold() { return 1; }

function hasMaterialUnmetCashFlow(summary) {
  return (
    summary.totalUnmetCashFlow > materialUnmetThreshold(summary.year1Spending)
  );
}

export function isShortfallYear(row, summary) {
  const threshold = hasMaterialUnmetCashFlow(summary) ? 0 : materialYearUnmetThreshold(summary.year1Spending);
  return (row.unmetCashFlow || 0) > threshold;
}

function fundingFailed(rows, first, totalUnmetCashFlow) {
  const summary = {year1Spending: first?.spending || 0, totalUnmetCashFlow: Math.round(totalUnmetCashFlow)};
  return hasMaterialUnmetCashFlow(summary) || rows.some(row => isShortfallYear(row, summary));
}

function computeShortfallInfo(results) {
  const s = results.summary;
  const rows = results.yearlyData.filter((d) => d.phase !== "accumulation");
  const cumulativeGap = hasMaterialUnmetCashFlow(s);
  const shortfallRows = results.yearlyData.filter(row => isShortfallYear(row, s));
  const first = shortfallRows[0] || null;
  const lastRow = rows[rows.length - 1] || null;
  const endingVsRetirement =
    s.portfolioAtRetirement > 0 ? s.portfolioAtEnd / s.portfolioAtRetirement : 0;

  const retirementYears = rows.length;
  const guideline = safeWithdrawalGuideline(retirementYears);
  const testedWithdrawalRate = s.fullWithdrawalRate ?? s.year1WithdrawalRate;
  const withdrawalYear = s.fullWithdrawalRate != null ? s.fullRetirementYear : rows[0]?.year;
  const highWithdrawal = Number.isFinite(testedWithdrawalRate) && testedWithdrawalRate >= guideline + 0.005;
  const lowEnding = endingVsRetirement < 0.3;
  let status = "ok";
  if (shortfallRows.length || cumulativeGap) status = "danger";
  else if (highWithdrawal || lowEnding) status = "warning";

  // Cash sitting protected by the reserve floor while the plan shows a
  // shortfall — surfaced in the banner so users know the lever exists.
  const protectedReserveCash =
    status === "danger" && first && (first.cashFloor || 0) > 0
      ? Math.min(first.cash || 0, first.cashFloor || 0)
      : 0;

  return {
    status,
    firstShortfallAge: first ? first.age : null,
    firstShortfallYear: first ? first.year : null,
    shortfallYearCount: shortfallRows.length,
    totalUnmet: s.totalUnmetCashFlow,
    endBalance: s.portfolioAtEnd,
    endAge: lastRow ? lastRow.age : null,
    withdrawalRate: s.year1WithdrawalRate,
    testedWithdrawalRate, withdrawalYear, highWithdrawal, lowEnding,
    retirementYear: rows[0]?.year, endingYear: lastRow?.year,
    hasRetirementBalance: s.portfolioAtRetirement > 0,
    endingVsRetirement,
    protectedReserveCash,
    guideline,
    retirementYears,
  };
}

function generatePlanNarrative(inputs, results, mcResults, maxSustainableSpending = null) {
  const s = results.summary;
  const retirementYears = computeShortfallInfo(results).retirementYears;
  const ssBridgeYears = Math.max(0, inputs.ssAge - inputs.retirementAge);
  const spendingYearOne = firstLifestyle(inputs) + inputs.healthcarePre65;
  const withdrawalRate = s.year1WithdrawalRate;
  const endingVsRetirement =
    s.portfolioAtRetirement > 0
      ? s.portfolioAtEnd / s.portfolioAtRetirement
      : 0;
  const fundingGap = s.totalUnmetCashFlow;
  const materialFundingGap = computeShortfallInfo(results).status === "danger";
  const materialDepletion = s.depleted && (materialFundingGap);

  const alreadyRetired = inputs.retirementAge <= inputs.currentAge;
  const retireLabel = alreadyRetired
    ? "your retirement"
    : `retiring at ${inputs.retirementAge}`;
  let tone = "good";
  let headline = alreadyRetired
    ? "Your retirement plan appears to be in a good position."
    : `You appear to be in a good position to retire at ${inputs.retirementAge}.`;
  if (materialDepletion || materialFundingGap) {
    tone = "bad";
    headline = alreadyRetired
      ? "This retirement plan does not fully work with these assumptions."
      : `Retiring at ${inputs.retirementAge} does not fully work with these assumptions.`;
  } else if (computeShortfallInfo(results).status === "warning") {
    tone = "warn";
    headline = `The plan for ${retireLabel} looks possible, but it has pressure points.`;
  } else if (Number.isFinite(withdrawalRate) && withdrawalRate < 0.03 && endingVsRetirement >= 1) {
    headline = `You appear to have a strong margin for ${retireLabel}.`;
  }

  const reasons = [];
  if (s.calculationValid===false) {
    return {tone:'warn',headline:'Review the highlighted inputs or calculation before relying on this plan.',reasons:s.modelNotices.slice(0,3),watchItems:[]};
  }
  if (materialDepletion || materialFundingGap) {
    reasons.push(
      `The projection shows ${fundingGap > 0 ? fmtMoney(fundingGap) : "some"} unmet cash flow before age ${inputs.planThroughAge}, which means the desired spending cannot be fully funded from the modeled assets and income.`,
    );
  } else {
    reasons.push(
      `Your money lasts to age ${inputs.planThroughAge}, with ${fmtMoney(s.portfolioAtEnd)} left.`,
    );
  }

  reasons.push(Number.isFinite(withdrawalRate)
    ? `In your first retirement year, you’d withdraw ${fmtPct(withdrawalRate)} of the ${fmtMoney(s.openingRetirementBalance)} in your portfolio at the start of the year.`
    : 'The first-year withdrawal rate is unavailable because your portfolio starts retirement at $0 or less.');

  if (ssBridgeYears > 0) {
    reasons.push(
      `The bridge period before Social Security is ${ssBridgeYears} years; during that phase, part-time income, cash, taxable assets, HSA withdrawals, and planned Roth conversions do most of the work.`,
    );
  }

  if (inputs.partTimeIncome > 0) {
    const partTimeCoverage = spendingYearOne > 0 ? inputs.partTimeIncome / spendingYearOne : 0;
    reasons.push(
      `Part-time income of ${fmtMoney(inputs.partTimeIncome)} covers about ${(partTimeCoverage * 100).toFixed(0)}% of first-year retirement lifestyle plus healthcare spending, reducing early portfolio strain.`,
    );
  }

  if (s.totalConverted > 0) {
    reasons.push(
      `The plan converts ${fmtMoney(s.totalConverted)} into Roth accounts over time, which raises taxes during conversion years but can reduce future tax-deferred balances and RMD pressure.`,
    );
  }

  if (
    maxSustainableSpending != null &&
    !materialDepletion &&
    !materialFundingGap &&
    maxSustainableSpending > inputs.baseExpenses
  ) {
    reasons.push(
      `Spending headroom: lifestyle spending of up to ≈${fmtMoney(maxSustainableSpending)}/yr (vs ${fmtMoney(inputs.baseExpenses)} planned, holding everything else constant) still lasts to age ${inputs.planThroughAge}.`,
    );
  }

  const watchItems = [];
  const totalEarlyPenalties = results.yearlyData.reduce(
    (sum, d) => sum + (d.earlyPenalty || 0),
    0,
  );
  if (totalEarlyPenalties > Math.max(5000, s.totalTaxesPaid * 0.01)) {
    watchItems.push(
      `This plan pays about ${fmtMoney(totalEarlyPenalties)} in 10% early-withdrawal penalties on retirement-account draws before age 59½ (PENALTY rows in the table). Retiring at 55 or later (Rule of 55) or covering those years from cash and taxable assets would avoid most of it.`,
    );
  }
  if (withdrawalRate > 0.04) {
    watchItems.push(
      `The withdrawal rate is above 4%, so spending cuts, more part-time income, or delaying retirement would materially improve the margin.`,
    );
  }
  if (retirementYears > 35) {
    watchItems.push(
      `The plan covers ${retirementYears} retirement years, so the result is sensitive to long-run return and inflation assumptions.`,
    );
  }
  if (inputs.healthcarePre65 > 25000 && ssBridgeYears > 5) {
    watchItems.push(
      `Pre-Medicare healthcare is a major bridge-period cost at ${fmtMoney(inputs.healthcarePre65)} per year before inflation.`,
    );
  }
  if (!mcResults) {
    watchItems.push(
      "Open “Simulate different markets” to test this plan against bad markets.",
    );
  } else if (!Number.isFinite(mcResults.successRate)) {
    watchItems.push("The market simulation could not give a success rate. Open “Simulate different markets” to see what needs fixing.");
  } else {
    watchItems.push(
      `Monte Carlo success rate is ${fmtPct(mcResults.successRate)}, with a median age-${inputs.planThroughAge} ending portfolio value of ${fmtMoney(mcResults.finalP50)}.`,
    );
  }

  return { tone, headline, reasons, watchItems };
}

const CASH_STRATEGY_OPTIONS = [
  {
    value: "cashFirst",
    label: withdrawalOrders.cashFirst,
    blurb:
      "Before Social Security starts, your plan uses cash first. After that, it uses inherited and pre-tax retirement accounts first.",
  },
  {
    value: "preserveReserve",
    label: withdrawalOrders.preserveReserve,
    blurb:
      "Before Social Security starts, your plan uses cash above your reserve first. After that, it uses inherited and pre-tax retirement accounts first.",
  },
  {
    value: "proportional",
    label: withdrawalOrders.proportional,
    blurb:
      "Your plan splits withdrawals across cash above your reserve, brokerage accounts and pre-tax retirement accounts. Larger balances cover more. Roth accounts come last.",
  },
  {
    value: "cashLast",
    label: withdrawalOrders.cashLast,
    blurb:
      "Your plan uses brokerage and pre-tax retirement accounts before cash above your reserve. Roth accounts come last.",
  },
];

export {
  PROJECTION_START_YEAR,
  FEDERAL_TAX_TABLES,
  FILING_STATUS_PARAMS,
  LIMIT_TABLES,
  ACA_APPLICABLE_PERCENTAGES_2026,
  IRMAA_2026,
  projectedFromKnownTable,
  getFederalTaxParams,
  getContributionLimits,
  rmdStartAgeForBirthYear,
  defaultRmdStartAge,
  SS_MIN_CLAIM_AGE,
  SS_MAX_CREDIT_AGE,
  effectiveSsClaimAge,
  SS_WAGE_BASE_2026,
  employeeFica,
  fullRetirementAgeForBirthYear,
  adjustedSocialSecurityBenefit,
  fedOrdinaryTax,
  fedLtcgTax,
  NY_TAX_PARAMS,
  NY_RECAPTURE_AGI_FLOOR,
  NY_RECAPTURE_PHASE_IN,
  nyTaxBenefitRecapture,
  nyStateTax,
  taxableSocialSecurity,
  SINGLE_LIFE_EXPECTANCY,
  singleLifeDivisor,
  seppAmortizedPayment,
  rmdDivisor,
  resolveInheritedFinalDistributionYear,
  inheritedRmdRequirement,
  FPL_GUIDELINES,
  FPL_LAST_KNOWN_YEAR,
  FPL_FIRST_KNOWN_YEAR,
  federalPovertyLevel,
  estimateAcaHealthcareCost,
  totalTax,
  rothTaxableEarnings,
  rothEarlyPenaltyBase,
  consumeRothLayers,
  CASH_POLICY_DEFAULT,
  doWithdrawalWaterfall,
  computeRealizedGain,
  solveGrossedUpWithdrawals,
  computeIrmaaSurcharge,
  sanitizeEngineInputs,
  simulate,
  getCoupleHsaLimit,
  fundPersonContributions,
  personConversionTarget,
  takeFromBalance,
  enforcePersonRmd,
  doCoupleWithdrawalWaterfall,
  solveCoupleGrossedUpWithdrawals,
  simulateCouple,
  simulatePlan,
  fmtMoney,
  fmtMoneyFull,
  fmtPct,
  DEFAULT_INPUTS,
  DEFAULT_COUPLE_INPUTS,
  PERSONAL_DEFAULTS,
  SAMPLE_INPUTS,
  normalizeCouplePerson,
  normalizeCoupleInputs,
  isCoupleMode,
  getDisplayInputs,
  normalizeInputs,
  parseInputValue,
  buildAppliedInputChanges,
  normImportLabel,
  parseImportMoney,
  parseImportPct,
  parseImportInt,
  parseImportBool,
  SETTINGS_IMPORT_SPECS,
  parseValueForImportSpec,
  findImportSpec,
  parseSettingsText,
  simulateWithReturns,
  runMonteCarlo,
  diagnoseSuccessRate,
  solveMaxSustainableSpending,
  CASH_STRATEGY_VALUES,
  summarizeCashStrategyRun,
  compareCashStrategies,
  bestCashStrategyAlternative,
  safeWithdrawalGuideline,
  materialUnmetThreshold,
  materialYearUnmetThreshold,
  hasMaterialUnmetCashFlow,
  computeShortfallInfo,
  generatePlanNarrative,
  CASH_STRATEGY_OPTIONS
};
