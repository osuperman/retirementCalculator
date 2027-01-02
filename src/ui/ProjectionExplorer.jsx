import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Area, Bar, CartesianGrid, ComposedChart, Line, ReferenceDot, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { AgeRoad } from './AgeRoad.jsx';
import { PageTabs } from './PageTabs.jsx';
import { ROAD_EDGE, roadLeft } from './ageRoad.js';
import { YearPlot } from './YearPlot.jsx';
import { ChartTooltip } from './ChartTooltip.jsx';
import { SaleNotice } from './HomeSale.jsx';
import { InheritanceNotice, InheritanceAmount } from './InheritanceNotice.jsx';
import { saleColumn } from './homeSale.js';
import { dollarAxis } from './dollarAxis.jsx';
import { fmtMoneyFull, isShortfallYear } from '../finance/engine.js';
import { portfolioItems, yearFigures } from './projectionView.js';
import { accountColor } from './accountPalette.js';
import { ageLabel, yearLabel } from './yearLabels.js';
import { moneyRole } from './moneyRoles.js';
import { MoneyKey } from './MoneyKey.jsx';
import { Fold } from './SectionRow.jsx';
import './ProjectionExplorer.css';

const money=value=>Number.isFinite(value)?fmtMoneyFull(value):'—';

export function YearAgeAxisTick({ x, y, payload, rows, ages:agesIn }) {
  const year=payload.value;
  const ages=agesIn ? agesIn(year) : ageLabel(year,rows).replace(/^Ages? /,'').replace(' / ','/');
  return <text x={x} y={y+10} textAnchor="middle" fontSize={13} fill="var(--ink-muted)">
    <tspan x={x} fontWeight={700} fill="var(--ink)">{ages}</tspan>
    <tspan x={x} dy={17}>{year}</tspan>
  </text>;
}

function PortfolioBreakdown({row,basis}) {
  return <Fold className="pv-breakdown" title="What’s included in my portfolio?" value={money(row.total)} detail={yearLabel(row.year,row)}>
    <dl>
      {portfolioItems(row).map(([key,label,value])=><div key={key}>
        <dt><i aria-hidden="true" style={{background:accountColor(key) || 'var(--ink-tertiary)'}}/>{label}</dt>
        <dd>{key==='debtBalance' && value>0?'−':''}{money(value)}</dd>
      </div>)}
      <div className="pv-total"><dt>Year-end portfolio value</dt><dd>{money(row.total)}</dd></div>
    </dl>
    <div>
      <p>See how much you could have in cash and investments across all your accounts, after subtracting any remaining credit card debt.</p>
      <p>Balances by account type at the end of {yearLabel(row.year,row)} in {basis}.{row.spouseAge!=null?' Both partners’ accounts are included.':''}</p>
      <p>We show pre-tax 401(k) and 403(b) balances separately from traditional IRAs. Roth accounts include Roth IRAs and the Roth portion of workplace plans.{row.seppBalance>0?' Traditional IRAs include the account set aside for scheduled early withdrawals.':''}</p>
      <p>Cash includes checking and savings accounts.</p>
      <p>Home equity and other property, mortgages and installment loans are tracked separately. Future taxes on withdrawals haven’t been deducted. Rounding can cause small differences.</p>
    </div>
  </Fold>;
}

export function YearControls({rows,index,onSelect,label='Selected year',formatYear,heading}) {
  const selected=rows[index];
  const age=selected && ageLabel(selected.year,selected);
  return <div className={heading==null?'year-stepper pv-years':'year-stepper pv-years pv-year-heading'}>
    <button aria-label={'Previous year for '+label} disabled={index<=0} onClick={()=>onSelect(rows[index-1].year)}>‹</button>
    {heading!=null && selected && <span className="pv-year-caption" aria-hidden="true">
      {heading ? <>{heading} {age.toLowerCase()} ({selected.year})</> : formatYear ? formatYear(selected.year) : age+', '+selected.year}
    </span>}
    <select aria-label={label} title={heading!=null?'Select a year':undefined} value={selected?.year} onChange={event=>onSelect(+event.target.value)}>
      {rows.map(r=><option key={r.year} value={r.year}>{formatYear?formatYear(r.year):yearLabel(r.year,r)}</option>)}
    </select>
    <button aria-label={'Next year for '+label} disabled={index>=rows.length-1} onClick={()=>onSelect(rows[index+1].year)}>›</button>
  </div>;
}

// Where a year sits across a chart that shares the road's scale.
const placeAcross=(rows,index)=>{
  const left=roadLeft(rows);
  return `calc(${left}px + (100% - ${left+ROAD_EDGE}px) * ${index/rows.length})`;
};
export const YearMarker=({rows,index})=><i className="pv-year-line" aria-hidden="true" style={{left:placeAcross(rows,index+.5)}}/>;

// Money the plan can't find keeps its red edge in grayscale and at any bar width.
function GapBar({x,y,width,height}) {
  return height>0 ? <g><rect {...{x,y,width,height}} fill="var(--negative-bg)"/><rect {...{x,y,width}} height={2} fill="var(--negative)"/></g> : null;
}

