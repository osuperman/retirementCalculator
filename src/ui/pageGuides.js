// Keep guide text independent of financial inputs. Links use the same routes as search.
function guide(purpose, steps, terms, label, tab, page) {
  return {purpose,steps,terms,next:{label,route:page ? {tab,page} : {tab}}};
}

const pages = {
  plan: guide(
    'Can your projected income and savings pay your bills for the whole plan?',
    [
      'Check the plan name. If you see the sample, enter your own numbers before relying on the results.',
      'Read any financial notes. A missing salary or expense can change the answer.',
      'Look for the first unpaid bill. If every bill is covered, see how often that holds when markets vary.',
    ],
    ['Funding gap','Withdrawal rate','Today’s dollars'], 'Review your priorities', 'decisions'),
  decisions: guide(
    'Find changes that could cover your bills and leave the amount you want at the end.',
    [
      'Read Your priorities to see which decisions your current numbers bring up.',
      'Try Find the smallest changes. To keep your retirement date, allow zero extra years of work.',
      'Select an alternative and check both unpaid bills and ending savings. Save a new plan to keep it separate.',
    ],
    ['Funding gap','Scenario','Legacy'], 'Compare saved alternatives', 'savedCompare'),
  timeline: guide(
    'See when income starts and major costs arrive. Look for several changes in the same year.',
    [
      'Find the year work stops and the year benefits begin. Check how many years lie between them.',
      'Select a year to trace income and withdrawals. Select an event to review its details.',
      'Where Change year appears, check the new date before choosing Update plan. This edits the open plan.',
    ],
    ['Claiming age','Cash flow','RMD'], 'Inspect annual balances', 'years'),
  years: guide(
    'Trace a single year from income and bills to the balances left in your accounts.',
    [
      'Choose a year, such as the first year of retirement, and compare income with spending.',
      'Open Accounts to see which savings paid the difference. Check Income and taxes for other costs.',
      'Select See all years to find jumps in spending or withdrawals. Choose a year to return to its details.',
    ],
    ['Cash flow','Withdrawal order','Funding gap'], 'Review projected taxes', 'taxReport'),
  lifestyle: guide(
    'Separate what you need each month from the full amount you would like to spend.',
    [
      'For $400 of essentials plus $100 of extras, enter $400 under Essential and $500 under Desired total.',
      'Reduce the starting category as you add new ones. Leave out costs you entered elsewhere.',
      'Compare both budgets in the same markets. Apply a budget or save a new plan to keep the changes.',
    ],
    ['Essential spending','Today’s dollars','Spending guardrails'], 'Test spending cuts', 'guardrails'),
  accounts: guide(
    'Check that the opening balances in your plan match your statements.',
    [
      'Choose the right owner and account group. Give each account a nickname instead of an account number.',
      'The list replaces the group total. To split $10,000 into two equal accounts, enter $5,000 for each.',
      'Review the proposed total before applying it. Check yearly contributions separately under Savings.',
    ],
    ['Portfolio','401(k)','Taxable brokerage account'], 'Review yearly savings', 'settings','savings'),
  taxReport: guide(
    'Find the years with the largest tax bills and see what else happens in those years.',
    [
      'Choose a period. The Total taxes view includes payroll tax and income tax on salary while you work.',
      'Select the highest year. For working years, Year by year shows only extra tax above the tax on salary alone.',
      'Use Income and transfers to check whether a Roth conversion or required withdrawal coincides with a jump.',
    ],
    ['Roth conversion','RMD','MAGI'], 'Review tax inputs', 'settings','taxes'),
  healthReport: guide(
    'Check how medical bills and long-term care affect your spending over time.',
    [
      'Choose a period and compare the years before and after Medicare starts.',
      'Use Credits and surcharges to see how the plan adjusts premiums and uses health savings.',
      'Open the annual breakdown and select a high-cost year. Check which costs the plan already includes.',
    ],
    ['Medicare','IRMAA','HSA'], 'Review healthcare spending', 'settings','spending'),
  roth: guide(
    'Compare paying tax on a transfer now with keeping money in the original account for later.',
    [
      'Start with No conversions and compare it with Open plan. They may already match.',
      'Select a schedule and check its annual figures. Look for years when the extra tax could leave bills unpaid.',
      'Compare after-tax savings at the end. Save a separate plan to revisit the schedule before applying it.',
    ],
    ['Roth conversion','Traditional IRA','Cash reserve'], 'Check annual tax bills', 'taxReport'),
  annual: guide(
    'Turn one year of the projection into a checklist you can work through.',
    [
      'Choose the year. Follow a task link to review the numbers, then use Back to return here.',
      'Add a personal reminder, such as checking account balances in January. Save any private notes separately.',
      'Check off what you reviewed. The amounts stay unchanged. Save the open plan to keep temporary entries in this browser.',
    ],
    ['Cash flow','RMD','Snapshot'], 'Record a balance or snapshot', 'snapshots'),
  snapshots: guide(
    'Keep a dated record of your projections and compare them with actual account balances.',
    [
      'Capture a snapshot before making a change. Its figures include unsaved edits and the selected forecast.',
      'Compare two snapshots or use the open plan. Check which settings changed and compare balances at year-end.',
      'Record account totals minus card debt. Exclude property. Save the plan to keep this history in your browser.',
    ],
    ['Snapshot','Portfolio','Future dollars'], 'Review annual actions', 'annual'),
  reports: guide(
    'Make a report for a particular question, such as what next year’s spending could look like.',
    [
      'Choose a preset, then set the title and year range. Annual review starts with a single year.',
      'Pick the sections to include. The action checklist uses the first selected year.',
      'Check the preview for names and personal tasks. Print or save a PDF to read, or download CSV for a spreadsheet.',
    ],
    ['Today’s dollars','Future dollars','Cash flow'], 'Review the action checklist', 'annual'),
  estate: guide(
    'Estimate how much could remain for the people you choose after debts, costs and gifts.',
    [
      'Choose a year and set one goal for all beneficiaries together. Include the main home only once.',
      'Review the tax and cost assumptions, then divide the remaining amount. Check for an unassigned share.',
      'Compare the estimate after a decline. Apply the assumptions to include them in reports. Account beneficiaries stay unchanged.',
    ],
    ['Legacy','Beneficiary','Home equity'], 'Review property and debt', 'property'),
  property: guide(
    'Test how another home, a rental or a fixed-payment loan changes your available savings.',
    [
      'Keep the main home and credit cards in their own sections. Leave the start year blank for an existing property or loan.',
      'For a rental, enter rent after tax and before ownership costs. Keep mortgage payments out of those costs.',
      'Preview the annual schedule. Remove any duplicate payments from your budget before relying on the results.',
    ],
    ['Mortgage','Amortization','Home equity'], 'Check the main home and monthly costs', 'budget'),
  center: guide(
    'Keep an original plan and make separate copies to test different choices.',
    [
      'Save your current work. Set the plan you want to protect as the base.',
      'Duplicate a saved plan and give the copy a descriptive name, such as Retire at 65. Change one setting and save.',
      'Select two to four saved plans to compare. Unsaved changes and temporary forecasts stay out of this comparison.',
    ],
    ['Scenario','Base plan','Forecast'], 'Open Compare plans', 'savedCompare'),
  savedCompare: guide(
    'Compare two to four plans and trace what accounts for the difference in savings.',
    [
      'Use your reference as Plan A. For Plan B, try changing just one thing, such as retirement age.',
      'Check unpaid bills before comparing ending savings. Look at Different settings for changes you may have missed.',
      'Use plans with the same dates. Run 500 matched simulations to see how often each plan pays all bills under the same markets.',
    ],
    ['Scenario','Market path','Probability of success'], 'Organize saved plans', 'center'),
  forecast: guide(
    'See how much your outcome depends on growth and rising prices.',
    [
      'Start with Expected. Those rates come from your working plan.',
      'Compare Conservative and Optimistic. To isolate one change, use Custom and adjust just inflation.',
      'Apply rates to preview the effect. Save a copy to keep it or return to Expected to use your original rates.',
    ],
    ['Forecast','Inflation','Investment return'], 'Test a specific setback', 'stress'),
  stress: guide(
    'Find out which setbacks could lead to unpaid bills and when the first gap might appear.',
    [
      'Choose one setback, such as a market drop at retirement. Check the example amount before running the test.',
      'Add another setback and run the combined tests. Compare each result with the open plan.',
      'Try Return order to see what happens if the best and worst years arrive in a different order.',
    ],
    ['Stress test','Sequence risk','Funding gap'], 'Test many possible markets', 'risk'),
  budget: guide(
    'Add large or irregular costs and see which months may require extra money from savings.',
    [
      'Enter the main mortgage and yearly home bills separately. Check for taxes or insurance already in the payment.',
      'Add care costs or a one-time bill in the year you expect it. Leave these items out of your regular spending amount.',
      'Open Your budget month by month and pick a year. A negative amount needed from savings means money is left over.',
    ],
    ['Mortgage','Long-term care','Cash flow'], 'Check regular spending', 'settings','spending'),
  guardrails: guide(
    'See whether cutting optional spending after a drop in savings could help cover future bills.',
    [
      'Pick the drop that would trigger a cut and how much you could reduce spending the following year.',
      'Preview the rule. Check the largest cut and how many years you would spend less.',
      'Test both versions in the same markets. Applying a rule affects market simulations. Summary still shows scheduled spending.',
    ],
    ['Spending guardrails','Essential spending','Market path'], 'Review the retirement budget', 'lifestyle'),
  compare: guide(
    'How long could your savings last if you spent more or less each year?',
    [
      'Find Your plan now in the grid. The yearly spending amount excludes healthcare and separately entered big costs.',
      'Compare spending levels within one row. If you are still working, compare retirement ages down a column.',
      'Read the status in each box. A close result means bills are covered with little room left for setbacks.',
    ],
    ['Planning horizon','Funding gap','Future dollars'], 'Check the effect of changing markets', 'risk'),
  strategies: guide(
    'Compare several answers to one planning question while holding the rest of your plan steady.',
    [
      'Choose a question, such as When to start Social Security. Check any assumptions shown for that comparison.',
      'Select Compare. Read how the planner orders the choices before interpreting the first result.',
      'Check unpaid bills and taxes alongside money left. Use a separate plan to test a choice with other changes.',
    ],
    ['Claiming age','Withdrawal order','Roth conversion'], 'Create a separate plan', 'center'),
  risk: guide(
    'See how often savings cover your bills when investments rise and fall in different years.',
    [
      'Run 500 market tests. A result of 400 out of 500 means bills were covered in 80% of those simulations.',
      'If spending cuts are enabled, check how often the test needed them. Decide whether those cuts would be practical.',
      'Try the detailed tests or historical periods. Run the tests again after changing the plan.',
    ],
    ['Monte Carlo simulation','Volatility','Sequence risk'], 'Explore spending guardrails', 'guardrails'),
};

