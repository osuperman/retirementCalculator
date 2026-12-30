import { inheritanceError } from './inheritances.js';
import { fieldLabel } from './fieldLabels.js';
import {accountListError} from './accountList.js';
import {budgetFormatError} from './lifestyle.js';
import {annualCostsError} from './spendingCategories.js';
import {entryConflict} from './entryConflicts.js';
import {propertyDebtError} from './propertyDebt.js';
import {estateError} from './estate.js';
import { validateFinancialFacts } from './policy.js';

// Fractions are stored as decimals. Percent display and parsing happen at the UI boundary.
const fractions = new Set(`taxableBasisPct taxableAnnualTaxDrag taxableOrdinaryYield
  portfolioVolatility seppRate seppRateCeiling pensionSurvivorFraction stepUpShare ssCola
  ssReductionRate flexibleCutRate flexibleTriggerRate primaryPremiumShare creditCardApr`.split(/\s+/));
const cents = new Set(`balanceCash balanceTaxable balance401k balanceTradIra balanceRoth rothBasis
  balanceHsa creditCardDebt contrib401k contribMatch contribHsa baseExpenses healthcarePre65
  healthcarePost65 salaryIncome partTimeIncome ssIncome pensionIncome cashReserveFloor
  balanceInherited inheritedBasis inheritedPartialWithdrawalMinimum conversionBridge
  conversionMid conversionFinal tradIraBasis contribTradIra contribRothIra contribTaxable`.split(/\s+/));
const flags = new Set(`pensionNyExempt useAcaSubsidyEstimate allowReserveAsLastResort useSepp
  flexibleSpending salaryConfirmed retirementSpendingZeroConfirmed healthcarePre65Zero healthcarePost65Zero rmdOverride iraRothEligible spouseSoleIra spouseSole401k
  inheritedEligibleBeneficiary inheritedSpouseUniform reinvestSurplus`.split(/\s+/));
const selections = {
  inheritedContinuation: ['unknown','bco','standard'],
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

const words = key => `“${fieldLabel(key)}”`;

function sectionProblem(raw, person, owner) {
  const issueAt = (message,field) => ({message,owner,field});
  if (!raw || typeof raw!=='object' || Array.isArray(raw)) return issueAt('Choose a complete plan export and try again.');
  if (raw.inheritances!==undefined) {
    if (!Array.isArray(raw.inheritances)) return issueAt('Use a plan export with a list of inheritances.');
    for (const event of raw.inheritances) {
      const error=inheritanceError(event);
      if (error) return issueAt(error);
    }
  }
  const issue=accountListError(raw,owner,true) || budgetFormatError(raw.lifestyleBudget) || annualCostsError(raw)
    || propertyDebtError(raw.propertyDebt,owner) || estateError(raw.estatePlan);
  if(issue) return issueAt(issue);
  try { validateFinancialFacts(raw); } catch (e) { return {message:e.message,owner,...e}; }
  for (const key of Object.keys(raw)) {
    const value = raw[key];
    if (key === 'retirementShockRate' && value != null && (!Number.isFinite(value) || value < -1 || value > 0))
      return issueAt('Enter a first-year market loss between 0% and 100%.',key);
    if (Object.hasOwn(limits,key) && (value != null || ['currentAge','retirementAge','planThroughAge','rmdStartAge','ssAge','householdSize'].includes(key))) {
      const [min,max] = limits[key];
      if (!Number.isInteger(value) || value < min || value > max) return issueAt(`Enter a whole number from ${min} to ${max} for ${words(key)}.`,key);
    }
    if (fractions.has(key) && value != null && (!Number.isFinite(value) || value<0 || value>1)) return issueAt(`Enter 0–100% for ${words(key)}.`,key);
    if (cents.has(key) && (!Number.isFinite(value) || value<0)) return issueAt(`Enter 0 or more for ${words(key)}.`,key);
    if (flags.has(key) && typeof value !== 'boolean') return issueAt(`Select or clear the option for ${words(key)}.`,key);
    if (Object.hasOwn(selections,key) && !selections[key].includes(value)) return issueAt(`Choose an available option for ${words(key)}.`,key);
    if (['cashReturn','preReturn','postReturn','inflation','pensionCola'].includes(key) &&
      (!Number.isFinite(value) || value < -1 || value > 1 || (key === 'inflation' && value === -1))) return issueAt(key==='inflation' ? 'Enter inflation above −100% and up to 100%.' : `Enter a rate from −100% to 100% for ${words(key)}.`,key);
    if (['name','employerPlanLabel','inheritedContractLabel','inheritedContractSourceNote'].includes(key) && typeof value!=='string') return issueAt(`Enter text for ${words(key)}.`,key);
  }
  if (raw.planThroughAge < raw.currentAge || (!person && raw.retirementAge > raw.planThroughAge)) return issueAt('“Plan until age” must be at least your age now and the age you retire.','planThroughAge');
  for (const key of ['historicalMagi','irmaaApprovedMagi','irmaaSingleYears','irmaaApprovedSingleYears','ssMonthlyEarnings']) {
    if (Object.keys(raw[key] || {}).some(year=>!/^\d{4}$/.test(year))) return issueAt(`Enter four digits for each year under ${words(key)}.`,key);
  }
  if (raw.rothSchedule != null) {
    if (raw.rothSchedule.name != null && typeof raw.rothSchedule.name !== 'string') return issueAt('Enter a name for the Roth conversion strategy.');
    const amounts=raw.rothSchedule.amounts;
    if (!amounts || typeof amounts!=='object' || Array.isArray(amounts) ||
        Object.entries(amounts).some(([age,value])=>!/^\d{1,3}$/.test(age) || Number(age)>125 || !Number.isFinite(value) || value<0)) return issueAt('Enter a conversion amount of $0 or more for each age on the Roth schedule.');
  }
  return null;
}

// A correctable duplicate in one stored scenario must not lock the library.
function storedProblem(raw) {
  const problem=sectionProblem(raw,false,'individual');
  if (problem || raw.couple===undefined) return problem;
  if (!raw.couple || typeof raw.couple !== 'object' || Array.isArray(raw.couple))
    return {message:'Choose a plan export with both people’s household details.'};
  const {primary,spouse}=raw.couple;
  if (primary && spouse) {
    const horizon = Math.max(primary.planThroughAge-primary.currentAge,spouse.planThroughAge-spouse.currentAge);
    if ([primary,spouse].every(p=>p.retirementAge-p.currentAge>horizon))
      return {owner:'primary',field:'planThroughAge',
        message:'At least one of you must retire before the plan ends. Raise “Plan until age” or lower a retirement age.'};
  }
  for (const section of ['primary','spouse','shared']) {
    if (raw.couple[section] === undefined) continue;
    const error=sectionProblem(raw.couple[section],section !== 'shared',section);
    if (error) return {...error,message:`${raw.couple[section]?.name || fieldLabel(section)}: ${error.message}`};
  }
  return null;
}

export function storedInputError(raw) {
  return storedProblem(raw)?.message || null;
}

// Keep the field and owner with the message. The UI never needs to infer
// either from display labels or people's names.
export function inputProblem(raw) {
  return storedProblem(raw) || entryConflict(raw);
}

export function inputError(raw) {
  return inputProblem(raw)?.message || null;
}
