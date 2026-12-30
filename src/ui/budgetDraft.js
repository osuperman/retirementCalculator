// Subtracting essentials from a saved total can leave a floating-point
// remainder. Ignore that noise only for comparisons, never for the plan.
const amount = value => typeof value === 'number' ? Math.round(value * 1e8) : value;

// The editor stores monthly amounts even when the fields show annual prices.
// Compare only editable values, ignoring unused rows and display preferences.
function draftValues({level, items, phases}) {
  const rows = items
    .filter(row => row.label || row.essential || row.extra || row.from != null || row.to != null)
    .map(({label, essential, extra, from, to}) => [label, amount(essential), amount(extra), from, to]);
  return [level, rows, phases.map(({label, age, percent}) => [label, age, percent])];
}

export function budgetDraftChanged(original, draft) {
  return original !== draft && JSON.stringify(draftValues(original)) !== JSON.stringify(draftValues(draft));
}
