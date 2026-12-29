import {
  computeIrmaaSurcharge, effectiveSsClaimAge, federalPovertyLevel, getDisplayInputs, getFederalTaxParams,
  personConversionTarget, simulatePlan,
} from '../finance/engine.js';
import { conversionSource } from './accountPalette.js';
import { medicalSchedule } from '../finance/schedule.js';
import { marketplaceStatus } from '../finance/marketplaceStatus.js';
import { scheduleYears } from './rothAnalysis.js';
import { yearInText } from './yearLabels.js';

function ownerName(key, person) {
  return person.name || (key === 'primary' ? 'Primary' : 'Spouse');
}

// Only the live comparison strategies have a moving income target. Once an
// option is applied, its saved amounts stay fixed even if its old name remains.
function strategyFor({name, plan}, display) {
  const bracket = Number(name.match(/^(12|22|24)%/)?.[1]) || null;
  const owner = name.startsWith('Primary ·') ? 'primary' : name.startsWith('Spouse ·') ? 'spouse' : null;
  const person = owner ? plan.couple[owner] : plan;
  const first = display.projectionStartYear;
  const yearAt = age => first + age - person.currentAge;
  const beforeSS = name.endsWith('before SS');
  const marketplace = name.startsWith('Marketplace ·');
  const medicare = name.startsWith('Medicare ·');
  const start = owner ? yearAt(person.retirementAge) : name.endsWith('65 onward') ? yearAt(65)
    : medicare ? yearAt(63) : first;
  const claimYear = beforeSS ? yearAt(effectiveSsClaimAge(person.ssAge)) : null;
  const ownerEnd = owner && person.deathYear != null ? person.deathYear + 1 : Infinity;
  const stop = beforeSS ? Math.min(claimYear, ownerEnd) : marketplace ? yearAt(65)
    : medicare ? yearAt(person.planThroughAge) - 1 : Infinity;
  let timing = '';
  if (beforeSS && stop === claimYear && stop <= first + display.planThroughAge - display.currentAge && stop >= first) {
    const whose = owner ? ownerName(owner, person) + '’s' : 'your';
    timing = 'This schedule stops in ' + yearInText(stop, plan) + ', when ' + whose + ' Social Security starts.';
  } else if (beforeSS) timing = 'This schedule only tests retirement years before Social Security starts.';
  else if (marketplace) timing = 'This schedule tests retirement years before age 65.';
  else if (medicare) timing = 'This schedule tests income from age 63 where the plan includes premiums two years later.';
  else if (name.endsWith('65 onward')) timing = 'This schedule tests retirement years from age 65 onward.';

  let explanation;
  if (bracket) explanation = 'The planner tests how much could fit in the ' + bracket + '% federal tax bracket.'
    + (plan.mode === 'couple' ? ' It splits the target equally among retired account owners.' : '');
  else if (owner) explanation = 'This option tests $25,000 a year in today’s dollars for ' + ownerName(owner,person) + ' alone.';
  else if (marketplace) explanation = 'This option aims to keep household income below the estimated limit for Marketplace premium assistance. Coverage and other income still affect eligibility.';
  else if (medicare) explanation = 'This option aims to keep income below the first Medicare surcharge threshold for premiums two years later.';
  else if (name === 'No conversions') explanation = 'This option leaves the money in your existing accounts until it’s withdrawn.';
  else if (name === 'Manual settings') explanation = 'Your manual yearly amounts apply from retirement until Social Security starts for each person.';
  else if (name === 'Open plan') explanation = 'These are the projected transfers under your current Roth settings.';
  else explanation = 'This preview uses the amounts you entered in today’s dollars, adjusted for inflation each year.';
  return {bracket, marketplace, medicare, automatic:!!(bracket || marketplace || medicare || owner), start, stop, timing, explanation};
}

// An unchanged medical total doesn't mean the plan estimated assistance.
function coverageNotice(plan, year, ages) {
  const periods = Object.entries(ages).map(([key,age]) =>
    medicalSchedule(key === 'individual' ? plan : plan.couple[key],age,year,1));
  if (!periods.some(period=>period.beforeMonths)) return '';
  const settings = plan.mode === 'couple' ? plan.couple.shared : plan;
  if (!periods.some(period=>period.pre > 0)) return 'To estimate Marketplace premium assistance, first enter your healthcare costs before Medicare.';
  if (!settings.useAcaSubsidyEstimate || !settings.acaEligible || !(settings.acaAnnualPremium > 0 && settings.acaBenchmarkPremium > 0)
    || (settings.acaCoverageMonths === 0 && (settings.acaCoverageYear == null || settings.acaCoverageYear === year))) {
    return marketplaceStatus(settings);
  }
  return '';
}

function transferFor(plan, row, key, age, inflation, divisor) {
  const single = key === 'individual';
  const person = single ? plan : plan.couple[key];
  const detail = single ? row : row.ownerDetails[key];
  const target = personConversionTarget(person,age,inflation,row.year);
  const ira = single ? row.iraConversion : row.iraConversion?.[key];
  const workplace = single ? plan.employerPlanLabel || '401(k)' : detail.employerPlanLabel;
  const source = conversionSource(detail.conversion, ira, workplace);
  return {
    key, age, name: single ? '' : ownerName(key,person),
    source,
    target: target / divisor, today:personConversionTarget(person,age,1,row.year),
    amount: detail.conversion / divisor, capped: target > detail.conversion,
  };
}

