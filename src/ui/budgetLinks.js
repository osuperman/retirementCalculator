import { monthlyBudget } from '../finance/schedule.js';
import { dollars } from './moneyFormat.js';

// If the plan still needs everyday costs, show the test's setup guidance.
const testControl = selector => '[data-budget-test] '+selector+', [data-budget-test]:not(:has('+selector+'))';

export function budgetAnchor(part,index=0) {
  switch (part) {
    case 'apply': return '[data-budget-apply]:enabled';
    case 'fix': return '.rb-editor [aria-invalid="true"], [data-budget-correction]';
    case 'essential': return '[data-budget-field="essential"][data-budget-index="'+index+'"]';
    case 'categories': return '[data-budget-category="'+index+'"]';
    case 'units': return '[data-budget-units] button[aria-pressed="true"]';
    case 'phases': return '[data-jump="phases"]';
    case 'level': return '[data-jump="level"] select';
    case 'test': return '[data-budget-test]';
    case 'how': return testControl('details');
    case 'travel': return testControl('button[aria-haspopup="dialog"]');
    default: return '[data-budget-current]';
  }
}

// Use the very same calendar as the expanded month, including partial years.
export function monthFeedback(origin,inputs,rows) {
  const {context,applied}=origin;
  if (!context) return '';
  if (!applied) return 'Canceled. Your plan is unchanged.';
  const row=rows.find(item=>item.year===context.year);
  if (!row) return '';
  const plan=inputs.mode==='couple'?inputs.couple.shared:inputs;
  const updated=monthlyBudget(row,plan,inputs)[context.month-1];
  const describe=amount=>dollars.format(Math.abs(amount))+(amount<0?' left over':' needed');
  const before=describe(context.need),after=describe(updated.need);
  return 'Applied to your current plan. '+context.label+' · '+(before===after
    ? after+' (unchanged). Check the dates this entry covers.'
    : 'Previously '+before+'. Now '+after+'.');
}
