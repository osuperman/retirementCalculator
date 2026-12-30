import { annualTotal, budgetAtAge, setBudget } from '../finance/lifestyle.js';
import { confirmedZeroSpending, hasRetirementSpending } from './planStories.js';

const cents = n => Math.round(n*100)/100;
export function monthlyPreview(plan,budget) {
  const age=Math.max(plan.currentAge,plan.retirementAge);
  const year=plan.projectionStartYear+age-plan.currentAge;
  const first=budgetAtAge(plan,age)?.amount ?? plan.baseExpenses;
  const draft=budgetAtAge({lifestyleBudget:budget,baseExpenses:annualTotal(budget,budget.level)},age);
  const essential=draft?.essential/12;
  const desired=draft?.desired/12;
  const total=draft?.amount;
  const change=cents((total-first)/12);
  return {year,first,essential,desired,total,change,hasCurrent:first>0 || !!plan.lifestyleBudget?.enabled || confirmedZeroSpending(plan)};
}

// An annual estimate belongs to the household. Retain any dormant category schedule.
export function annualBudget(inputs,amount) {
  const shared=inputs.mode==='couple'?inputs.couple.shared:inputs;
  if (shared.lifestyleBudget?.enabled || !Number.isFinite(amount) || amount<0) return null;
  const changed={...shared,baseExpenses:amount,retirementSpendingZeroConfirmed:amount===0};
  if (changed.lifestyleBudget) changed.lifestyleBudget={...changed.lifestyleBudget,simpleAnnual:amount};
  return inputs.mode==='couple'?{...inputs,couple:{...inputs.couple,shared:changed}}:changed;
}

// A positive category total can still be outside every retirement year.
// Check both proposed budgets, even when they haven't been applied.
export function budgetComparisonWarning(inputs,budget) {
  if (!hasRetirementSpending(setBudget(inputs,{...budget,level:'desired'})))
    return 'No everyday costs fall in your retirement years. Check the category ages and spending phases before comparing markets.';
  if (!hasRetirementSpending(setBudget(inputs,{...budget,level:'essential'})))
    return 'Your budget includes extras, but essentials total $0 throughout retirement. Add an essential cost in those years to compare the two spending levels.';
  return '';
}

export function categoryAgeWarning(plan,item) {
  if (!item.label || !(item.desired>0)) return '';
  const first=Math.max(plan.currentAge,plan.retirementAge);
  if (item.from>plan.planThroughAge)
    return 'The “'+item.label+'” category starts at age '+item.from+', after your plan ends at age '+plan.planThroughAge+'. Choose an earlier start age to include it.';
  if (item.to!=null && item.to<first)
    return 'The “'+item.label+'” category ends at age '+item.to+', before your first retirement year in this plan at age '+first+'. Choose a later end age to include it.';
  return '';
}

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

// A scenario can change the applied annual amount or spending level without
// changing the plan being edited. Keep unfinished rows and phases separate.
export function refreshBudgetDraft(previous, original, scope, key) {
  if (previous?.scope===scope && budgetDraftChanged(previous.original,previous.draft)) {
    const draft={...previous.draft,simpleAnnual:original.simpleAnnual};
    if (budgetDraftChanged(original,draft)) {
      return {scope,key,editorKey:previous.editorKey,original,draft,
        message:'Your plan’s everyday costs changed. Your draft is still here. Review it before applying.'};
    }
  }
  return {scope,key,editorKey:key,original,draft:original,message:''};
}
