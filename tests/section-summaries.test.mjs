import test from 'node:test';
import assert from 'node:assert/strict';
import { startPlan } from '../src/ui/startPlan.js';
import { buildReviewItems, rules } from '../src/ui/reviewModel.js';
import { getDisplayInputs, simulatePlan } from '../src/finance/engine.js';
import { setBudget } from '../src/finance/lifestyle.js';
import { newInheritance } from '../src/finance/inheritances.js';
import {
  careSummary, debtsSummary, feesSummary, homeSummary, movingSummary, propertiesSummary,
  inheritanceSummary, marketSummary, cutsSummary,
  balancesSummary, reserveSummary, workplaceSummary, additionalSummary,
  annualSummary, workingSummary, retirementSummary, healthcareSummary, sectionCheck,
  rothSummary, advancedTaxSummary, personTaxSummary, taxReturnSummary,
  reviewSections, reviewTopics, contributionEntries, contributionsSummary, budgetSummary,
  householdSummary, agesSummary, growthSummary, incomeSummary, pensionSummary,
} from '../src/ui/sectionSummaries.js';
import { costGroup, sections } from '../src/ui/costFields.js';

const ages = { currentAge: 45, retirementAge: 60, planThroughAge: 95 };
const blank = startPlan(ages);

test('review topics distinguish partners with the same issue and leave the action for the list',()=>{
  const issue = name=>({topic:'Workplace retirement plan', targets:[{name}], action:'Review 401(k) employer'});
  const first=issue('Alex'), second=issue('Sam');
  assert.equal(reviewTopics([]),'');
  assert.equal(reviewTopics([first]),'Workplace retirement plan (Alex)');
  assert.equal(reviewTopics([first,second,{topic:'HSA payments'}]),
    'Workplace retirement plan (Alex), Workplace retirement plan (Sam) and 1 more');
});

test('Basics reflects household, retirement timing and entered rates including zero', () => {
  assert.equal(householdSummary(blank).value, 'Individual');
  assert.equal(householdSummary(startPlan(ages, ages)).value, 'Couple');
  assert.deepEqual(agesSummary(ages), { value: 'Age 45, retiring at 60', detail: 'Plan runs through age 95' });
  assert.equal(agesSummary({ ...ages, currentAge: 67 }).value, 'Age 67, retired at 60');
  assert.deepEqual(growthSummary({ preReturn: 0.06, postReturn: 0.055, inflation: 0 }), {
    value: '6% before retirement, 5.5% after', detail: 'Inflation 0% a year',
  });
});

test('income distinguishes confirmed zero salary and the full retirement benefit from the claiming age', () => {
  assert.equal(incomeSummary(blank).value, 'Not entered');
  assert.equal(incomeSummary({ ...blank, ssIncome: 30000 }).value, 'Salary not entered');
  assert.equal(incomeSummary({ ...blank, salaryConfirmed: true }).value, '$0 yearly salary');
  const person = { salaryIncome: 120000, ssIncome: 34000, ssAge: 62, pensionIncome: 18000, pensionStartAge: 65 };
  assert.equal(incomeSummary(person).value, '$120,000 yearly salary');
  assert.match(incomeSummary(person).detail, /\$34,000 a year at full retirement age.*Start age 62/);
  assert.equal(pensionSummary(blank).value, 'No pension');
  assert.match(incomeSummary(person, true).value, /Pension \$18,000 a year from age 65/);
});

test('a saved Roth schedule takes precedence over amounts by age, including an empty schedule', () => {
  assert.equal(rothSummary(blank).value, 'No conversions planned');
  const person = { ...blank, conversionMid: 12000 };
  assert.equal(rothSummary(person).value, 'Amounts by age');
  const scheduled = (name, amounts = { 62: 8000 }) => rothSummary({ ...person, rothSchedule: { name, amounts } });
  assert.equal(scheduled('Custom schedule', {}).value, 'No conversions planned');
  assert.equal(scheduled('Custom schedule', { 62: 0 }).value, 'No conversions planned');
  assert.equal(scheduled('Custom schedule').value, 'Custom schedule');
  assert.equal(scheduled('22% · before SS').value, 'Before Social Security: 22% bracket');
  assert.equal(scheduled('Medicare · first surcharge threshold').value, 'First Medicare surcharge threshold');
  assert.equal(scheduled('My own schedule').value, 'My own schedule');
  assert.equal(scheduled().value, 'Yearly schedule');
});