// A light seam separates income from the withdrawals above it when color can't.
function IncomeBar({x,y,width,height,fill}) {
  return height>0 ? <g><rect {...{x,y,width,height,fill}}/><rect x={x} y={y-1} width={width} height={2} fill="var(--surface)"/></g> : null;
}

const flows=[
  {key:'income',label:'Income',color:'var(--money-in)'},
  {key:'withdrawals',label:'Account withdrawals',color:'var(--money-transfer)'},
  {key:'gap',label:'Amount still needed',color:'var(--negative-bg)'},
];

export function ProjectionExplorer({rows,raw,summary,selectedYear,onSelect,onYear,onGo,real,inflation,events,compare,view,onView,missingBudget,onWorkingCosts,metrics,accountSplit,children}) {
  const {table=false,expanded=false}=view;
  const setTable=table=>onView({...view,table});
  const expand=expanded=>onView({...view,expanded});
  const index=Math.max(0,rows.findIndex(row=>row.year===selectedYear));
  const selected=rows[index];
  const tableBox=useRef(null);
  const [names,setNames]=useState(null);
  const id=useId();

  useLayoutEffect(()=>{
    const box=tableBox.current;
    const target=box?.querySelector('.pv-chosen');
    if (target) box.scrollTop=target.offsetTop-(box.clientHeight-target.offsetHeight)/2;
  },[table,selected?.year]);
  if (!selected) return null;
  const year=selected.year;
  const sale=rows.find(r=>r.homeSale)?.homeSale;
  const deposits=rows.map(r=>r.inheritanceDeposit).filter(Boolean);
  const figures=raw.map(r=>yearFigures(r,raw[0].year,inflation,real));
  const values=figures[index];
  // Retirement years only. Before that, pay covers the bills outside the portfolio.
  const flow=raw.map((r,i)=>{
    const [income,withdrawals,,,gap]=figures[i].map(([,value])=>value);
    return r.phase==='accumulation' ? {year:r.year} : {year:r.year,income,withdrawals,gap};
  });
  const working=raw.findIndex(r=>r.phase!=='accumulation')/rows.length;
  const askWorking=place=>onWorkingCosts && !table && (place==='chart'?working>.275:working>0)
    && <button type="button" className="text-action pv-working" data-place={place} style={{'--before':working}} onClick={onWorkingCosts}>Enter what you spend while working</button>;
  // The last stretch with an empty portfolio, when it leaves bills unpaid.
  const spent=rows.length-[...rows].reverse().findIndex(r=>r.total>0);
  const empty=spent<rows.length && raw.slice(spent).some(r=>isShortfallYear(r,summary)) ? spent : null;
  const left=roadLeft(raw);
  const marker=<YearMarker rows={raw} index={index}/>;
  const basis=real?'today’s dollars':'future dollars';
  const pick=point=>{if(point?.activeLabel!=null) onSelect(+point.activeLabel);};
  const tip=value=>(value===year?'Selected':'Preview')+', '+yearLabel(value,rows)+', '+basis;
  const plot={margin:{top:22,right:ROAD_EDGE,bottom:0,left},onClick:pick,onMouseDown:(_,event)=>event.preventDefault(),barCategoryGap:1};
  return <section className={'projection-view print:hidden'+(expanded?' pv-large':'')} aria-label="Explore your portfolio">
    <div className="pv-toolbar tab-row">
      <h3>How could my portfolio change over time?</h3>
      <div className="pv-display">
        <button className="text-action" onClick={()=>expand(!expanded)}>{expanded?'Close':'Expand'} {table?'table':'chart'}</button>
        <button className="text-action" onClick={()=>onGo({tab:'reports',reportRange:{from:rows[0].year,to:rows.at(-1).year,year,section:'spending'}})}>Open in Reports</button>
        <PageTabs id={id} label="Portfolio view" className="pv-selector" tabs={[['chart','Chart'],['table','Table']]}
          value={table?'table':'chart'} onChange={key=>setTable(key==='table')}/>
      </div>
    </div>
    <div className="pv-trip" role="tabpanel" id={id+'-panel'} aria-labelledby={id+(table?'-table':'-chart')}>
      <YearControls rows={rows} index={index} onSelect={onSelect} label="Portfolio detail year" heading=""/>
      <AgeRoad rows={raw} summary={summary} year={year} onSelect={onSelect} missingBudget={missingBudget} events={events} namesIn={names}/>
      <div className="pv-worth">
        <div aria-live="polite" aria-atomic="true">
          <h4>Year-end portfolio value<span className="sr-only">, {yearLabel(year,selected)}</span></h4>
          <strong className="pv-value">{money(selected.total)}</strong>
        </div>
        {compare && <p className="pv-start">Before changes <b>{money(selected.Baseline)}</b></p>}
        {selected.homeSale && <p role="status">Your plan adds <b data-money={moneyRole(sale.amount,'in')}>{money(sale.amount)}</b> from the home sale to cash in January. Spending, transfers and returns can change the balance by year end.</p>}
      </div>
      <div className="pv-flow">
        <div aria-live="polite" aria-atomic="true">
          <h4>Money in and out<span className="sr-only">, {yearLabel(year,selected)}</span></h4>
          <dl>{values.map(([label,value,role])=>{
            const color=flows.find(item=>item.label===label)?.color;
            return <div key={label} className={role==='gap' && value>0?'pv-gap':''}>
              <dt>{color && <i aria-hidden="true" data-gap={role==='gap' || undefined} style={{background:color}}/>}{label}</dt>
              <dd data-money={moneyRole(value,role)}>{money(value)}</dd>
            </div>;
          })}</dl>
        </div>
        {askWorking('list')}
      </div>
      {table?<div ref={tableBox} className="pv-table" role="region" tabIndex={0} aria-label="Projected portfolio values">
        <table><thead><tr><th>Year</th><th>Age{selected.spouseAge!=null?'s':''}</th>{sale && <th>{saleColumn}</th>}<th>Year-end portfolio value</th>{compare && <th>Before changes</th>}</tr></thead>
          <tbody>{rows.map(r=><tr key={r.year} className={r===selected?'pv-chosen':''}>
            <th><button className="text-action" aria-pressed={r===selected} onClick={()=>onSelect(r.year)}>{r.year}</button><InheritanceAmount deposit={r.inheritanceDeposit}/></th>
            <td>{r.age}{r.spouseAge!=null?' / '+r.spouseAge:''}</td>
            {sale && <td>{r.homeSale?<strong data-money={moneyRole(sale.amount,'in')}>{money(sale.amount)}</strong>:'—'}</td>}
            <td>{money(r.total)}</td>{compare && <td>{money(r.Baseline)}</td>}
          </tr>)}</tbody></table></div>
      : <>
        <YearPlot className="pv-curve" rows={rows} year={year} onSelect={onSelect}
          label="Portfolio projection. Select a point or use the year picker for details.">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart data={rows} {...plot}>
              <CartesianGrid vertical={false} syncWithTicks stroke="var(--line)"/>
              <XAxis dataKey="year" hide/>
              <Tooltip content={<ChartTooltip lines sales={[sale]} deposits={deposits}/>} isAnimationActive={false} formatter={money} labelFormatter={tip}/>
              {/* An unseen bar gives this chart the same yearly spacing as the bars below. */}
              <Bar dataKey="year" hide/>
              <Area dataKey="total" name="Year-end portfolio value" fill="var(--chart-fill)" fillOpacity={1} type="linear" stroke="var(--chart-savings)" strokeWidth={2.5} isAnimationActive={false}/>
              {compare && <Line type="linear" dataKey="Baseline" name="Before changes" stroke="var(--chart-comparison)" strokeDasharray="6 4" dot={false} strokeWidth={2} isAnimationActive={false}/>}
              {dollarAxis(rows,compare?['total','Baseline']:['total'],[],2)}
              <ReferenceDot x={year} y={selected.total} r={6} stroke="var(--paper)" strokeWidth={2.5} fill="var(--marker)" isFront/>
            </ComposedChart>
          </ResponsiveContainer>
          {empty!=null && <span className="pv-nothing" style={{left:placeAcross(raw,empty),right:ROAD_EDGE}}><span>Nothing left</span></span>}
          {marker}
        </YearPlot>
        <YearPlot className="pv-bars" rows={rows} year={year} onSelect={onSelect} label="Money in and out. Select a year for details.">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart data={flow} {...plot}>
              <CartesianGrid vertical={false} syncWithTicks stroke="var(--line)"/>
              <XAxis dataKey="year" hide/>
              <Tooltip content={<ChartTooltip/>} isAnimationActive={false} formatter={money} labelFormatter={tip} cursor={{fill:'var(--marker)',fillOpacity:.08}}/>
              {flows.map(({key,label,color})=><Bar key={key} dataKey={key} name={label} stackId="year" fill={color}
                shape={key==='gap'?<GapBar/>:key==='income'?<IncomeBar/>:undefined} isAnimationActive={false}/>)}
              {dollarAxis(flow,[],flows.map(item=>item.key),3)}
            </ComposedChart>
          </ResponsiveContainer>
          {marker}
        </YearPlot>
        {askWorking('chart')}
      </>}
    </div>
    {expanded && !table && accountSplit}
    <div className="outlook-metrics">{metrics}</div>
    <div ref={setNames}/>
    <PortfolioBreakdown row={selected} basis={basis}/>
    <div className="pv-foot">
      {(sale || deposits.length>0) && <div className="pv-marks"><SaleNotice sale={sale} onSelect={onSelect}/><InheritanceNotice deposit={deposits} onSelect={onSelect}/></div>}
      <button className="text-action" onClick={()=>onYear(year)}>See {yearLabel(year,selected)}</button>
      <button type="button" className="text-action" onClick={()=>onGo({tab:'portfolio'})}>Open Portfolio over time</button>
      <MoneyKey/>
      <p>Annual figures in {basis}. Income reflects payroll deductions. Taxes here exclude payroll tax.</p>
    </div>
    {children}
  </section>;
}
