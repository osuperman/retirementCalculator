import { useLayoutEffect, useRef, useState } from 'react';
import { Area, ComposedChart, CartesianGrid, Line, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from './ChartTooltip.jsx';
import { SaleNotice } from './HomeSale.jsx';
import { InheritanceNotice, InheritanceAmount } from './InheritanceNotice.jsx';
import { saleMarker, inheritanceMarkers } from './saleMarker.jsx';
import { saleColumn } from './homeSale.js';
import { fmtMoney, fmtMoneyFull } from '../finance/engine.js';
import { periodView, portfolioItems, yearFigures } from './projectionView.js';
import { accountColor } from './accountPalette.js';
import { yearLabel,yearTick } from './yearLabels.js';
import { YearPlot } from './YearPlot.jsx';
import './ProjectionExplorer.css';

const money=value=>Number.isFinite(value)?fmtMoneyFull(value):'—';

function PortfolioBreakdown({row,basis}) {
  return <details className="pv-breakdown">
    <summary>What’s included in my portfolio?</summary>
    <p>Balances by account type at the end of {yearLabel(row.year,row)} in {basis}.{row.spouseAge!=null?' Both partners’ accounts are included.':''}</p>
    <dl>
      {portfolioItems(row).map(([key,label,value])=><div key={key}>
        <dt><i aria-hidden="true" style={{background:accountColor(key) || 'var(--ink-tertiary)'}}/>{label}</dt>
        <dd>{key==='debtBalance' && value>0?'−':''}{money(value)}</dd>
      </div>)}
      <div className="pv-total"><dt>Year-end portfolio value</dt><dd>{money(row.total)}</dd></div>
    </dl>
    <p>We show pre-tax 401(k) and 403(b) balances separately from traditional IRAs. Roth accounts include Roth IRAs and the Roth portion of workplace plans.{row.seppBalance>0?' Traditional IRAs include the account set aside for scheduled early withdrawals.':''}</p>
    <p>Cash includes checking and savings accounts.</p>
    <p>Home equity and other property, mortgages and installment loans are tracked separately. Future taxes on withdrawals haven’t been deducted. Rounding can cause small differences.</p>
  </details>;
}

export function YearControls({rows,index,onSelect,label='Selected year',formatYear}) {
  return <div className="pv-years">
    <button aria-label={'Previous year for '+label} disabled={index<=0} onClick={()=>onSelect(rows[index-1].year)}>‹</button>
    <select aria-label={label} value={rows[index]?.year} onChange={event=>onSelect(+event.target.value)}>
      {rows.map(r=><option key={r.year} value={r.year}>{formatYear?formatYear(r.year):yearLabel(r.year,r)}</option>)}
    </select>
    <button aria-label={'Next year for '+label} disabled={index>=rows.length-1} onClick={()=>onSelect(rows[index+1].year)}>›</button>
  </div>;
}

export function ProjectionExplorer({rows,raw,selectedYear,onSelect,onYear,onGo,range,onRange,real,inflation,firstGap,retirementAge,compare,view,onView}) {
  const {table=false,expanded=false}=view;
  const setTable=table=>onView({...view,table});
  const expand=expanded=>onView({...view,expanded});
  // A year chosen in another chart may be outside the last custom window.
  const visibleRange=range && selectedYear!=null
    ? {from:Math.min(range.from,selectedYear),to:Math.max(range.to,selectedYear)} : range;
  const {rows:data,from,to,selected,index}=periodView(rows,visibleRange,selectedYear);
  const tableBox=useRef(null);
  const [graphWidth,setGraphWidth]=useState(0);
  useLayoutEffect(()=>{
    const box=tableBox.current;
    const target=box?.querySelector('.pv-chosen');
    if (target) box.scrollTop=target.offsetTop-(box.clientHeight-target.offsetHeight)/2;
  },[table,selected?.year,from,to]);
  if (!selected) return null;
  const year=selected.year;
  const sale=data.find(r=>r.homeSale)?.homeSale;
  const deposits=data.map(r=>r.inheritanceDeposit).filter(Boolean);
  const yearWidth=Math.max(0,graphWidth-84)/Math.max(1,data.length-1);
  const gifts=inheritanceMarkers(deposits,undefined,yearWidth);
  const markerTop=(sale?28:6)+(gifts.space || 12);
  const item=raw.find(r=>r.year===year);
  const values=yearFigures(item,raw[0].year,inflation,real);
  const benefit=rows.find(r=>r.ss>0);
  const markers=[
    [rows.find(r=>r.age===retirementAge && r.phase!=='accumulation')?.year,'Retirement'],
    [benefit?.year>rows[0].year?benefit.year:null,'First Social Security payment'],
    [firstGap,'First shortfall'],
  ].filter(([y])=>y>=from && y<=to);
  function changeWindow(a,b) {
    onRange({from:a,to:b});
    if(year<a || year>b) onSelect(Math.min(b,Math.max(a,year)));
  }
  const options=rows.map(r=><option key={r.year} value={r.year}>{yearLabel(r.year,r)}</option>);
  const basis=real?'today’s dollars':'future dollars';
  return <section className="projection-view print:hidden" aria-label="Explore your portfolio">
    <div className="pv-toolbar">
      <h3>How could my portfolio change over time?</h3>
      <div className="pv-selector" role="group" aria-label="Portfolio view">
        <button aria-pressed={!table} onClick={()=>setTable(false)}>Chart</button>
        <button aria-pressed={table} onClick={()=>setTable(true)}>Table</button>
        <button aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?'Standard size':'Expand'}</button>
      </div>
    </div>
    <p className="pv-intro">See how much you could have in cash and investments across all your accounts, after subtracting any remaining credit card debt.</p>
    <div className="pv-toolbar">
      <div className="pv-period">
        <label>From <select aria-label="Portfolio from year" value={from} onChange={e=>changeWindow(+e.target.value,Math.max(to,+e.target.value))}>{options}</select></label>
        <label>Through <select aria-label="Portfolio through year" value={to} onChange={e=>changeWindow(Math.min(from,+e.target.value),+e.target.value)}>{options}</select></label>
        <button onClick={()=>{onRange(null);onSelect(rows.find(r=>r.phase!=='accumulation')?.year ?? rows[0].year);}}>Reset to full plan</button>
      </div>
      <button onClick={()=>onGo({tab:'reports',reportRange:{from,to,year,section:'spending'}})}>Open these years in Reports →</button>
    </div>
    <div className={'pv-content'+(expanded?' pv-large':'')}>
      <div>
        <p className="pv-key"><span>Year-end portfolio value in {basis}</span>{compare && <span>Starting point</span>}</p>
        {table?<div ref={tableBox} className="pv-table" role="region" tabIndex={0} aria-label="Projected portfolio values">
          <table><thead><tr><th>Year</th><th>Age{selected.spouseAge!=null?'s':''}</th>{sale && <th>{saleColumn}</th>}<th>Year-end portfolio value</th>{compare && <th>Starting point</th>}</tr></thead>
            <tbody>{data.map(r=><tr key={r.year} className={r===selected?'pv-chosen':''}>
              <th><button aria-pressed={r===selected} onClick={()=>onSelect(r.year)}>{r.year}</button><InheritanceAmount deposit={r.inheritanceDeposit}/></th>
              <td>{r.age}{r.spouseAge!=null?' / '+r.spouseAge:''}</td>
              {sale && <td>{r.homeSale?<strong>{money(sale.amount)}</strong>:'—'}</td>}
              <td>{money(r.total)}</td>{compare && <td>{money(r.Baseline)}</td>}
            </tr>)}</tbody></table></div>
        : <YearPlot className="pv-graph" rows={data} year={year} onSelect={onSelect} label="Portfolio projection. Select a point or use the year picker for details.">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} onResize={setGraphWidth}>
            <ComposedChart data={data} margin={{top:markerTop,left:0,right:14,bottom:4}}
              onMouseDown={(_,event)=>event.preventDefault()}
              onClick={point=>{if(point?.activeLabel!=null && data.some(r=>r.year===+point.activeLabel)) onSelect(+point.activeLabel);}}>
              <CartesianGrid vertical={false} stroke="var(--line-soft)"/>
              <XAxis dataKey="year" tickFormatter={year=>yearTick(year,data)} axisLine={false} tickLine={false} minTickGap={22} interval="preserveStartEnd" tick={{fontSize:14,fill:'var(--ink-tertiary)'}}/>
              <YAxis width={70} tickFormatter={fmtMoney} domain={[min=>Math.min(0,min),'auto']} tick={{fill:'var(--ink-tertiary)',fontSize:14}} axisLine={false} tickLine={false}/>
              <Tooltip content={<ChartTooltip lines sales={[sale]} deposits={deposits}/>} isAnimationActive={false} formatter={money} labelFormatter={value=>(value===year?'Selected':'Preview')+' · '+yearLabel(value,data)+' · '+basis}/>
              <Area dataKey="total" name="Year-end portfolio value" fill="var(--chart-fill)" fillOpacity={1} type="linear" stroke="var(--chart-savings)" strokeWidth={3} isAnimationActive={false}/>
              {compare && <Line type="linear" dataKey="Baseline" name="Starting point" stroke="var(--chart-comparison)" strokeDasharray="6 4" dot={false} strokeWidth={2} isAnimationActive={false}/>}
              {markers.map(([y,name])=><ReferenceLine key={name} x={y} ifOverflow="visible" stroke={y===firstGap?'var(--negative)':'var(--chart-milestone)'} strokeDasharray="4 5"/>)}
              <ReferenceLine className="selected-year-line" x={year} stroke="var(--marker)" strokeWidth={2.5} isFront/>
              {gifts.lines}
              {saleMarker(sale,sale?.year,true)}
              <ReferenceDot x={year} y={selected.total} r={7} stroke="var(--paper)" strokeWidth={3} fill="var(--marker)" isFront/>
            </ComposedChart>
          </ResponsiveContainer>
        </YearPlot>}
        <div className="pv-marks">
          <SaleNotice sale={sale} onSelect={onSelect}/>
          <InheritanceNotice deposit={deposits} onSelect={onSelect}/>
          {markers.map(([y,name])=><button key={name} aria-pressed={y===year} onClick={()=>onSelect(y)}>{name} · {yearLabel(y,data)}</button>)}</div>
      </div>
      <div className="pv-panel">
        <YearControls rows={data} index={index} onSelect={onSelect} label="Portfolio detail year"/>
        <div aria-live="polite" aria-atomic="true">
          <span>Year-end portfolio value · {yearLabel(year,selected)}</span>
          <strong className="pv-value">{money(selected.total)}</strong>
        </div>
        {selected.homeSale && <p role="status">Your plan adds <b>{money(sale.amount)}</b> from the home sale to cash in January. Spending, transfers and returns can change the balance by year end.</p>}
        <PortfolioBreakdown row={selected} basis={basis}/>
        <div aria-live="polite" aria-atomic="true">
          <h4>Money in and out · {yearLabel(year,selected)}</h4>
          <dl>{values.map(([label,value],i)=><div key={label} className={i===4 && value>0?'pv-gap':''}><dt>{label}</dt><dd>{money(value)}</dd></div>)}</dl>
        </div>
        <p>Annual figures in {basis}. Income reflects payroll deductions. Taxes here exclude payroll tax.</p>
        <button onClick={()=>onYear(year)}>Review {yearLabel(year,selected)} →</button>
      </div>
    </div>
  </section>;
}