test('tax rows use each person’s schedule and withdrawal age, with the shared plan calendar', () => {
  assert.deepEqual(advancedTaxSummary(blank), { value: 'Withdrawals required from age 75', detail: 'Age set by law' });
  assert.equal(advancedTaxSummary({ ...blank, rmdStartAge: 74, rmdOverride: true }).detail, 'You changed this');
  const shared = { projectionStartYear: 2027, householdSize: 2 };
  const primary = { currentAge: 68, rothSchedule: { name: 'Primary · $25k before SS', amounts: { 68: 25000 } } };
  const spouse = { currentAge: 67, rothSchedule: { name: 'Primary · $25k before SS', amounts: {} } };
  assert.deepEqual(personTaxSummary(primary, shared), { value: '$25,000 a year before Social Security',
    detail: 'Withdrawals required from age 73', amount: 25000, role: 'transfer' });
  assert.deepEqual(personTaxSummary(spouse, shared), { value: 'No conversions planned',
    detail: 'Withdrawals required from age 75' });
  assert.equal(taxReturnSummary(shared).value, '2 people');
  assert.equal(taxReturnSummary({ householdSize: 1 }).value, '1 person');
  assert.equal(taxReturnSummary({}).value, 'Not entered');
});

test('missing annual spending, a chosen zero and a saved annual-only budget stay distinct', () => {
  assert.equal(workingSummary(blank, true).value, 'Not entered');
  assert.equal(workingSummary({ workingExpenses: 0 }, true).value, '$0 a year');
  assert.equal(annualSummary(null).value, 'Not entered');
  assert.equal(annualSummary(0).value, '$0 a year');
  assert.equal(retirementSummary(blank).value, 'Not entered');
  const annual = retirementSummary({ ...blank, baseExpenses: 58000 });
  assert.equal(annual.value, '$58,000 a year');
  assert.equal(annual.detail, 'In today’s dollars');
});

test('a category budget starts at the first retirement, including a delayed or zero start', () => {
  const inputs = startPlan(ages, { ...ages, currentAge: 58 });
  const budget = { enabled: true, level: 'desired', simpleAnnual: 9000, phases: [],
    items: [{ label: 'Groceries', essential: 250, desired: 500, from: 50 }] };
  const summary = plan => retirementSummary(getDisplayInputs(setBudget(plan, budget)));
  assert.equal(summary(blank).value, '$6,000 a year');
  assert.equal(summary(inputs).value, '$0 a year');
  assert.equal(summary(inputs).detail, 'From categories, at the start');
});

test('healthcare reflects only applicable periods and disambiguates matching names', () => {
  const inputs = startPlan(ages, { ...ages, currentAge: 68, retirementAge: 65 });
  Object.assign(inputs.couple.primary, { name: 'Sam', healthcarePre65: 9000, healthcarePost65: 6500 });
  Object.assign(inputs.couple.spouse, { name: 'Sam', healthcarePre65: 7000, healthcarePost65: 5400 });
  const costs = healthcareSummary(inputs);
  assert.match(costs.value, /Sam \(Primary\).*\$9,000 before.*\$6,500 with Medicare/);
  assert.match(costs.detail, /Sam \(Spouse\).*\$5,400 a year with Medicare/);
  assert.doesNotMatch(costs.detail, /before|7,000/);
  assert.equal(healthcareSummary({ ...blank, planThroughAge: 62, healthcarePre65: 8500 }).detail, undefined);
  assert.match(healthcareSummary(blank).value, /Not entered/);
});

test('the contribution summary totals the table and the budget uses the selected year and ages', () => {
  const inputs = startPlan(ages, { ...ages, currentAge: 43 });
  Object.assign(inputs.couple.primary, { contrib401k: 12000, contribMatch: 4000 });
  inputs.couple.spouse.contribHsa = 2000;
  const first = { year: 2026, primaryAge: 45, spouseAge: 43, ownerDetails: {
    primary: { contribution401kApplied: 12000, contributionMatchApplied: 4000 },
    spouse: { contributionHsaApplied: 1500 },
  }, additionalSavingsRequested: 5000, additionalSavings: 3000 };
  const entries = contributionEntries(inputs, first);
  assert.equal(entries.length, 7);
  assert.equal(contributionsSummary(entries).value, '$20,500 of $23,000');
  assert.equal(budgetSummary(first).value, '2026, ages 45 / 43');
});

test('each review field has a home and duplicate fields in one notice count only once per row', () => {
  const fields = [...rules.flatMap(rule => rule[1]), 'projectionStartYear'];
  assert.deepEqual(new Set(Object.values(reviewSections).flat()), new Set(fields));
  const inputs = { mode: 'couple', couple: { primary: { name: 'Sam' }, spouse: { name: 'Lee' } } };
  const items = buildReviewItems(['Lee: What this employer paid you last year',
    'Sam: Your salary is missing', 'Unknown notice', '2030: Annual notice'], inputs);
  assert.equal(sectionCheck(items, 'tax', 'spouse'), 'Enter last year’s pay');
  assert.equal(sectionCheck(items, 'tax', 'primary'), '');
  assert.equal(sectionCheck(items, 'income', 'primary'), 'Enter your salary');
  assert.equal(sectionCheck(items, 'income', 'spouse'), '');
});

