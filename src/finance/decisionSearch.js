import { computeShortfallInfo, normalizeInputs, simulatePlan } from './engine.js';
import { inputError } from './inputValidation.js';
import { annualTotal, budgetScale } from './lifestyle.js';
import { meetsPortfolioGoal } from './fundingStatus.js';

// Projected bills and taxes use the prices at the start of each year.
// A closing savings balance is one inflation period later.
export function decisionMetrics(plan, results, goal = 0) {
  const rows = results.yearlyData;
  if (!results.summary.calculationValid || !rows.length) return null;
  const {inflation} = plan.mode === 'couple' ? plan.couple.shared : plan;
  const start = rows[0].year;
  const last = rows.at(-1);
  const ending = last.total / (1 + inflation) ** (last.year - start + 1);
  let unpaid = 0, tax = 0;
  for (const row of rows) {
    const factor = (1 + inflation) ** (row.year - start);
    unpaid += (row.unmetCashFlow ?? 0) / factor;
    tax += (row.fullYearTax ?? row.tax) / factor;
  }
  if (![ending,unpaid,tax].every(Number.isFinite)) return null;
  const gap = computeShortfallInfo(results);
  const funded = gap.status !== 'danger';
  return {plan, funded, meets:funded && meetsPortfolioGoal(ending, goal), ending, unpaid, firstGap:gap.firstShortfallYear, tax};
}

function optionalAnnual(shared) {
  const budget = shared.lifestyleBudget;
  if (!budget?.enabled) return shared.baseExpenses;
  if (budget.level === 'essential' || !annualTotal(budget,'desired')) return 0;
  return budgetScale(shared) * annualTotal(budget,'extra');
}

export function decisionLimits(inputs, owner = inputs.mode === 'couple' ? 'primary' : 'individual') {
  const joint = inputs.mode === 'couple';
  if (!(joint ? ['primary','spouse'] : ['individual']).includes(owner))
    throw Error('Choose a person in your current plan.');
  const person = joint ? inputs.couple[owner] : inputs;
  const shared = joint ? inputs.couple.shared : inputs;
  const partner = joint && inputs.couple[owner === 'primary' ? 'spouse' : 'primary'];
  const benefit = person.ssIncome > 0 || (joint && !person.ssIncludesSpousal && partner.ssIncome > 0);
  const endAge = joint && person.deathYear != null
    ? Math.min(person.planThroughAge,person.currentAge + person.deathYear - shared.projectionStartYear - 1)
    : person.planThroughAge;
  const years = (age, cap, steps) => age < person.currentAge ? 0 : Math.max(0, Math.min(steps, endAge-age, cap-age));
  return {
    delay:years(person.retirementAge,75,5),
    claim:benefit && !person.ssPriorWithheldMonths ? years(person.ssAge,70,3) : 0,
    cut:Math.min(2000, Math.floor((optionalAnnual(shared) + 1e-7) / 600) * 50),
  };
}

// Reducing baseExpenses alone would also scale essential amounts. Instead,
// reduce each category's extras by the same proportion and keep the plan's
// original scale, age ranges, phases and any separate survivor amount.
function spendingChange(shared, cut) {
  if (!cut) return {};
  const baseExpenses = Math.max(0, shared.baseExpenses - cut * 12);
  const budget = shared.lifestyleBudget;
  if (!budget?.enabled) return {baseExpenses};
  const keep = Math.max(0, 1 - cut * 12 / optionalAnnual(shared));
  const items = budget.items.map(item=>({
    ...item, desired:item.essential + keep * (item.desired - item.essential),
  }));
  const lifestyleBudget={...budget,items};
  return {baseExpenses:annualTotal(lifestyleBudget,budget.level)*budgetScale(shared),lifestyleBudget};
}

const count = row => Number(!!row.delay) + Number(!!row.claim) + Number(!!row.cut);

