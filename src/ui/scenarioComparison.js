// Plain-language reading of the retire-age and spending grid.
import { dollars } from './moneyFormat.js';

const percent=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});

export function budgetDifference(current,amount) {
  const delta=Number((amount-current).toFixed(2));
  if (!delta) return 'Same annual budget';
  const price=dollars.format(Math.abs(delta))+' '+(delta>0?'more':'less');
  if (!current) return price+', no percentage from $0';
  const rate=Math.abs(delta)*100/current;
  return price+' ('+(rate<.01?'<0.01':percent.format(rate))+'%)';
}

// Both modes produce a single yearly target at today's prices. Calculate only
// on request. A blank or incomplete amount must never become a zero budget.
export function previewBudget(current,entry,mode) {
  if (typeof entry!=='string' || !entry.trim()) return null;
  const input=Number(entry);
  if (!Number.isFinite(input)) return null;
  const change=mode==='percent';
  if (change && (!current || input<=-100)) return null;
  if (!change && input!==Number(input.toFixed(2))) return null;
  const dollars=change ? current*(100+input)/100 : input;
  const cents=Math.round(dollars*100);
  return cents>0 && cents<=1e14 ? cents/100 : null;
}

// 'close' means the plan lasts but ends with under five years of spending.
export function scenarioStatus(s, realEnd) {
  if (!s.valid) return 'review';
  if (s.failed) return 'short';
  return realEnd < 5 * s.baseExpenses ? 'close' : 'lasts';
}

// `money` receives an amount in the dollars shown on the page.
export function scenarioChange(base, next, { value, money, until }) {
  if (!next.valid) return base.valid ? 'We can’t estimate this option. Try another budget or retirement date.' :
    'Complete the missing details shown above to compare this option.';
  const when = next.shortAge == null ? '' : ` at age ${next.shortAge}`;
  if (next.failed) return base.failed ? `You could still have a shortfall${when}.` : `With this change, you could have a shortfall${when}.`;
  if (base.failed || !base.valid) return `Your plan could cover your bills through age ${until}, with ${money(value(next))} left.`;
  const difference = value(next) - value(base);
  return Math.abs(difference) < 1 ? `About the same amount is left at age ${until}.`
    : `You could have ${money(Math.abs(difference))} ${difference > 0 ? 'more' : 'less'} left at age ${until}.`;
}

// Someone who has already retired has no other retirement age to try.
export function scenarioAges(retirementAge, currentAge, couple, retirementMonth = 1) {
  if (retirementAge < currentAge || (retirementAge === currentAge && retirementMonth <= 1)) return [retirementAge];
  const steps = couple ? [-3, 0, 2, 5] : [-3, -1, 0, 2, 5];
  return steps.map(step => retirementAge + step).filter(age => age === retirementAge || age > currentAge);
}

// How far along a road from first to last an age sits, in percent.
export const roadShare = (age, first, last) => (Math.min(last, Math.max(first, age)) - first) / Math.max(1, last - first) * 100;
