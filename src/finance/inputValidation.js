import { validateFinancialFacts } from './policy.js';

// Fractions are stored as decimals. Percent display and parsing happen at the UI boundary.
const fractions = new Set(`taxableBasisPct taxableAnnualTaxDrag taxableOrdinaryYield
  portfolioVolatility seppRate seppRateCeiling pensionSurvivorFraction stepUpShare
  ssReductionRate flexibleCutRate flexibleTriggerRate primaryPremiumShare creditCardApr`.split(/\s+/));
const cents = new Set(`balanceCash balanceTaxable balance401k balanceTradIra balanceRoth rothBasis
  balanceHsa creditCardDebt contrib401k contribMatch contribHsa baseExpenses healthcarePre65
  healthcarePost65 salaryIncome partTimeIncome ssIncome pensionIncome cashReserveFloor
  balanceInherited inheritedBasis inheritedPartialWithdrawalMinimum conversionBridge
  conversionMid conversionFinal tradIraBasis contribTradIra contribRothIra contribTaxable`.split(/\s+/));
const flags = new Set(`pensionNyExempt useAcaSubsidyEstimate allowReserveAsLastResort useSepp
  flexibleSpending salaryConfirmed rmdOverride iraRothEligible spouseSoleIra spouseSole401k
  inheritedEligibleBeneficiary inheritedSpouseUniform reinvestSurplus`.split(/\s+/));
const selections = {
  mode: ['single','couple'], filingStatus: ['single','mfj'],
  cashStrategy: ['cashFirst','cashLast','preserveReserve','proportional'],
  hsaCoverage: ['unknown','self','family','none'],
  hsaPremiumType: ['none','cobra','unemployment','medicare'],
  spouseInheritance: ['unknown','own'], contributionGrowth: ['flat','salary','inflation'],
  inheritedTaxType: ['qualified','nonqualified'], inheritedRelationship: ['spouse','nonSpouse'],
  inheritedPlanType: ['403bTsa','ira','qualifiedOther','nonqualifiedAnnuity'],
  inheritedPayoutRule: ['lifeExpectancy','tenYear'],
  inheritedContractFinalDistributionMode: ['none','ownerAge','explicitYear'],
  inheritedWithdrawalChargePolicy: ['unknown','bcoNoCharge','standardContract'],
  inheritedOwnerRmdStatus: ['auto','beforeRbd','onOrAfterRbd'],
};
const limits = {
  currentAge:[1,125], retirementAge:[1,125], planThroughAge:[1,125],
  pensionStartAge:[1,125], ssAge:[62,125], rmdStartAge:[72,125],
  survivorSsAge:[60,100], survivorSsMonth:[1,12], ssFirstEligibleMonth:[1,13],
  householdSize:[1,100], partTimeYears:[0,125], ssPriorWithheldMonths:[0,120],
  acaCoverageMonths:[0,12], hsaEligibleMonths:[0,12], deathMonth:[1,12],
  projectionStartYear:[2025,2200], rothFirstContributionYear:[1998,2150],
  roth401kFirstYear:[2006,2150], medicareStartYear:[1966,2150], deathYear:[1900,2300],
  ssReductionYear:[1900,2300], inheritedDeathYear:[1800,2300], inheritedDeceasedBirthYear:[1800,2300],
};

function sectionError(raw, person) {
  try { validateFinancialFacts(raw); } catch (e) { return e.message; }
  for (const key of Object.keys(raw)) {
    const value = raw[key];
    if (Object.hasOwn(limits,key) && (value != null || ['currentAge','retirementAge','planThroughAge','rmdStartAge','ssAge','householdSize'].includes(key))) {
      const [min,max] = limits[key];
      if (!Number.isInteger(value) || value < min || value > max) return `Enter a whole number from ${min} to ${max} for ${key}.`;
    }
    if (fractions.has(key) && value != null && (!Number.isFinite(value) || value<0 || value>1)) return `Enter 0–100% for ${key}.`;
    if (cents.has(key) && (!Number.isFinite(value) || value<0)) return `Enter a nonnegative amount for ${key}.`;
    if (flags.has(key) && typeof value !== 'boolean') return `Invalid ${key} setting.`;
    if (Object.hasOwn(selections,key) && !selections[key].includes(value)) return `Invalid choice for ${key}.`;
    if (['cashReturn','preReturn','postReturn','inflation','pensionCola'].includes(key) &&
      (!Number.isFinite(value) || value < -1 || value > 1 || (key === 'inflation' && value === -1))) return `Invalid rate for ${key}.`;
    if (['name','employerPlanLabel','inheritedContractLabel','inheritedContractSourceNote'].includes(key) && typeof value!=='string') return `Invalid text for ${key}.`;
  }
  if (raw.planThroughAge < raw.currentAge || (!person && raw.retirementAge > raw.planThroughAge)) return 'Plan through age must cover current and retirement ages.';
  for (const key of ['historicalMagi','irmaaApprovedMagi','irmaaSingleYears','irmaaApprovedSingleYears','ssMonthlyEarnings']) {
    if (Object.keys(raw[key] || {}).some(year=>!/^\d{4}$/.test(year))) return `Invalid history year in ${key}.`;
  }
  if (raw.rothSchedule != null) {
    const amounts=raw.rothSchedule.amounts;
    if (!amounts || typeof amounts!=='object' || Array.isArray(amounts) ||
        Object.entries(amounts).some(([age,value])=>!/^\d{1,3}$/.test(age) || Number(age)>125 || !Number.isFinite(value) || value<0)) return 'Invalid Roth schedule.';
  }
  return null;
}

export function inputError(raw) {
  const problem=sectionError(raw,false);
  if (problem || raw.couple===undefined) return problem;
  if (!raw.couple || typeof raw.couple !== 'object' || Array.isArray(raw.couple)) return 'Invalid household.';
  const {primary,spouse}=raw.couple;
  if (primary && spouse) {
    const horizon = Math.max(primary.planThroughAge-primary.currentAge,spouse.planThroughAge-spouse.currentAge);
    if ([primary,spouse].every(p=>p.retirementAge-p.currentAge>horizon))
      return 'The household horizon must include at least one retirement.';
  }
  for (const section of ['primary','spouse','shared']) {
    if (raw.couple[section] === undefined) continue;
    const error=sectionError(raw.couple[section],section !== 'shared');
    if (error) return `${section} — ${error}`;
  }
  return null;
}
