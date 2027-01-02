// The editor, section menu, search and links to settings use the same names.
export const editAccountsTitle = 'Edit balances & contributions';
export const accountsTab = 'Your accounts';
export const accountSections = {
  balances: {title: 'Account balances', question: 'How much do I have in each account?'},
  cash: {
    title: 'Cash and brokerage accounts',
    description: 'Enter cash and brokerage balances, including how much you paid for your investments.',
    question: 'How much is in cash and brokerage accounts?',
    formerNames: ['Account balances', 'Shared account balances', 'What you have now', 'What you have together'],
  },
  retirement: {
    title: 'Retirement accounts and HSA',
    description: 'Enter workplace plan, IRA and health savings account balances.',
    question: 'How much is in retirement accounts and the HSA?',
    formerNames: ['Account balances and contributions', 'Accounts and yearly contributions'],
  },
  reserve: {
    title: 'Cash reserve and withdrawal order',
    action: 'Edit cash reserve and withdrawal order',
    description: 'Choose which accounts to use first and how much cash to set aside.',
    question: 'Where do I set my cash reserve and choose which accounts to use first?',
    formerNames: ['When to spend your cash'],
  },
  workplace: {
    title: 'Workplace and HSA contributions',
    description: 'Enter yearly amounts for your 401(k) or similar plan, employer match and HSA.',
    question: 'How much do my employer and I contribute each year?',
    formerNames: ['Contributions while you work'],
  },
  additional: {
    title: 'Additional contributions and account rules',
    description: 'Set IRA and brokerage contributions and how they grow.',
    question: 'Where do I set IRA and brokerage contributions and how they grow?',
  },
  // A couple’s shared choices. One person has them under the additional contributions.
  extra: {
    title: 'Extra money and brokerage rules',
    description: 'Choose whether to invest extra money in retirement.',
    question: 'What happens to money we don’t spend?',
  },
};
