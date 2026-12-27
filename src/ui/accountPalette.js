import { fieldLabel } from '../finance/fieldLabels.js';

// Account identities are categorical and shared by every account visualization.
export const ACCOUNT_SERIES = [
  { key: 'cash', label: 'Cash', color: 'var(--account-cash)' },
  { key: 'taxable', label: fieldLabel('balanceTaxable'), color: 'var(--account-taxable)' },
  { key: 'inherited', label: 'Inherited accounts', color: 'var(--account-inherited)' },
  { key: 'k401', label: '401k', color: 'var(--account-employer)' },
  { key: 'tradIra', label: 'Trad IRA', color: 'var(--account-ira)' },
  { key: 'roth', label: 'Roth', color: 'var(--account-roth)' },
  { key: 'hsa', label: 'HSA', color: 'var(--account-hsa)' },
];
export const accountColor = key => ACCOUNT_SERIES.find(account => account.key === key)?.color;
export const accountLabel = (key, couple = false) => key === 'k401' && couple
  ? 'Employer plans' : ACCOUNT_SERIES.find(account => account.key === key)?.label;
export function withdrawalLabel(key, couple = false) {
  if (key === 'taxable') return 'Brokerage account sales';
  if (key === 'cash') return fieldLabel('balanceCash');
  return accountLabel(key, couple);
}
export const INCOME_SERIES = [
  { key: 'wages', label: 'Salary', color: 'var(--income-wages)' },
  { key: 'partTime', label: 'Part-time work', color: 'var(--income-part-time)' },
  { key: 'ss', label: 'Social Security', color: 'var(--income-social)' },
  { key: 'pension', label: 'Pension', color: 'var(--income-pension)' },
];
export const incomeColor = key => INCOME_SERIES.find(source => source.key === key)?.color;
// The projected total is rounded to whole dollars, while the IRA portion can include cents.
export function conversionSource(total, ira, plan) {
  if (!ira) return plan;
  return Math.round(ira) >= Math.round(total) ? 'IRA' : plan + ' + IRA';
}
export const GAP_LABEL = 'Not covered';
export const GAP_FILL = 'repeating-linear-gradient(45deg, var(--negative) 0 2px, var(--negative-bg) 2px 4px)';
