import { healthcareHeading, healthcareSection, healthcareShortcut, pageAction, SETTINGS_PAGES, spendingSections } from './navigation.js';
import { accountSections, editAccountsTitle } from './accountSections.js';

// Keep guide text independent of financial inputs. Links use the same routes as search.
function guide(purpose, steps, terms, tab, page, section) {
  const route = page ? {tab,page} : {tab};
  if (section) route.section = section;
  const label = section===healthcareSection ? healthcareShortcut
    : page==='savings' ? editAccountsTitle
    : page ? 'Open '+SETTINGS_PAGES.find(([id])=>id===page)[1] : pageAction(tab);
  return {purpose,steps,terms,next:{label,route}};
}

const pages = {
  plan: guide(
    'How long could your income and portfolio cover your bills?',
    [
      'Check the plan name. If you see the sample, enter your own numbers before relying on the results.',
      'Open “Things to check” in the menu. Follow the link in a numbered item to review the field or year it describes.',
      'Check whether your income and portfolio cover your expenses each year. Open “Simulate different markets” to see how often your plan covers expenses when returns vary.',
    ],
    ['Funding gap','Withdrawal rate','Today’s dollars'], 'decisions'),
  decisions: guide(
    'What could you change to pay your bills and still have the amount you want left over?',
    [
      'Start with “Your priorities” to see what’s worth a closer look in your plan.',
      'Open “Find the smallest changes”. If you’d like to keep your retirement date, allow zero extra years of work.',
      'Choose an option. Check for years when you’d need more money, even if you have money left in your accounts at the end. Save a copy to keep the original.',
    ],
    ['Funding gap','Scenario','Legacy'], 'savedCompare'),
  timeline: guide(
    'When will your income change? Look for years when a big expense comes up at the same time.',
    [
      'Find the year work stops and the year benefits begin. Check how many years lie between them.',
      'Look in “Your roadmap” for the next few years. The list under “Milestone years” covers your whole plan. Choose a year there to trace income and withdrawals.',
      'If you choose “Change year,” double-check the new date. “Update plan” changes your current plan.',
    ],
    ['Claiming age','Cash flow','RMD'], 'years'),
  portfolio: guide(
    'How much could you have in each account as you save and spend?',
    [
      'Follow the colors on the chart to see which accounts grow or shrink over time.',
      'Choose a year on the chart or use the arrows by the year to see each account’s projected balance at year-end.',
      'Open “Year by year” and choose “Account activity” to see what went into each account and what came out.',
    ],
    ['Portfolio','Withdrawal order','Today’s dollars'], 'years'),
  years: guide(
    'Where would the money come from to pay your bills, and how much might you have left?',
    [
      'Choose a retirement year. In “Year summary,” look under “Where the money comes from” for income and withdrawals, including brokerage account sales.',
      'Choose “Account activity” to see withdrawals by account or “Income and taxes” to check taxes. “Back to Year summary” keeps the same year.',
      'Select “See all years” to compare spending and withdrawals. In “Full detail,” you can give each source its own column. Choose a year for exact amounts.',
    ],
    ['Cash flow','Withdrawal order','Funding gap'], 'taxReport'),
  lifestyle: guide(
    'Start with what you need each month. Then add the things you’d like to spend money on.',
    [
      'In “Edit categories”, choose “Per month” or “Per year”. For $500 of groceries including $100 of extras, enter $400 for essentials and $100 for extras.',
      'In “Choose what to include”, select “Essentials only” or “Essentials and extras”. Use “Change spending by age” to adjust your budget for later years.',
      '“Test a different budget” previews spending without changing your plan. Choose “Apply budget” to use your category edits, or “Save as new plan” to keep a separate copy.',
    ],
    ['Essential spending','Today’s dollars','Spending guardrails'], 'guardrails'),
  accounts: guide(
    'Do the balances in your plan match what you see on your statements?',
    [
      'Choose Edit balance or Enter balance to update a total. Use List accounts by name to split it, or choose Edit beside an account name.',
      `Choose “${accountSections.reserve.action}” to set aside part of your cash balance.`,
      'Use Manage inheritances to check dates and payments in Inheritances & other changes.',
    ],
    ['Portfolio','Cash reserve','Brokerage account'], 'settings','savings'),
  taxReport: guide(
    'Which years have the highest tax bills? You can check what else changes in those years.',
    [
      'Choose a period. The Total taxes view includes payroll tax and income tax on salary while you work.',
      'Choose the year with the largest bill. For years you work, “Year by year” shows only the extra tax above what you’d owe on your salary.',
      'Use Income and transfers to check whether a Roth conversion or required withdrawal coincides with a jump.',
    ],
    ['Roth conversion','RMD','MAGI'], 'settings','taxes'),
  healthReport: guide(
    'What could you pay for healthcare and long-term care as you get older?',
    [
      'Choose a period to compare projected costs before and after Medicare starts. To change your estimates, open Edit my plan → '+healthcareShortcut+'.',
      'Use Credits and surcharges to see how the plan adjusts premiums and uses your HSA.',
      'Open the annual breakdown and select a high-cost year. Check which costs the plan already includes.',
    ],
    ['Medicare','IRMAA','HSA'], 'settings','spending',healthcareSection),
  roth: guide(
    'Would moving money to a Roth account now leave you with more after taxes later?',
    [
      'Choose “Compare options for me” to compare schedules or “Enter an amount” to try your own yearly amounts.',
      'Select a year to see why the amount could vary and what you might pay in taxes and healthcare costs.',
      'Choose “See how I’d pay the tax” to check which accounts would cover the cost. Then choose “Apply to current plan” to use these amounts or “Save a separate plan” to keep a copy.',
    ],
    ['Roth conversion','Traditional IRA','Cash reserve'], 'taxReport'),
  annual: guide(
    'Choose one year and make a list of the decisions you want to revisit.',
    [
      'Choose the year. Follow a task link to review the numbers, then use Back to return here.',
      'Use “Add an action” for a reminder, such as checking account balances in January. Choose “Save notes” to keep your private notes.',
      'Check off items as you review them. This won’t change the amounts. Save your plan to keep temporary entries in this browser.',
    ],
    ['Cash flow','RMD','Snapshot'], 'snapshots'),
  snapshots: guide(
    'Save a record of today’s estimates so you can compare them with your statements later.',
    [
      'Capture a snapshot before making a change. Its figures include unsaved edits and the selected forecast.',
      'Compare two snapshots, or compare one with your current plan. Check which settings changed and how much you’d have at year-end.',
      'Use Update balances manually to enter each balance, or record a single portfolio value. Deduct only combined card debt. Individual cards stay in Your loans. Save the plan to keep this history in your browser.',
    ],
    ['Snapshot','Portfolio','Future dollars'], 'annual'),
  reports: guide(
    'What would you like your report to show? You can focus on something as specific as next year’s spending.',
    [
      'Choose Decision summary to compare two full plans on one page without names or personal notes. Pick a year to review their balances.',
      'For other reports, set the title, years and sections. Annual review starts with one year. Switch between the chart and the exact amounts.',
      'Check the preview for names and personal tasks. Print or save a PDF to read, or download CSV for a spreadsheet.',
    ],
    ['Today’s dollars','Future dollars','Cash flow'], 'annual'),
  estate: guide(
    'After debts, costs and charitable gifts, how much could you leave to the people you choose?',
    [
      'Choose a year and set one goal for all beneficiaries together. Include the main home only once.',
      'Open “How the estimate was calculated” to review taxes and costs. Divide the remaining amount and check for an unassigned share.',
      'Review “Keep these assumptions” to save your estimates and shares. Your actual account beneficiaries stay the same.',
    ],
    ['Legacy','Beneficiary','Home equity'], 'property'),
  debts: guide(
    'How much of your retirement income could go toward debt?',
    ['Add one entry per statement. Leave the start year blank for a balance you owe today.',
      'Use a combined card balance or list your cards separately. The planner accepts one method at a time.',
      'Compare payoff options and save a copy to keep a different schedule.'],
    ['Amortization','Mortgage'], 'property'),
  property: guide(
    'Could you afford a second home or a rental property?',
    [
      `Enter your main home under “${spendingSections.budget}”. For an additional property you already own, leave the purchase year blank here.`,
      'For a rental, enter rent after tax and before ownership costs. Keep mortgage payments out of those costs.',
      `Preview the annual schedule. To edit other loans, open ${spendingSections.debts}.`,
    ],
    ['Mortgage','Amortization','Home equity'], 'budget'),
  center: guide(
    'Keep one plan as your starting point. Make a copy whenever you want to try a different idea.',
    [
      'Save your current work. Choose “Set as base” on the plan you want to protect.',
      'Choose Duplicate saved plan to copy the last saved numbers. Give the copy a name, such as Retire at 65, then choose Open & edit on the copy.',
      'Select two to four saved plans to compare. Unsaved changes and temporary forecasts stay out of this comparison.',
    ],
    ['Scenario','Base plan','Forecast'], 'savedCompare'),
  savedCompare: guide(
    'What would you gain or give up by choosing one plan over another?',
    [
      'Use your starting plan as Plan A. For Plan B, try changing just one thing, like the age you retire.',
      'Check for years when expenses exceed available funds before comparing ending portfolio value. Look at Different settings for changes you may have missed.',
      'Use plans with the same dates. Test both in the same markets to see how often each covers bills without cuts. Preview the decision summary to print one page.',
    ],
    ['Scenario','Market path','Probability of success'], 'center'),
  forecast: guide(
    'How much would slower growth or higher prices change your outlook?',
    [
      'Start with “Expected.” It uses the rates in your current plan.',
      'Compare Conservative and Optimistic. To isolate one change, use Custom and adjust just inflation.',
      'Apply rates updates the forecast preview. To keep the edited rates in a separate plan, choose Save a copy and check the rates before saving.',
    ],
    ['Forecast','Inflation','Investment return'], 'stress'),
  stress: guide(
    'Which setbacks could leave you short, and when would you first feel the impact?',
    [
      'Choose Market decline to test a crash in the first retirement year. Check the size of the loss before you run the test.',
      'Add another setback to see how they’d affect you together. Compare each result with your current plan.',
      'Try Return order to see what happens if the best and worst years arrive in a different order.',
    ],
    ['Stress test','Sequence risk','Funding gap'], 'risk'),
  budget: guide(
    'Which months might have larger bills than usual? See when you’d need extra money from your accounts.',
    [
      'Enter apartment rent or your mortgage and yearly home bills.',
      'Add care costs or a one-time bill in the year you expect it.',
      'Open Your budget month by month and pick a year. A negative amount under “Withdrawal needed” means you have money left over.',
    ],
    ['Mortgage','Long-term care','Cash flow'], 'settings','spending'),
  guardrails: guide(
    'If your portfolio value falls, would spending less on extras for a while help you cover future bills?',
    [
      'Pick the drop that would trigger a cut and how much you could reduce spending the following year.',
      'Preview the rule. Check the largest cut and how many years you would spend less.',
      'Test both versions in the same markets. Applying a rule affects market simulations. Summary still shows scheduled spending.',
    ],
    ['Spending guardrails','Essential spending','Market path'], 'lifestyle'),
  compare: guide(
    'How long could your portfolio last if you changed your retirement budget?',
    [
      'Find “Current plan” in the grid. The yearly spending amount excludes healthcare and separately entered big costs.',
      'Compare spending levels within one row. If you are still working, compare retirement ages down a column.',
      'A low ending balance means bills are covered with less than five years of the everyday budget left at today’s prices.',
    ],
    ['Planning horizon','Funding gap','Future dollars'], 'risk'),
  strategies: guide(
    'Choose one question to explore. We’ll keep the rest of your plan the same so you can see the difference.',
    [
      'Choose a question, such as When to start Social Security. Check any assumptions shown for that comparison.',
      'Choose “Compare”. Check what puts an option first. You may have other priorities.',
      'Check for shortfalls and compare taxes alongside the money left. Use a separate plan to test a choice with other changes.',
    ],
    ['Claiming age','Withdrawal order','Roth conversion'], 'center'),
  risk: guide(
    'How often could you cover your bills if your investments rose and fell from year to year?',
    [
      'Run 500 market tests. A result of 400 out of 500 means bills were covered in 80% of those simulations.',
      'If you allowed spending cuts, check how often you’d need them. Could you manage on that smaller budget?',
      'Try the detailed tests or historical periods. Run the tests again after changing the plan.',
    ],
    ['Monte Carlo simulation','Volatility','Sequence risk'], 'guardrails'),
};