test('legacy working budgets name the required update just once', () => {
  const inputs = { ...blank, workingBudgetVersion: 1 };
  const { summary } = simulatePlan(inputs);
  const items = buildReviewItems(summary.modelNotices, inputs, summary.blockers);
  assert.equal(workingSummary(inputs, true).check, undefined);
  assert.equal(sectionCheck(items, 'working', 'individual'), 'Must fix: Review working budget update');
  assert.equal(workingSummary(blank, true).check, undefined);
});

test('home costs distinguish blank rent, zero rent and both renting and owning', () => {
  assert.equal(homeSummary({}).value, 'No home costs entered');
  assert.equal(homeSummary({ monthlyRent: 0 }).value, '$0 a month rent');
  const shared = {
    mortgageBalance: 111000, mortgageMonths: 60, mortgageApr: 0,
    homeInsurance: 1900, homePropertyTax: 9500,
  };
  const home = homeSummary({ mode: 'couple', couple: { shared } });
  assert.equal(home.value, '$1,850 a month mortgage');
  assert.equal(home.detail, '$11,400 a year in home bills');
  assert.equal(home.amount, 1850);
  const both = homeSummary({ ...shared, monthlyRent: 2100 });
  assert.equal(both.value, '$2,100 a month rent');
  assert.match(both.detail, /mortgage.*home bills/);
  assert.equal(homeSummary({ mortgageBalance: 9000, mortgageMonths: 3 }).amount, 3000);
});

test('rent that starts later names its first year, and rent already being paid does not', () => {
  const inputs = { currentAge: 51, projectionStartYear: 2026, monthlyRent: 2000 };
  const value = year => homeSummary({ ...inputs, rentStartYear: year }).value;
  assert.equal(value(2056), '$2,000 a month rent from 2056 (age 81)');
  assert.equal(value(2027), '$2,000 a month rent from 2027 (age 52)');
  for (const year of [undefined, null, 2020, 2026]) assert.equal(value(year), '$2,000 a month rent');
  const shared = { projectionStartYear: 2026, monthlyRent: 2000, rentStartYear: 2040, saleYear: 2040 };
  const couple = homeSummary({ mode: 'couple', couple: { shared, primary: { currentAge: 45 }, spouse: { currentAge: 42 } } });
  assert.equal(couple.value, '$2,000 a month rent from 2040 (ages 59 / 56)');
  assert.equal(couple.detail, 'Home sale in 2040 (ages 59 / 56)');
});

test('the home section lists its groups in the order its title names them', () => {
  const [title, , , fields] = sections[0];
  assert.equal(title, 'Home, mortgage and rent');
  const at = key => fields.findIndex(field => field[0] === key);
  assert.ok(at('homeInsurance') < at('mortgageBalance') && at('mortgageBalance') < at('saleYear') && at('saleYear') < at('monthlyRent'));
  // The rent instructions stay with the rent fields, including in the monthly budget editor.
  const rent = costGroup('monthlyRent');
  assert.match(rent[1].note, /Leave both years blank/);
  assert.deepEqual(rent.slice(2).map(([key]) => key), ['monthlyRent', 'rentGrowth', 'rentStartYear', 'rentEndYear']);
  assert.match(homeSummary({ saleYear: 2056, projectionStartYear: 2026, currentAge: 51 }).value, /^Home sale in 2056/);
});

test('loan summaries use the payment schedule and omit it for an invalid projection', () => {
  const inputs = {
    projectionStartYear: 2026, currentAge: 45,
    propertyDebt: { debts: [{ name: 'Car', balance: 12000, months: 60, apr: 0 }], budget: 300 },
  };
  const debt = debtsSummary(inputs);
  assert.equal(debt.value, '1 loan, $12,000 owed now');
  assert.equal(debt.detail, '$500 a month, ends in 2027 (age 46)');
  assert.equal(debt.detailAmount, 500);
  assert.equal(debtsSummary(inputs, { summary: { calculationValid: false } }).detail, undefined);
});

