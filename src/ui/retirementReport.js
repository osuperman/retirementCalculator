import { getDisplayInputs, isShortfallYear } from '../finance/engine.js';
import { estateReport } from '../finance/estate.js';
import { costRows } from './costModel.js';
import { timelineEvents } from './timelineModel.js';
import { reportTasks } from './trackingModel.js';

export const reportSections = {
  outlook:'Period summary', assumptions:'Plan assumptions', actions:'Action checklist', timeline:'Milestones',
  spending:'Annual cash flow', assets:'Year-end accounts', taxes:'Taxes and conversions',
  health:'Healthcare', property:'Property and debt', estate:'Estate and legacy',
};
export const layouts = {
  Overview:['outlook','assumptions','timeline'],
  'Annual review':['outlook','actions','spending','assets'],
  'Tax planning':['outlook','taxes','health'],
  Legacy:['assets','property','estate'],
  Everything:Object.keys(reportSections),
};
const pct=value=>Number((value*100).toFixed(2))+'%';
const sum=(list,field)=>list.reduce((total,row)=>total+row[field],0);
const label=(row)=>String(row.year);
const round=n=>Math.round(n)||0;

// Use the engine's year-end balances and solved cash flows. A flow has
// one less year of inflation than the closing balance for the same year.
export function retirementReport(props,options,storage) {
  const {inputs,results,real}=props;
  const all=results.yearlyData;
  if (!results.summary.calculationValid || !all.length) throw Error('Check the missing or invalid details in your plan before creating a report.');
  const {from,to,sections,title}=options;
  const rows=all.filter(r=>r.year>=from && r.year<=to);
  if (rows[0]?.year!==from || rows.at(-1)?.year!==to) throw Error('Choose a start and end year within your plan.');
  if (!sections.some(key=>Object.hasOwn(reportSections,key))) throw Error('Choose at least one report section.');
  const plan=getDisplayInputs(inputs);
  const inflation=real?1+plan.inflation:1;
  const factor=r=>inflation**(r.year-all[0].year);
  const flow=(r,n)=>round((n??0)/factor(r));
  const closing=(r,n)=>round((n??0)/(factor(r)*inflation));
  const costs=costRows(all,plan.inflation,real).filter(r=>r.year>=from && r.year<=to);
  const last=rows.at(-1);
  const firstGap=rows.find(row=>isShortfallYear(row,results.summary));
  const blocks=[];
  const add=(key,columns,data,note='')=>blocks.push({key,heading:reportSections[key],columns,data,note});
  if (sections.includes('outlook')) {
    const unpaid=rows.reduce((s,r)=>s+(r.unmetCashFlow||0)/factor(r),0);
    add('outlook',['Measure','Projection'],[
      ['First unpaid bill in period',firstGap?label(firstGap):unpaid>1?'Review annual gaps':'None'],
      ['Total unpaid',round(unpaid)],['Total income and payroll taxes',round(sum(costs,'combinedTax'))],
      ['Net medical and care costs',round(sum(costs,'combinedCare'))],
      ['Savings at end of '+to,closing(last,last.total)]],
      'Totals cover only the years you selected. Year-end savings leave out property equity and any future tax on withdrawals.');
  }
  if (sections.includes('assumptions')) {
    const people=inputs.mode==='couple'?[inputs.couple.primary,inputs.couple.spouse]:[inputs];
    add('assumptions',['Setting','Value'],[
      ...people.map((p,i)=>[people.length===1?'Age now / retirement / final age':(i?'Spouse':'Primary')+' · now / retirement / final age',
        [p.currentAge,p.retirementAge,p.planThroughAge].join(' / ')]),
      ['Annual retirement budget at today’s prices',round(plan.baseExpenses)],
      ['Investment return before retirement',pct(plan.preReturn)],['Investment return after retirement',pct(plan.postReturn)],
      ['Inflation',pct(plan.inflation)],['Cash return',pct(plan.cashReturn)],
      ...(plan.retirementShockRate==null?[]:[['First retirement year override',pct(plan.retirementShockRate)]])],
      'Your starting budget comes before age limits and spending phases. This projection uses your current assumptions without automatic cuts.');
  }
  if (sections.includes('actions')) {
    const tasks=reportTasks({...props,year:from},storage);
    add('actions',['Status','Action for '+from,'Details'],tasks.map(task=>[task.done?'Done':'Open',task.title,task.detail]),
      'The checklist covers the first year you selected. It includes personal tasks and leaves out private notes.');
  }
  if (sections.includes('timeline')) add('timeline',['Year','Milestone'],timelineEvents(inputs,results)
    .filter(e=>e.year>=from && e.year<=to).map(e=>[String(e.year),e.label]));
  if (sections.includes('spending')) add('spending',['Year','Income','Withdrawals','Spending','Taxes','Unpaid','End balance'],
    rows.map(r=>[label(r),flow(r,r.wagesAvailable+r.partTime+r.pension+r.ss),flow(r,r.grossWithdrawal),
      flow(r,r.spending),flow(r,r.fullYearTax??r.tax),flow(r,r.unmetCashFlow),closing(r,r.total)]),
    'Income includes allocated pay after payroll deductions, part-time pay, pensions and Social Security. Taxes exclude payroll tax. Transfers, other inflows and growth affect ending balances.');
  if (sections.includes('assets')) add('assets',['Year','Cash','Brokerage','Work plan','IRA','Roth','HSA','Inherited','Total'],
    rows.map(r=>[label(r),...['cash','taxable','k401','tradIra','roth','hsa','inherited','total'].map(key=>closing(r,r[key]))]),
    'Roth includes Roth workplace balances. Total reflects outstanding credit card debt. Other properties and loans are separate.');
  if (sections.includes('taxes')) add('taxes',['Year','Income tax','Payroll tax','Roth moves','RMDs','Taxable benefits','MAGI'],
    costs.map(r=>[label(r),...[r.tax,r.payroll,r.conversion,r.rmd,r.taxableBenefits,r.magi].map(round)]),
    'Income taxes include penalties. RMDs are required withdrawals from your own retirement accounts. MAGI is modified adjusted gross income.');
  if (sections.includes('health')) add('health',['Year','Net medical','Long-term care','Medicare extra','Marketplace help','HSA payments'],
    costs.map(r=>[label(r),...[r.medical,r.care,r.surcharge,r.subsidy,r.qualified].map(round)]),
    'Medical costs already include assistance and surcharges. Paying from a health savings account (HSA) changes how you pay the bill, while the cost stays the same.');
  if (sections.includes('property')) {
    const withDetails=rows.filter(r=>r.schedule?.additional);
    add('property',['Year','Property value','Mortgages','Other loans','Net equity','Costs','Inflows'],
      withDetails.map(r=>{
        const d=r.schedule.additional;
        return [label(r),...[d.propertyValue,d.mortgageBalance,d.debtBalance,d.net].map(n=>closing(r,n)),flow(r,d.expenses),flow(r,d.inflows)];
      }),'Additional properties and installment debts only. Net equity deducts these mortgages and loans. Inflows include net rent and sale proceeds.');
  }
  if (sections.includes('estate')) {
    const estate=estateReport(inputs,results,real);
    const e=estate?.rows.find(r=>r.year===to);
    add('estate',['Estimate at end of '+to,'Amount'],!estate?.configured || !e ? [] : [
      ['Financial assets',round(e.portfolio)],['Deferred tax estimate',round(e.deferredTax)],['Home equity',round(e.homeEquity)],
      ['Other property equity',round(e.otherEquity)],['Other debt',round(e.otherDebt)],['Settlement costs',round(e.costs)],
      ['Giving',round(e.charity)],['Available for beneficiaries',round(e.available)],['Target',round(e.target)],['After a downside shock',round(e.downside)]],
      estate?.configured?'Illustration using saved assumptions, excluding beneficiary names.':'Apply your estate assumptions in Estate and legacy to include this estimate.');
  }
  const notes=[...(results.summary.modelNotices || [])];
  if (!plan.baseExpenses && !all.some(r=>r.phase!=='accumulation' && r.spending>0)) {
    notes.unshift('Your plan has no retirement expenses yet. Add your expected spending to see how long your savings could last.');
  }
  return {title:title?.trim() || 'Retirement report',from,to,real,blocks,notes};
}

function csvCell(value) {
  if (typeof value==='number') return String(value);
  const text=String(value??'');
  // Neutralize spreadsheet formulas in user-supplied titles and task labels.
  const clean=/^\s*[=+@-]/.test(text)?"'"+text:text;
  return '"'+clean.replaceAll('"','""')+'"';
}
export function reportCsv(report) {
  const lines=[[report.title],[report.from+'–'+report.to,report.real?'Today’s dollars':'Future dollars']];
  for (const block of report.blocks) lines.push([], [block.heading],block.columns,...block.data,...(block.note?[[block.note]]:[]));
  if (report.notes.length) lines.push([],['Financial notes'],...report.notes.map(note=>[note]));
  return lines.map(row=>row.map(csvCell).join(',')).join('\r\n');
}
