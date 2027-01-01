import { useLayoutEffect, useRef } from 'react';
import { Area, Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';
import { AccountChart } from './AccountChart.jsx';
import { PaleBar } from './PaleBar.jsx';
import { plainDetail, yearLabel, yearTick } from './yearLabels.js';
import { reportHeading, reportInsight, reportSeries } from './reportView.js';
import { ChartTooltip, SeriesMark } from './ChartTooltip.jsx';
import { saleMarker, inheritanceMarkers } from './saleMarker.jsx';
import { saleColumn, saleColor, saleDash } from './homeSale.js';
import { moneyRole } from './moneyRoles.js';
import './MoneyYearPanel.css';

const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const compact=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1});
const format=value=>typeof value==='number'?currency.format(value):value;

// Use the report's original field names before display formatting or column
// reordering. Balances, tax bases and credits have no cash flow direction here.
const reportRoles = {
  Income:'in', Inflows:'in', [saleColumn]:'in',
  'Account withdrawals':'transfer', 'Roth conversions':'transfer', 'Required withdrawals':'transfer', 'Qualified HSA withdrawals':'transfer',
  Spending:'out', Taxes:'out', 'Rent included in spending':'out', 'Income tax':'out', 'Payroll tax':'out',
  'Net medical costs':'out', 'Long-term care':'out', 'Medicare surcharge':'out', Costs:'out',
  'Total income and payroll taxes':'out', 'Net medical and care costs':'out',
  'Annual retirement budget at today’s prices':'out',
  'Deferred tax estimate':'out', 'Settlement costs':'out', Giving:'out',
  'Amount still needed':'gap', 'Extra money needed over this period':'gap',
};
const reportRole=(field,value)=>moneyRole(value,reportRoles[field]);

