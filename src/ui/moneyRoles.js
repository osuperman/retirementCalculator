// The household is the point of view. Using savings or converting an IRA
// moves existing money. Only the resulting bills and taxes are expenses.
const roles = {
  in: [
    'income', 'wages', 'wagesAvailable', 'partTimeGross', 'partTime', 'salaryIncome',
    'ss', 'pension', 'netProceeds', 'inheritanceAmount',
  ],
  out: [
    'spending', 'baseExpenses', 'tax', 'fullYearTax', 'ficaTax', 'federalOrdinary',
    'federalGains', 'investmentTax', 'stateTax', 'recaptureTax', 'irmaaSurcharge',
    'earlyPenalty', 'debtPayment', 'debtInterest', 'qcd', 'medical', 'surcharge',
    'healthcarePre65', 'healthcarePost65',
  ],
  transfer: [
    'fromCash', 'fromTaxable', 'from401k', 'fromIra', 'fromRoth', 'fromRoth401k',
    'fromInherited', 'hsaWithdrawal', 'grossWithdrawal', 'seppIncome', 'rmdAmount',
    'inheritedRmdAmount', 'reserveUsed', 'surplusToCash', 'surplusToTaxable',
    'conversion', 'iraConversion', 'rmd', 'inheritedRmd', 'contributions',
  ],
  gap: ['unmetCashFlow', 'unpaid'],
};
const fieldRoles = new Map(Object.entries(roles).flatMap(([role, keys]) => keys.map(key => [key, role])));

export function moneyRole(value, role) {
  return Number.isFinite(value) && Math.round(value) > 0 && Object.hasOwn(roles, role) ? role : undefined;
}

export function fieldMoneyRole(key, value) {
  return moneyRole(value, fieldRoles.get(key));
}
