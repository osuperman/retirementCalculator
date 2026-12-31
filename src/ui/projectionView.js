import {accountLabel, PORTFOLIO_KEYS} from './accountPalette.js';

// Keep both endpoints when thinning the calendar for a short plot.
export function chartYears(rows) {
  const step=Math.max(1,Math.ceil((rows.length-1)/(rows[0]?.spouseAge!=null ? 6 : 8)));
  return rows.filter((_,i)=>i%step===0 || i===rows.length-1).map(row=>row.year);
}

const millions=new Intl.NumberFormat('en-US',{minimumFractionDigits:1,maximumFractionDigits:6});
const thousands=new Intl.NumberFormat('en-US',{maximumFractionDigits:3});

// Use a common unit for every plotted series and keep fractional ticks exact.
const peak=(rows,lines,stack)=>rows.reduce((most,row)=>Math.max(most,
  ...lines.map(key=>Math.abs(row[key] || 0)),
  stack.reduce((sum,key)=>sum+Math.abs(row[key] || 0),0)
),0);

export function chartDollars(rows,lines=['total'],stack=[]) {
  const max=peak(rows,lines,stack);
  if (max>=1_000_000) return value=>'$'+millions.format(value/1_000_000)+'M';
  if (max>=10_000) return value=>'$'+thousands.format(value/1_000)+'K';
  return value=>'$'+value.toLocaleString('en-US');
}

// Round amounts for a short chart: up to the given number of lines above zero.
export function dollarTicks(rows,lines,stack=[],parts=3) {
  const max=peak(rows,lines,stack);
  if (!max) return [0];
  const unit=10**Math.floor(Math.log10(max/parts));
  const step=[1,2,2.5,5,10].map(size=>size*unit).find(size=>max/size<parts+1);
  return Array.from({length:Math.floor(max/step)+1},(_,i)=>i*step);
}

// These are the year-end groups returned by the projection. Roth workplace
// balances and the account for scheduled early payments are already included.
export function portfolioItems(row) {
  return [
    ...PORTFOLIO_KEYS.filter(key=>key!=='inherited' || row.inherited>0 || (row.spouseAge==null && row.inherited!=null))
      .map(key=>[key,accountLabel(key),row[key]]),
    ['debtBalance','Less remaining credit card debt',row.debtBalance],
  ];
}

// Same time basis as Annual cash flow. Income is after payroll deductions.
// Keep year-end balances in the existing adjusted series, including for couples.
export function yearFigures(row,firstYear,inflation,real) {
  const factor=real ? (1+inflation)**(row.year-firstYear) : 1;
  return [
    ['Income',(row.wagesAvailable+row.partTime+row.pension+row.ss)/factor,'in'],
    ['Account withdrawals',row.grossWithdrawal/factor,'transfer'],
    ['Living expenses',row.spending/factor,'out'],
    ['Taxes',(row.fullYearTax??row.tax)/factor,'out'],
    ['Amount still needed',row.unmetCashFlow/factor,'gap'],
  ];
}

export function groupActions(tasks,year,now=new Date()) {
  const groups=new Map();
  for (const task of tasks) {
    const order=task.done?14:task.month||13;
    if (!groups.has(order)) groups.set(order,[]);
    groups.get(order).push(task);
  }
  return [...groups.entries()].sort(([a],[b])=>a-b).map(([order,items])=>({
    month:order<13?order:null,done:order===14,items,
    past:order<13 && (year<now.getFullYear() || (year===now.getFullYear() && order<=now.getMonth())),
  }));
}

export function largestChange(rows) {
  return rows.reduce((max,row)=>!max || Math.abs(row.difference)>Math.abs(max.difference)?row:max,null);
}

export function costDates(plan,first) {
  const list=[];
  const add=(year,label,index,field,amount,basis)=>{if(year) list.push({year,label,index,field,amount,basis});};
  const end=plan.mortgageMonths>0 && first ? first+Math.ceil(plan.mortgageMonths/12)-1 : null;
  if(plan.mortgageBalance>0 && (!plan.saleYear || plan.saleYear>end)) add(end,'Last mortgage payment',0,'mortgageMonths');
  add(plan.saleYear,'Home sale',0,'saleYear',plan.netProceeds,'net proceeds');
  if(plan.careCost>0 && plan.careYears>0) add(plan.careYear,'Care starts',1,'careYear',plan.careCost,'a year at today’s prices');
  if(plan.expenseAmount>0) add(plan.expenseYear,'One-time cost',1,'expenseYear',plan.expenseAmount,'in that year’s dollars');
  add(plan.moveYear,'Move',2,'moveYear');
  return list.sort((a,b)=>a.year-b.year);
}

// An account that stays at $0 would draw its line along the top of the account below it.
// Leave those years out of the drawing. Keep the first $0 year so a balance still falls to zero.
export function hideEmptyAccounts(rows,keys) {
  const empty=(row,key)=>!(Math.abs(row?.[key])>=.5);
  return rows.map((row,i)=>({...row,...Object.fromEntries(keys
    .filter(key=>[rows[i-1],row,rows[i+1]].every(near=>empty(near,key))).map(key=>[key,null]))}));
}
