import { effectiveSsClaimAge } from '../finance/engine.js';
import { ownersFor, scheduleYears } from './rothAnalysis.js';

// Preserve requested amounts, even if a projection caps a transfer. The annual
// schedule replaces all of an owner's manual windows when it is applied.
export function editableRothAmounts(plan) {
  const years = scheduleYears(plan);
  return Object.fromEntries(ownersFor(plan).map(owner => {
    const person = owner === 'individual' ? plan : plan.couple[owner];
    if (person.rothSchedule?.amounts) return [owner, {...person.rothSchedule.amounts}];
    const amounts = {};
    for (const {ages} of years) {
      const age = ages[owner];
      if (age == null || age >= effectiveSsClaimAge(person.ssAge)) continue;
      const amount = age < 60 ? person.conversionBridge : age < 65 ? person.conversionMid : person.conversionFinal;
      if (amount > 0) amounts[age] = amount;
    }
    return [owner, amounts];
  }));
}

// Accept currency copied from a statement. Reject malformed groupings rather
// than silently turning "10,00" into a different amount.
export function readRothAmount(value) {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null;
  const text = (value ?? '').trim().replace(/^\$\s*/, '');
  if (!/^(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{0,2})?|\.\d{1,2})$/.test(text)) return null;
  const amount = Number(text.replaceAll(',', ''));
  return amount <= 1e12 ? amount : null;
}

// Edits are keyed by calendar year. Saved targets are keyed by each person's
// age. A zero explicitly skips a year, including in an existing schedule.
export function editRothYears(amounts, years, owner, edits) {
  const updated = {...amounts[owner]};
  const errors = {};
  for (const {year, ages} of years) {
    if (ages[owner] == null || !Object.hasOwn(edits, year)) continue;
    const value = edits[year];
    const amount = readRothAmount(value);
    if (amount == null) {
      errors[year] = String(value ?? '').trim()
        ? 'Enter an amount from $0 to $1,000,000,000,000 with up to two decimal places.'
        : 'Enter an amount or type 0 to skip this year.';
    } else if (amount === 0) {
      delete updated[ages[owner]];
    } else {
      updated[ages[owner]] = amount;
    }
  }
  return {amounts: Object.keys(errors).length ? null : {...amounts, [owner]: updated}, errors};
}
