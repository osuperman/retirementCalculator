export function buildOutlook(rows, shortfall, calculationValid = true) {
  const first = rows[0];
  const last = rows.at(-1);
  const danger = shortfall.status === 'danger';
  const shortfallRow = danger
    ? rows.find(row => row.year === shortfall.firstShortfallYear) : null;
  const depleted = shortfallRow?.total <= 0;
  const provisional = calculationValid === false;
  const yearsBefore = shortfallRow ? Math.max(0, last.age - shortfallRow.age) : 0;
  const tone = provisional ? 'caution' : danger ? 'danger' : shortfall.status === 'warning' ? 'caution' : 'funded';
  return {
    first, last, shortfallRow, depleted, tone,
    label: provisional ? 'Needs checking' : danger ? 'Not enough money' : shortfall.status === 'warning' ? 'Lasts, but close' : 'On track',
    headline: shortfallRow
      ? depleted ? 'Your money runs out at age' : 'Your money runs short at age'
      : provisional ? 'We can’t work this out yet' : danger ? 'Your plan runs short of money' : 'Your money lasts to age',
    age: shortfallRow?.age ?? (provisional || danger ? null : last?.age),
    detail: shortfallRow
      ? `${yearsBefore === 0 ? 'That is the last year of your plan.' : `That is ${yearsBefore} ${yearsBefore === 1 ? 'year' : 'years'} before your plan ends at age ${last.age}.`}${depleted ? '' : ' You still have some savings then, but not enough you can use to pay every bill.'}`
      : provisional ? 'Some details are missing or need checking first.'
        : danger ? 'At least one bill can’t be paid.'
        : shortfall.status === 'warning' ? `Your bills are paid to age ${last?.age}, but there is little room if things go wrong.` : `Your bills are paid every year to age ${last?.age}, when your plan ends.`,
    ticks: first && last ? [...new Set([first.age, ...(last.age - first.age > 15 ? [Math.round((first.age + last.age) / 2)] : []), last.age])] : [],
  };
}