function whyThisYear(item, raw, previous, strategy, name, display, inflation) {
  if (item.capped && !raw.conversion) return 'No eligible funds for the requested transfer.';
  if (item.capped) return 'Available funds limit the transfer.';
  if (!raw.conversion) {
    if (item.year < strategy.start || item.year >= strategy.stop) return 'Outside this schedule’s years.';
    if (name === 'No conversions') return 'This option skips conversions.';
    if (!strategy.automatic) return 'No transfer scheduled.';
    const room = strategy.bracket ? item.top * item.divisor - raw.ordinaryAfterDeduction : null;
    if (strategy.bracket && room <= 0) return 'Income already fills this bracket.';
    // The optimizer targets $100 below the threshold. Reuse the engine's
    // income tests rather than assuming the person receives any assistance.
    if (strategy.marketplace && raw.magi + Math.max(0,raw.ss-raw.taxableSs) >=
      4 * federalPovertyLevel(display.householdSize,raw.year,display.inflation) - 100) {
      return 'Income already reaches the Marketplace target.';
    }
    if (strategy.medicare && raw.year + 2 >= 2026 &&
      computeIrmaaSurcharge(raw.magi + 100,raw.year + 2,display.inflation,1,display.filingStatus) > 0) {
      return 'Income already exceeds the Medicare target.';
    }
    if (!raw.k401 && !raw.tradIra) return 'No pre-tax balance remains at year-end.';
    if (strategy.bracket && room < 100 * item.transfers.length * inflation) return 'The room left is below the smallest step tested.';
    if (strategy.bracket) return 'No amount targeted in this bracket.';
    return 'No transfer scheduled.';
  }
  if (strategy.marketplace) return 'Targets Marketplace income limits.';
  if (strategy.medicare) return 'Targets the first Medicare threshold.';
  if (!strategy.bracket) return name.endsWith('before SS') ? 'Before Social Security starts.' : 'Uses your yearly target.';
  if (raw.ordinaryAfterDeduction > item.top * item.divisor + 1) return 'Income exceeds the bracket target.';
  // State observable events, without claiming that one event caused the
  // entire difference. Otherwise give the actual bracket being tested.
  if (previous) {
    if (raw.pension && !previous.pension) return 'Pension income starts.';
    if (raw.ss && !previous.ss) return 'Social Security starts.';
    if (raw.rmdAmount && !previous.rmdAmount) return 'Required withdrawals start.';
    if (previous.grossSalary && !raw.grossSalary) return 'Salary income ends.';
    if (previous.partTime && !raw.partTime) return 'Part-time pay ends.';
    if (previous.partTime > raw.partTime) return 'Part-time pay drops.';
  }
  return 'Targets the ' + strategy.bracket + '% bracket.';
}

export function rothYearReasons(current, choice, real) {
  const {plan} = choice;
  const display = getDisplayInputs(plan);
  const strategy = strategyFor(choice, display);
  const projection = simulatePlan(plan).yearlyData;
  const years = scheduleYears(plan).map(({year,ages}) => {
    const i = year - display.projectionStartYear;
    const raw = projection[i];
    const inflation = (1 + display.inflation) ** i;
    const divisor = real ? inflation : 1;
    const transfers = Object.entries(ages).map(([key,age]) => transferFor(plan,raw,key,age,inflation,divisor));
    const later = choice.series[i+2];
    const item = {
      ...choice.series[i], transfers, divisor, current:current.series[i],
      today:transfers.reduce((sum,t)=>sum+t.today,0),
      capped:transfers.some(t=>t.capped), target:transfers.reduce((sum,t)=>sum+t.target,0),
      coverageNotice: coverageNotice(plan,year,ages),
      laterSurcharge: later ? later.surcharge - current.series[i+2].surcharge : null,
    };
    if (strategy.bracket) {
      const params = getFederalTaxParams(year,display.inflation,raw.filingStatus ?? display.filingStatus);
      item.top = params.ordinaryBrackets.find(b=>b[2] === strategy.bracket / 100)[1] / divisor;
      item.ordinary = raw.ordinaryAfterDeduction / divisor;
    }
    item.reason = whyThisYear(item,raw,projection[i-1],strategy,choice.name,display,inflation);
    return item;
  });
  // The tested period includes zero years before the first and after the
  // last transfer. User-entered schedules stay focused on actual targets
  // and years where this preview would remove a current transfer.
  const focus = years.filter(item=>strategy.automatic
    ? item.year>=strategy.start && item.year<strategy.stop
    : item.target || item.conversion || item.current.conversion);
  const first = focus[0]?.year ?? years[0]?.year;
  const last = focus.at(-1)?.year ?? first;
  return {strategy,years,first,last};
}

// For this comparison only, skip the selected year's transfers while
// preserving all earlier conversions. Subtracting the conversion from income
// can misstate the result when withdrawals or taxable benefits also move.
export function incomeWithoutTransfer(plan, item) {
  if (!item.top || !item.conversion) return item.ordinary;
  const skip = (person, age) => {
    const schedule = person.rothSchedule;
    return {...person,rothSchedule:{...schedule,amounts:{...schedule.amounts,[age]:0}}};
  };
  let trial = plan;
  for (const {key, age} of item.transfers) {
    trial = key === 'individual' ? skip(plan,age)
      : {...trial,couple:{...trial.couple,[key]:skip(plan.couple[key],age)}};
  }
  const row = simulatePlan(trial).yearlyData.find(r=>r.year===item.year);
  return row?.calculationValid && Number.isFinite(row.ordinaryAfterDeduction)
    ? row.ordinaryAfterDeduction / item.divisor : null;
}
