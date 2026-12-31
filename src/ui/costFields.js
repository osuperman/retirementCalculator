import { COST_SECTIONS } from './navigation.js';
import { homeSummary, careSummary, movingSummary, feesSummary } from './sectionSummaries.js';

export const sections = [
  // Text between the fields is a heading. A note explains the fields below it.
  [COST_SECTIONS[0], homeSummary, 'Fill in the parts that apply to you. If you plan to sell your home and then rent, enter both.', [
    'If you own a home · Yearly bills at today’s prices',
    ['homeInsurance', 'Home insurance ($)'], ['homeSchoolTax', 'School taxes ($)'],
    ['homePropertyTax', 'City, town and county taxes ($)'], ['homeFees', 'HOA or condo fees ($)'],
    ['homeRepairs', 'Repairs and upkeep ($)'],
    'Your mortgage, if you have one',
    ['mortgageBalance', 'What you still owe ($)'], ['mortgageApr', 'Interest rate (%)', 100],
    ['mortgageMonths', 'Months of payments left', 600],
    'If you plan to sell',
    ['saleYear', 'Year you sell', 2200], ['netProceeds', 'Money you keep from the sale ($)'],
    'If you rent, now or later',
    {note:'Rent starts in January of the first rental year at the price you enter and continues through December of the last. Leave both years blank to rent for the whole plan. Leave the increase blank to use inflation.'},
    ['monthlyRent','Monthly rent in the first rental year ($)'],['rentGrowth','Yearly rent increase (%)',100],
    ['rentStartYear','First rental year',2450],['rentEndYear','Last rental year',2450],
  ]],
  [COST_SECTIONS[1], careSummary, 'Enter yearly care costs at today’s prices. Enter a one-time cost at the price you expect in that year. Leave the health cost rate blank to use your normal inflation rate.', [
    ['healthInflation', 'How fast health costs rise each year (%)', 100], ['careYear', 'Year care starts', 2200],
    ['careYears', 'Years of care', 99], ['careCost', 'Yearly cost of care ($)'],
    ['expenseYear', 'Year of a one-time cost', 2200], ['expenseMonth', 'Month of that cost (1–12)', 12],
    ['expenseAmount', 'Amount of that cost ($)'],
  ]],
  [COST_SECTIONS[2], movingSummary, 'We use New York taxes until the year you move. After that, we use one flat rate on your income. Enter 0 if your new state has no income tax. For gifts sent straight from an IRA to a charity, enter only the yearly amount that qualifies. Gifts start once you are retired and 70½, count toward your required withdrawals, and are capped at $111,000 per person a year.', [
    ['moveYear', 'Year you move to another state', 2200], ['destinationRate', 'Tax rate in the new state (%)', 100],
    ['withholding', 'Tax taken out of your payments each year ($)'], ['annualQcd', 'Yearly gift from your IRA to charity ($)'], ['spouseQcd', 'Yearly gift from your spouse’s IRA to charity ($)'],
  ]],
  [COST_SECTIONS[3], feesSummary, 'Fees come out of your investments each year. The stock shares are used only in the detailed tests under “Simulate different markets”. The rest is in bonds, reset once a year. Leave a box blank to use the overall mix.', [
    ['investmentFee', 'Yearly fee (%)', 100], ['taxableStockWeight', 'Brokerage account in stocks (%)', 100],
    ['employerStockWeight', 'Workplace plan in stocks (%)', 100], ['iraStockWeight', 'Traditional IRA in stocks (%)', 100],
    ['rothStockWeight', 'Roth accounts in stocks (%)', 100], ['hsaStockWeight', 'HSA in stocks (%)', 100],
  ]],
];

// Keep the same labels, units and input limits when editing from a calendar row.
export function costGroup(key) {
  for (const [title,,,fields] of sections) {
    const index=fields.findIndex(field=>Array.isArray(field) && field[0]===key);
    if (index<0) continue;
    if (title===COST_SECTIONS[1]) {
      if (key.startsWith('expense')) return fields.filter(([name])=>name.startsWith('expense'));
      if (key.startsWith('care')) return fields.filter(([name])=>name.startsWith('care'));
      return [fields[index]];
    }
    if (title===COST_SECTIONS[2]) return [fields[index]];
    let start=index, end=index+1;
    while (start>0 && typeof fields[start]!=='string') start--;
    while (end<fields.length && typeof fields[end]!=='string') end++;
    return fields.slice(start,end);
  }
  return [];
}