test('current balances include combined cards but exclude leases and future borrowing', () => {
  assert.equal(debtsSummary({}).value, 'None added');
  assert.equal(debtsSummary({ creditCardDebt: 500 }).value, '$500 on credit cards');
  const future = { balance: 10000, startYear: 2034 };
  const debts = [{ balance: 900 }, future, { kind: 'Car lease', balance: 3600 }];
  const debt = debtsSummary({ creditCardDebt: 500, propertyDebt: { debts } });
  assert.equal(debt.value, '2 loans, $1,400 owed now');
  assert.equal(debt.detail, '1 payment plan');
  assert.equal(debtsSummary({ propertyDebt: { debts: [future] } }).value, '1 loan, $10,000 financed');
});

test('additional properties show short names and count longer lists', () => {
  const properties = names => propertiesSummary({ propertyDebt: { properties: names.map(name => ({ name })) } });
  assert.equal(properties([]).value, 'None added');
  assert.equal(properties(['Lake house']).value, '1 property');
  assert.deepEqual(properties(['Lake house', 'Cabin']), { value: '2 properties', detail: 'Lake house, Cabin' });
  assert.equal(properties(['X'.repeat(60)]).detail, undefined);
});

test('one-time costs and care use the year in the plan and keep annual care separate', () => {
  const inputs = { currentAge: 45, projectionStartYear: 2026, expenseAmount: 45000, expenseYear: 2031 };
  assert.equal(careSummary(inputs).detail, 'No care costs added');
  const costs = careSummary({ ...inputs, careCost: 70000, careYears: 2, careYear: 2050 });
  assert.equal(costs.value, '$45,000 one-time cost in 2031 (age 50)');
  assert.equal(costs.detail, 'Care costs from 2050 (age 69)');
  assert.equal(careSummary({ careCost: 0 }).value, '$0 a year for care');
});

test('moving and giving reflect shared entries, including an explicit zero tax rate', () => {
  assert.equal(movingSummary({}).value, 'Not entered');
  const shared = { projectionStartYear: 2026, moveYear: 2040, destinationRate: 0 };
  const couple = { shared, primary: { currentAge: 45 }, spouse: { currentAge: 42 } };
  const move = movingSummary({ mode: 'couple', couple });
  assert.equal(move.value, 'Moving in 2040 (ages 59 / 56)');
  assert.equal(move.detail, '0% tax rate in the new state');
  assert.equal(movingSummary({ annualQcd: 1250, spouseQcd: 500 }).value, '$1,250 a year in IRA gifts');
});

test('inheritance rows show the entered share, distinguish excluded amounts and separate retirement accounts', () => {
  const plan = { currentAge: 45, projectionStartYear: 2026, inheritances: [] };
  assert.equal(inheritanceSummary(plan).value, 'None added');
  const cash = { ...newInheritance('cash'), date: '2035-01-01', amount: 160000, share: 50 };
  const other = { ...newInheritance('stocks'), amount: 50000, date: '2037-01-01' };
  plan.inheritances.push(cash, { ...other, included: false });
  assert.equal(inheritanceSummary(plan).value, '$80,000 in 2035 (age 54)');
  assert.equal(inheritanceSummary(plan).detail, '1 excluded');
  plan.inheritances[1] = other;
  plan.inheritances.push(newInheritance('retirement'));
  assert.equal(inheritanceSummary(plan).value, '2 inheritances, $130,000 total');
  assert.equal(inheritanceSummary(plan).section, undefined);
  assert.equal(inheritanceSummary(plan, plan, true).value, 'Not entered');
  assert.equal(inheritanceSummary(plan, plan, true).section, 'inheritances');
  plan.inheritances[2].included = false;
  assert.equal(inheritanceSummary(plan, plan, true).section, undefined);
  assert.equal(inheritanceSummary(plan, plan, true).value, 'None included');
});

test('inherited balances include existing accounts and separate them from future inheritances', () => {
  const plan = { projectionStartYear: 2026, balanceInherited: 125000, inheritances: [] };
  const row = () => inheritanceSummary(plan, plan, true);
  assert.equal(row().value, '$125,000');
  const ira = { ...newInheritance('retirement'), date: '2024-07-01', amount: 71000 };
  plan.inheritances.push(ira);
  assert.equal(row().value, '2 accounts, $196,000 total');
  ira.date = '2035-07-01';
  assert.equal(row().detail, '$125,000 at the start, $71,000 later');
  const inputs = startPlan(ages, ages);
  inputs.couple.spouse.name = 'Lee';
  inputs.couple.shared.inheritances = [{ ...ira, owner: 'spouse' }];
  assert.equal(inheritanceSummary(inputs.couple.shared, inputs, true).detail, 'Lee');
});

