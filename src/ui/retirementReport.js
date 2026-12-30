import { getDisplayInputs, isShortfallYear } from '../finance/engine.js';
import { estateReport } from '../finance/estate.js';
import { fieldLabel } from '../finance/fieldLabels.js';
import { accountLabel, PORTFOLIO_KEYS } from './accountPalette.js';
import { costRows } from './costModel.js';
import { timelineEvents } from './timelineModel.js';
import { reportTasks } from './trackingModel.js';
import { ageLabel,yearSpan,yearLabel } from './yearLabels.js';
import { homeSaleFor, saleColumn, saleDetail } from './homeSale.js';
import { inheritancesFor } from './inheritance.js';
import { hasRetirementSpending } from './planStories.js';

export const reportSections = {
  outlook:'Period summary', assumptions:'Plan assumptions', actions:'Action checklist', timeline:'Milestones',
  spending:'Annual cash flow', assets:'Year-end accounts', taxes:'Taxes and conversions',
  health:'Healthcare', property:'Property and debt', estate:'Estate & beneficiaries',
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
  const plannedSale=homeSaleFor(inputs,results,real);
  const sale=plannedSale && plannedSale.year>=from && plannedSale.year<=to ? plannedSale : null;
  const saleFields=sale?[saleColumn]:[];
  const deposit=r=>sale ? [r.year===sale.year ? round(sale.amount) : null] : [];
  const inflation=real?1+plan.inflation:1;
  const factor=r=>inflation**(r.year-all[0].year);
  const flow=(r,n)=>round((n??0)/factor(r));
  const closing=(r,n)=>round((n??0)/(factor(r)*inflation));
  const costs=costRows(all,plan.inflation,real).filter(r=>r.year>=from && r.year<=to);
  const last=rows.at(-1);
  const firstGap=rows.find(row=>isShortfallYear(row,results.summary));
  const missingBudget=!hasRetirementSpending(inputs,results);
  const blocks=[];
  const add=(key,columns,data,note='')=>blocks.push({key,heading:reportSections[key],columns,data,note});
  if (sections.includes('outlook')) {
    const gap=rows.reduce((s,r)=>s+(r.unmetCashFlow||0)/factor(r),0);
    add('outlook',['Measure','Projection'],[
      ['First year you may need more to cover expenses',firstGap?label(firstGap):gap>1?'Review annual gaps':missingBudget?'Check everyday costs':'None'],
      ['Extra money needed over this period',round(gap)],['Total income and payroll taxes',round(sum(costs,'combinedTax'))],
      ['Net medical and care costs',round(sum(costs,'combinedCare'))],
      ['Portfolio value at end of '+to,closing(last,last.total)]],
      'Totals cover only the years you selected. Year-end portfolio value excludes property equity and any future tax on withdrawals.');
    // Use the same closing amounts as the account table, even when the table is omitted.
    blocks.at(-1).trend=rows.map(r=>[label(r),closing(r,r.total)]);
  }
  if (sections.includes('assumptions')) {
    const people=inputs.mode==='couple'?[inputs.couple.primary,inputs.couple.spouse]:[inputs];
    add('assumptions',['Setting','Value'],[
      ...people.map((p,i)=>[people.length===1?'Age now / retirement / final age':(i?'Spouse':'Primary')+' · now / retirement / final age',
        [p.currentAge,p.retirementAge,p.planThroughAge].join(' / ')]),
      ['Annual retirement budget at today’s prices',missingBudget && !plan.baseExpenses ? 'Not entered' : round(plan.baseExpenses)],
      [fieldLabel('preReturn'),pct(plan.preReturn)],[fieldLabel('postReturn'),pct(plan.postReturn)],
      ['Inflation',pct(plan.inflation)],[fieldLabel('cashReturn'),pct(plan.cashReturn)],
      ...(plan.retirementShockRate==null?[]:[['First retirement year override',pct(plan.retirementShockRate)]])],
      'Your annual budget covers everyday costs before spending phases. This projection uses your current assumptions without automatic cuts.');
  }
  if (sections.includes('actions')) {
    const tasks=reportTasks({...props,year:from},storage);
    add('actions',['Status','Action for '+from,'Details'],tasks.map(task=>[task.done?'Done':'Open',task.title,task.detail]),
      'The checklist covers the first year you selected. It includes personal tasks and leaves out private notes.');
  }
  if (sections.includes('timeline')) add('timeline',['Year','Milestone'],timelineEvents(inputs,results,real)
    .filter(e=>e.year>=from && e.year<=to).map(e=>[String(e.year),(e.label==='Inheritance' || e.edit?.field==='saleYear') && e.detail?e.label+' · '+e.detail:e.label]));
  const withRent=rows.some(r=>r.schedule?.rentPaid);
  if (sections.includes('spending')) add('spending',['Year','Income','Account withdrawals','Spending','Taxes','Amount still needed','Year-end portfolio value',...saleFields,...(withRent?['Rent included in spending']:[])],
    rows.map(r=>[label(r),flow(r,r.wagesAvailable+r.partTime+r.pension+r.ss),flow(r,r.grossWithdrawal),
      flow(r,r.spending),flow(r,r.fullYearTax??r.tax),flow(r,r.unmetCashFlow),closing(r,r.total),...deposit(r),...(withRent?[flow(r,r.schedule.rentPaid||0)]:[])]),
    'Income includes allocated pay after payroll deductions, part-time pay, pensions and Social Security. Taxes exclude payroll tax. Transfers, other inflows and growth affect ending balances.');
  if (sections.includes('assets')) add('assets',['Year',...PORTFOLIO_KEYS.map(accountLabel),'Year-end portfolio value'],
    rows.map(r=>[label(r),...PORTFOLIO_KEYS.map(key=>closing(r,r[key])),closing(r,r.total)]),
    'Roth accounts include Roth IRAs and the Roth portion of workplace plans. Year-end portfolio value subtracts remaining credit card debt. Property and other loans are separate.');
  if (sections.includes('taxes')) add('taxes',['Year','Income tax','Payroll tax','Roth conversions','Required withdrawals','Taxable Social Security','MAGI'],
    costs.map(r=>[label(r),...[r.tax,r.payroll,r.conversion,r.rmd,r.taxableBenefits,r.magi].map(round)]),
    'Income taxes include penalties. RMDs are required withdrawals from your own retirement accounts. MAGI is modified adjusted gross income.');
  if (sections.includes('health')) add('health',['Year','Net medical costs','Long-term care','Medicare surcharge','Marketplace premium assistance','Qualified HSA withdrawals'],
    costs.map(r=>[label(r),...[r.medical,r.care,r.surcharge,r.subsidy,r.qualified].map(round)]),
    'Medical costs already include assistance and surcharges. Paying from a health savings account (HSA) changes how you pay the bill, while the cost stays the same.');
  if (sections.includes('property')) {
    const inherited=rows.some(r=>r.schedule?.bequests?.property);
    const withDetails=rows.filter(r=>r.schedule?.additional || inherited);
    if (sale && !withDetails.length) {
      add('property',['Year',saleColumn],[[String(sale.year),round(sale.amount)]],
        'Your plan stops the main home’s mortgage payments and ownership costs at the start of the sale year.');
    } else add('property',['Year','Property value','Mortgages','Other loans','Net equity','Costs','Inflows',...saleFields,...(inherited?['Inherited property equity']:[])],
      withDetails.map(r=>{
        const d=r.schedule.additional??{};
        return [label(r),...[d.propertyValue,d.mortgageBalance,d.debtBalance,d.net].map(n=>closing(r,n)),flow(r,d.expenses),flow(r,d.inflows),...deposit(r),
          ...(inherited?[closing(r,r.schedule.bequests?.property)]:[])];
      }),'Property values, equity, costs and loans cover additional properties and installment debts. Inflows include rent and sales of those properties only.');
  }
  if (sections.includes('estate')) {
    const estate=estateReport(inputs,results,real);
    const e=estate?.rows.find(r=>r.year===to);
    add('estate',['Estimate at end of '+to,'Amount'],!estate?.configured || !e ? [] : [
      ['Financial assets',round(e.portfolio)],['Deferred tax estimate',round(e.deferredTax)],['Home equity',round(e.homeEquity)],
      ['Other property equity',round(e.otherEquity)],['Other debt',round(e.otherDebt)],['Settlement costs',round(e.costs)],
      ['Giving',round(e.charity)],['Available for beneficiaries',round(e.available)],['Target',round(e.target)],['After a downside shock',round(e.downside)]],
      estate?.configured?'This estimate uses the current plan’s assumptions and omits beneficiary names.':'Enter assumptions or select Use default assumptions in Estate & beneficiaries to include this estimate.');
  }
  const deposits=inheritancesFor(inputs,results,real).filter(d=>d.year>=from && d.year<=to);
  if (deposits.length) {
    for (const block of blocks) {
      if (['outlook','spending','assets'].includes(block.key)) {
        block.inheritance=deposits[0];
        block.deposits=deposits;
      }
    }
  }
  if (sale) {
    for (const block of blocks) {
      if (['outlook','spending','assets','property','estate'].includes(block.key)) block.sale=sale;
    }
  }
  const notes=[...(results.summary.modelNotices || [])];
  if (missingBudget) {
    notes.unshift(all.some(r=>r.phase!=='accumulation' && r.spending>0)
      ? 'Everyday retirement costs are missing. Add your expected spending to see how long your portfolio could last.'
      : 'Your plan has no retirement expenses yet. Add your expected spending to see how long your portfolio could last.');
  }
  return {title:title?.trim() || 'Retirement report',from,to,real,blocks,notes,
    yearRows:rows.map(({year,age,spouseAge})=>({year,age,spouseAge}))};
}

