import { yearLabel } from './yearLabels.js';
import { fieldLabel, withdrawalOrders } from '../finance/fieldLabels.js';
import { healthcareAmount, HOME_COSTS } from '../finance/policy.js';
// Presentation-only comparison of the inputs used by the active planning mode.
// Inactive individual/couple settings remain saved but are not explanations of
// changes to the displayed projection.
const PERCENT_FIELDS = new Set(['preReturn','postReturn','cashReturn','inflation','portfolioVolatility','taxableBasisPct','taxableAnnualTaxDrag','taxableOrdinaryYield','pensionCola','pensionSurvivorFraction','seppRate',
  'creditCardApr','mortgageApr','healthInflation','investmentFee','destinationRate','ssReductionRate','flexibleTriggerRate','flexibleCutRate','primaryPremiumShare','stepUpShare','seppRateCeiling','ssCola','retirementShockRate']);
const MONEY_FIELDS = new Set([...HOME_COSTS,'mortgageBalance','netProceeds','inheritanceAmount','rothBasis','roth401kBasis','inheritedBasis','creditCardDebt','baseExpenses','healthcarePre65','healthcarePost65','priorEmployerWages','cashReserveFloor','hsaQualifiedExpenses','hsaQualifiedPremiums','acaAnnualPremium','acaBenchmarkPremium','seppAccountAmount','seppAnnualPayment','seppRecaptureTax','seppRecaptureInterest','survivorSsAnnual','survivorBaseExpenses','inheritedPartialWithdrawalMinimum','amount','taxableAmount']);
for (const key of ['workingExpenses','workingContribution','tradIraBasis','careCost','expenseAmount','debtAnnualPayment','withholding']) MONEY_FIELDS.add(key);
const ENUMS = {
  single: 'Individual', couple: 'Married couple', mfj: 'Married filing jointly', unknown: 'Not entered',
  ...withdrawalOrders,
  self: 'Self-only', family: 'Family', none: 'None', own: 'Treat as own accounts',
  qualified: 'Qualified retirement account', nonqualified: 'Nonqualified annuity', lifeExpectancy: 'Life expectancy',
  tenYear: 'Ten-year rule', spouse: 'Surviving spouse', nonSpouse: 'Non-spouse beneficiary',
  '401k': '401(k)', '403b': '403(b)', ira: 'IRA', '403bTsa': '403(b) tax-sheltered annuity',
  qualifiedOther: 'Other qualified plan', nonqualifiedAnnuity: 'Nonqualified annuity',
  bcoNoCharge: 'BCO withdrawal charges waived', standardContract: 'Standard contract charges',
  ownerAge: 'Deceased owner’s age', explicitYear: 'Specified year', auto: 'Automatic', beforeRbd: 'Before required beginning date', onOrAfterRbd: 'On or after required beginning date',
};
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 20 });
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 20 });
function valueText(value, path) {
  if (value === undefined) return 'Not entered';
  if (value === null) return 'Not entered';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    const key = path.at(-1);
    if (['workingExpensesItems','survivorBaseExpensesItems'].includes(path.at(-2))) return currency.format(value);
    if (PERCENT_FIELDS.has(key) || key.endsWith('StockWeight')) return `${number.format(Number((value * 100).toPrecision(15)))}%`;
    if (MONEY_FIELDS.has(key) || ['desired','essential','simpleAnnual'].includes(key) || path.includes('amounts') || /^(balance|contrib|conversion)/.test(key) || /Income$/.test(key) || path.some(key => ['historicalMagi','irmaaApprovedMagi','ssMonthlyEarnings'].includes(key))) return currency.format(value);
    if (key === 'percent') return number.format(value)+'%';
    // Ages and calendar years should never acquire a thousands separator.
    if (/year|age|month/i.test(key)) return String(value);
    return number.format(value);
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value).filter(([key])=>key!=='beneficiaries' && key!=='accountList');
    return entries.length ? entries.map(([key, item]) => `${fieldLabel(key)}: ${valueText(item, [...path,key])}`).join('; ') : 'No entries';
  }
  if (value === '') return 'Not entered';
  if (path.at(-1) === 'filingStatus' && value === 'single') return 'Single filer';
  return ENUMS[value] || String(value);
}
function activeInputs(inputs) {
  if (inputs.mode === 'couple') return { mode: 'couple', couple: inputs.couple };
  return Object.fromEntries(Object.entries({ ...inputs, mode: 'single' }).filter(([key]) => key !== 'couple' && key !== 'scenarioVersion'));
}
function labelFor(path) {
  return path.filter(key => key !== 'couple').map((key, index, parts) => {
    if (/^\d+$/.test(key)) return parts[index - 1] === 'rothConversions' ? `Entry ${Number(key) + 1}` : key;
    return fieldLabel(key);
  }).join(' · ');
}

export function baselineChanges(beforeInputs, afterInputs) {
  const changes = [];
  function visit(before, after, path = []) {
    // Compare aggregate balances, never the private account labels behind them.
    if (path.at(-1) === 'accountList') return;
    if (path.includes('estatePlan') && path.at(-1)==='beneficiaries') return;
    if (Object.is(before, after)) return;
    const beforeObject = before !== null && typeof before === 'object';
    const afterObject = after !== null && typeof after === 'object';
    if ((beforeObject || before === undefined) && (afterObject || after === undefined)) {
      const keys = [...new Set([...Object.keys(before || {}), ...Object.keys(after || {})])].filter(key => key !== 'scenarioVersion');
      if (keys.length) {
        for (const key of keys) {
          if (['healthcarePre65Zero','healthcarePost65Zero','retirementSpendingZeroConfirmed'].includes(key)) continue;
          const value = plan => {
            if (key === 'baseExpenses' && plan?.baseExpenses === 0 && !plan.retirementSpendingZeroConfirmed) return null;
            if (key === 'healthcarePre65' || key === 'healthcarePost65') return healthcareAmount(plan ?? {}, key);
            return plan?.[key];
          };
          visit(value(before), value(after), [...path, key]);
        }
        return;
      }
      if (beforeObject && afterObject) return;
    }
    const show=(value,plan)=>/year$/i.test(path.at(-1)) && /^\d{4}$/.test(value)
      ? yearLabel(value,plan) : valueText(value,path);
    changes.push({ path: path.join('.'), label: labelFor(path), before: show(before,beforeInputs), after: show(after,afterInputs) });
  }
  visit(activeInputs(beforeInputs), activeInputs(afterInputs));
  return changes.sort((a, b) => Number(b.path === 'mode') - Number(a.path === 'mode'));
}
