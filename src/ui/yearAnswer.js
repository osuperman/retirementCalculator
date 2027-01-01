import { accountColor, withdrawalLabel, INCOME_SERIES, GAP_LABEL, GAP_FILL } from './accountPalette.js';

const WITHDRAWALS = [['fromCash','cash'],['fromTaxable','taxable'],['fromInherited','inherited'],['from401k','k401'],['fromIra','tradIra'],['fromRoth','roth'],['hsaWithdrawal','hsa']];
const SPOKEN = {wages:'salary', partTime:'part-time work', pension:'your pension', inherited:'your inherited account',
  k401:'your pre-tax workplace plan', tradIra:'your traditional IRA', roth:'your Roth accounts', hsa:'your health savings account'};
const total = items => items.reduce((sum, item) => sum + item.amount, 0);
const join = parts => parts.flatMap((part,i)=>i ? [i===parts.length-1 ? ' and ' : ', ', ...part] : part);
const cents = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const highlightRoles = {gap:'gap', cost:'out', deposit:'in', transfer:'transfer'};

// Splits one engine row into where the money came from and where it went.
export function yearFlow(row) {
  const income = INCOME_SERIES.map(({key,label,color}) => ({key, label, color, amount: row[key] || 0}));
  const withdrawals = WITHDRAWALS.map(([field,key]) => ({key, label: withdrawalLabel(key), color: accountColor(key), amount: row[field] || 0}));
  const trace = row.fundingTrace;
  const healthcare = Math.min(row.spending || 0, trace?.healthcare ?? row.medicalCost ?? 0);
  const surplus = trace?.surplus ?? ((row.surplusToCash || 0)+(row.surplusToTaxable || 0));
  const destination = row.surplusToTaxable > 0 ? 'your brokerage account' : 'cash';
  const inherited = trace?.accounts?.find(account=>account.key==='inherited');
  if (inherited?.used > 0 && inherited.required >= inherited.used)
    withdrawals.find(item=>item.key==='inherited').label = 'Required withdrawal from inherited accounts';
  const shown = items => items.filter(item => item.amount >= 1);
  // A deposit stays in the portfolio. Keep it separate from bills and use
  // the unrounded funding record for totals, before formatting either view.
  const received = trace?.accounts && trace.income
    ? trace.accounts.reduce((sum,a)=>sum+a.used,0) + trace.income.reduce((sum,[,amount])=>sum+amount,0)
    : total(income) + total(withdrawals);
  return {
    received, costs:(row.spending || 0)+(row.tax || 0),
    saved: surplus >= 0.5 ? {key:'saved', label:'Added to '+destination, destination, color:'var(--positive)', amount:surplus} : null,
    income: shown(income), withdrawals: shown(withdrawals),
    gap: shown([{key:'gap', label:GAP_LABEL, color:GAP_FILL, amount:row.unmetCashFlow || 0}]),
    out: shown([
      {key:'living', label:'Living and other costs', color:'var(--ink-tertiary)', amount:(row.spending || 0)-healthcare},
      {key:'healthcare', label:'Healthcare', color:'var(--chart-healthcare)', amount:healthcare},
      {key:'tax', label:'Taxes and penalties', color:'var(--chart-tax)', amount:row.tax || 0},
    ]),
  };
}

// Explain only a verified rounding difference. Never force a real gap to balance.
export function roundingNote({received,costs,saved}, factor) {
  if (!saved || Math.abs(received-costs-saved.amount) > 0.00001) return null;
  const amounts = [received,costs,saved.amount].map(value=>value/factor);
  const [incoming,outgoing,kept] = amounts.map(Math.round);
  if (incoming === outgoing+kept) return null;
  const [paid,bills,deposit] = amounts.map(value=>cents.format(value));
  return `We round each amount separately. To the nearest cent, ${paid} comes in, ${bills} goes to expenses and taxes, and ${deposit} stays in your portfolio.`;
}