function csvCell(value) {
  if (typeof value==='number') return String(value);
  const text=String(value??'');
  // Neutralize spreadsheet formulas in user-supplied titles and task labels.
  const clean=/^\s*[=+@-]/.test(text)?"'"+text:text;
  return '"'+clean.replaceAll('"','""')+'"';
}
export function reportCsv(report) {
  const {yearRows}=report;
  const lines=[[report.title],[yearSpan(report.from,report.to,yearRows),report.real?'Today’s dollars':'Future dollars']];
  // Append the age column so existing year and dollar columns keep their positions.
  const dated=text=>typeof text==='string'?text.replace(/\b\d{4}$/,year=>yearLabel(year,yearRows)):text;
  for (const block of report.blocks) {
    const annual=block.columns[0]==='Year' && yearRows?.length;
    const headings=annual?[...block.columns,yearRows[0].spouseAge==null?'Age':'Ages (primary / spouse)']:block.columns.map(dated);
    const data=annual?block.data.map(row=>[...row,ageLabel(row[0],yearRows)]):
      block.key==='outlook'?block.data.map(row=>row.map(dated)):block.data;
    lines.push([], [block.heading],headings,...data,
      ...(block.deposits??[]).map(d=>['Inheritance · '+d.date,d.detail]),
      ...(block.sale && !block.columns.includes(saleColumn)?[['Home sale · '+block.sale.date,saleDetail(block.sale)]]:[]),
      ...(block.note?[[block.note]]:[]));
  }
  if (report.notes.length) lines.push([],['Financial notes'],...report.notes.map(note=>[note]));
  return lines.map(row=>row.map(csvCell).join(',')).join('\r\n');
}
