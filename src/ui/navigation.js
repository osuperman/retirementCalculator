import { createContext } from 'react';
import { editAccountsTitle } from './accountSections.js';

// Stable tab identifiers are shared by search, the menu, Back and plan links.
// A row with one page opens it directly.
export const NAV_GROUPS = [
  ['Summary', [['plan', 'Summary']]],
  ['Edit my plan', [['settings', 'Edit my plan'], ['accounts', 'Accounts & contributions']]],
  ['Timeline & results', [['timeline', 'Financial timeline'], ['portfolio', 'Portfolio over time'], ['years', 'Year by year'], ['annual', 'This year’s checklist']]],
  ['Estate & beneficiaries', [['estate', 'Estate & beneficiaries']]],
  ['What if?', [
    ['decisions', 'Find changes to try'], ['compare', 'Retirement age & spending'], ['strategies', 'Compare strategies'],
    ['stress', 'Market crash & other setbacks'], ['risk', 'Simulate different markets'], ['forecast', 'Compare forecasts'], ['guardrails', 'When to cut spending'],
  ]],
  ['Tax & healthcare projections', [['taxReport', 'Projected taxes'], ['healthReport', 'Projected healthcare costs'], ['roth', 'Roth conversions']]],
  ['Saved plans', [['center', 'Manage plans'], ['savedCompare', 'Compare plans'], ['snapshots', 'Plan history']]],
  ['Reports', [['reports', 'Reports']]],
];
// A section for one person reads “Avery: retirement accounts and HSA”.
export const lowerFirst = text => /^(HSA|Social Security)/.test(text) ? text : text[0].toLowerCase() + text.slice(1);
// Shortcuts from reports, search and review notices all target the same Spending form.
export const spendingSections = {
  lifestyle:'Everyday costs in retirement', debts:'Debts and loans', property:'Additional properties', budget:'Home, mortgage and rent',
};
export const workingSection = 'Everyday costs and healthcare before retirement';
export const projectionStartSection = 'First year of your projection';
export const healthcareSection = 'Healthcare in retirement';
export const healthcareHeading = 'Healthcare before and after Medicare starts';
export const healthcareShortcut = 'Enter healthcare costs';
export const healthcareHelpSection = 'Medicare start, HSA and Marketplace help';
export const healthcareHint = 'Where do I enter my Medicare start date and yearly healthcare costs?';
export const reviewTitle = 'Things to check';
export const rothSettingsTitle = 'Roth conversion settings';
export const taxSettingsTitle = 'Tax, Roth & HSA settings';
// A couple has the first four for each person. The last one covers the household.
export const taxSections = {
  accounts:'Retirement account details', hsa:'HSA eligibility', benefits:'Social Security details',
  survivor:'Survivor benefits and year of death', medicare:'Investment income and Medicare',
};
export const PAGE_TITLES = {...Object.fromEntries(NAV_GROUPS.flatMap(([,items])=>items)),...spendingSections};
export const PAGE_HINTS = {
  plan:'Will my money last?',
  timeline:'What happens when?',
  portfolio:'How could my account balances change over time?',
  years:'Where does my money go each year?',
  decisions:'Which changes should I consider first?',
  settings:'Where do I enter my numbers?',
  budget:'Where do I enter rent, a mortgage or a home sale?',
  lifestyle:'What will I spend each month?',
  accounts:'Where do I enter account balances, contributions and my cash reserve?',
  taxReport:'How much tax could I owe?',
  healthReport:'How much could I pay for care each year?',
  roth:'Could paying tax now help later?',
  annual:'What should I do this year?',
  snapshots:'How has my plan changed?',
  reports:'What can I print or share?',
  estate:'What could I leave behind?',
  debts:'What will I owe when I retire?',
  property:'Where do I enter a rental property or a second home?',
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
  taxes:'Where do I edit Roth conversions, tax details and HSA eligibility?',
  special:'How do I include an inheritance or a benefit cut?',
};
export const TIMELINE_SECTIONS = {
  years:'Milestone years', roadmap:'Your roadmap', edit:'Add or edit milestones',
};
export const YEAR_TABS = {summary:'Year summary',accounts:'Account activity',taxes:'Income and taxes'};
export const YEAR_TABLES = {compact:'Compact view',full:'Full detail'};

export const SETTINGS_PAGES = [
  ['basics', 'Basics', 'Choose when projections begin and set your ages, retirement dates, investment growth and inflation.'],
  ['savings', editAccountsTitle, 'Enter account balances and yearly contributions. Set your cash reserve and withdrawal order.'],
  ['income', 'Income', 'Enter your pay, retirement month, Social Security benefits and pension.'],
  ['spending', 'Spending', 'Enter everyday expenses, healthcare, housing, debts and one-time costs. Review your monthly budget.'],
  ['taxes', taxSettingsTitle, 'Plan Roth conversions, enter tax details, set health savings account (HSA) eligibility and review past income for Medicare surcharges. To set your Medicare start date and yearly costs, choose “'+healthcareShortcut+'”.'],
  ['special', 'Inheritances & other changes', 'Enter inheritances and inherited accounts. Set market assumptions and possible spending or Social Security cuts.'],
];

// Page guides and next steps name destinations the same way as the menu.
export function pageAction(tab) {
  const title = PAGE_TITLES[tab];
  if (spendingSections[tab]) return 'Open Spending: '+title;
  return 'Open '+title;
}

// Offer the setup pages directly. The account overview and its entry form
// share a menu item. Quick edits and the review list are actions, not tabs.
// They follow Summary, outside the groups, so they are always on screen.
export const PLANNER_MENU = NAV_GROUPS.map(([title, tabs]) => [
  title,
  tabs.some(([tab]) => tab === 'settings') ? [
    ...SETTINGS_PAGES.flatMap(([page, label]) => {
      const item = {tab: page === 'savings' ? 'accounts' : 'settings', page, label: page === 'savings' ? PAGE_TITLES.accounts : label, hint: SETTING_HINTS[page]};
      // Healthcare is a shortcut into Spending, not another setup step.
      return page === 'spending' ? [
        item, {tab:'settings', section:healthcareSection, label:healthcareShortcut, hint:healthcareHint},
      ] : [item];
    }),
  ] : tabs.map(([tab, label]) => ({tab, label, hint: PAGE_HINTS[tab]})),
]);
PLANNER_MENU.splice(1, 0,
  ['Quick edits', [{tab:'changes', label:'Quick edits', hint:'Which numbers can I change in my current plan?'}]],
  [reviewTitle, [{tab:'history', label:reviewTitle, hint:'Which entries need another look?'}]],
);
// Headings in the Spending list, in the order the costs happen.
export const costGroups = {
  after:'In retirement', both:'Costs that can span both periods', moving:'Moving, giving and investment fees', check:'Check the numbers',
};
// Scheduled costs and cash flow within Spending.
export const COST_SECTIONS = [spendingSections.budget, 'Care and one-time costs', 'Moving, state taxes and giving', 'Investment fees and share in stocks', 'Contributions we count this year', 'Your budget month by month', 'When these costs happen'];
export const SettingsPageContext = createContext('basics');
