// Use the same payment-month convention as the schedule and the property list.
// A January sale can settle a loan before the final planned payment.
export function propertyMilestones(items,first,last) {
  const dates=new Map();
  function mark(year,description) {
    if (year==null || year<first || year>last) return;
    if (!dates.has(year)) dates.set(year,[]);
    dates.get(year).push(description);
  }
  for (const {list,item} of items) {
    const home=list==='properties';
    const start=item.startYear ?? first;
    mark(item.startYear,item.name+(home?' purchase':' loan starts'));
    const payoff=start+Math.floor((item.months-1)/12);
    const soldBeforePayoff=item.balance>0 && item.saleYear!=null && item.saleYear<=payoff;
    if (item.balance>0 && !soldBeforePayoff) mark(payoff,item.name+' final payment');
    if (home) mark(item.saleYear,item.name+(soldBeforePayoff?' sale and payoff':' sale'));
  }
  return [...dates].sort(([a],[b])=>a-b).map(([year,names])=>[year,names.join(' · ')]);
}
