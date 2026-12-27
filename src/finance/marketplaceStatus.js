export function marketplaceStatus(plan) {
  if (!plan.useAcaSubsidyEstimate) return 'Marketplace premium assistance is off. We use your healthcare costs as entered before Medicare.';
  if (!plan.acaEligible) return 'We haven’t counted assistance. Check whether another coverage option rules it out.';
  if (!(plan.acaAnnualPremium > 0 && plan.acaBenchmarkPremium > 0)) return 'Enter both yearly premiums so we can estimate assistance.';
  if ((plan.acaCoverageMonths ?? 12) <= 0) return plan.acaCoverageYear == null
    ? 'Coverage months are set to zero. We won’t count any assistance.'
    : 'Coverage months are set to zero for the year you entered. Other years can still include assistance.';
  return 'We estimate assistance for covered months before Medicare. It may be $0, depending on income.';
}
