import { createContext } from 'react';

// Menu groups and page titles. The menu and each page heading read the same names.
export const NAV_GROUPS = [
  ['Your results', [['plan', 'Summary'], ['decisions','Retirement decision center'], ['timeline', 'Financial timeline'], ['years', 'Year by year']]],
  ['Retirement planning', [['lifestyle','Retirement budget'], ['accounts','Accounts'], ['taxReport','Tax dashboard'], ['healthReport','Healthcare'], ['roth','Roth explorer']]],
  ['Manage retirement', [['annual','Annual action plan'], ['snapshots','Plan history'], ['reports','Retirement reports'], ['estate','Estate and legacy'], ['property','Property and debt']]],
  ['Scenarios', [['center','Scenario center'], ['savedCompare', 'Compare plans'], ['forecast','Economic forecasts'], ['stress','Stress tests']]],
  ['Your finances', [['settings', 'Your information'], ['budget', 'Home, care and big costs']]],
  ['What if?', [['guardrails','Spending guardrails'], ['compare', 'Retire sooner or spend more'], ['strategies', 'Ways to improve your plan'], ['risk', 'What if markets fall?']]],
];
export const PAGE_TITLES = Object.fromEntries(NAV_GROUPS.flatMap(([, items]) => items));

export const SETTINGS_PAGES = [
  ['basics', 'Basics', 'Who the plan is for, your ages, and how fast money grows.'],
  ['savings', 'Balances and contributions', 'What you have now, what you add each year, and when to use your cash.'],
  ['income', 'Income', 'Pay, Social Security and pensions.'],
  ['spending', 'Spending', 'What you spend now and after you retire, including healthcare.'],
  ['taxes', 'Taxes and health', 'Details that make the tax, Medicare and health insurance numbers more accurate.'],
  ['special', 'Special situations', 'Inheritances, bad markets and possible benefit cuts. Skip anything that doesn’t apply to you.'],
];
// The parts of “Home, care and big costs”, in page order. Your information is read from the page instead.
export const COST_SECTIONS = ['Your home', 'Care and one-time costs', 'Moving, state taxes and giving', 'Investment fees and share in stocks', 'Contributions we count this year', 'Your budget month by month'];
export const SettingsPageContext = createContext('basics');
