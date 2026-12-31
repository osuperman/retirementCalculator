import { useLayoutEffect, useRef } from 'react';
import { Area, CartesianGrid, Line, ReferenceDot, Tooltip, XAxis, YAxis } from 'recharts';
import { selectedYearLine } from './saleMarker.jsx';
import { ChartTooltip } from './ChartTooltip.jsx';
import { SaleNotice } from './HomeSale.jsx';
import { InheritanceNotice, InheritanceAmount } from './InheritanceNotice.jsx';
import { MilestoneIcon } from './MilestoneIcon.jsx';
import { saleColumn } from './homeSale.js';
import { fmtMoneyFull } from '../finance/engine.js';
import { chartDollars, chartYears, periodView, portfolioItems, yearFigures } from './projectionView.js';
import { accountColor } from './accountPalette.js';
import { ageLabel, yearLabel, yearWithAge } from './yearLabels.js';
import { MilestoneChart } from './MilestoneChart.jsx';
import { moneyRole } from './moneyRoles.js';
import { MoneyKey } from './MoneyKey.jsx';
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

export function MilestoneLabels({rows,events,onSelect}) {
  if (!events.length) return null;
  return <div className="plot-milestones">
    {events.map(({year,type,label},i)=><button type="button" key={year+'-'+i} onClick={()=>onSelect(year)}>
      <MilestoneIcon type={type}/>
      <span>{label} <span className="milestone-date">{yearLabel(year,rows)}</span></span>
    </button>)}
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
  return <div className={heading==null?'year-stepper pv-years':'year-stepper pv-years pv-year-heading'}>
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

export function ProjectionExplorer({rows,raw,selectedYear,onSelect,onYear,onGo,range,onRange,real,inflation,events,compare,view,onView,children}) {
  const {table=false,expanded=false}=view;
  const setTable=table=>onView({...view,table});
  const expand=expanded=>onView({...view,expanded});
  // A year chosen in another chart may be outside the last custom window.
  const visibleRange=range && selectedYear!=null
    ? {from:Math.min(range.from,selectedYear),to:Math.max(range.to,selectedYear)} : range;
  const {rows:data,from,to,selected,index}=periodView(rows,visibleRange,selectedYear);
  const tableBox=useRef(null);

  useLayoutEffect(()=>{
    const box=tableBox.current;
    const target=box?.querySelector('.pv-chosen');
    if (target) box.scrollTop=target.offsetTop-(box.clientHeight-target.offsetHeight)/2;
  },[table,selected?.year,from,to]);
  if (!selected) return null;
  const year=selected.year;
  const sale=data.find(r=>r.homeSale)?.homeSale;
  const deposits=data.map(r=>r.inheritanceDeposit).filter(Boolean);
  const markers=events.filter(event=>event.year>=from && event.year<=to);
  const item=raw.find(r=>r.year===year);
  const values=yearFigures(item,raw[0].year,inflation,real);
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
      <div className="pv-display">
        <button className="secondary-action" onClick={()=>expand(!expanded)}>{expanded?'Close':'Expand'} {table?'table':'chart'}</button>
        <div className="control-switch pv-selector" role="group" aria-label="Portfolio view">
          <button aria-pressed={!table} onClick={()=>setTable(false)}>Chart</button>
          <button aria-pressed={table} onClick={()=>setTable(true)}>Table</button>
        </div>
      </div>
    </div>
    <div className="pv-toolbar">
      <div className="pv-period">
        <label>From <select aria-label="Portfolio from year" value={from} onChange={e=>changeWindow(+e.target.value,Math.max(to,+e.target.value))}>{options}</select></label>
        <label>Through <select aria-label="Portfolio through year" value={to} onChange={e=>changeWindow(Math.min(from,+e.target.value),+e.target.value)}>{options}</select></label>
        <button className="text-action" onClick={()=>{onRange(null);onSelect(rows.find(r=>r.phase!=='accumulation')?.year ?? rows[0].year);}}>Reset to full plan</button>
      </div>
      <button className="text-action" onClick={()=>onGo({tab:'reports',reportRange:{from,to,year,section:'spending'}})}>Open these years in Reports</button>
    </div>
    <div className={'pv-content'+(expanded?' pv-large':'')}>
      <div>
        <p className="pv-key"><span>Year-end portfolio value in {basis}</span>{compare && <span>Starting point</span>}</p>
        {table?<div ref={tableBox} className="pv-table" role="region" tabIndex={0} aria-label="Projected portfolio values">
          <table><thead><tr><th>Year</th><th>Age{selected.spouseAge!=null?'s':''}</th>{sale && <th>{saleColumn}</th>}<th>Year-end portfolio value</th>{compare && <th>Starting point</th>}</tr></thead>
            <tbody>{data.map(r=><tr key={r.year} className={r===selected?'pv-chosen':''}>
              <th><button className="text-action" aria-pressed={r===selected} onClick={()=>onSelect(r.year)}>{r.year}</button><InheritanceAmount deposit={r.inheritanceDeposit}/></th>
              <td>{r.age}{r.spouseAge!=null?' / '+r.spouseAge:''}</td>
              {sale && <td>{r.homeSale?<strong data-money={moneyRole(sale.amount,'in')}>{money(sale.amount)}</strong>:'—'}</td>}
              <td>{money(r.total)}</td>{compare && <td>{money(r.Baseline)}</td>}
            </tr>)}</tbody></table></div>
        :
          <MilestoneChart className="pv-graph" rows={data} data={data} year={year} onSelect={onSelect}
              label="Portfolio projection. Select a point or use the year picker for details." events={markers}
              onMouseDown={(_,event)=>event.preventDefault()}
              onClick={point=>{if(point?.activeLabel!=null && data.some(r=>r.year===+point.activeLabel)) onSelect(+point.activeLabel);}}>
              <CartesianGrid vertical={false} stroke="var(--line-soft)"/>
              <XAxis dataKey="year" ticks={chartYears(data)} axisLine={false} tickLine={false} height={44} minTickGap={22} interval="preserveStartEnd" tick={<YearAgeAxisTick rows={data}/>}/>
              <YAxis width={72} tickFormatter={chartDollars(data,compare?['total','Baseline']:['total'])} domain={[min=>Math.min(0,min),'auto']} tick={{fill:'var(--ink-muted)',fontSize:14}} axisLine={false} tickLine={false}/>
              <Tooltip content={<ChartTooltip lines sales={[sale]} deposits={deposits}/>} isAnimationActive={false} formatter={money} labelFormatter={value=>(value===year?'Selected':'Preview')+' · '+yearLabel(value,data)+' · '+basis}/>
              <Area dataKey="total" name="Year-end portfolio value" fill="var(--chart-fill)" fillOpacity={1} type="linear" stroke="var(--chart-savings)" strokeWidth={3} isAnimationActive={false}/>
              {compare && <Line type="linear" dataKey="Baseline" name="Starting point" stroke="var(--chart-comparison)" strokeDasharray="6 4" dot={false} strokeWidth={2} isAnimationActive={false}/>}
              {selectedYearLine(year)}
              <ReferenceDot x={year} y={selected.total} r={7} stroke="var(--paper)" strokeWidth={3} fill="var(--marker)" isFront/>
          </MilestoneChart>
        }
        <div className="pv-marks">
          {markers.map(({year:y,type,label},i)=>{
            const key=y+'-'+i;
            if (type==='sale' && sale) return <SaleNotice key={key} sale={sale} onSelect={onSelect}/>;
            if (type==='inheritance') return <InheritanceNotice key={key} deposit={deposits.find(d=>d.year===y)} onSelect={onSelect}/>;
            return <button key={key} type="button" aria-pressed={y===year} onClick={()=>onSelect(y)}>
              <strong><MilestoneIcon type={type}/>{label} · <span className="milestone-date">{yearLabel(y,data)}</span></strong>
            </button>;
          })}
        </div>
        <button type="button" className="text-action" onClick={()=>onGo({tab:'portfolio'})}>
          Open Portfolio over time <span aria-hidden="true">→</span>
        </button>
      </div>
      <div className="pv-panel">
        <YearControls rows={data} index={index} onSelect={onSelect} label="Portfolio detail year" heading=""/>
        <div aria-live="polite" aria-atomic="true">
          <span>Year-end portfolio value<span className="sr-only"> · {yearLabel(year,selected)}</span></span>
          <strong className="pv-value">{money(selected.total)}</strong>
        </div>
        {selected.homeSale && <p role="status">Your plan adds <b data-money={moneyRole(sale.amount,'in')}>{money(sale.amount)}</b> from the home sale to cash in January. Spending, transfers and returns can change the balance by year end.</p>}
        <PortfolioBreakdown row={selected} basis={basis}/>
        <div aria-live="polite" aria-atomic="true">
          <h4>Money in and out<span className="sr-only"> · {yearLabel(year,selected)}</span></h4>
          <dl>{values.map(([label,value,role])=><div key={label} className={role==='gap' && value>0?'pv-gap':''}><dt>{label}</dt><dd data-money={moneyRole(value,role)}>{money(value)}</dd></div>)}</dl>
        </div>
        <p>Annual figures in {basis}. Income reflects payroll deductions. Taxes here exclude payroll tax.</p>
        <MoneyKey/>
        <button className="text-action" onClick={()=>onYear(year)}>See {yearWithAge(year,selected)}</button>
      </div>
    </div>
    {children}
  </section>;
}
