// Monthly amounts use today's prices. Desired is the full amount including essentials.
export function annualTotal(budget, level) {
  return budget.items.reduce((total, item) => total + Number(item[level]), 0) * 12;
}

export function budgetError(budget) {
  if (budget == null) return null;
  const age = n => Number.isInteger(n) && n >= 0 && n <= 150;
  const cost = n => Number.isFinite(n) && n >= 0 && n <= 1e10;
  const named = item => typeof item?.label === 'string' && item.label.trim() && item.label.length <= 80;
  if (typeof budget.enabled !== 'boolean' || !['essential','desired'].includes(budget.level)
    || !cost(budget.simpleAnnual) || !Array.isArray(budget.items) || !Array.isArray(budget.phases))
    return 'Check the retirement budget and original annual amount.';
  if (budget.items.length < 1 || budget.items.length > 100) return 'Use between 1 and 100 budget categories.';
  for (const item of budget.items) {
    if (!named(item)) return 'Give every category a name.';
    if (!cost(item.essential) || !cost(item.desired) || item.desired < item.essential)
      return item.label + ' needs two nonnegative amounts. The desired total must include essentials.';
    if ((item.from != null && !age(item.from)) || (item.to != null && !age(item.to)) ||
        (item.from != null && item.to != null && item.from > item.to))
      return item.label + ' needs whole ages from 0 to 150 in start to end order.';
  }
  if (budget.phases.length > 30) return 'Use up to 30 spending phases.';
  const starts = new Set();
  for (const phase of budget.phases) {
    if (!named(phase) || !age(phase.age) || !Number.isFinite(phase.percent) || phase.percent < 0 || phase.percent > 500)
      return 'Each phase needs a name, a whole start age from 0 to 150 and a percentage from 0 to 500.';
    if (starts.has(phase.age)) return 'Start each phase at a different age.';
    starts.add(phase.age);
  }
  return null;
}

// Existing sliders and spending searches vary baseExpenses. Scale the entire
// schedule by their target, keeping all timing and category proportions intact.
export function budgetScale(plan) {
  const budget = plan.lifestyleBudget;
  if (!budget?.enabled) return 1;
  const total = annualTotal(budget,budget.level);
  return total > 0 ? plan.baseExpenses / total : 1;
}

export function budgetAtAge(plan, age) {
  const budget = plan.lifestyleBudget;
  if (!budget?.enabled) return null;
  let essential = 0, desired = 0, phase = null;
  for (const item of budget.items) {
    if ((item.from != null && age < item.from) || (item.to != null && age > item.to)) continue;
    essential += item.essential;
    desired += item.desired;
  }
  for (const entry of budget.phases)
    if (age >= entry.age && (!phase || entry.age > phase.age)) phase = entry;
  const factor = 12 * budgetScale(plan) * (phase?.percent ?? 100) / 100;
  essential *= factor;
  desired *= factor;
  return { essential, desired, phase, amount:budget.level === 'essential' ? essential : desired };
}

export function budgetForLevel(plan, level) {
  return { lifestyleBudget:{...plan.lifestyleBudget,level}, baseExpenses:annualTotal(plan.lifestyleBudget,level)*budgetScale(plan) };
}

export function firstLifestyle(plan) {
  return budgetAtAge(plan,Math.max(plan.currentAge,plan.retirementAge))?.amount ?? plan.baseExpenses;
}

export function setBudget(inputs, budget) {
  const changes = {lifestyleBudget:budget,baseExpenses:budget.enabled ? annualTotal(budget,budget.level) : budget.simpleAnnual};
  return inputs.mode === 'couple'
    ? {...inputs,couple:{...inputs.couple,shared:{...inputs.couple.shared,...changes}}}
    : {...inputs,...changes};
}
