import { normalizeCoupleInputs } from '../finance/engine.js';
import { hasSettingsChanges } from './saveState.js';

// Preserve both plans independently after the initial transfer.
export function previewMode(inputs, mode) {
  if (inputs.mode===mode) return null;
  if (mode==='single') return {next:{...inputs,mode},message:'Reopen the separate individual plan? Joint changes stay with the couple plan.'};
  const defaults=normalizeCoupleInputs();
  const omitted=inputs.balanceInherited>0 ? ' The individual inherited retirement account is excluded in couple mode.' : '';
  if (inputs.coupleInitialized || hasSettingsChanges(inputs.couple,defaults)) {
    return {next:{...inputs,mode},message:'Reopen the existing couple plan? Changes to the individual plan stay separate.'+omitted};
  }
  const primary={...defaults.primary};
  const shared={...defaults.shared};
  const sharedKeys=new Set(`projectionStartYear householdSize balanceCash balanceTaxable taxableBasisPct
    taxableAnnualTaxDrag taxableOrdinaryYield creditCardDebt creditCardApr debtAnnualPayment baseExpenses
    preReturn postReturn inflation cashReturn useAcaSubsidyEstimate acaEligible acaAnnualPremium acaBenchmarkPremium
    acaCoverageMonths historicalMagi irmaaApprovedMagi portfolioVolatility flexibleSpending cashStrategy
    cashReserveFloor allowReserveAsLastResort inheritanceAmount inheritanceYear includeInheritance
    mortgageApr mortgageMonths mortgageBalance saleYear netProceeds careCost careYear careYears moveYear
    destinationRate expenseYear expenseMonth expenseAmount healthInflation investmentFee workingExpenses
    ssReductionRate ssReductionYear flexibleTriggerRate flexibleCutRate reinvestSurplus`.split(/\s+/));
  for (const [key,value] of Object.entries(inputs)) {
    if (sharedKeys.has(key) || key.endsWith('StockWeight')) shared[key]=value;
    else if (Object.hasOwn(primary,key)) primary[key]=value;
  }
  shared.householdSize=Math.max(2,shared.householdSize);
  const spouse={...defaults.spouse,healthcarePre65:0,healthcarePost65:0};
  return {
    next:{...inputs,mode,coupleInitialized:true,couple:{primary,shared,spouse}},
    message:'Copy personal balances and income to Primary and move cash, brokerage, spending and plan assumptions into the household? Your individual plan stays separate. Enter the second person’s age, assets, income and healthcare after switching. Review joint coverage and household size.'+omitted,
  };
}
