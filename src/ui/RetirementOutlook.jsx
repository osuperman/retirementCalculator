import { useId } from 'react';
import { Area, AreaChart, CartesianGrid, ReferenceArea, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmtMoney, fmtMoneyFull } from '../finance/engine.js';
import { buildOutlook } from './outlookModel.js';
import './RetirementOutlook.css';

export function CompactOutlook({ hasShock, rows, shortfall, summary, scenario, isCouple, onDashboard, onReview, simulationStatus }) {
  const outlook = buildOutlook(rows, shortfall, summary.calculationValid);
  return <div className="workspace-status print:hidden" aria-label="Active plan status">
    <span><strong>{scenario}</strong> · {hasShock ? 'Market shock' : 'Steady returns'} · {outlook.headline}{outlook.age != null && ` ${outlook.age}${isCouple ? ' (primary person)' : ''}`}{outlook.tone === 'caution' && outlook.age != null && (outlook.shortfallRow || summary.calculationValid === false ? ' · Needs checking' : ', but it’s close')}</span>
    {simulationStatus && <span>{simulationStatus}</span>}
    <button onClick={onDashboard}>Full outlook</button>
    {summary.modelNotices?.length > 0 && <button onClick={onReview}>Review {summary.modelNotices.length} financial notes</button>}
  </div>;
}

export function RetirementOutlook({ hasShock, rows, shortfall, summary, retirementAge, isCouple, real, onYears, onReview, onCompare, children }) {
  const gradientId = useId().replaceAll(':', '');
  const outlook = buildOutlook(rows, shortfall, summary.calculationValid);
  const { first, last, shortfallRow, depleted, tone } = outlook;
  const notices = summary.modelNotices ?? [];
  if (!first || !last) return null;
  const retirement = rows.find(row => row.age === retirementAge);
  // Keep milestone captions above the curve. Move the first to a footnote if they overlap.
  const midpoint = (first.age + last.age) / 2;
  const marker = (age, label, color) => ({ viewBox }) => (
    <text x={viewBox.x} y={viewBox.y - 9} textAnchor={age > midpoint ? 'end' : 'start'}
      fill={color} fontSize={12}>{label}</text>
  );
  const crowded = retirement && shortfallRow && Math.abs(retirement.age - shortfallRow.age) < (last.age - first.age) * .4;
  return <section className="retirement-outlook" aria-label="Retirement outlook summary">
    <div className="outlook-main">
      <div className="outlook-story">
        <p className={`outlook-status ${tone}`}><span aria-hidden="true" />{hasShock ? 'Market shock' : 'Steady returns'} · {outlook.label}</p>
        <h3>{outlook.headline}{outlook.age != null && <> <span className={shortfallRow ? 'outlook-shortfall-age' : ''}>{outlook.age}</span></>}</h3>
        <p className="outlook-description">{outlook.detail}</p>
        {isCouple && <p className="outlook-basis">Ages shown are for the primary person.</p>}
        {summary.calculationValid === false && shortfallRow && <p className="outlook-basis">This is a rough guess. Some details are missing or need checking.</p>}
        <div className="outlook-actions">
          <button className="outlook-detail-action" onClick={onYears}>{shortfallRow ? `Inspect ${shortfallRow.year}` : 'Year-by-year detail'} <span aria-hidden="true">→</span></button>
          {summary.calculationValid !== false && <button className="metric-jump" onClick={onCompare}>Compare age &amp; spending <span aria-hidden="true">→</span></button>}
        </div>
      </div>
      <div className="outlook-chart-panel">
        <div className="outlook-chart-caption"><span>Your savings each year</span><span>{real ? "Today's dollars" : 'Future dollars'}</span></div>
        <div className="outlook-chart" role="img" aria-label={`Your savings from age ${first.age} to age ${last.age}.${shortfallRow ? ` Money runs ${depleted ? 'out' : 'short'} at age ${shortfallRow.age}.` : ''}`}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rows} margin={{ top: 28, right: 20, bottom: 0, left: 4 }} accessibilityLayer>
              <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7560d5" stopOpacity={0.22} /><stop offset="100%" stopColor="#7560d5" stopOpacity={0.015} /></linearGradient></defs>
              <XAxis type="number" dataKey="age" domain={first.age === last.age ? [first.age - 1, last.age + 1] : [first.age, last.age]} ticks={outlook.ticks} interval={0} tickLine={false} axisLine={false}
                tick={({ x, y, payload }) => <text x={x} y={y + 12} textAnchor={payload.value === first.age ? 'start' : payload.value === last.age ? 'end' : 'middle'} fill="#64748b" fontSize={12}>Age {payload.value}</text>} />
              <CartesianGrid vertical={false} stroke="#e6e8f3" strokeDasharray="3 4" />
              <YAxis width={55} tickCount={4} tickFormatter={value => value ? fmtMoney(value) : '$0'} tick={{fontSize:11,fill:'#64748b'}} tickLine={false} axisLine={false} domain={[0, 'auto']} />
              <Tooltip formatter={value => [fmtMoneyFull(value), 'Savings']} labelFormatter={age => `Age ${age}${isCouple ? ' (primary)' : ''}`} contentStyle={{ borderRadius: 8, borderColor: '#e2e0ed', fontSize: 12 }} />
              {shortfallRow && <ReferenceArea x1={shortfallRow.age} x2={last.age} fill="#be123c" fillOpacity={0.045} />}
              {retirement && retirement.age !== shortfallRow?.age && <ReferenceLine className="outlook-retirement-marker" x={retirement.age} stroke="#b4a7df" strokeDasharray="3 4"
                label={crowded ? undefined : marker(retirement.age, `Retirement · ${retirement.age}`, '#71628f')} />}
              <Area type="linear" dataKey="total" stroke="#7155ce" strokeWidth={2.5} fill={`url(#${gradientId})`} isAnimationActive={false} />
              {shortfallRow && <ReferenceLine x={shortfallRow.age} stroke="#be123c" strokeDasharray="4 4"
                label={marker(shortfallRow.age, `Runs ${depleted ? 'out' : 'short'} at ${shortfallRow.age}`, '#a51235')} />}
              {shortfallRow && <ReferenceDot x={shortfallRow.age} y={shortfallRow.total} r={4} fill="#be123c" stroke="white" strokeWidth={2} />}
            </AreaChart>
          </ResponsiveContainer>
        </div>
        {retirement && <p className={crowded ? 'outlook-basis' : 'outlook-milestone'}>Retirement projection starts at age {retirement.age}</p>}
        <p className="outlook-chart-footnote">Your plan ends at age {last.age}, with {fmtMoney(last.total)} left</p>
      </div>
    </div>
    <div className="outlook-metrics">{children}</div>
    {notices.length > 0 && <div className="outlook-notices">
      <details><summary>{notices.length} financial {notices.length === 1 ? 'note' : 'notes'} may affect this estimate</summary>
        <ul>{notices.map(notice => <li key={notice}>{notice}</li>)}</ul>
      </details>
      <button className="print:hidden" onClick={onReview}>Review details <span aria-hidden="true">→</span></button>
    </div>}
  </section>;
}
