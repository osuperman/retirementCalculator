// The editor, section menu, search and links to settings use the same names.
export const editAccountsTitle = 'Edit balances & contributions';
export const accountsTab = 'Your accounts';
export const accountSections = {
  balances: {
    title: 'Account balances',
    description: 'Enter your cash, brokerage, retirement and health savings account balances.',
    question: 'How much do I have in each account?',
    formerName: 'What you have now',
  },
  shared: {
    title: 'Shared account balances',
    description: 'Enter cash and brokerage balances, including how much you paid for your investments.',
    question: 'How much do we have in cash and brokerage accounts?',
    formerName: 'What you have together',
  },
  person: {
    title: 'account balances and contributions',
    description: 'Enter retirement and HSA balances, yearly contributions and the employer match.',
    question: 'How much does this person have and contribute each year?',
    formerName: 'accounts and yearly contributions',
  },
  reserve: {
    title: 'Cash reserve and withdrawal order',
    action: 'Edit cash reserve and withdrawal order',
    description: 'Choose which accounts to use first and how much cash to set aside.',
    question: 'Where do I set my cash reserve and choose which accounts to use first?',
    formerName: 'When to spend your cash',
  },
  workplace: {
    title: 'Workplace and HSA contributions',
    description: 'Enter yearly amounts for your 401(k) or similar plan, employer match and HSA.',
    question: 'How much do my employer and I contribute each year?',
    formerName: 'Contributions while you work',
  },
  additional: {
    title: 'Additional contributions and account rules',
    description: 'Set IRA and brokerage contributions, yearly increases and whether to invest extra cash.',
    question: 'Where do I set IRA and brokerage contributions and how they grow?',
  },
};
