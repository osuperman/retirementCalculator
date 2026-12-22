export function marketplaceStatus(plan) {
  if (!plan.useAcaSubsidyEstimate) return 'Marketplace premium assistance is off. The planner assumes no credit.';
  if (!plan.acaEligible) return 'No credit modeled. The other-coverage assumption is unchecked.';
  if (!(plan.acaAnnualPremium > 0 && plan.acaBenchmarkPremium > 0)) return 'No credit modeled. Enter both annual premiums to estimate assistance.';
  if ((plan.acaCoverageMonths ?? 12) <= 0) return 'No credit modeled because coverage months are zero.';
  return 'Marketplace premium assistance is estimated each year. The credit may be $0 depending on income.';
}
