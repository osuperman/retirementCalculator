import { healthcareHeading, healthcareSection, healthcareShortcut } from './navigation.js';

// Keep guide text independent of financial inputs. Links use the same routes as search.
function guide(purpose, steps, terms, label, tab, page, section) {
  const route = page ? {tab,page} : {tab};
  if (section) route.section = section;
  return {purpose,steps,terms,next:{label,route}};
}

const pages = {
  plan: guide(
    'How long could your income and portfolio cover your bills?',
    [
      'Check the plan name. If you see the sample, enter your own numbers before relying on the results.',
      'Read any financial notes. A missing salary or expense can change the answer.',
      'See whether your income and portfolio cover your expenses each year. If you’re on track, try the market tests to see how often your plan covers expenses when returns vary.',
    ],
    ['Funding gap','Withdrawal rate','Today’s dollars'], 'Review your priorities', 'decisions'),
  decisions: guide(
    'What could you change to pay your bills and still have the amount you want left over?',
    [
      'Start with “Your priorities” to see what’s worth a closer look in your plan.',
      'Open “Find the smallest changes.” If you’d like to keep your retirement date, allow zero extra years of work.',
      'Choose an option. Check for years when you’d need more money, even if you have money left in your accounts at the end. Save a copy to keep the original.',
    ],
    ['Funding gap','Scenario','Legacy'], 'Compare saved alternatives', 'savedCompare'),
  timeline: guide(
    'When will your income change? Look for years when a big expense comes up at the same time.',
    [
      'Find the year work stops and the year benefits begin. Check how many years lie between them.',
      'Look in “Your roadmap” for the next few years. “All events” covers your whole plan. Choose a year there to trace income and withdrawals.',
      'If you choose “Change year,” double-check the new date. “Update plan” changes your current plan.',
    ],
    ['Claiming age','Cash flow','RMD'], 'See balances by year', 'years'),
  years: guide(
    'Where would the money come from to pay your bills, and how much might you have left?',
    [
      'Choose a retirement year. In “Year summary,” look under “Where the money comes from” for income and withdrawals, including brokerage account sales.',
      'Choose “Account activity” to see withdrawals by account or “Income and taxes” to check taxes. “Back to Year summary” keeps the same year.',
      'Select “See all years” to compare spending and withdrawals. In “Full detail,” you can give each source its own column. Choose a year for exact amounts.',
    ],
    ['Cash flow','Withdrawal order','Funding gap'], 'Review projected taxes', 'taxReport'),
  lifestyle: guide(
    'Start with what you need each month. Then add the things you’d like to spend money on.',
    [
      'For $400 of essentials plus $100 of extras, enter $400 under Essential and $100 under Extras. We calculate the $500 total.',
      'Choose monthly or yearly amounts. Applying the categories replaces your previous everyday budget. Each category can appear only once at any age.',
      'Compare both budgets in the same markets. Apply a budget or save a new plan to keep the changes.',
    ],
    ['Essential spending','Today’s dollars','Spending guardrails'], 'Test spending cuts', 'guardrails'),
  accounts: guide(
    'Do the balances in your plan match what you see on your statements?',
    [
        'Choose Edit balance or Enter balance to open the matching field. For several accounts in a group, expand it and choose Edit beside the account name.',
        'Choose List accounts by name to split a total. For two equal accounts worth $10,000 together, enter $5,000 for each.',
        'Use Manage inheritances to check dates and payments in Inheritances & other changes.',
    ],
    ['Portfolio','401(k)','Brokerage account'], 'Review yearly contributions', 'settings','savings'),
  taxReport: guide(
    'Which years have the highest tax bills? You can check what else changes in those years.',
    [
      'Choose a period. The Total taxes view includes payroll tax and income tax on salary while you work.',
      'Choose the year with the largest bill. For years you work, “Year by year” shows only the extra tax above what you’d owe on your salary.',
      'Use Income and transfers to check whether a Roth conversion or required withdrawal coincides with a jump.',
    ],
    ['Roth conversion','RMD','MAGI'], 'Review tax inputs', 'settings','taxes'),
  healthReport: guide(
    'What could you pay for healthcare and long-term care as you get older?',
    [
      'Choose a period to compare projected costs before and after Medicare starts. To change your estimates, open Edit my plan → '+healthcareShortcut+'.',
      'Use Credits and surcharges to see how the plan adjusts premiums and uses your HSA.',
      'Open the annual breakdown and select a high-cost year. Check which costs the plan already includes.',
    ],
    ['Medicare','IRMAA','HSA'], 'Edit my yearly healthcare costs', 'settings','spending',healthcareSection),
  roth: guide(
    'Would moving money to a Roth account now leave you with more after taxes later?',
    [
      'Compare “No conversions” with “Open plan.” If you haven’t planned any conversions yet, the numbers may match.',
      'Select a schedule and check its annual figures. Look for years when you may need more money to cover the extra tax.',
      'Compare estimated after-tax portfolio values at the end. Save a copy to come back to the schedule without changing your current plan.',
    ],
    ['Roth conversion','Traditional IRA','Cash reserve'], 'Check annual tax bills', 'taxReport'),
  annual: guide(
    'Choose one year and make a list of the decisions you want to revisit.',
    [
      'Choose the year. Follow a task link to review the numbers, then use Back to return here.',
      'Add a personal reminder, such as checking account balances in January. Save any private notes separately.',
      'Check off items as you review them. This won’t change the amounts. Save your plan to keep temporary entries in this browser.',
    ],
    ['Cash flow','RMD','Snapshot'], 'Record a balance or snapshot', 'snapshots'),
  snapshots: guide(
    'Save a record of today’s estimates so you can compare them with your statements later.',
    [
      'Capture a snapshot before making a change. Its figures include unsaved edits and the selected forecast.',
      'Compare two snapshots, or compare one with your current plan. Check which settings changed and how much you’d have at year-end.',
      'Record account totals minus card debt. Exclude property. Save the plan to keep this history in your browser.',
    ],
    ['Snapshot','Portfolio','Future dollars'], 'Review annual actions', 'annual'),
  reports: guide(
    'What would you like your report to show? You can focus on something as specific as next year’s spending.',
    [
      'Choose a preset, then set the title and year range. Annual review starts with a single year.',
      'Choose sections to include. Each new section opens right away. Switch between the chart and the exact amounts, or pick a year to explore it.',
      'Check the preview for names and personal tasks. Print or save a PDF to read, or download CSV for a spreadsheet.',
    ],
    ['Today’s dollars','Future dollars','Cash flow'], 'Review the action checklist', 'annual'),
  estate: guide(
    'After debts, costs and charitable gifts, how much could you leave to the people you choose?',
    [
      'Choose a year and set one goal for all beneficiaries together. Include the main home only once.',
      'Review the tax and cost assumptions, then divide the remaining amount. Check for an unassigned share.',
      'Try a drop in investments. You can apply these settings to include the estimate in reports. Your actual account beneficiaries stay the same.',
    ],
    ['Legacy','Beneficiary','Home equity'], 'Review property and debt', 'property'),
  debts: guide(
    'How much of your retirement income could go toward debt?',
    ['Add one entry per statement. Leave the start year blank for a balance you owe today.',
      'Use a combined card balance or list your cards separately. The planner accepts one method at a time.',
      'Compare payoff options and save a copy to keep a different schedule.'],
    ['Amortization','Mortgage'], 'Review your other properties','property'),
  property: guide(
    'Could you afford a second home or a rental property?',
    [
      'Enter your main home under Your home. For an additional property you already own, leave the purchase year blank here.',
      'For a rental, enter rent after tax and before ownership costs. Keep mortgage payments out of those costs.',
      'Preview the annual schedule. To edit other loans, open Debts & Loans.',
    ],
    ['Mortgage','Amortization','Home equity'], 'Check the main home and monthly costs', 'budget'),
  center: guide(
    'Keep one plan as your starting point. Make a copy whenever you want to try a different idea.',
    [
      'Save your current work. Set the plan you want to protect as the base.',
      'Duplicate a saved plan and give the copy a descriptive name, such as Retire at 65. Change one setting and save.',
      'Select two to four saved plans to compare. Unsaved changes and temporary forecasts stay out of this comparison.',
    ],
    ['Scenario','Base plan','Forecast'], 'Open Compare plans', 'savedCompare'),
  savedCompare: guide(
    'What would you gain or give up by choosing one plan over another?',
    [
      'Use your starting plan as Plan A. For Plan B, try changing just one thing, like the age you retire.',
      'Check for years when expenses exceed available funds before comparing ending portfolio value. Look at Different settings for changes you may have missed.',
      'Use plans with the same dates. Run 500 matched simulations to see how often each plan pays all bills under the same markets.',
    ],
    ['Scenario','Market path','Probability of success'], 'Organize saved plans', 'center'),
  forecast: guide(
    'How much would slower growth or higher prices change your outlook?',
    [
      'Start with “Expected.” It uses the rates in your current plan.',
      'Compare Conservative and Optimistic. To isolate one change, use Custom and adjust just inflation.',
      'The rates are a preview. Other edits still change your open plan. Save a copy to keep the forecast or return to Expected to use your original rates.',
    ],
    ['Forecast','Inflation','Investment return'], 'Test a specific setback', 'stress'),
  stress: guide(
    'Which setbacks could leave you short, and when would you first feel the impact?',
    [
      'Choose Market decline to test a crash in the first retirement year. Check the size of the loss before you run the test.',
      'Add another setback to see how they’d affect you together. Compare each result with your current plan.',
      'Try Return order to see what happens if the best and worst years arrive in a different order.',
    ],
    ['Stress test','Sequence risk','Funding gap'], 'Simulate different markets', 'risk'),
  budget: guide(
    'Which months might have larger bills than usual? See when you’d need extra money from your accounts.',
    [
      'Enter apartment rent or your mortgage and yearly home bills.',
      'Add care costs or a one-time bill in the year you expect it.',
      'Open Your budget month by month and pick a year. A negative amount under “Withdrawal needed” means you have money left over.',
    ],
    ['Mortgage','Long-term care','Cash flow'], 'Check regular spending', 'settings','spending'),
  guardrails: guide(
    'If your portfolio value falls, would spending less on extras for a while help you cover future bills?',
    [
      'Pick the drop that would trigger a cut and how much you could reduce spending the following year.',
      'Preview the rule. Check the largest cut and how many years you would spend less.',
      'Test both versions in the same markets. Applying a rule affects market simulations. Summary still shows scheduled spending.',
    ],
    ['Spending guardrails','Essential spending','Market path'], 'Review everyday costs in Spending', 'lifestyle'),
  compare: guide(
    'How long could your portfolio last if you changed your retirement budget?',
    [
      'Find Your plan now in the grid. The yearly spending amount excludes healthcare and separately entered big costs.',
      'Compare spending levels within one row. If you are still working, compare retirement ages down a column.',
      'Read the status in each box. A close result means bills are covered with little room left for setbacks.',
    ],
    ['Planning horizon','Funding gap','Future dollars'], 'Check the effect of changing markets', 'risk'),
  strategies: guide(
    'Choose one question to explore. We’ll keep the rest of your plan the same so you can see the difference.',
    [
      'Choose a question, such as When to start Social Security. Check any assumptions shown for that comparison.',
      'Choose “Compare.” Check what puts an option first. You may have other priorities.',
      'Check for shortfalls and compare taxes alongside the money left. Use a separate plan to test a choice with other changes.',
    ],
    ['Claiming age','Withdrawal order','Roth conversion'], 'Create a separate plan', 'center'),
  risk: guide(
    'How often could you cover your bills if your investments rose and fell from year to year?',
    [
      'Run 500 market tests. A result of 400 out of 500 means bills were covered in 80% of those simulations.',
      'If you allowed spending cuts, check how often you’d need them. Could you manage on that smaller budget?',
      'Try the detailed tests or historical periods. Run the tests again after changing the plan.',
    ],
    ['Monte Carlo simulation','Volatility','Sequence risk'], 'See when to cut spending', 'guardrails'),
};

