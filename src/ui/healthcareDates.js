import { PROJECTION_START_YEAR } from '../finance/engine.js';
import { aliveFraction, healthcareAmount } from '../finance/policy.js';
import { medicalSchedule } from '../finance/schedule.js';
import { yearInText } from './yearLabels.js';

export const monthNames = 'January February March April May June July August September October November December'.split(' ');

export function medicareDate(person, start = PROJECTION_START_YEAR) {
  return {
    year: person.medicareStartYear ?? start + 65 - person.currentAge,
    month: person.medicareStartMonth || 1,
  };
}

// Use the same period (or reason to skip it) on the form and in search.
export function healthcareCaptions(dates) {
  if (!dates) return {};
  const {before, withMedicare} = dates;
  let first = withMedicare ? 'Medicare covers all your retired months in this plan.' : 'There are no retired months in this plan.';
  if (before) first = before.from === before.through ? before.from+' only' : before.from+' through '+before.through;
  return {
    healthcarePre65: first,
    healthcarePost65: withMedicare ? 'Starting '+withMedicare : 'This plan has no retired months with Medicare.',
  };
}

// Keep the checklist, closed row and projection on the same calendar as the editor.
export function healthcarePeriods(inputs, person) {
  const dates = healthcareDates(inputs, person);
  if (!dates) return null;
  return [
    {key:'healthcarePre65', label:'before Medicare', from:dates.before?.from},
    {key:'healthcarePost65', label:'with Medicare', from:dates.withMedicare},
  ].filter(period => period.from).map(period => ({...period, amount:healthcareAmount(person,period.key)}));
}

// Read the same retired months as the projection, including partial years.
// A couple shares the longer projection, but coverage is individual.
export function healthcareDates(inputs, person) {
  const couple = inputs.mode === 'couple';
  const shared = couple ? inputs.couple.shared : inputs;
  const start = shared.projectionStartYear ?? PROJECTION_START_YEAR;
  const people = couple ? [inputs.couple.primary, inputs.couple.spouse] : [person];
  const end = start + Math.max(...people.map(p => p.planThroughAge - p.currentAge));
  const {year, month} = medicareDate(person, start);
  if (![start, end, year, month, person.currentAge, person.retirementAge].every(Number.isInteger)
    || end < start || end - start > 125 || month < 1 || month > 12) return null;

  const date = (m, y) => monthNames[m - 1] + ' ' + yearInText(y, inputs);
  let before, withMedicare, split;
  for (let y = start; y <= end; y++) {
    const alive = couple ? aliveFraction(person, y) : 1;
    const row = medicalSchedule(person, person.currentAge + y - start, y, 1, alive);
    if (row.beforeMonths) {
      before ??= {from: date(row.start, y)};
      before.through = date(row.beforeEnd, y);
    }
    const coveredMonths = row.last - row.afterStart + 1;
    if (coveredMonths <= 0) continue;
    withMedicare = date(row.afterStart, y);
    if (row.beforeMonths) split = {year: yearInText(y, inputs), before: row.beforeMonths, withMedicare: coveredMonths};
    break;
  }
  return {enrollment: date(month, year), before, withMedicare, split};
}
