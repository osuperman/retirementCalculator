import { createContext } from 'react';

// Stable tab identifiers are shared by search, the menu, Back and plan links.
// The first and last rows are direct destinations, not disclosures.
export const NAV_GROUPS = [
  ['Summary', [['plan', 'Summary']]],
  ['Edit my plan', [['settings', 'Edit my plan'], ['accounts', 'Accounts & contributions']]],
  ['Timeline & results', [['timeline', 'Financial timeline'], ['years', 'Year by year'], ['annual', 'This year’s checklist'], ['estate', 'Estate & beneficiaries']]],
  ['What if?', [
    ['decisions', 'Find changes to try'], ['compare', 'Retirement age & spending'], ['strategies', 'Compare strategies'],
    ['stress', 'Market crash & other setbacks'], ['risk', 'Simulate different markets'], ['forecast', 'Compare forecasts'], ['guardrails', 'When to cut spending'],
  ]],
  ['Tax & healthcare projections', [['taxReport', 'Projected taxes'], ['healthReport', 'Projected healthcare costs'], ['roth', 'Roth conversions']]],
  ['Saved plans', [['center', 'Manage plans'], ['savedCompare', 'Compare plans'], ['snapshots', 'Plan history']]],
  ['Reports', [['reports', 'Reports']]],
];
// Shortcuts from reports, search and review notices all target the same Spending form.
export const spendingSections = {
  lifestyle:'Everyday costs in retirement', debts:'Debts & Loans', property:'Additional properties', budget:'Your home',
};
export const workingSection = 'Everyday costs and healthcare before retirement';
export const healthcareSection = 'Healthcare in retirement';
export const healthcareHeading = 'Healthcare before and after Medicare starts';
export const healthcareShortcut = 'Enter healthcare costs';
export const healthcareHint = 'Where do I enter my Medicare start date and yearly healthcare costs?';
export const taxSettingsTitle = 'Tax & HSA settings';
export const PAGE_TITLES = {...Object.fromEntries(NAV_GROUPS.flatMap(([,items])=>items)),...spendingSections};
export const PAGE_HINTS = {
  plan:'Will my money last?',
  timeline:'What happens when?',
  years:'Where does my money go each year?',
  decisions:'Which changes should I consider first?',
  settings:'Where do I enter my numbers?',
  budget:'What big costs should I plan for?',
  lifestyle:'What will I spend each month?',
  accounts:'What do I have and what do I add?',
  taxReport:'How much tax could I owe?',
  healthReport:'How much could I pay for care each year?',
  roth:'Could paying tax now help later?',
  annual:'What should I do this year?',
  snapshots:'How has my plan changed?',
  reports:'What can I print or share?',
  estate:'What could I leave behind?',
  debts:'What will I owe when I retire?',
  property:'How do rentals and loans affect me?',
  center:'Where can I make a copy of my plan?',
  savedCompare:'Which plan works better for me?',
  forecast:'How do different rates and inflation affect my plan?',
  stress:'What if I face one big loss or several setbacks?',
  guardrails:'What if I spend less after a market loss?',
  compare:'How do different dates and budgets compare?',
  strategies:'Which choice works best for one decision?',
  risk:'How often does my money last across many markets?',
};
export const SETTING_HINTS = {
  basics:'Who’s retiring and when?',
  savings:PAGE_HINTS.accounts,
  income:'What income can I count on?',
  spending:'Where do I enter everyday expenses, housing costs and debts?',
  taxes:'Where do I enter tax details and HSA eligibility?',
  special:'How do I include an inheritance or a benefit cut?',
};
export const TIMELINE_SECTIONS = {
  years:'Milestone years', roadmap:'Your roadmap', edit:'Add or edit milestones', events:'All events',
};
export const YEAR_TABS = {summary:'Year summary',accounts:'Account activity',taxes:'Income and taxes'};
export const YEAR_TABLES = {compact:'Compact view',full:'Full detail'};

export const SETTINGS_PAGES = [
  ['basics', 'Basics', 'Who the plan is for, your ages, and how fast money grows.'],
  ['savings', PAGE_TITLES.accounts, 'What you have now, what you add each year, and when to use your cash.'],
  ['income', 'Income', 'Pay, Social Security and pensions.'],
  ['spending', 'Spending', 'Enter everyday expenses, housing costs and healthcare costs here.'],
  ['taxes', taxSettingsTitle, 'Enter tax details, health savings account (HSA) eligibility and past income for Medicare surcharges. To set your Medicare start date and yearly costs, choose “'+healthcareShortcut+'”.'],
  ['special', 'Inheritances & other changes', 'Inheritances, bad markets and possible benefit cuts. Skip anything that doesn’t apply to you.'],
];

// Offer the setup pages directly. The account overview and its entry form
// share a menu item. Quick edits and the review list are actions, not tabs.
export const PLANNER_MENU = NAV_GROUPS.map(([title, tabs]) => [
  title,
  tabs.some(([tab]) => tab === 'settings') ? [
    ...SETTINGS_PAGES.flatMap(([page, label]) => {
      const item = {tab: page === 'savings' ? 'accounts' : 'settings', page, label, hint: SETTING_HINTS[page]};
      // Healthcare is a shortcut into Spending, not another setup step.
      return page === 'spending' ? [
        item, {tab:'settings', section:healthcareSection, label:healthcareShortcut, hint:healthcareHint},
      ] : [item];
    }),
    {tab:'changes', label:'Quick edits', hint:'Which numbers can I change in my open plan?'},
    {tab:'history', label:'Things to check', hint:'Which entries need another look?'},
  ] : tabs.map(([tab, label]) => ({tab, label, hint: PAGE_HINTS[tab]})),
]);
// Scheduled costs and cash flow within Spending.
export const COST_SECTIONS = ['Your home', 'Care and one-time costs', 'Moving, state taxes and giving', 'Investment fees and share in stocks', 'Contributions we count this year', 'Your budget month by month'];
export const SettingsPageContext = createContext('basics');
