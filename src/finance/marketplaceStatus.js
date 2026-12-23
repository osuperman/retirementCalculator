export function marketplaceStatus(plan) {
  if (!plan.useAcaSubsidyEstimate) return 'Help paying for health insurance is off. Your plan counts none.';
  if (!plan.acaEligible) return 'No help counted yet. Tick the box about having no other option.';
  if (!(plan.acaAnnualPremium > 0 && plan.acaBenchmarkPremium > 0)) return 'No help counted yet. Enter both yearly prices.';
  if ((plan.acaCoverageMonths ?? 12) <= 0) return 'No help counted, because the months of insurance are set to zero.';
  return 'We estimate this help for each year. It may be $0, depending on income.';
}
