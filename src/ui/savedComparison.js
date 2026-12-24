import { computeShortfallInfo, getDisplayInputs, normalizeInputs, simulatePlan } from '../finance/engine.js';
import { inputError } from '../finance/inputValidation.js';

export function comparisonChoices(saved, activeId, draft, selected = []) {
  const choices = saved.map((item, i) => ({
    ...item, key: 'saved:' + item.id,
    label: saved.some(other => other !== item && other.name === item.name)
      ? item.name + ' (#' + (i+1) + ')' : item.name,
  }));
  if (draft) choices.push({ key:'draft', label:'Current edits (unsaved)', inputs:draft });
  const byKey = key => choices.find(item => item.key === key);
  const a = byKey(selected[0]) ?? byKey('saved:' + activeId) ?? choices[0];
  const b = [byKey(selected[1]), ...choices].find(item => item && item !== a);
  return { choices, a, b };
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

export const measures = {
  total:'Year-end portfolio', income:'Income for the plan', spending:'Spending',
  tax:'Taxes', withdrawal:'Withdrawals', gap:'Unpaid bills', inheritance:'Inheritance',
};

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
      withdrawal:row.grossWithdrawal / factor, gap:(row.unmetCashFlow ?? 0) / factor,
      inheritance:(row.inheritanceReceived ?? 0) / factor,
    };
  });
}

export function comparisonReport(a, b, real) {
  const left = annualRows(a, real);
  const right = annualRows(b, real);
  const years = new Map(left.map(row => [row.year, {year:row.year, a:row}]));
  for (const row of right) years.set(row.year, {...years.get(row.year), year:row.year, b:row});
  const tax = rows => rows.reduce((sum, row) => sum + row.tax, 0);
  return {
    years:[...years.values()].sort((x,y) => x.year - y.year),
    sameStart:a.start === b.start,
    samePeriod:a.start === b.start && a.end === b.end,
    totals:[left.at(-1).total, right.at(-1).total],
    taxes:[tax(left), tax(right)],
  };
}
