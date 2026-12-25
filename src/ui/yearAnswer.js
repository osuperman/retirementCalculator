import { accountColor, accountLabel, INCOME_SERIES, GAP_LABEL, GAP_FILL } from './accountPalette.js';

const WITHDRAWALS = [['fromCash','cash'],['fromTaxable','taxable'],['fromInherited','inherited'],['from401k','k401'],['fromIra','tradIra'],['fromRoth','roth'],['hsaWithdrawal','hsa']];
const SPOKEN = {wages:'salary', partTime:'part-time work', pension:'your pension', cash:'cash', taxable:'your brokerage account', inherited:'your inherited account',
  k401:'your 401(k)', tradIra:'your traditional IRA', roth:'your Roth accounts', hsa:'your health savings account'};
const total = items => items.reduce((sum, item) => sum + item.amount, 0);
const join = parts => parts.length < 2 ? parts.join('') : `${parts.slice(0,-1).join(', ')} and ${parts.at(-1)}`;

// Splits one engine row into where the money came from and where it went.
export function yearFlow(row, couple = false) {
  const income = INCOME_SERIES.map(({key,label,color}) => ({key, label, color, amount: row[key] || 0}));
  const withdrawals = WITHDRAWALS.map(([field,key]) => ({key, label: accountLabel(key,couple), color: accountColor(key), amount: row[field] || 0}));
  const healthcare = Math.min(row.spending || 0, row.fundingTrace?.healthcare || 0);
  const shown = items => items.filter(item => item.amount >= 1);
  return {
    income: shown(income), withdrawals: shown(withdrawals),
    gap: shown([{key:'gap', label:GAP_LABEL, color:GAP_FILL, amount:row.unmetCashFlow || 0}]),
    out: shown([
      {key:'living', label:'Living and other costs', color:'var(--ink-tertiary)', amount:(row.spending || 0)-healthcare},
      {key:'healthcare', label:'Healthcare', color:'#0e7490', amount:healthcare},
      {key:'tax', label:'Taxes and penalties', color:'#a16207', amount:row.tax || 0},
      {key:'saved', label:'Extra saved', color:'var(--positive)', amount:(row.surplusToCash || 0)+(row.surplusToTaxable || 0)},
    ]),
  };
}

// Plain-language answer for one year. `short` marks a material shortfall, as in the year list.
export function yearAnswer(row, { money, closingMoney, couple = false, short = false, homeSale = row.schedule?.proceeds>0 }) {
  const flow = yearFlow(row, couple);
  const highlights = [];
  // Keep the formatted value separate so the UI never has to parse money or
  // infer the type of event from the wording of a sentence.
  const highlight=(label,tone,value,before,after)=>{
    const amount=money(value);
    highlights.push({label,tone,amount,before,after});
  };
  const answer=text=>({text,flow,highlights,notes:highlights.map(h=>h.before+h.amount+h.after)});
  const drawn = total(flow.withdrawals);
  const gap = row.unmetCashFlow || 0;
  if (short) highlight('Spending gap','gap',gap,'',' is not covered by the income and withdrawals available this year.');
  if (row.earlyPenalty >= 1) highlight('Early withdrawal','cost',row.earlyPenalty,'Your taxes include a ',' penalty for taking money out early.');
  if (row.inheritanceReceived >= 1) highlight('Inheritance','deposit',row.inheritanceReceived,'',row.schedule?.bequests?.details.length?' deposited into cash or brokerage. See inheritance activity for dates and amounts.':' added to cash. This is a one-time deposit, separate from your regular income.');
  const extra = row.schedule?.additional;
  if (homeSale) highlight('Home sale','deposit',row.schedule.proceeds,'',' added to cash in January. Your plan stops counting this home’s mortgage payments and ownership costs that year. Cash you take out to cover expenses appears in withdrawals.');
  if (extra?.sale >= 1) highlight('Other property sales','deposit',extra.sale,'',' from other property sales goes into cash.');
  if (extra?.rent >= 1) highlight('Rental income','deposit',extra.rent,'',' in after-tax rent goes into cash.');
  if (extra?.expenses >= 1) highlight('Property and loan payments','cost',extra.expenses,'Your expenses include ',' for additional properties and installment loans.');
  if (row.conversion >= 1) highlight('Roth conversion','transfer',row.conversion,'',' moves into a Roth account. It stays in your portfolio, so it doesn’t count as spending.');
  if (row.phase === 'accumulation') return answer(
    `${couple ? 'You’re both' : 'You’re'} still working. ${drawn >= 1 ? `You’d take ${money(drawn)} from your accounts` : 'You wouldn’t need to make any withdrawals'}. Your estimated year-end portfolio value is ${closingMoney(row.total)}.`);
  const need = money((row.spending || 0)+(row.tax || 0));
  const sources = [...flow.income,...flow.withdrawals];
  // Long lists stop being readable, so group them.
  const spoken = item => couple && item.key === 'k401' ? 'your employer plans' : SPOKEN[item.key] ?? item.label;
  const parts = sources.length <= 4 ? sources.map(item => `${money(item.amount)} from ${spoken(item)}`)
    : [...(flow.income.length ? [`${money(total(flow.income))} from income`] : []), `${money(drawn)} from your accounts`];
  const surplus = flow.out.find(item => item.key === 'saved');
  if (surplus) highlight('Money left over','deposit',surplus.amount,'The extra ',` goes to ${(row.surplusToTaxable || 0) > 0 ? 'your brokerage account' : 'cash'}.`);
  const text = !sources.length && !(row.spending || row.tax) ? 'Your plan shows no bills or taxes this year.'
    : !sources.length ? `You’d need ${need} this year. Your plan shows no income or available funds to cover it.`
    : short ? `You’d need ${need} this year. Your plan can pay only ${money(total(sources))}, using ${join(parts)}.`
    : `You’d need ${need} this year. Your plan uses ${join(parts)}.`;
  return answer(text);
}