const settings = {
  basics: guide(
    'Who are you planning for, and how far ahead would you like to look?',
    [
      'Choose individual or couple and check the start year. Use ages for the beginning of the plan.',
      'Enter the retirement age and the last age to include. For a couple, check both sets of dates.',
      'Review investment growth and inflation separately. To test other rates later, use Compare forecasts.',
    ],
    ['Planning horizon','Investment return','Inflation'], 'Enter account balances', 'settings','savings'),
  savings: guide(
    'What have you saved so far? Include what you expect to add each year while you’re working.',
    [
      'Use balances from the same date. If you listed accounts by name, their balances are already included in the total.',
      'Separate what you contribute each year from what your employer adds. For a couple, check each person’s accounts.',
      'Under “When to spend your cash”, choose any option except “Use cash first” to set a cash reserve. Enter the amount you want to keep untouched.',
    ],
    ['Employer match','Cash reserve','Withdrawal order'], 'Enter income', 'settings','income'),
  income: guide(
    'When will your paychecks stop, and when will your retirement income start?',
    [
      'Enter annual pay before tax and the first month of retirement. Add part-time work separately.',
      'Use the yearly Social Security estimate at full retirement age. For a monthly estimate of $2,000, enter $24,000.',
      'Enter the year or age you expect to start Social Security. Changing one updates the other. Check your pension amount and start age separately.',
    ],
    ['Full retirement age','Claiming age','Pension'], 'Enter spending', 'settings','spending'),
  spending: guide(
    'How much do you spend now? Think about which costs you expect to change when you retire.',
    [
      'Before retirement, enter yearly everyday costs and healthcare. Without an estimate, we assume you spend your remaining pay.',
      'Open “'+healthcareHeading+'” and check your start month and year. Enter a full year of costs for each type of coverage you’ll use. Keep these costs separate from your everyday budget.',
      'Enter housing, loans, care and one-time bills once. The dates you choose can cover both periods.',
    ],
    ['Today’s dollars','Essential spending','Medicare'], 'Review tax & HSA settings', 'settings','taxes'),
  taxes: guide(
    'Your tax and healthcare estimates depend on your past contributions, income and coverage. Check those details here.',
    [
      'Review which accounts have money you already paid tax on. Check each owner’s details for a couple.',
      'Check HSA eligibility and past income for Medicare surcharges. To change your costs or Medicare start date, open Edit my plan → '+healthcareShortcut+'.',
      'Look at required withdrawals and planned Roth transfers. To compare schedules first, choose Roth conversions.',
    ],
    ['Cost basis','RMD','IRMAA'], 'Review inheritances & other changes', 'settings','special'),
  special: guide(
    'Are you expecting a one-time change, like an inheritance? Include it here to see how it affects your plan.',
    [
      'Choose Edit beside an existing inheritance or Add inheritance for a new one. Enter the full amount, your share and the receipt date. Uncheck “Include in calculations” to leave an inheritance out and keep its details.',
      'For a retirement account you hold now, search for BCO to find the Beneficiary Continuation Option. Check the withdrawal rules against your contract.',
      'Test benefit cuts or market changes. Compare your plan without future inheritances or with a delay of 5 or 10 years.',
    ],
    ['BCO','Inherited IRA','Volatility'], 'Review home and care costs', 'budget'),
};

export function pageGuide(tab,settingsPage = 'basics') {
  if (tab==='settings') return Object.hasOwn(settings,settingsPage) ? settings[settingsPage] : settings.basics;
  return Object.hasOwn(pages,tab) ? pages[tab] : undefined;
}
