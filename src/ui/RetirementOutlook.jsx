import { yearLabel } from './yearLabels.js';
import { useId } from 'react';
import { Area, AreaChart, CartesianGrid, ReferenceArea, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from './ChartTooltip.jsx';
import { SaleNotice } from './HomeSale.jsx';
import { saleMarker, inheritanceMarkers } from './saleMarker.jsx';
import { InheritanceNotice } from './InheritanceNotice.jsx';
import { MilestoneIcon } from './MilestoneIcon.jsx';
import { fmtMoney, fmtMoneyFull } from '../finance/engine.js';
import { buildOutlook } from './outlookModel.js';
import { ProjectionNotices } from './ProjectionNotices.jsx';
import { reviewTopics } from './sectionSummaries.js';
import './RetirementOutlook.css';

export function CompactOutlook({ hasShock, rows, shortfall, summary, scenario, isCouple, onDashboard, onReview, reviewItems, simulationStatus, missingBudget }) {
  const outlook = buildOutlook(rows, shortfall, summary.calculationValid, missingBudget);
  return <div className="workspace-status print:hidden" aria-label="Current plan status">
    <span><strong>{scenario}</strong> · {hasShock ? 'Market shock' : 'Steady returns'} · {outlook.headline}{outlook.age != null && ` ${outlook.age}${isCouple ? ' (first person in your plan)' : ''}`}{outlook.tone === 'caution' && outlook.age != null && ' · '+outlook.label}</span>
    {simulationStatus && <span>{simulationStatus}</span>}
    <button className="text-action" onClick={onDashboard}>Open Summary</button>
    {onReview && reviewItems.length > 0 && <button className="text-action" onClick={onReview}>Review {reviewItems.length===1 ? '1 item' : reviewItems.length+' items'} · {reviewTopics(reviewItems)}</button>}
  </div>;
}

export function OutlookActions({outlook,onYear,onLoss,onCompare}) {
  const {shortfallRow,cautions=[]}=outlook;
  return <>
    {cautions.length>0 && onLoss && <button className="text-action" onClick={onLoss}>Try a first-year market loss</button>}
    {cautions.length>0 ? [...new Set(cautions.map(item=>item.year))].map(year=>
      <button className="text-action" key={year} onClick={()=>onYear(year,'accounts')}>See {year} accounts</button>)
      : <button className="text-action" onClick={()=>onYear(shortfallRow?.year)}>{shortfallRow ? `See ${yearLabel(shortfallRow.year,shortfallRow)}` : 'Open Year by year'}</button>}
    {onCompare && <button className="text-action" onClick={onCompare}>Open Retirement age &amp; spending</button>}
  </>;
}

export function RetirementOutlook({ hasShock, rows, shortfall, summary, retirementAge, isCouple, real, inputs, results, onSetting, onGo, onYear, onLoss, onCompare, children, explore, missingBudget, onSpending, phoneSummary }) {
  const gradientId = useId().replaceAll(':', '');
  const outlook = buildOutlook(rows, shortfall, summary.calculationValid, missingBudget);
  const { first, last, shortfallRow, depleted, tone } = outlook;
  if (!first || !last) return null;
  const retirement = rows.find(row => row.age === retirementAge);
  const saleRow=rows.find(row=>row.homeSale);
  const deposits=rows.map(row=>row.inheritanceDeposit).filter(Boolean);
  const gifts=inheritanceMarkers(deposits,year=>rows.find(row=>row.year===year).age);
  // Keep milestone captions above the curve. Move the first to a footnote if they overlap.
  const midpoint = (first.age + last.age) / 2;
  const crowded = retirement && shortfallRow && Math.abs(retirement.age - shortfallRow.age) < (last.age - first.age) * .4;
  const marker = (type, age, label, color) => ({ viewBox }) => (
    <g transform={`translate(${viewBox.x},${viewBox.y - (crowded && type==='retirement' ? 40 : 15)})`} pointerEvents="none">
      <MilestoneIcon type={type} plot/>
      {label && <text x={age > midpoint ? -14 : 14} y={5} textAnchor={age > midpoint ? 'end' : 'start'}
        fill={color} fontSize={14}>{label}</text>}
    </g>
  );
  return <section className={'retirement-outlook'+(explore?' has-explorer':'')} aria-label="Retirement outlook summary">
    <div className={`outlook-hero ${tone}`}>
      {!phoneSummary && <div className="outlook-main">
        <div className={`outlook-story ${tone}`}>
          <p className={`outlook-status ${tone}`}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><path d={tone==='funded'?'M7 12l3 3 7-7':'M12 7v6m0 4v.1'}/>
          </svg>{hasShock ? 'Market shock' : 'Steady returns'} · {outlook.label}</p>
          <h3>{outlook.headline}{outlook.age != null && <> <span className={shortfallRow ? 'outlook-shortfall-age' : ''}>{outlook.age}</span></>}</h3>
          <p className="outlook-description">{outlook.detail}</p>
          {shortfallRow?.unmetCashFlow>0 && summary.calculationValid && <p className="outlook-gap">You’d need about {fmtMoneyFull(shortfallRow.unmetCashFlow)} more to cover expenses in {yearLabel(shortfallRow.year,shortfallRow)} ({real?'today’s':'future'} dollars).</p>}
          {isCouple && <p className="outlook-basis">Ages refer to the first person in your plan.</p>}
          {summary.calculationValid === false && shortfallRow && <p className="outlook-basis">This estimate could change. Review the financial notes before relying on it.</p>}
          <div className="outlook-actions">
            {missingBudget && <button className="text-action" onClick={onSpending}>Review everyday costs →</button>}
            <OutlookActions outlook={outlook} onYear={onYear} onLoss={onLoss} onCompare={summary.calculationValid !== false && onCompare}/>
          </div>
        </div>
        {!explore && <div className="outlook-chart-panel">
          <div className="outlook-chart-caption"><span>Year-end portfolio value</span><span>{real ? "Today's dollars" : 'Future dollars'}</span></div>
          <div className="outlook-chart" role="img" aria-label={`Projected portfolio value from age ${first.age} to age ${last.age}.${shortfallRow ? ` ${outlook.headline} ${shortfallRow.age}.` : ''}`}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={rows} margin={{ top: (crowded?58:34)+gifts.space, right: 20, bottom: 0, left: 4 }} accessibilityLayer>
                <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-savings)" stopOpacity={0.22} /><stop offset="100%" stopColor="var(--chart-savings)" stopOpacity={0.015} /></linearGradient></defs>
                <XAxis type="number" dataKey="age" domain={first.age === last.age ? [first.age - 1, last.age + 1] : [first.age, last.age]} ticks={outlook.ticks} interval={0} tickLine={false} axisLine={false}
                  tick={({ x, y, payload }) => <text x={x} y={y + 15} textAnchor={payload.value === first.age ? 'start' : payload.value === last.age ? 'end' : 'middle'} fill="var(--ink-muted)" fontSize={14}>Age {payload.value}</text>} />
                <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 4" />
                <YAxis width={70} tickCount={4} tickFormatter={value => value ? fmtMoney(value) : '$0'} tick={{fontSize:13,fill:'var(--ink-muted)'}} tickLine={false} axisLine={false} domain={[min=>Math.min(0,min), 'auto']} />
                {saleRow && saleMarker(saleRow.homeSale,saleRow.age)}
                {gifts.lines}
                <Tooltip content={<ChartTooltip lines deposits={deposits} sales={[saleRow?.homeSale]}/>} formatter={value => [fmtMoneyFull(value), 'Year-end portfolio value']} labelFormatter={age => yearLabel(rows.find(r=>r.age===age)?.year,rows)+' · '+(real?'Today’s dollars':'Future dollars')} />
                {shortfallRow && <ReferenceArea x1={shortfallRow.age} x2={last.age} fill="var(--negative)" fillOpacity={0.045} />}
                {retirement && <ReferenceLine className="outlook-retirement-marker" x={retirement.age} stroke="var(--chart-milestone)" strokeDasharray="3 4"
                  label={marker('retirement',retirement.age, crowded ? null : `Retirement · ${retirement.age}`, 'var(--chart-milestone)')} />}
                <Area type="linear" dataKey="total" stroke="var(--chart-savings)" strokeWidth={2.5} fill={`url(#${gradientId})`} isAnimationActive={false} />
                {tone === 'funded' && first.age !== last.age && [first, last].map(point => {
                  const nearMarker = retirement && Math.abs(point.age - retirement.age) < (last.age - first.age) * .35;
                  return <ReferenceDot key={point.age} className="outlook-endpoint" x={point.age} y={point.total}
                    r={5} fill="var(--chart-savings)" stroke="var(--paper)" strokeWidth={2}
                    label={nearMarker ? undefined : { value:fmtMoney(point.total), position:'top',
                      dx:point === first ? 32 : -32, fontSize:14, fontWeight:700, fill:'var(--chart-savings)' }} />;
                })}
                {shortfallRow && <ReferenceLine x={shortfallRow.age} stroke="var(--negative)" strokeDasharray="4 4"
                  label={marker('shortfall',shortfallRow.age, `Runs ${depleted ? 'out' : 'short'} at ${shortfallRow.age}`, 'var(--negative-ink)')} />}
                {shortfallRow && <ReferenceDot x={shortfallRow.age} y={shortfallRow.total} r={4} fill="var(--negative)" stroke="var(--surface)" strokeWidth={2} />}
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <SaleNotice sale={saleRow?.homeSale}/>
          <InheritanceNotice deposit={deposits}/>
          {retirement && <p className={crowded ? 'outlook-basis' : 'outlook-milestone'}><MilestoneIcon type="retirement"/> Retirement starts at age {retirement.age} in this plan.</p>}
          <p className="outlook-chart-footnote">Estimated portfolio value at age {last.age} · {fmtMoney(last.total)}</p>
        </div>}
      </div>}
      <div className="outlook-metrics">{children}</div>
    </div>
    {!explore && <OutlookNotices notices={summary.modelNotices} {...{inputs,results,onSetting,onGo,onYear}}/>}
  </section>;
}

export function OutlookNotices({notices, ...props}) {
  if (!notices?.length) return null;
  return <div className="outlook-notices">
      <ProjectionNotices notices={notices} {...props}/>
    </div>;
}
