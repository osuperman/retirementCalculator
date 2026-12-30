import { normalizeCoupleInputs } from '../finance/engine.js';
import { hasSettingsChanges } from './saveState.js';
import { splitAccountList } from '../finance/accountList.js';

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
  const sharedKeys=new Set(`projectionStartYear lifestyleBudget householdSize balanceCash balanceTaxable taxableBasisPct
    taxableAnnualTaxDrag taxableOrdinaryYield creditCardDebt creditCardApr debtAnnualPayment baseExpenses retirementSpendingZeroConfirmed
    preReturn postReturn inflation cashReturn useAcaSubsidyEstimate acaEligible acaAnnualPremium acaBenchmarkPremium
    acaCoverageMonths historicalMagi irmaaApprovedMagi portfolioVolatility flexibleSpending cashStrategy
    cashReserveFloor allowReserveAsLastResort inheritances inheritanceAmount inheritanceYear includeInheritance
    monthlyRent rentGrowth rentStartYear rentEndYear
    homeInsurance homeSchoolTax homePropertyTax homeFees homeRepairs mortgageApr mortgageMonths mortgageBalance saleYear netProceeds careCost careYear careYears moveYear
    destinationRate expenseYear expenseMonth expenseAmount healthInflation investmentFee workingExpenses
    ssReductionRate ssReductionYear ssCola retirementShockRate flexibleTriggerRate flexibleCutRate reinvestSurplus`.split(/\s+/));
  for (const [key,value] of Object.entries(inputs)) {
    if (sharedKeys.has(key) || key.endsWith('StockWeight')) shared[key]=value;
    else if (Object.hasOwn(primary,key)) primary[key]=value;
  }
  Object.assign(primary,splitAccountList(inputs,'primary'));
  if (inputs.rothSchedule?.amounts) primary.rothSchedule=structuredClone(inputs.rothSchedule);
  if (inputs.lifestyleBudget) shared.lifestyleBudget=structuredClone(inputs.lifestyleBudget);
  if (inputs.workingExpensesItems) shared.workingExpensesItems=structuredClone(inputs.workingExpensesItems);
  if (inputs.propertyDebt) shared.propertyDebt=structuredClone(inputs.propertyDebt);
  if (inputs.estatePlan) shared.estatePlan=structuredClone(inputs.estatePlan);
  Object.assign(shared,splitAccountList(inputs,'shared'));
  shared.householdSize=Math.max(2,shared.householdSize);
  const spouse={...defaults.spouse,healthcarePre65:0,healthcarePost65:0};
  return {
    next:{...inputs,mode,coupleInitialized:true,couple:{primary,shared,spouse}},
    message:'Switch to a plan for two? We copy your own accounts and income to the first person (Primary). Your cash, brokerage account and spending go to the shared household. Your individual plan is kept. Next, enter the second person’s age, account balances, income and healthcare costs, and check your health insurance and the number of people on your tax return.'+omitted,
  };
}
