export function cautionReasons(info) {
  if (info.status !== 'warning') return [];
  const reasons=[];
  if (info.highWithdrawal) {
    const rate=(info.testedWithdrawalRate*100).toFixed(1);
    const guideline=Number((info.guideline*100).toFixed(2));
    reasons.push({
      label:'High early withdrawal',year:info.withdrawalYear,
      text:`In ${info.withdrawalYear}, withdrawals use ${rate}% of that year’s starting portfolio. The planner’s guideline is ${guideline}% for ${info.retirementYears} retirement ${info.retirementYears===1?'year':'years'}.`,
    });
  }
  if (info.lowEnding) reasons.push(info.hasRetirementBalance ? {
    label:'Low ending balance',year:info.endingYear,
    text:`In future dollars, the balance at the end of ${info.endingYear} is below 30% of the balance at the end of ${info.retirementYear}.`,
  } : {
    label:'No balance to compare',year:info.retirementYear,
    text:`There’s no positive balance at the end of ${info.retirementYear} to compare with the final year.`,
  });
  return reasons;
}

export function buildOutlook(rows, shortfall, calculationValid = true, missingBudget = false) {
  const first = rows[0];
  const last = rows.at(-1);
  const danger = shortfall.status === 'danger';
  const shortfallRow = danger
    ? rows.find(row => row.year === shortfall.firstShortfallYear) : null;
  const depleted = shortfallRow?.total <= 0;
  const provisional = calculationValid === false;
  const yearsBefore = shortfallRow ? Math.max(0, last.age - shortfallRow.age) : 0;
  const ticks = first && last ? [...new Set([first.age, ...(last.age - first.age > 15 ? [Math.round((first.age + last.age) / 2)] : []), last.age])] : [];
  if (missingBudget && !danger && !provisional) return {
    first, last, ticks, shortfallRow, depleted, tone:'caution', label:'Check spending', age:null,
    headline:'Everyday retirement costs are missing',
    detail:'Add your expected everyday spending to see how long your portfolio could last.',
  };
  const tone = provisional ? 'caution' : danger ? 'danger' : shortfall.status === 'warning' ? 'caution' : 'funded';
  const cautions=provisional ? [] : cautionReasons(shortfall);
  return {
    first, last, shortfallRow, depleted, tone, cautions,
    label: provisional ? 'Needs checking' : danger ? 'Possible shortfall' : shortfall.status === 'warning'
      ? cautions.map(item=>item.label).join(' · ') || 'Little room for surprises' : 'On track',
    headline: shortfallRow
      ? depleted ? 'Your portfolio could run out at age' : 'You could have a shortfall at age'
      : provisional ? 'We need a few more details' : danger ? 'You may have trouble covering all your bills' : 'Your plan could cover expenses through age',
    age: shortfallRow?.age ?? (provisional || danger ? null : last?.age),
    detail: shortfallRow
      ? `${yearsBefore === 0 ? 'That’s the final year you’ve planned for.' : `You’ve planned through age ${last.age}, so that leaves ${yearsBefore === 1 ? 'one more year' : `${yearsBefore} more years`} of expenses to cover.`}${depleted ? '' : ' You’d still have money in your accounts, but you couldn’t use enough of it to cover that year’s bills.'}`
      : provisional ? 'Review the financial notes to see what’s missing or needs a second look.'
        : danger ? 'Open the year-by-year view to see where your expenses could exceed the money available to pay them.'
        : cautions.length ? cautions.map(item=>item.text).join(' ') : `With these assumptions, your income and portfolio cover your bills each year through age ${last?.age}.`,
    ticks,
  };
}
