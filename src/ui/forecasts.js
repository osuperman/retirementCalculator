import { yearLabel } from './yearLabels.js';
import { computeShortfallInfo, getDisplayInputs, simulatePlan } from '../finance/engine.js';
import { inputError } from '../finance/inputValidation.js';
import { hasRetirementSpending } from './planStories.js';

export const forecastNames = {
  conservative: 'Conservative', expected: 'Expected', optimistic: 'Optimistic', custom: 'Custom',
};

export const forecastRates = [
  ['preReturn', 'Investments before retirement'],
  ['postReturn', 'Investments in retirement'],
  ['cashReturn', 'Cash interest'],
  ['inflation', 'General inflation', -99.99],
  ['healthInflation', 'Healthcare inflation', 0],
  ['ssCola', 'Social Security COLA', 0],
  ['homeAppreciation', 'Home appreciation'],
];

// Recover only editor fields, including incomplete values that still need correction.
export function restoreRateDraft(draft) {
  const fields = [...forecastRates.map(([field])=>field),'homeValue'];
  return Object.fromEntries(Object.entries(draft ?? {}).filter(([field,value])=>
    fields.includes(field) && (typeof value==='string' || value===null)));
}

// Both the on-screen preview and the two copy actions use these exact edits.
// Keep raw percentages while typing. Never replace a partial entry with zero.
export function forecastEdits(custom, key, draft) {
  const edits = {...custom?.[key]};
  for (const [field, value] of Object.entries(draft)) {
    const home = field === 'homeValue';
    const min = forecastRates.find(([name])=>name===field)?.[2] ?? (home ? 0 : -100);
    if (value === '' && (home || field==='ssCola' || field==='healthInflation')) {
      edits[field] = null;
    } else {
      const number = Number(value);
      if (value === '' || value == null || !Number.isFinite(number) || number < min || number > (home ? 1e12 : 100)) return null;
      edits[field] = home ? number : number / 100;
    }
  }
  return {...custom, [key]:edits};
}

// Each entry is a sensitivity test relative to the current plan, never an
// external economic prediction. Keep sparse edits so untouched rates track it.
const shifted = (rate, delta, floor = -1) =>
  Math.min(1, Math.max(floor, Number((rate + delta).toFixed(12))));

export function defaultProfiles(inputs) {
  const plan = getDisplayInputs(inputs);
  const { preReturn, postReturn, inflation, cashReturn } = plan;
  const expected = {
    preReturn, postReturn, inflation, cashReturn,
    healthInflation: plan.healthInflation ?? null, ssCola: plan.ssCola ?? null,
    homeAppreciation: 0, homeValue: 0,
  };
  function sensitivity(direction) {
    return {
      preReturn: shifted(preReturn, .02 * direction),
      postReturn: shifted(postReturn, .02 * direction),
      inflation: shifted(inflation, -.01 * direction, -.9999),
      cashReturn: shifted(cashReturn, .01 * direction),
      healthInflation: shifted(plan.healthInflation ?? inflation, -.01 * direction, 0),
      ssCola: shifted(plan.ssCola ?? Math.max(0, inflation), .01 * direction, 0),
      homeValue: 0, homeAppreciation: .01 * direction,
    };
  }
  return { conservative: sensitivity(-1), expected, optimistic: sensitivity(1), custom: {...expected} };
}

export function editRate(inputs, value, custom, field, amount) {
  if (value === 'expected' || !Object.hasOwn(forecastNames, value)) return custom;
  if (field !== 'netProceeds' && !Object.hasOwn(defaultProfiles(inputs).expected, field)) return custom;
  const overrides = {...custom?.[value], [field]: amount};
  // An explicit edit of nominal sale proceeds replaces any growth adjustment.
  if (field === 'netProceeds') overrides.homeValue = 0;
  return {...custom, [value]: overrides};
}

export function salePreview(inputs, profile) {
  const plan = getDisplayInputs(inputs);
  const years = (plan.saleYear ?? 0) - plan.projectionStartYear;
  const eligible = years > 0 && years <= plan.planThroughAge - plan.currentAge;
  const original = (Object.hasOwn(profile,'netProceeds') ? profile.netProceeds : plan.netProceeds) ?? 0;
  const change = eligible && profile.homeValue > 0
    ? profile.homeValue * ((1 + profile.homeAppreciation) ** years - 1) : 0;
  return { eligible, year: plan.saleYear, original, change, proceeds: Math.max(0, original + change) };
}

export function applyForecast(inputs, value, custom) {
  if (value === 'expected' || !Object.hasOwn(forecastNames, value)) return inputs;
  const defaults = defaultProfiles(inputs);
  const profile = {...defaults[value], ...custom?.[value]};
  const changes = {};
  for (const field of ['preReturn', 'postReturn', 'inflation', 'cashReturn', 'healthInflation', 'ssCola']) {
    if (profile[field] !== defaults.expected[field]) changes[field] = profile[field];
  }
  const sale = salePreview(inputs, profile);
  if (sale.change) changes.netProceeds = sale.proceeds;
  else if (Object.hasOwn(profile,'netProceeds')) changes.netProceeds = profile.netProceeds;
  if (!Object.keys(changes).length) return inputs;
  if (inputs.mode !== 'couple') return {...inputs, ...changes};
  const {couple} = inputs;
  return {...inputs, couple:{...couple, shared:{...couple.shared, ...changes}}};
}

export function forecastOutcome(inputs) {
  const issue = inputError(inputs);
  if (issue) return {issue};
  const result = simulatePlan(inputs);
  const {summary, yearlyData} = result;
  if (!summary.calculationValid || !yearlyData.length) {
    return {issue:summary.blockers?.[0]?.message || summary.modelNotices?.[0] || 'We couldn’t finish this forecast. Review your ages and rates in Basics.',
      notices:summary.modelNotices,blockers:summary.blockers};
  }
  const last = yearlyData.at(-1);
  const {firstShortfallAge,firstShortfallYear} = computeShortfallInfo(result);
  const factor = (1 + getDisplayInputs(inputs).inflation) ** (last.year - yearlyData[0].year + 1);
  return {
    gap:firstShortfallAge, through:yearLabel(firstShortfallYear ?? last.year,yearlyData),
    missingBudget: !hasRetirementSpending(inputs,result),
    age:last.age, ending:last.total, realEnding:last.total / factor,
    provisional:!!summary.modelNotices?.length, notices:summary.modelNotices,
  };
}
