import { createContext } from 'react';

// Menu groups and page titles. The menu and each page heading read the same names.
export const NAV_GROUPS = [
  ['Your results', [['plan', 'Summary'], ['timeline', 'Financial timeline'], ['years', 'Year by year'], ['decisions','Retirement decision center']]],
  ['Your finances', [['settings', 'Your information']]],
  ['Retirement planning', [['accounts','Accounts'], ['taxReport','Tax dashboard'], ['healthReport','Healthcare'], ['roth','Roth explorer']]],
  ['Manage retirement', [['annual','Annual action plan'], ['snapshots','Plan history'], ['reports','Retirement reports'], ['estate','Estate and legacy']]],
  ['Scenarios', [['center','Scenario center'], ['savedCompare', 'Compare plans'], ['forecast','Economic forecasts'], ['stress','Stress tests']]],
  ['What if?', [['guardrails','Spending guardrails'], ['compare', 'Retire sooner or spend more'], ['strategies', 'Ways to improve your plan'], ['risk', 'What if markets fall?']]],
];
// Shortcuts from reports, search and review notices all target the same Spending form.
export const spendingSections = {
  lifestyle:'Everyday costs in retirement', debts:'Debts & Loans', property:'Additional properties', budget:'Your home',
};
export const workingSection = 'Everyday costs and healthcare before retirement';
export const PAGE_TITLES = {...Object.fromEntries(NAV_GROUPS.flatMap(([,items])=>items)),...spendingSections};
export const PAGE_HINTS = {
  plan:'Will my money last?',
  timeline:'What happens when?',
  years:'Where does my money go each year?',
  decisions:'What could I change?',
  settings:'Where do I enter my numbers?',
  budget:'What big costs should I plan for?',
  lifestyle:'What will I spend each month?',
  accounts:'Where is my money now?',
  taxReport:'How much tax could I owe?',
  healthReport:'What could care cost me?',
  roth:'Could paying tax now help later?',
  annual:'What should I do this year?',
  snapshots:'How has my plan changed?',
  reports:'What can I print or share?',
  estate:'What could I leave behind?',
  debts:'What will I owe when I retire?',
  property:'How do rentals and loans affect me?',
  center:'Where are my saved plans?',
  savedCompare:'Which plan works better for me?',
  forecast:'What if prices or returns change?',
  stress:'Could I handle a setback?',
  guardrails:'When might I need to spend less?',
  compare:'How much flexibility do I have?',
  strategies:'Which changes could help most?',
  risk:'What if my investments lose value?',
};
export const SETTING_HINTS = {
  basics:'Who’s retiring and when?',
  savings:'What do I have and what do I add?',
  income:'What income can I count on?',
  spending:'Where do I enter expenses and my Medicare start date?',
  taxes:'Where do I enter tax details and HSA eligibility?',
  special:'What if my circumstances change?',
};
export const TIMELINE_SECTIONS = {
  years:'Milestone years', roadmap:'Your roadmap', edit:'Add or edit milestones', events:'All events',
};
export const YEAR_TABS = {summary:'Year summary',accounts:'Account activity',taxes:'Income and taxes'};
export const YEAR_TABLES = {compact:'Compact view',full:'Full detail'};

export const SETTINGS_PAGES = [
  ['basics', 'Basics', 'Who the plan is for, your ages, and how fast money grows.'],
  ['savings', 'Balances and contributions', 'What you have now, what you add each year, and when to use your cash.'],
  ['income', 'Income', 'Pay, Social Security and pensions.'],
  ['spending', 'Spending', 'Enter your expenses here. Open Healthcare in retirement to check when Medicare starts and what you’ll pay.'],
  ['taxes', 'Taxes and health', 'Enter tax details, HSA eligibility and past income for Medicare surcharges. Your Medicare start date and healthcare costs are in Spending.'],
  ['special', 'Special situations', 'Inheritances, bad markets and possible benefit cuts. Skip anything that doesn’t apply to you.'],
];
// Scheduled costs and cash flow within Spending.
export const COST_SECTIONS = ['Your home', 'Care and one-time costs', 'Moving, state taxes and giving', 'Investment fees and share in stocks', 'Contributions we count this year', 'Your budget month by month'];
export const SettingsPageContext = createContext('basics');
