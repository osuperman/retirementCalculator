import {fieldLabel} from '../finance/fieldLabels.js';

// Views share the projection calendar. Never carry a stale year into another plan.
export function periodView(rows,range,selectedYear) {
  const first=rows[0]?.year, last=rows.at(-1)?.year;
  if (!rows.length) return {rows:[],index:-1};
  const inside=y=>y>=first && y<=last;
  const custom=inside(range?.from) && inside(range?.to) && range.from<=range.to;
  const from=custom?range.from:first, to=custom?range.to:last;
  const slice=rows.filter(row=>row.year>=from && row.year<=to);
  const index=Math.max(0,slice.findIndex(row=>row.year===selectedYear));
  return {from,to,rows:slice,index,selected:slice[index]};
}

// These are the year-end groups returned by the projection. Roth workplace
// balances and the account for scheduled early payments are already included.
export function portfolioItems(row) {
  return [
    ['cash','Cash',row.cash],
    ['taxable',fieldLabel('balanceTaxable'),row.taxable],
    ['k401',fieldLabel('balance401k'),row.k401],
    ['tradIra','Traditional IRAs',row.tradIra],
    ['roth','Roth accounts',row.roth],
    ['hsa','Health savings accounts',row.hsa],
    ...(row.inherited>0 || (row.spouseAge==null && row.inherited!=null) ? [['inherited','Inherited accounts',row.inherited]] : []),
    ['debtBalance','Less remaining credit card debt',row.debtBalance],
  ];
}

// Same time basis as Annual cash flow. Income is after payroll deductions.
// Keep year-end balances in the existing adjusted series, including for couples.
export function yearFigures(row,firstYear,inflation,real) {
  const factor=real ? (1+inflation)**(row.year-firstYear) : 1;
  return [
    ['Income',(row.wagesAvailable+row.partTime+row.pension+row.ss)/factor],
    ['Account withdrawals',row.grossWithdrawal/factor],
    ['Living expenses',row.spending/factor],
    ['Taxes',(row.fullYearTax??row.tax)/factor],
    ['Amount still needed',row.unmetCashFlow/factor],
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