// Plain-language answer for one year. `short` marks a material shortfall, as in the year list.
export function yearAnswer(row, { money, closingMoney, couple = false, short = false, missingBudget = false, homeSale = row.schedule?.proceeds>0 }) {
  const flow = yearFlow(row);
  const highlights = [];
  // Keep the formatted value separate so the UI never has to parse money or
  // infer the type of event from the wording of a sentence.
  const highlight=(label,tone,value,before,after,role=highlightRoles[tone])=>{
    const amount=money(value);
    highlights.push({label,tone,value,role,amount,before,after});
  };
  // Keep the original sentence available to plain-text consumers. Each amount
  // carries its own role even when the withdrawal and the bill are identical.
  const figure=(value,role)=>({value,role,amount:money(value)});
  const answer=(...parts)=>({
    text:parts.map(part=>part.amount ?? part).join(''),parts,flow,highlights,
    notes:highlights.map(h=>h.before+h.amount+h.after),
  });
  const drawn = total(flow.withdrawals);
  const gap = row.unmetCashFlow || 0;
  if (short) highlight('Spending gap','gap',gap,'',' is not covered by the income and withdrawals available this year.');
  if (row.earlyPenalty >= 1) highlight('Early withdrawal','cost',row.earlyPenalty,'Your taxes include a ',' penalty for taking money out early.');
  if (row.inheritanceReceived >= 1) highlight('Inheritance','deposit',row.inheritanceReceived,'',row.schedule?.bequests?.details.length?' deposited into cash or your brokerage account. See inheritance activity for dates and amounts.':' added to cash. This is a one-time deposit, separate from your regular income.');
  const extra = row.schedule?.additional;
  if (homeSale) highlight('Home sale','deposit',row.schedule.proceeds,'',' added to cash in January. Your plan stops counting this home’s mortgage payments and ownership costs that year. Cash you take out to cover expenses appears in withdrawals.');
  if (extra?.sale >= 1) highlight('Other property sales','deposit',extra.sale,'',' from other property sales goes into cash.');
  if (extra?.rent >= 1) highlight('Rental income','deposit',extra.rent,'',' in after-tax rent goes into cash.');
  if (extra?.expenses >= 1) highlight('Property and loan payments','cost',extra.expenses,'Your expenses include ',' for additional properties and installment loans.');
  if (row.conversion >= 1) highlight('Roth conversion','transfer',row.conversion,'',' moves into a Roth account. It stays in your portfolio, so it doesn’t count as spending.');
  if (row.phase === 'accumulation') return answer(
    `${couple ? 'You’re both' : 'You’re'} still working. `,
    ...(drawn>=1 ? ['You’d take ',figure(drawn,'transfer'),' from your accounts'] : ['You wouldn’t need to make any withdrawals']),
    `. Your estimated year-end portfolio value is ${closingMoney(row.total)}.`);
  const need = figure(flow.costs,'out');
  const sources = [...flow.income,...flow.withdrawals];
  // Long lists stop being readable, so group them.
  const describeSource = item => {
    const amount = figure(item.amount,flow.income.includes(item)?'in':'transfer');
    if (item.key === 'cash') return [amount,' from your cash and savings accounts'];
    if (item.key === 'taxable') return [amount,` from selling investments in your ${couple ? 'shared ' : ''}brokerage account`];
    const source = couple && item.key === 'k401' ? 'your pre-tax workplace plans' : SPOKEN[item.key] ?? item.label;
    return [amount,' from '+source];
  };
  const parts = sources.length <= 4 ? sources.map(describeSource)
    : [...(flow.income.length ? [[figure(total(flow.income),'in'),' from income']] : []), [figure(drawn,'transfer'),' from your accounts']];
  if (flow.saved) highlight('Money left over','deposit',flow.saved.amount,'',` goes to ${flow.saved.destination} and stays in your portfolio.`,'transfer');
  const taxLabel = row.tax === row.stateTax ? 'state income tax' : row.earlyPenalty > 0 ? 'taxes and penalties' : 'taxes';
  // Needs a real budget and no unpaid amount, even one too small to count as a shortfall.
  const covered = row.spending > 0 && !missingBudget && !short && !flow.gap.length && sources.length > 0;
  const costs = row.spending > 0 && missingBudget ? ['This year’s projected costs total ',need,' before everyday retirement spending.']
    : covered ? ['You’re covered this year. You’d need ',need]
    : row.spending > 0 ? ['You’d need ',need,' this year.']
    : row.tax > 0 ? ['This year’s projection includes ',need,` for ${taxLabel} and no living expenses.`]
    : ['Your plan shows no bills or taxes this year.'];
  if (!sources.length) return answer(...costs,flow.costs>0 ? ' Your plan shows no income or available funds to cover it.' : '');
  const funding = short ? [' Your plan can pay only ',figure(flow.received),', using ']
    : covered ? [flow.saved ? ', and you’d receive ' : ', and your plan uses ']
    : [flow.saved ? ' You’d receive ' : ' Your plan uses '];
  return answer(...costs,...funding,...join(parts),'.');
}