const settings = {
  basics: guide(
    'Who are you planning for, and how far ahead would you like to look?',
    [
      'Choose individual or couple and check the start year. Use ages for the beginning of the plan.',
      'Enter the retirement age and the last age to include. For a couple, check both sets of dates.',
      'Review investment growth and inflation separately. To test other rates later, use Compare forecasts.',
    ],
    ['Planning horizon','Investment return','Inflation'], 'settings','savings'),
  savings: guide(
    'What have you saved so far? Include what you expect to add each year while you’re working.',
    [
      'Use balances from the same date. If you listed accounts by name, their balances are already included in the total.',
      'Separate what you contribute each year from what your employer adds. For a couple, check each person’s accounts.',
      `Open “${accountSections.reserve.title}”. Choose any withdrawal order except “Use cash first”, then enter your cash reserve in today’s dollars.`,
    ],
    ['Employer match','Cash reserve','Withdrawal order'], 'settings','income'),
  income: guide(
    'When will your paychecks stop, and when will your retirement income start?',
    [
      'Enter annual pay before tax and the first month of retirement. Add part-time work separately.',
      'Use the yearly Social Security estimate at full retirement age. For a monthly estimate of $2,000, enter $24,000.',
      'Enter the year or age you expect to start Social Security. Changing one updates the other. Check your pension amount and start age separately.',
    ],
    ['Full retirement age','Claiming age','Pension'], 'settings','spending'),
  spending: guide(
    'How much do you spend now? Think about which costs you expect to change when you retire.',
    [
      'Before retirement, enter yearly costs or we assume you spend your remaining pay. For retirement, use “Edit categories” and “Apply budget”, enter one annual amount or confirm $0.',
      'Open “'+healthcareHeading+'” and check your start month and year. Enter a full year of costs for each type of coverage you’ll use. Keep these costs separate from your everyday budget.',
      'Enter housing, loans, care and one-time bills once. The dates you choose can cover both periods.',
    ],
    ['Today’s dollars','Essential spending','Medicare'], 'settings','taxes'),
  taxes: guide(
    'Your tax and healthcare estimates depend on your past contributions, income and coverage. Check those details here.',
    [
      'Review which accounts have money you already paid tax on. Check each owner’s details for a couple.',
      'Check HSA eligibility and past income for Medicare surcharges. To change your costs or Medicare start date, open Edit my plan → '+healthcareShortcut+'.',
      'Review required withdrawals and planned Roth conversions. Choose “Compare Roth options” to compare schedules or “Edit yearly amounts” to set your own.',
    ],
    ['Cost basis','RMD','IRMAA'], 'settings','special'),
  special: guide(
    'Are you expecting a one-time change, like an inheritance? Include it here to see how it affects your plan.',
    [
      'Choose Edit beside an existing inheritance or Add inheritance for a new one. Enter the full amount, your share and the receipt date. Uncheck “Include in calculations” to leave an inheritance out and keep its details.',
      'For a retirement account you hold now, search for BCO to find the Beneficiary Continuation Option. Check the withdrawal rules against your contract.',
      'Test benefit cuts or market changes. Compare your plan without future inheritances or with a delay of 5 or 10 years.',
    ],
    ['BCO','Inherited IRA','Volatility'], 'budget'),
};

export function pageGuide(tab,settingsPage = 'basics') {
  if (tab==='settings') return Object.hasOwn(settings,settingsPage) ? settings[settingsPage] : settings.basics;
  return Object.hasOwn(pages,tab) ? pages[tab] : undefined;
}