const settings = {
  basics: guide(
    'Set who the plan covers and how many years of bills it needs to pay.',
    [
      'Choose individual or couple and check the start year. Use ages for the beginning of the plan.',
      'Enter the retirement age and the last age to include. For a couple, check both sets of dates.',
      'Review investment growth and inflation separately. To test other rates later, use Economic forecasts.',
    ],
    ['Planning horizon','Investment return','Inflation'], 'Enter savings', 'settings','savings'),
  savings: guide(
    'Give the planner a starting balance for each account and tell it how much you add while working.',
    [
      'Use balances from the same date. If you used Accounts to list individual accounts, their totals are already here.',
      'Separate what you contribute each year from what your employer adds. For a couple, check each person’s accounts.',
      'Review when cash should be used. Check the effect of keeping some money in reserve.',
    ],
    ['Employer match','Cash reserve','Withdrawal order'], 'Enter income', 'settings','income'),
  income: guide(
    'Tell the planner when pay stops and retirement income begins.',
    [
      'Enter annual pay before tax and the first month of retirement. Add part-time work separately.',
      'Use the yearly Social Security estimate at full retirement age. For a monthly estimate of $2,000, enter $24,000.',
      'Enter the age you expect to start benefits. Check any pension amount and start age separately.',
    ],
    ['Full retirement age','Claiming age','Pension'], 'Enter spending', 'settings','spending'),
  spending: guide(
    'Separate current expenses from the yearly amount you expect to spend in retirement.',
    [
      'If you enter a working budget, include healthcare. Leave the amount blank if you do not know it yet.',
      'For retirement, enter everyday spending at today’s prices. Enter healthcare separately for the years before and after 65.',
      'Leave out home bills, care and one-time costs already entered under Home, care and big costs.',
    ],
    ['Today’s dollars','Essential spending','Medicare'], 'Review taxes and health', 'settings','taxes'),
  taxes: guide(
    'Check the account history and health coverage behind the projected tax and insurance bills.',
    [
      'Review which accounts have money you already paid tax on. Check each owner’s details for a couple.',
      'Check coverage dates and prior income where available. Review any missing information flagged by the planner.',
      'Look at required withdrawals and planned Roth transfers. To try a different schedule first, use Roth explorer.',
    ],
    ['Cost basis','RMD','IRMAA'], 'Review special situations', 'settings','special'),
  special: guide(
    'Include unusual events or risks that apply to your household.',
    [
      'If you expect an inheritance, check the amount and year. Avoid entering the same money twice.',
      'Review any planned benefit reductions or market changes. Leave unrelated options alone.',
      'To see how much one event matters, compare a copy of the plan with and without that event.',
    ],
    ['Inherited IRA','Volatility','Scenario'], 'Review home and care costs', 'budget'),
};

export function pageGuide(tab,settingsPage = 'basics') {
  if (tab==='settings') return Object.hasOwn(settings,settingsPage) ? settings[settingsPage] : settings.basics;
  return Object.hasOwn(pages,tab) ? pages[tab] : undefined;
}
