import { useLayoutEffect, useRef, useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from './ChartTooltip.jsx';
import { SaleNotice, SaleAmount } from './HomeSale.jsx';
import { selectedYearLine, saleMarkers, inheritanceMarkers } from './saleMarker.jsx';
import { InheritanceNotice, InheritanceAmount } from './InheritanceNotice.jsx';
import './Dialog.css';
import './OptionChart.css';
import { yearLabel, yearTick } from './yearLabels.js';
import { fieldMoneyRole } from './moneyRoles.js';

const compact=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1});
const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const format=value=>Number.isFinite(value)?currency.format(value):'—';
const colors=['var(--chart-comparison)','var(--chart-savings)','var(--chart-milestone)','var(--negative)'];
const strokes=[undefined,'7 4','2 4','9 3 2 3'];

// Use the exact rows shown in each comparison table. Missing years stay blank.
export function OptionChart({title,real,rows,series,moneyField,initialYear,details,onYear,markers=[],points=[],selectedYear,onSelectYear,source=rows,labelYear,tickYear,sales=[],deposits=[]}) {
  const visible=deposits.filter(d=>rows.some(row=>row.year===d.year));
  const gifts=inheritanceMarkers(visible);
  const [localYear,setLocalYear]=useState(null);
  const year=selectedYear ?? localYear;
  const setYear=value=>{
    setLocalYear(value);
    onSelectYear?.(value ?? initialYear ?? rows.at(-1).year);
  };
  const [expanded,expand]=useState(false);
  const dialog=useRef(null);
  useLayoutEffect(()=>{
    if (expanded) dialog.current.showModal();
  },[expanded]);
  const selected=rows.find(r=>r.year===year) ?? rows.find(r=>r.year===initialYear) ?? rows.at(-1);
  const label=labelYear ?? (value=>yearLabel(value,source));
  const tick=tickYear ?? (value=>yearTick(value,source));
  const i=rows.indexOf(selected);
  const choose=event=>{
    if (event?.activeLabel!=null) setYear(Number(event.activeLabel));
  };
  const content=inDialog=><>
    <div className="option-chart-head">
      <div><strong>{title}</strong> in {real?'today’s dollars':'future dollars'}</div>
      <button type="button" className="secondary-action print:hidden" onClick={()=>{
        if (inDialog) dialog.current.close();
        else expand(true);
      }}>{inDialog?'Close chart':'Expand chart'}</button>
    </div>
    {sales.map(s=><SaleNotice key={s.plan || s.year} sale={s} onSelect={setYear}/>)}
    <InheritanceNotice deposit={visible} onSelect={setYear}/>
    <div className="option-chart-grid">
      <div className="option-chart-plot" role="group" aria-label={title+'. Select a year beside the chart to read exact amounts.'}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart data={rows} margin={{left:0,right:16,bottom:0,top:12+gifts.space}} accessibilityLayer aria-label={title} onClick={choose}>
            <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 4"/>
            <XAxis dataKey="year" minTickGap={28} tickFormatter={tick} tickMargin={10} height={40}
              tickLine={false} axisLine={false} tick={{fontSize:13,fill:'var(--ink-tertiary)'}}/>
            <YAxis width={74} tickFormatter={value=>compact.format(value)} tickLine={false} axisLine={false} tick={{fontSize:13,fill:'var(--ink-tertiary)'}}/>
            <Tooltip content={<ChartTooltip lines sales={sales} deposits={visible}/>} formatter={format} labelFormatter={year=>label(year)+', '+(real?'today’s dollars':'future dollars')} isAnimationActive={false}/>
            {selectedYearLine(selected.year)}
            {saleMarkers(sales)}
            {gifts.lines}
            {series.map(([key,label],index)=><Line key={key} dataKey={key} name={label} type="linear"
              stroke={colors[index]} strokeDasharray={strokes[index]} strokeWidth={index?3:2.5}
              isAnimationActive={false} dot={rows.filter(r=>r[key]!=null).length===1}/>)}
            {points.map(([x,y])=><ReferenceDot key={x} x={x} y={y} r={5} isFront
              stroke="var(--surface)" strokeWidth={1.5} fill="var(--chart-milestone)"/>)}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="option-inspect">
        <div className="year-stepper option-years print:hidden">
          <button type="button" aria-label="Previous year" disabled={!i} onClick={()=>setYear(rows[i-1].year)}>‹</button>
          <select aria-label={title+' year'} value={selected.year} onChange={e=>setYear(Number(e.target.value))}>
            {rows.map(r=><option key={r.year} value={r.year}>{label(r.year)}</option>)}
          </select>
          <button type="button" aria-label="Next year" disabled={i===rows.length-1} onClick={()=>setYear(rows[i+1].year)}>›</button>
        </div>
        <div aria-live="polite">
          <div className={labelYear?'option-inspect-year':'option-inspect-year option-year-simple'}>{label(selected.year)}</div>
          {series.map(([key,label],index)=><div key={key} className="option-value">
            <div><svg width="24" height="9" aria-hidden="true"><path d="M0 5H24" stroke={colors[index]} strokeDasharray={strokes[index]} strokeWidth={3}/></svg>{label}</div>
            <b data-money={fieldMoneyRole(moneyField,selected[key])}>{format(selected[key])}</b>
          </div>)}
          {sales.filter(s=>s.year===selected.year).map(s=><SaleAmount key={s.plan || s.year} sale={s}/>)}
          {visible.filter(d=>d.year===selected.year).map(d=><InheritanceAmount key={d.plan || d.year} deposit={d}/>)}
          {details?.(selected)}
        </div>
        {onYear && selected.open!=null && <button className="text-action print:hidden" type="button" onClick={()=>{
          if (expanded) dialog.current.close();
          onYear(selected.year);
        }}>See {label(selected.year)} in my current plan</button>}
      </div>
    </div>
    <div className="option-jumps print:hidden">
      <small>Select a year on the chart or use the arrows.</small>
      {markers.map(([yr,name])=><button className="text-action" type="button" key={name} onClick={()=>setYear(yr)}>{name}, {label(yr)}</button>)}
      {year!=null && <button className="text-action" type="button" onClick={()=>setYear(null)}>Reset year</button>}
    </div>
  </>;
  return <div className="option-chart">
    {content(false)}
    <dialog className="app-dialog" ref={dialog} aria-label={title} onClose={()=>expand(false)}>{expanded && content(true)}</dialog>
  </div>;
}
