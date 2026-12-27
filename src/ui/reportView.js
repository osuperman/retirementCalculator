import { yearInText, yearLabel } from './yearLabels.js';
import { accountColor } from './accountPalette.js';
import { fieldLabel } from '../finance/fieldLabels.js';
import { layouts, reportSections } from './retirementReport.js';
import { saleColor, saleColumn } from './homeSale.js';

export const sectionKeys=Object.keys(reportSections);
export const headings={
  outlook:'How do these years look?',
  assumptions:'What does my plan assume?',
  actions:'What should I check this year?',
  timeline:'When do things change?',
  spending:'How would I pay my expenses?',
  assets:'How is my portfolio divided among accounts?',
  taxes:'What could I pay in taxes?',
  health:'What could healthcare cost?',
  property:'What would I own and owe?',
  estate:'What could I leave my family?',
};

export function reportSelection(saved,initialRange) {
  const stored=sectionKeys.filter(key=>Array.isArray(saved) && saved.includes(key));
  const sections=stored.length ? stored : layouts.Overview;
  const section=sectionKeys.includes(initialRange?.section) ? initialRange.section : null;
  const included=section && !sections.includes(section) ? [...sections,section] : sections;
  return {sections:included,active:section || included[0],year:initialRange?.year,
    from:initialRange?.from,to:initialRange?.to,title:'Retirement report'};
}

// Direct section links keep edits in this session and never drop other
// selections. The Summary link intentionally carries a new date range.
export function openReportLink(current,link) {
  if (link.keepRange) {
    if (!sectionKeys.includes(link.section)) return current;
    const sections=current.sections.includes(link.section) ? current.sections : [...current.sections,link.section];
    return {...current,sections,active:link.section};
  }
  return {...reportSelection(current.sections,link),title:current.title};
}

export function reportPeriod(selection,years) {
  const from=years.includes(selection.from) ? selection.from : years[0];
  const to=years.includes(selection.to) && selection.to>=from ? selection.to : years.at(-1);
  const year=selection.year>=from && selection.year<=to ? selection.year : from;
  return {from,to,year};
}

export function selectPreset(name,from) {
  const sections=layouts[name];
  return {sections,active:sections[0],from:name==='Annual review'?from:undefined,
    to:name==='Annual review'?from:undefined,year:undefined};
}

export function toggleSection({sections,active},key) {
  if (!sections.includes(key)) return {sections:[...sections,key],active:key};
  const ordered=sectionKeys.filter(k=>sections.includes(k));
  const remaining=ordered.filter(k=>k!==key);
  const next=remaining[ordered.indexOf(key)] || remaining.at(-1);
  return {sections:remaining,active:key===active ? next : active};
}

export function presetName(sections) {
  const match=Object.entries(layouts).find(([,keys])=>keys.length===sections.length &&
    keys.every(key=>sections.includes(key)));
  return match?.[0] || '';
}

const green='var(--chart-savings)';
const comparison='var(--chart-comparison)';
const blue='var(--chart-range)';
const milestone='var(--chart-milestone)';
const line=(field,color,dashed=false)=>({field,type:'line',color,dashed});
const bar=(field,color)=>({field,type:'bar',color});
const charts={
  outlook:[{field:'Year-end portfolio value',type:'area',color:green}],
  spending:[bar('Income',green),bar('Withdrawals',blue),line('Spending',milestone,true)],
  assets:['cash','taxable','k401','tradIra','roth','hsa','inherited'].map((key,i)=>({
    field:['Cash','Brokerage',fieldLabel('balance401k'),'Traditional IRAs','Roth','HSA','Inherited'][i],
    type:'area',color:accountColor(key),
  })),
  taxes:[bar('Income tax',green),bar('Payroll tax',blue),line('Roth conversions',milestone,true)],
  health:[bar('Net medical',green),bar('Long-term care',blue)],
  property:[line('Property value',green),line('Mortgages',milestone,true),line('Other loans',comparison),line('Net equity',blue,true)],
};

// Bind graph values to the exact fields used for the table and CSV. Keep
// separate items (e.g. tax and conversions) independent on a shared axis.
export function reportSeries(block) {
  if (!charts[block.key]) return null;
  const columns=block.trend ? ['Year','Year-end portfolio value'] : block.columns;
  const data=(block.trend || block.data).map(row=>Object.fromEntries(columns.map((col,i)=>[col,row[i]])));
  const series=block.key==='property' && columns.length===2 ? [bar(saleColumn,saleColor)] : charts[block.key];
  return {data,columns,series,sale:block.sale,deposits:block.deposits ?? []};
}

// Expand report headings for display and printing only. Keep CSV headings,
// calendar-year columns and the user's own notes and titles unmodified.
export function reportHeading(text,yearRows) {
  return text.replace(/\b\d{4}$/,date=>yearLabel(Number(date),yearRows));
}

export function reportInsight(key,rows,format,yearRows) {
  const fields={
    spending:['Withdrawals','withdraw the most from your accounts'],
    health:['Net medical','spend the most on medical costs after insurance adjustments'],
    taxes:['Income tax','pay the most in income tax and penalties'],
    property:['Net equity','have the most equity after loans'],
    assets:['Year-end portfolio value','have the highest portfolio value at year end'],
  };
  if (!fields[key] || rows.length<2) return '';
  const [measure,text]=fields[key];
  const peak=rows.reduce((a,b)=>b[measure]>a[measure]?b:a);
  if (!(peak[measure]>0) || rows.filter(r=>r[measure]===peak[measure]).length!==1) return '';
  return 'You could '+text+' in '+yearInText(Number(peak.Year),yearRows)+'. The projected amount is '+format(peak[measure])+'.';
}
