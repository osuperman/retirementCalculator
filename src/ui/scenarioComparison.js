// Plain-language reading of the retire-age and spending grid.
// 'close' means the plan lasts but ends with under five years of spending.
export function scenarioStatus(s, realEnd) {
  if (!s.valid) return 'review';
  if (s.failed) return 'short';
  return realEnd < 5 * s.baseExpenses ? 'close' : 'lasts';
}

// `money` receives an amount in the dollars shown on the page.
export function scenarioChange(base, next, { value, money, until }) {
  if (!next.valid) return 'We can’t estimate this option yet. Check “Your information” for missing details.';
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
