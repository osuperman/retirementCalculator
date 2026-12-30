import { dollars } from './moneyFormat.js';

// A category draft keeps monthly dollars even while the editor shows annual entries.
// Round only for display. Dividing $0.42 by 12 leaves the float just below 3.5 cents.
export function budgetEntryAmount(monthly, unit) {
  if (!Number.isFinite(monthly) || (unit!==1 && unit!==12)) return '';
  const cents=monthly*unit*100;
  if (!Number.isFinite(cents)) return '';
  return Math.round(cents + Math.abs(cents)*Number.EPSILON)/100;
}

export function budgetEquivalent(monthly, entryUnit) {
  if (!Number.isFinite(monthly) || monthly<0 || monthly>1e10) return null;
  if (entryUnit!==1 && entryUnit!==12) return null;
  const annual=entryUnit===1;
  const amount=budgetEntryAmount(monthly,annual ? 12 : 1);
  const display=monthly>0 && amount===0 ? '<$0.01' : dollars.format(amount || 0);
  return display+(annual ? ' a year' : ' a month');
}