function alternatives(candidates, baseline, options) {
  // No fixed exchange rate exists between a year of work and dollars of
  // spending. Use each change as a share of the user's stated tolerance.
  const size = row => row.delay / (options.delay || 1)
    + row.claim / (options.claim || 1) + row.cut / (options.cut || 1);
  const protect = row => options.priority === 'spending' ? row.cut :
    options.priority === 'retirement' ? row.delay : 0;
  const smallest = (a,b) => protect(a)-protect(b) || count(a)-count(b) ||
    size(a)-size(b) || b.ending-a.ending;
  const closest = (a,b) => Number(b.funded)-Number(a.funded) ||
    (a.funded ? 0 : a.unpaid-b.unpaid) || b.ending-a.ending;
  const ranked = candidates.filter(row=>baseline.meets
    ? row.meets && row.ending > baseline.ending
    : row.meets || closest(row,baseline) < 0);
  ranked.sort((a,b)=>Number(b.meets)-Number(a.meets) ||
    (!a.meets && closest(a,b)) || smallest(a,b));
  if (!ranked.length) return [];
  // Preserve the leading result and the best available one-change paths,
  // even if several adjacent budget steps would otherwise fill the list.
  const chosen = new Set([ranked[0]]);
  for (const key of ['delay','claim','cut']) {
    const solo = ranked.find(row=>row[key] && count(row) === 1);
    if (solo) chosen.add(solo);
  }
  const combination = ranked.find(row=>count(row) > 1);
  if (combination) chosen.add(combination);
  for (const row of ranked) {
    if (chosen.size >= 5) break;
    chosen.add(row);
  }
  return ranked.filter(row=>chosen.has(row));
}

// The search includes the unchanged plan and at most 6 × 41 × 4 grid points
// in total. Test all of them: taxes and subsidies need not be monotone.
export function searchDecisions(inputs, options, progress) {
  const {goal = 0, delay = 0, cut = 0, claim = 0, priority = 'fewest'} = options;
  const valid = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  if (!Number.isFinite(goal) || goal < 0 || !valid(delay,5) || !valid(claim,3) ||
      !valid(cut,2000) || cut % 50 || !['fewest','spending','retirement'].includes(priority))
    throw Error('Check the portfolio goal, priority and allowed changes.');
  const source = normalizeInputs(inputs);
  const issue = inputError(source);
  if (issue) throw Error(issue);
  const joint = source.mode === 'couple';
  const owner = options.owner ?? (joint ? 'primary' : 'individual');
  const person = joint ? source.couple[owner] : source;
  const shared = joint ? source.couple.shared : source;
  const limits = decisionLimits(source,owner);
  const maxDelay = Math.min(delay,limits.delay);
  const maxCut = Math.min(cut,limits.cut);
  const maxClaim = Math.min(claim,limits.claim);
  const total = (1 + maxDelay) * (1 + maxCut/50) * (1 + maxClaim);
  const candidates = [];
  let baseline, tested = 0, invalid = 0;
  for (let reduction = 0; reduction <= maxCut; reduction += 50) {
    const budget = spendingChange(shared,reduction);
    for (let work = 0; work <= maxDelay; work++) {
      for (let wait = 0; wait <= maxClaim; wait++) {
        const dates = {retirementAge:person.retirementAge+work, ssAge:person.ssAge+wait};
        const plan = joint ? {...source,couple:{...source.couple,
          [owner]:{...person,...dates}, shared:{...shared,...budget}}} : {...source,...dates,...budget};
        const metrics = decisionMetrics(plan,simulatePlan(plan),goal);
        if (!tested && !metrics) throw Error('Review your current plan before comparing changes.');
        if (metrics) {
          const row = {...metrics,delay:work,claim:wait,cut:reduction};
          if (tested) candidates.push(row);
          else baseline = row;
        } else invalid++;
        tested++;
        if (tested % 10 === 0 || tested === total) progress?.(tested,total);
      }
    }
  }
  return {tested,invalid,baseline,choices:alternatives(candidates,baseline,{priority,delay,cut,claim})};
}
