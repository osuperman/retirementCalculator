// Only the single-person opening balance participates in the withdrawal
// order under "inherited". Dated inheritances pay into cash or brokerage
// separately, so their names cannot identify withdrawals from those pools.
export function inheritedFundingName(plan) {
  const rows = plan.accountList?.balanceInherited;
  const listed = rows?.length === 1 && Math.round(rows[0].amount * 100) === Math.round(plan.balanceInherited * 100)
    ? rows[0] : null;
  return plan.inheritedContractLabel?.trim()
    || [listed?.name?.trim(), listed?.institution?.trim()].filter(Boolean).join(' · ');
}

export function fundingAccountLabel(plan, key, label) {
  if (key==='k401') return plan.employerPlanLabel || '401(k)';
  if (key !== 'inherited' || plan.mode === 'couple' || !(plan.balanceInherited > 0)) return label;
  const type = plan.inheritedPlanType || (plan.inheritedTaxType === 'nonqualified' ? 'nonqualifiedAnnuity' : 'qualifiedOther');
  const account = type === '403bTsa' ? 'Inherited 403(b)'
    : type === 'ira' ? 'Inherited IRA'
    : type === 'nonqualifiedAnnuity' ? 'Inherited annuity'
    : 'Inherited retirement plan';

  const name = inheritedFundingName(plan);
  if (!name) return account;
  return name.toLowerCase().includes(account.toLowerCase()) ? name : account + ' · ' + name;
}