test('cuts reflect enabled choices and distinguish a missing Social Security start year', () => {
  const plan = { currentAge: 45, projectionStartYear: 2026 };
  assert.equal(marketSummary(plan).value, 'Spends less after a bad year');
  assert.match(cutsSummary(plan).value, /10% spending cut.*15%/);
  assert.equal(cutsSummary(plan).detail, 'No Social Security cut');
  plan.flexibleSpending = false;
  plan.ssReductionRate = .2;
  assert.equal(marketSummary(plan).value, 'Spending stays the same');
  assert.equal(cutsSummary(plan).value, '20% Social Security cut, year not entered');
  plan.ssReductionYear = 2035;
  assert.equal(cutsSummary(plan).value, '20% Social Security cut from 2035 (age 54)');
  assert.equal(cutsSummary(plan).detail, undefined);
  assert.equal(cutsSummary({ flexibleCutRate: 0 }).value, 'No Social Security cut');
});

test('stock shares identify the account or range without implying a portfolio allocation', () => {
  assert.equal(feesSummary({}).value, 'Not entered');
  assert.equal(feesSummary({ investmentFee: 0 }).value, '0% a year in fees');
  const inputs = { investmentFee: 0.005, taxableStockWeight: 0.6 };
  assert.deepEqual(feesSummary(inputs), { value: '0.5% a year in fees', detail: 'Brokerage, 60% in stocks' });
  assert.equal(feesSummary({ ...inputs, iraStockWeight: 0 }).detail, '2 accounts, 0%–60% in stocks');
});

test('balance totals count named accounts once and use the plan balance for an older list', () => {
  assert.equal(balancesSummary(blank).value, 'Not entered');
  const inputs = {
    ...blank, balanceCash: 0, balanceInherited: 30000, rothBasis: 1000, creditCardDebt: 600,
    accountList: { balanceCash: [{ name: 'Checking', institution: '', amount: 0 }] },
  };
  assert.deepEqual(balancesSummary(inputs), { value: '$0 total', detail: '1 account' });
  inputs.balanceCash = 1250;
  inputs.accountList.balanceCash.push({ name: 'Savings', institution: '', amount: 1250 });
  inputs.balanceRoth401k = 5000;
  assert.deepEqual(balancesSummary(inputs), { value: '$6,250 total', detail: '3 accounts' });
  inputs.balanceCash = 980;
  assert.equal(balancesSummary(inputs).value, '$5,980 total');
});

test('couple balance rows distinguish the shared accounts, personal balances and yearly transfers', () => {
  const shared = { balanceCash: 10000, balanceTaxable: 300000, balance401k: 10000 };
  assert.deepEqual(balancesSummary(shared, 'shared'), { value: '$310,000 total', detail: 'Cash and brokerage' });
  const person = { balanceCash: 10000, balance401k: 500000, balanceTradIra: 90000,
    contrib401k: 15000, contribMatch: 6000, contribHsa: 3000, contribRothIra: 7000 };
  assert.deepEqual(balancesSummary(person, 'spouse'), {
    value: '$590,000 total', detail: '$24,000 a year in contributions', detailAmount: 24000, role: 'transfer',
  });
  assert.deepEqual(workplaceSummary(person), {
    value: '$24,000 a year', amount: 24000, role: 'transfer', detail: 'Includes $6,000 employer match', detailAmount: 6000,
  });
  assert.equal(workplaceSummary(blank).value, 'Not entered');
});

test('additional contributions show entries from both people before any projected limits', () => {
  assert.equal(additionalSummary(blank).value, 'No additional contributions');
  const inputs = startPlan(ages, ages);
  Object.assign(inputs.couple.primary, { name: 'Sam', contribTradIra: 2500, contribRothIra: 4500 });
  Object.assign(inputs.couple.spouse, { name: 'Lee', contribTaxable: 5000, contrib401k: 18000 });
  assert.equal(additionalSummary(inputs.couple.primary).value, '$7,000 a year');
  assert.deepEqual(additionalSummary(inputs), {
    value: '$12,000 a year', amount: 12000, role: 'transfer',
    detail: 'Sam $7,000, Lee $5,000', detailAmount: [7000, 5000],
  });
});

test('withdrawal order shows only an active cash reserve', () => {
  const plan = { cashStrategy: 'cashLast', cashReserveFloor: 40000 };
  assert.deepEqual(reserveSummary(plan), { value: 'Use cash last', detail: '$40,000 cash reserve' });
  assert.deepEqual(reserveSummary({ ...plan, cashStrategy: 'cashFirst' }), {
    value: 'Use cash first', detail: 'No cash reserve',
  });
  assert.equal(reserveSummary({ ...plan, cashReserveFloor: 0 }).detail, 'No cash reserve');
});
