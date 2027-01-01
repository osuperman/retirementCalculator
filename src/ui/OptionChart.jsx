import { useState } from 'react';
import { Area, Line } from 'recharts';
import { MoneyYearPanel } from './MoneyYearPanel.jsx';
import { ChartTooltip } from './ChartTooltip.jsx';
import { SaleNotice, SaleAmount } from './HomeSale.jsx';
import { saleMarkers, inheritanceMarkers } from './saleMarker.jsx';
import { InheritanceNotice, InheritanceAmount } from './InheritanceNotice.jsx';
import { YearAgeAxisTick } from './ProjectionExplorer.jsx';
import { yearLabel } from './yearLabels.js';
import { fieldMoneyRole } from './moneyRoles.js';

const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const format=value=>Number.isFinite(value)?currency.format(value):'—';
// Your plan is the solid green line, as on Summary. Whatever it is compared with
// has its own color and its own dashes, so color is never the only difference.
const looks=[
  {stroke:'var(--chart-savings)'},
  {stroke:'var(--chart-comparison)',strokeDasharray:'6 4'},
  {stroke:'var(--chart-tax)',strokeDasharray:'2 4'},
  {stroke:'var(--account-taxable)',strokeDasharray:'10 3 2 3'},
];

/* Up to four plans or balances on one chart. Uses the exact rows shown in each
   comparison table, so a missing year stays blank. A road needs the full
   projection behind the rows in `source`. */
export function OptionChart({title,picker=title+' year',real,rows:years,series,moneyField,initialYear,details,onYear,link,road,selectedYear,onSelectYear,source,labelYear,tickAge,sales=[],deposits=[]}) {
  const [localYear,setLocalYear]=useState(null);
  const raw=source?.yearlyData;
  const ages=new Map(raw?.map(row=>[row.year,{age:row.age,spouseAge:row.spouseAge}]));
  const rows=years.map(row=>({...ages.get(row.year),...row}));
  const setYear=value=>{
    setLocalYear(value);
    onSelectYear?.(value);
  };
  const year=selectedYear ?? localYear;
  const selected=rows.find(r=>r.year===year) ?? rows.find(r=>r.year===initialYear) ?? rows.at(-1);
  const label=labelYear ?? (value=>yearLabel(value,rows));
  const visible=deposits.filter(d=>rows.some(row=>row.year===d.year));
  // The road names each event on its own plate. Without one, the plot marks them.
  const gifts=inheritanceMarkers(road?[]:visible);
  const keys=series.map(([key])=>key);
  const filled=series.length<3 && rows.every(row=>!(row[keys[0]]<0));
  const [first]=keys;
  return <MoneyYearPanel title={title} picker={picker} real={real} rows={rows} raw={road?raw:rows} year={selected.year} pick={setYear}
    formatYear={labelYear} tick={tickAge && <YearAgeAxisTick ages={tickAge}/>} top={Math.max(22,12+gifts.space)} lines={keys}
    note={road && <>The bar of ages shows “{series[1][1]}”.</>}
    road={road && {summary:source.summary,missingBudget:road.missingBudget,events:[...road.events,
      ...visible.map(d=>({year:d.year,type:'inheritance',label:'Inheritance'})),
      ...sales.map(s=>({year:s.year,type:'sale',label:'Home sale'}))]}}
    tooltip={<ChartTooltip lines sales={sales} deposits={visible} formatter={format}
      labelFormatter={value=>label(value)+', '+(real?'today’s dollars':'future dollars')}/>}
    onYear={selected[first]!=null && onYear} link={link ? link(selected.year) : 'See '+label(selected.year)+' in my current plan'}
    amounts={<>
      <dl>{series.map(([key,name],index)=><div key={key} className="option-value">
        <dt><svg width="24" height="9" aria-hidden="true"><path d="M0 5H24" {...looks[index]} strokeWidth={3}/></svg>{name}</dt>
        <dd data-money={fieldMoneyRole(moneyField,selected[key])}>{format(selected[key])}</dd>
      </div>)}</dl>
      {sales.filter(s=>s.year===selected.year).map(s=><SaleAmount key={s.plan || s.year} sale={s}/>)}
      {visible.filter(d=>d.year===selected.year).map(d=><InheritanceAmount key={d.plan || d.year} deposit={d}/>)}
      {details?.(selected)}
    </>}
    marks={(sales.length>0 || visible.length>0) && <div className="pv-marks">
      {sales.map(s=><SaleNotice key={s.plan || s.year} sale={s} onSelect={setYear}/>)}
      <InheritanceNotice deposit={visible} onSelect={setYear}/>
    </div>}>
    {filled && <Area dataKey={first} type="linear" stroke="none" fill="var(--chart-fill)" fillOpacity={1} tooltipType="none" activeDot={false} isAnimationActive={false}/>}
    {!road && saleMarkers(sales)}
    {gifts.lines}
    {/* The first line is drawn last, so it stays whole where two lines meet. */}
    {series.map(([key,name],index)=><Line key={key} dataKey={key} name={name} type="linear" {...looks[index]}
      strokeWidth={2.5} isAnimationActive={false} dot={rows.filter(r=>r[key]!=null).length===1}/>).reverse()}
  </MoneyYearPanel>;
}