export function ReportTable({block,onYear,year,yearRows}) {
  const text=['actions','timeline','assumptions'].includes(block.key);
  const dates=block.columns[0]==='Year';
  // Bring the one-time deposit beside its year without moving existing CSV fields.
  const fields=block.columns.map((_,index)=>index).slice(1);
  if (block.columns.at(-1)===saleColumn) fields.unshift(fields.pop());
  const display=value=>block.key==='outlook' && typeof value==='string'?reportHeading(value,yearRows):typeof value==='string'?plainDetail(value):format(value);
  const scroll=useRef(null);
  useLayoutEffect(()=>{
    const box=scroll.current;
    const chosen=box.querySelector('.rr-current');
    if (chosen) box.scrollTop=chosen.offsetTop-(box.clientHeight-chosen.offsetHeight)/2;
  },[year]);
  return <div className="rr-scroll" ref={scroll} role="region" aria-label={block.heading} tabIndex={0}>
    <table className={text?'rr-text':''}>
      <thead><tr>{[0,...fields].map(j=><th scope="col" key={j}>{reportHeading(block.columns[j],yearRows)}</th>)}</tr></thead>
      <tbody>{block.data.map((row,i)=><tr key={i} className={dates && year===Number(row[0])?'rr-current':''} data-sale={dates && block.sale?.year===Number(row[0]) || undefined}>
        <th scope="row">{dates && onYear?<button className="text-action" onClick={()=>onYear(Number(row[0]))}>{yearLabel(row[0],yearRows)}</button>:
          dates?yearLabel(row[0],yearRows):display(row[0])}
          {dates && block.sale?.year===Number(row[0]) && !block.columns.includes(saleColumn) &&
            <span className="sale-amount">Home sale: <span data-money={moneyRole(block.sale.amount,'in')}>{format(block.sale.amount)}</span> added to cash</span>}
        </th>
        {fields.map(j=><td key={j} data-money={reportRole(dates?block.columns[j]:row[0],row[j])}>{display(row[j]) ?? '—'}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

// One set of marks for the screen and the printed copy.
const marks=series=>series.map(({type,field,color,dashed})=>{
  const props={dataKey:field,isAnimationActive:false};
  if (type==='area') return <Area key={field} {...props} stackId="balances" fill={color}
    fillOpacity={series.length>1?1:.14} stroke={series.length>1?'var(--ink-secondary)':color}
    strokeWidth={series.length>1?.7:2.5} activeDot={false}/>;
  if (type==='line') return <Line key={field} {...props} dot={false} activeDot={false} stroke={color}
    strokeWidth={2.5} strokeDasharray={dashed?'6 4':undefined}/>;
  return <Bar key={field} {...props} maxBarSize={50} fill={color} shape={<PaleBar/>} stackId="amounts"/>;
});

function PrintPlot({model,yearRows}) {
  const {data,series,sale,deposits}=model;
  const gifts=inheritanceMarkers(deposits,String);
  return <>
    <div className="rr-key">{series.map(s=><span key={s.field}><SeriesMark color={s.color} line={s.type==='line'} pale={s.type==='bar'} dash={s.dashed?'6 4':undefined}/>{s.field}</span>)}</div>
    <ComposedChart data={data} stackOffset="sign" width={642} height={192} margin={{top:8+gifts.space,left:0,right:12,bottom:0}}>
      <CartesianGrid vertical={false} syncWithTicks stroke="var(--line)"/>
      <XAxis dataKey="Year" tickLine={false} axisLine={false} interval="preserveEnd" tickFormatter={y=>yearTick(y,yearRows)} minTickGap={20} height={35}
        tick={{fontSize:12,fill:'var(--ink-tertiary)'}}/>
      <YAxis width={70} tickLine={false} axisLine={false} tick={{fontSize:12,fill:'var(--ink-tertiary)'}} tickFormatter={v=>compact.format(v)}/>
      {marks(series)}
      {saleMarker(sale,String(sale?.year))}
      {gifts.lines}
    </ComposedChart>
  </>;
}

function Breakdown({rows}) {
  const max=Math.max(...rows.map(([,v])=>Math.abs(v)),1);
  return <dl className="rr-bars">{rows.map(([label,value,subtract])=>
    <div key={label}><dt>{label}</dt><dd data-money={reportRole(label,value)}>{format(subtract && value ? -value : value)}
      <span aria-hidden="true" className="rr-track"><i className={subtract || value<0?'rr-cost':''}
        style={{width:(Math.abs(value)/max*100)+'%'}}/></span></dd>
    </div>)}</dl>;
}

function EstateSteps({block,to}) {
  const data=block.data;
  return <section className="rr-estate">
    <div><h4>How the amounts add up</h4>
      <Breakdown rows={[data[0],data[2],data[3], ...[1,4,5,6].map(i=>[...data[i],true])]}/>
    </div>
    <div className="rr-inspect">
      <h4>At the end of {to}</h4>
      {data.slice(7).map(([label,value])=><p key={label}>{label}<strong>{format(value)}</strong></p>)}
      <p>Property equity already accounts for mortgages. The amount available to your family can’t fall below $0 in this estimate.</p>
    </div>
  </section>;
}

function Metrics({block,onYear,yearRows}) {
  return <dl className="rr-metrics">
    {[block.data.at(-1),...block.data.slice(0,-1)].map(([label,value])=>
      <div key={label}><dt>{reportHeading(label,yearRows)}</dt><dd data-money={reportRole(label,value)}>{typeof value==='string' && /^\d{4}$/.test(value)?
        <button className="text-action" aria-label={'See how to cover expenses in '+yearLabel(value,yearRows)} onClick={()=>onYear(Number(value))}>{yearLabel(value,yearRows)}</button>:format(value)}</dd></div>)}
  </dl>;
}

function YearAmounts({model,selected,yearRows,onYear,section,milestones}) {
  const {columns,data}=model;
  const year=Number(selected.Year);
  const sectionLink=section==='taxes'?'taxes':section==='assets'?'accounts':undefined;
  return <>
    {data.length===1 && <h4>{yearLabel(year,yearRows)}</h4>}
    <div aria-live="polite" aria-atomic="true">
      {data.length>1 && <span className="sr-only">{yearLabel(year,yearRows)}</span>}
      {milestones.length>0 && <p className="rr-event">{milestones.join(', ')}</p>}
      <dl>{columns.slice(1).map(field=>{
        if(field===saleColumn && selected[field]==null) return null;
        const entry=model.series.find(s=>s.field===field);
        const role=reportRole(field,selected[field]);
        return <div key={field} className="option-value">
          <dt>{field===saleColumn && data.length>1 && <SeriesMark line color={saleColor} dash={saleDash}/>}{entry && data.length>1 && <SeriesMark color={entry.color} line={entry.type==='line'} pale={entry.type==='bar'} dash={entry.dashed?'6 4':undefined}/>}{field}</dt>
          <dd data-money={role} className={role==='gap'?'rr-gap':undefined}>{format(selected[field])}</dd>
        </div>;
      })}</dl>
    </div>
    <button className="text-action" onClick={()=>onYear(year,sectionLink)}>See {yearLabel(year,yearRows)}</button>
  </>;
}

// Printed graphs use a fixed SVG size so a hidden print portal never measures zero.
// The full document always has the original tables, regardless of the active tab.
export function PrintGraphic({block,report}) {
  const {yearRows,to}=report;
  const model=reportSeries(block);
  if (!block.data.length) return null;
  if (block.key==='estate') return <EstateSteps block={block} to={yearLabel(to,yearRows)}/>;
  if (!model || model.data.length<2) return null;
  return <div className="rr-print-plot"><PrintPlot model={model} yearRows={yearRows}/></div>;
}

// The same layout as every other chart by year: picker and amounts at the left.
function ReportChart({model,year,pick,yearRows,real,children}) {
  const {data,series,sale,deposits}=model;
  const gifts=inheritanceMarkers(deposits);
  const ages=new Map(yearRows.map(row=>[row.year,row]));
  const rows=data.map(row=>({...ages.get(Number(row.Year)),...row,year:Number(row.Year)}));
  const fields=wanted=>series.filter(({type})=>(type==='line')===wanted).map(({field})=>field);
  return <div className="option-chart">
    <AccountChart picker="Year to explore" rows={rows} raw={rows} year={year} onSelect={pick} label="Chart year"
      top={Math.max(22,12+gifts.space)} lines={fields(true)} stack={fields(false)} stackOffset="sign"
      tooltip={<ChartTooltip series={series} sales={[sale]} deposits={deposits} formatter={format}
        labelFormatter={value=>yearLabel(value,yearRows)+', '+(real?'today’s dollars':'future dollars')}/>}
      list={<div className="pv-worth option-amounts">{children}</div>}>
      {marks(series)}
      {saleMarker(sale)}
      {gifts.lines}
    </AccountChart>
  </div>;
}

export function SectionVisual({block,report,year,pick,onYear,onGo}) {
  const {yearRows}=report;
  const {key,data}=block;
  if (key==='assumptions') return <>
    <dl className="rr-settings">{data.map(([label,value])=><div key={label}>
      <dt>{label}</dt><dd data-money={reportRole(label,value)}>{format(value)}</dd></div>)}</dl>
    <button className="text-action" onClick={()=>onGo({tab:'settings',page:'basics'})}>Open Basics</button>
  </>;
  if (key==='timeline') return <ol className="rr-events">{data.map(([date,label],i)=>
    <li key={i}><button onClick={()=>onYear(Number(date))}><strong>{yearLabel(date,yearRows)}</strong> {plainDetail(label)}</button></li>)}</ol>;
  if (key==='actions') {
    const done=data.filter(([status])=>status==='Done').length;
    return <>
      <div className="rr-line rr-progress">
        <label>{done} of {data.length} complete in {yearLabel(report.from,yearRows)} <progress value={done} max={data.length}/></label>
        <button className="text-action" onClick={()=>onGo({tab:'annual',actionYear:report.from})}>Update my checklist for {yearLabel(report.from,yearRows)}</button>
      </div>
      <ul className="rr-tasks">{data.map(([status,title,detail],i)=><li key={i}>
        <span>{status==='Done'?'✓ Done':'Open'}</span><div><b>{title}</b><p>{detail}</p></div>
      </li>)}</ul>
    </>;
  }
  if (key==='estate') return <EstateSteps block={block} to={yearLabel(report.to,yearRows)}/>;
  const model=reportSeries(block);
  const rows=model.data;
  const selected=rows.find(row=>Number(row.Year)===year) || rows[0];
  const current=Number(selected.Year);
  const events=report.blocks.find(b=>b.key==='timeline')?.data || [];
  const milestones=events.filter(([date,label])=>Number(date)===current && !(block.sale && label.startsWith('Home sale: '))).map(([,label])=>plainDetail(label));
  if (block.sale?.year===current && !block.columns.includes(saleColumn)) milestones.push('Home sale: '+format(block.sale.amount)+' added to cash');
  const insight=reportInsight(key,rows,format,yearRows);
  const amounts=<YearAmounts {...{model,selected,yearRows,onYear,milestones}} section={key}/>;
  return <>
    {insight && <p className="rr-insight">{insight}</p>}
    {rows.length>1 ? <ReportChart {...{model,year:current,pick,yearRows}} real={report.real}>{amounts}</ReportChart>
    : <div className="rr-split">
      {key==='outlook'?<p>Choose a longer period to see how your portfolio changes over time.</p>:
        <div><h4>Breakdown for {yearLabel(current,yearRows)}</h4><Breakdown rows={model.series.map(s=>[s.field,selected[s.field]])}/></div>}
      <div className="rr-inspect">{amounts}</div>
    </div>}
    {key==='outlook' && <Metrics block={block} yearRows={yearRows} onYear={onYear}/>}
  </>;
}
