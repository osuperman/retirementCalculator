import { computeShortfallInfo, getDisplayInputs, normalizeInputs, simulatePlan } from '../finance/engine.js';
import { inputError } from '../finance/inputValidation.js';
import { roadStretches } from './ageRoad.js';
import { hasRetirementSpending } from './planStories.js';
import { roadShare } from './scenarioComparison.js';

export function comparisonChoices(saved, activeId, draft, selected = [], draftLabel, preview) {
  const choices = saved.map((item, i) => ({
    ...item, key: 'saved:' + item.id,
    label: saved.some(other => other !== item && other.name === item.name)
      ? item.name + ' (#' + (i+1) + ')' : item.name,
  }));
  if (draft) choices.push({ key:'draft', label:draftLabel || 'Current edits (unsaved)', inputs:draft });
  if (preview) choices.push({key:'preview', label:preview.label, inputs:preview.inputs});
  // Keep the slot until the user replaces it. The usual fallback to another
  // plan would put unrelated projections under the same report letters.
  const expired = !preview && selected.includes('preview');
  if (expired) choices.push({key:'preview',label:'Choose a plan',expired:true});
  const byKey = key => choices.find(item => item.key === key);
  const active = byKey('saved:' + activeId);
  const a = byKey(selected[0]) ?? choices.find(item=>item.isBase) ?? active ?? choices[0];
  const b = [byKey(selected[1]), byKey('draft'), active, ...choices].find(item => item && item !== a);
  const items = [...new Set([a, b, ...selected.slice(2).map(byKey)].filter(Boolean))].slice(0,4);
  return { choices, a, b, items, expired };
}

export function projectChoice(raw) {
  const inputs = normalizeInputs(raw);
  const issue = inputError(inputs);
  if (issue) return { inputs, issue };
  const results = simulatePlan(inputs);
  const {summary, yearlyData} = results;
  if (!summary.calculationValid || !yearlyData.length) {
    return {inputs, issue: summary.blockers?.[0]?.message ||
      yearlyData.find(row => row.calculationValid === false)?.calculationNotice ||
      summary.modelNotices?.[0] || 'The projection could not be resolved.'};
  }
  const display = getDisplayInputs(inputs);
  const couple = inputs.mode === 'couple';
  const primary = couple ? inputs.couple.primary : inputs;
  return {
    inputs, results, display, start:yearlyData[0].year, end:yearlyData.at(-1).year,
    retirementAge:primary.retirementAge,
    spouseAge:couple ? inputs.couple.spouse.retirementAge : null,
    gap:computeShortfallInfo(results).firstShortfallYear,
  };
}

// One road per plan. Every road shares the same ages, so a longer plan has a longer road.
export function planRoad({inputs, results}, first, last) {
  const rows = results.yearlyData;
  const missingBudget = !hasRetirementSpending(inputs, results);
  return roadStretches(rows, results.summary, {missingBudget}).map(({kind, from, to}) => {
    const left = roadShare(rows[from].age, first, last + 1);
    return {kind, left, width:roadShare(rows[to].age + 1, first, last + 1) - left};
  });
}

export const measures = {
  total:'Year-end portfolio value', income:'Income for the plan', spending:'Spending',
  tax:'Taxes', medical:'Healthcare', withdrawal:'Account withdrawals', contributions:'Contributions',
  gap:'Amount still needed', inheritance:'Inheritance', homeSale:'Home sale deposit',
};

// Employer Roth contributions already appear in the workplace total.
function contributions(row) {
  const people = row.ownerDetails ? Object.values(row.ownerDetails) : [row];
  return people.reduce((sum, person) => sum + (person.contribution401kApplied || 0) +
    (person.contributionMatchApplied || 0) + (person.contributionHsaApplied || 0), row.additionalSavings || 0);
}

function annualRows(plan, real) {
  const growth = real ? 1 + plan.display.inflation : 1;
  return plan.results.yearlyData.map(row => {
    const factor = growth ** (row.year - plan.start);
    // The accumulation ledger shows incremental taxes separately from salary tax.
    // Use the full solved liability once, including in transition years.
    return {
      year:row.year, total:row.total / (factor * growth),
      income:(row.wagesAvailable + row.partTime + row.ss + row.pension) / factor,
      spending:row.spending / factor, tax:(row.fullYearTax ?? row.tax) / factor,
      contributions:contributions(row) / factor,
      medical:(row.medicalCost ?? 0) / factor,
      proceeds:((row.schedule?.proceeds ?? 0)+(row.schedule?.additional?.inflows ?? 0)) / factor,
      homeSale:(row.schedule?.proceeds ?? 0)/factor,
      otherProperty:(row.schedule?.additional?.inflows ?? 0)/factor,
      withdrawal:row.grossWithdrawal / factor, gap:(row.unmetCashFlow ?? 0) / factor,
      inheritance:(row.inheritanceReceived ?? 0) / factor,
    };
  });
}

export function comparisonReport(a, b, real) {
  const report = groupReport([a,b],real);
  return {...report, years:report.years.map(({year,records}) => ({year,a:records[0],b:records[1]}))};
}

const sum = (rows,key) => rows.reduce((total,row) => total + row[key],0);

export function groupReport(plans, real, target = 1) {
  const series = plans.map(plan => annualRows(plan, real));
  const years = new Map();
  series.forEach((rows,i) => rows.forEach(row => {
    if (!years.has(row.year)) years.set(row.year, {year:row.year,records:Array(plans.length).fill(undefined)});
    years.get(row.year).records[i] = row;
  }));
  const sameStart = plans[0].start === plans[target].start;
  const samePeriod = sameStart && plans[0].end === plans[target].end;
  return {
    years:[...years.values()].sort((x,y) => x.year - y.year),
    sameStart, samePeriod,
    unequalPeriods:plans.some(p => p.start !== plans[0].start || p.end !== plans[0].end),
    totals:series.map(rows => rows.at(-1).total),
    taxes:series.map(rows => sum(rows,'tax')),
    gaps:series.map(rows => sum(rows,'gap')),
    medical:series.map(rows => sum(rows,'medical')),
    withdrawals:series.map(rows => sum(rows,'withdrawal')),
    bridge:samePeriod ? explain(plans, series, target) : null,
  };
}

// Reconcile posted cash flows, rather than inferring causality from settings.
// Withdrawals fund the costs below. Adding them again would double count costs.
function explain(plans, series, target) {
  function ledger(i) {
    const rows = series[i];
    return {
      'Starting portfolio value':plans[i].results.summary.currentTotal,
      'Contributions including employer matches':sum(rows,'contributions'),
      'Income after payroll deductions':sum(rows,'income'),
      'Home sale deposit':sum(rows,'homeSale'),
      'Inheritance and other property inflows':sum(rows,'inheritance') + sum(rows,'otherProperty'),
      'Other spending':sum(rows,'medical') - sum(rows,'spending'),
      'Healthcare':-sum(rows,'medical'),
      'Taxes and penalties':-sum(rows,'tax'),
      'Expenses left to cover':sum(rows,'gap'),
    };
  }
  const a = ledger(0);
  const b = ledger(target);
  const net = Math.round(series[target].at(-1).total) - Math.round(series[0].at(-1).total);
  const factors = Object.keys(a).map(label => ({label,value:Math.round(b[label]-a[label])}));
  factors.push({label:'Growth and other effects',value:net-sum(factors,'value')});
  return {net, factors:factors.filter(f=>f.value).sort((x,y)=>Math.abs(y.value)-Math.abs(x.value))};
}
