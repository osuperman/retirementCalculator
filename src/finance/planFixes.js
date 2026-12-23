import { scaledBudget } from './fundingStatus.js';

// Plans with one change each, so the market test can show how much it helps.
export function planFixes(inputs) {
  const couple = inputs.mode === 'couple';
  const people = couple ? ['primary', 'spouse'].map(owner => inputs.couple[owner]) : [inputs];
  const budget = couple ? inputs.couple.shared : inputs;
  const build = (change, shared = {}) => couple
    ? {...inputs, couple: {primary: {...people[0], ...change(people[0])}, spouse: {...people[1], ...change(people[1])}, shared: {...budget, ...shared}}}
    : {...inputs, ...change(inputs), ...shared};
  const none = () => ({});
  const canWait = p => p.currentAge < p.retirementAge && p.retirementAge + 2 < p.planThroughAge;
  const canDelay = p => p.ssIncome > 0 && p.ssAge < 70 && p.currentAge < p.ssAge && p.planThroughAge > 70;
  const later = p => canWait(p) ? {retirementAge: p.retirementAge + 2} : {};
  const delay = p => canDelay(p) ? {ssAge: 70} : {};
  const less = scaledBudget(budget, budget.baseExpenses * .9);
  const fixes = [];
  if (people.some(canWait)) fixes.push({label: 'Retire 2 years later', inputs: build(later)});
  if (budget.baseExpenses > 0) fixes.push({label: 'Spend 10% less in retirement', inputs: build(none, less)});
  if (people.some(canDelay)) fixes.push({label: 'Start Social Security at 70', inputs: build(delay)});
  if (fixes.length > 1) fixes.push({label: 'Do all of these', inputs: build(
    p => ({...later(p), ...delay(p)}), budget.baseExpenses > 0 ? less : {})});
  return fixes;
}
