import { useLayoutEffect, useRef, useState } from 'react';
import { Area, ComposedChart, CartesianGrid, Line, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from './ChartTooltip.jsx';
import { SaleNotice } from './HomeSale.jsx';
import { InheritanceNotice, InheritanceAmount } from './InheritanceNotice.jsx';
import { saleMarker, inheritanceMarkers } from './saleMarker.jsx';
import { saleColumn } from './homeSale.js';
import { fmtMoneyFull } from '../finance/engine.js';
import { chartDollars, chartYears, periodView, portfolioItems, yearFigures } from './projectionView.js';
import { accountColor } from './accountPalette.js';
import { ageLabel, yearLabel, yearWithAge } from './yearLabels.js';
import { YearPlot } from './YearPlot.jsx';
import './ProjectionExplorer.css';

const money=value=>Number.isFinite(value)?fmtMoneyFull(value):'—';

export function YearAgeAxisTick({ x, y, payload, rows }) {
  const year=payload.value;
  const ages=ageLabel(year,rows).replace(/^Ages? /,'').replace(' / ','/');
  return <text x={x} y={y+10} textAnchor="middle" fontSize={13} fill="var(--ink-muted)">
    <tspan x={x} fontWeight={700} fill="var(--ink)">{ages}</tspan>
    <tspan x={x} dy={17}>{year}</tspan>
  </text>;
}

// Align labels with the plot, reserving half a category at either end for bars.
// When dates coincide or type grows, show dated links in normal reading order.
export function MilestoneLabels({rows,markers,sale,deposits,bar=false,onSelect}) {
  const strip=useRef(null);
  const years=rows.map(r=>r.year);
  const labels=[
    ...markers,
    ...deposits.map(d=>[d.year,'Inheritance']),
    ...(sale?[[sale.year,'Home sale']]:[]),
  ].filter(([year])=>years.includes(year)).sort(([a],[b])=>a-b);
  useLayoutEffect(()=>{
    const el=strip.current;
    if (!el) return;
    const place=()=>{
      // Match the 72px y axis and the 24px right margin on all three plots.
      const plotWidth=el.clientWidth-96;
      let right=-8;
      const fits=[...el.children].every(child=>{
        const width=child.firstElementChild.offsetWidth;
        const left=Math.min(plotWidth-width,Number(child.dataset.position)*plotWidth);
        if (left<right+8) return false;
        child.style.left=(72+left)+'px';
        right=left+width;
        return true;
      });
      el.classList.toggle('is-spaced',fits);
    };
    place();
    const observer=new ResizeObserver(place);
    observer.observe(el);
    for (const child of el.children) observer.observe(child.firstElementChild);
    return ()=>observer.disconnect();
  });
  if (!labels.length) return null;
  return <div className="plot-milestones" ref={strip} aria-hidden={!onSelect}>
    {labels.map(([year,label])=>{
      const position=years.length<2 ? 0.5 : (years.indexOf(year)+(bar ? 0.5 : 0))/(years.length-(bar ? 0 : 1));
      const name=<span>{label.includes('Social Security')?'Social Security':label}</span>;
      const key=year+label;
      return onSelect
        ? <button type="button" key={key} data-position={position} onClick={()=>onSelect(year)}>
            {name}<span className="milestone-date"> · {yearLabel(year,rows)}</span>
          </button>
        : <span key={key} data-position={position}>{name}</span>;
    })}
  </div>;
}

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

export function YearControls({rows,index,onSelect,label='Selected year',formatYear,heading}) {
  const selected=rows[index];
  const age=selected && ageLabel(selected.year,selected);
  return <div className={heading==null?'pv-years':'pv-years pv-year-heading'}>
    <button aria-label={'Previous year for '+label} disabled={index<=0} onClick={()=>onSelect(rows[index-1].year)}>‹</button>
    {heading!=null && selected && <span className="pv-year-caption" aria-hidden="true">
      {heading ? <>{heading} {age.toLowerCase()} ({selected.year})</> : <>{age}<small>{selected.year}</small></>}
    </span>}
    <select aria-label={label} title={heading!=null?'Select a year':undefined} value={selected?.year} onChange={event=>onSelect(+event.target.value)}>
      {rows.map(r=><option key={r.year} value={r.year}>{formatYear?formatYear(r.year):yearLabel(r.year,r)}</option>)}
    </select>
    <button aria-label={'Next year for '+label} disabled={index>=rows.length-1} onClick={()=>onSelect(rows[index+1].year)}>›</button>
  </div>;
}

export function ProjectionExplorer({rows,raw,selectedYear,onSelect,onYear,onGo,range,onRange,real,inflation,firstGap,retirementAge,compare,view,onView,children}) {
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
  const yearWidth=Math.max(0,graphWidth-96)/Math.max(1,data.length-1);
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
  const options=rows.map(r=><option key={r.year} value={r.year}>{yearWithAge(r.year,r)}</option>);
  const basis=real?'today’s dollars':'future dollars';
  return <section className="projection-view print:hidden" aria-label="Explore your portfolio">
    <div className="pv-toolbar pv-heading">
      <div>
        <h3>How could my portfolio change over time?</h3>
        <p className="pv-intro">See how much you could have in cash and investments across all your accounts, after subtracting any remaining credit card debt.</p>
      </div>
      <div className="pv-selector" role="group" aria-label="Portfolio view">
        <button aria-pressed={!table} onClick={()=>setTable(false)}>Chart</button>
        <button aria-pressed={table} onClick={()=>setTable(true)}>Table</button>
        <button aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?'Standard size':'Expand'}</button>
      </div>
    </div>
    <div className="pv-toolbar">
      <div className="pv-period">
        <label>From <select aria-label="Portfolio from year" value={from} onChange={e=>changeWindow(+e.target.value,Math.max(to,+e.target.value))}>{options}</select></label>
        <label>Through <select aria-label="Portfolio through year" value={to} onChange={e=>changeWindow(Math.min(from,+e.target.value),+e.target.value)}>{options}</select></label>
        <button onClick={()=>{onRange(null);onSelect(rows.find(r=>r.phase!=='accumulation')?.year ?? rows[0].year);}}>Reset to full plan</button>
      </div>
      <button onClick={()=>onGo({tab:'reports',reportRange:{from,to,year,section:'spending'}})}>Open these years in Reports</button>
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
        : <>
          <MilestoneLabels rows={data} markers={markers} sale={sale} deposits={deposits}/>
          <YearPlot className="pv-graph" rows={data} year={year} onSelect={onSelect} label="Portfolio projection. Select a point or use the year picker for details.">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} onResize={setGraphWidth}>
            <ComposedChart data={data} margin={{top:markerTop,left:0,right:24,bottom:4}}
              onMouseDown={(_,event)=>event.preventDefault()}
              onClick={point=>{if(point?.activeLabel!=null && data.some(r=>r.year===+point.activeLabel)) onSelect(+point.activeLabel);}}>
              <CartesianGrid vertical={false} stroke="var(--line-soft)"/>
              <XAxis dataKey="year" ticks={chartYears(data)} axisLine={false} tickLine={false} height={44} minTickGap={22} interval="preserveStartEnd" tick={<YearAgeAxisTick rows={data}/>}/>
              <YAxis width={72} tickFormatter={chartDollars(data,compare?['total','Baseline']:['total'])} domain={[min=>Math.min(0,min),'auto']} tick={{fill:'var(--ink-muted)',fontSize:14}} axisLine={false} tickLine={false}/>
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
          </YearPlot>
        </>}
        <div className="pv-marks">
          <SaleNotice sale={sale} onSelect={onSelect}/>
          <InheritanceNotice deposit={deposits} onSelect={onSelect}/>
          {markers.map(([y,name])=><button key={name} aria-pressed={y===year} onClick={()=>onSelect(y)}>{name} · {yearLabel(y,data)}</button>)}</div>
      </div>
      <div className="pv-panel">
        <YearControls rows={data} index={index} onSelect={onSelect} label="Portfolio detail year" heading=""/>
        <div aria-live="polite" aria-atomic="true">
          <span>Year-end portfolio value<span className="sr-only"> · {yearLabel(year,selected)}</span></span>
          <strong className="pv-value">{money(selected.total)}</strong>
        </div>
        {selected.homeSale && <p role="status">Your plan adds <b>{money(sale.amount)}</b> from the home sale to cash in January. Spending, transfers and returns can change the balance by year end.</p>}
        <PortfolioBreakdown row={selected} basis={basis}/>
        <div aria-live="polite" aria-atomic="true">
          <h4>Money in and out<span className="sr-only"> · {yearLabel(year,selected)}</span></h4>
          <dl>{values.map(([label,value],i)=><div key={label} className={i===4 && value>0?'pv-gap':''}><dt>{label}</dt><dd>{money(value)}</dd></div>)}</dl>
        </div>
        <p>Annual figures in {basis}. Income reflects payroll deductions. Taxes here exclude payroll tax.</p>
        <button onClick={()=>onYear(year)}>Review {yearWithAge(year,selected)}</button>
      </div>
    </div>
    {children}
  </section>;
}
