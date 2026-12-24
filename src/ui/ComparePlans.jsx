import { useEffect, useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { baselineChanges } from './baselineChanges.js';
import { comparisonChoices, comparisonReport, measures, projectChoice } from './savedComparison.js';
import './ComparePlans.css';

const dollars = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0});
const compact = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', notation:'compact', maximumFractionDigits:1});
const money = n => Number.isFinite(n) ? dollars.format(n) : '—';
const percent = n => (n*100).toFixed(1)+'%';
const rate = s => s.unresolved ? percent(s.lower)+'–'+percent(s.upper) : percent(s.lower);
const sign = n => n > 0 ? '+' : n < 0 ? '−' : '';
const number = n => String(n);
function difference(a, b, format = money) {
  if (![a,b].every(Number.isFinite)) return '—';
  const delta = Math.round(b)-Math.round(a);
  return sign(delta)+format(Math.abs(delta));
}

function Row({title, values, format=money, comparable=true, highlight=false}) {
  return <tr className={highlight ? 'cp-highlight' : undefined}>
    <th scope="row">{title}</th>
    {values.map((value, i) => <td key={i}>{value == null ? '—' : format(value)}</td>)}
    <td>{comparable ? difference(...values, format) : '—'}</td>
  </tr>;
}

function Head({title, names, difference=true}) {
  return <thead><tr><th scope="col">{title}</th>
    {names.map((name,i) => <th scope="col" key={i} className={i ? 'cp-b' : 'cp-a'}>{i ? 'B' : 'A'} · {name}</th>)}
    {difference && <th scope="col">B − A</th>}
  </tr></thead>;
}

function MarketTest({plans, names, samePeriod}) {
  const [source,setSource] = useState(0);
  const [job,setJob] = useState(null);
  const [state,setState] = useState({});
  const current = job?.plans === plans ? state : {};
  const running = job?.plans === plans && !current.scores && !current.error;
  useEffect(() => {
    if (!job || job.plans !== plans) return;
    let worker;
    try {
      worker = new Worker(new URL('../finance/pairedMarkets.worker.js',import.meta.url),{type:'module'});
      worker.onmessage = ({data}) => {
        setState(data);
        if (data.scores || data.error) worker.terminate();
      };
      worker.onerror = () => { setState({error:'Unable to run the market test.'}); worker.terminate(); };
      worker.postMessage({inputs:plans.map(p => p.inputs), source:job.source});
    } catch (error) {
      setState({error:error.message});
    }
    return () => worker?.terminate();
  }, [job,plans]);
  const market = plans[source].display;
  const scores = current.scores;
  const complete = scores?.every(s => !s.unresolved);
  const delta = complete ? scores[1].funded-scores[0].funded : null;
  return <section className="cp-market" aria-label="Matched market test">
    <div className="cp-flex">
      <h3>Chance of paying every bill</h3>
      <div className="cp-flex print:hidden">
        <label>Markets from <select value={source} onChange={e => {setJob(null); setSource(Number(e.target.value));}}>
          <option value={0}>Plan A</option><option value={1}>Plan B</option>
        </select></label>
        <button type="button" className="primary-action" onClick={() => {
          setState({}); setJob(running ? null : {plans,source});
        }}>{running ? 'Cancel test' : scores ? 'Run again' : 'Run 500 matched simulations'}</button>
      </div>
    </div>
    <p>Both plans use Plan {source ? 'B' : 'A'}’s market assumptions for each calendar year. Each keeps its own fees and inflation. The test counts a plan as successful only if it covers every bill without spending cuts.</p>
    <details><summary>Market assumptions</summary>
      <p>Average return of {percent(market.preReturn)} before {market.projectionStartYear + Math.max(0,market.retirementAge-market.currentAge)} and {percent(market.postReturn)} from then on. Annual volatility is {percent(market.portfolioVolatility ?? .09)}. Cash earns {percent(market.cashReturn)}. All investment accounts use the same simulated return before fees.</p>
    </details>
    <div role="status">
      {running && <div className="cp-flex"><progress value={current.done || 0} max={500}/>{current.done || 0} of 500 paired runs</div>}
      {current.error && <p className="cp-warning">{current.error}</p>}
      {scores && <>
        <table aria-label="Full budget success"><Head title="Matched markets" names={names}/>
          <tbody><tr className="cp-highlight"><th scope="row">All bills paid</th>
            {scores.map((s,i) => <td key={i}>{rate(s)}</td>)}
            <td>{complete && samePeriod ? sign(delta)+(Math.abs(delta)*100/scores[0].count).toFixed(1)+' pp' : '—'}</td></tr>
            <tr><th scope="row">95% sampling interval</th>
              {scores.map((s,i) => <td key={i}>{s.sampling?.map(percent).join('–') ?? '—'}</td>)}<td>—</td></tr>
          </tbody>
        </table>
        <p>500 paired runs · Seed {scores[0].seed}. Sampling intervals show simulation noise. Differences are in percentage points (pp).</p>
        {!complete && <p className="cp-warning">Unresolved runs widen the success range. Plan A had {scores[0].unresolved} and Plan B had {scores[1].unresolved}.</p>}
      </>}
    </div>
  </section>;
}

function AnnualComparison({report, names, real}) {
  const [metric,setMetric] = useState('total');
  const rows = report.years.map(row => ({year:row.year, a:row.a?.[metric] ?? null, b:row.b?.[metric] ?? null}));
  const onePoint = key => rows.filter(row => row[key] != null).length === 1;
  return <section>
    <div className="cp-flex">
      <h3>Year by year</h3>
      <label>Show <select value={metric} onChange={e => setMetric(e.target.value)}>
        {Object.entries(measures).map(([key,label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
    </div>
    <div className="cp-legend"><span className="cp-a">A · {names[0]}</span><span className="cp-b">B · {names[1]}</span></div>
    <div className="cp-chart" role="group" aria-label={measures[metric]+' by calendar year, values in table below'}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={rows} margin={{top:10, right:20, left:0, bottom:0}}>
          <CartesianGrid vertical={false} stroke="#dce0eb" strokeDasharray="3 4"/>
          <XAxis dataKey="year" minTickGap={24} tickLine={false} axisLine={false} tick={{fontSize:12}}/>
          <YAxis width={68} tickFormatter={v => compact.format(v)} tickLine={false} axisLine={false} tick={{fontSize:12}}/>
          <Tooltip formatter={money} isAnimationActive={false} contentStyle={{borderRadius:6}}/>
          <Line dataKey="a" name="Plan A" dot={onePoint('a')} stroke="#4932d9" strokeWidth={3} isAnimationActive={false}/>
          <Line dataKey="b" name="Plan B" dot={onePoint('b')} stroke="#04766a" strokeDasharray="7 4" strokeWidth={3} isAnimationActive={false}/>
        </LineChart>
      </ResponsiveContainer>
    </div>
    <p>{real ? 'Today’s dollars' : 'Future dollars'} · Steady returns using each plan’s own assumptions.</p>
    {metric === 'income' && <p>Includes pay allocated to this plan after payroll deductions, part-time pay, Social Security and pensions, before income taxes. Inheritance and withdrawals are shown separately.</p>}
    {metric === 'spending' && <p>Includes healthcare and scheduled costs. Unassigned wages spent outside the plan are excluded.</p>}
    <details><summary>Annual figures · {measures[metric]}</summary>
      <div className="cp-scroll" tabIndex={0} role="region" aria-label="Annual comparison">
        <table><Head title="Year" names={names}/>
          <tbody>{rows.map(row => <Row key={row.year} title={row.year} values={[row.a,row.b]}
            comparable={!real || report.sameStart}/>)}</tbody>
        </table>
      </div>
    </details>
  </section>;
}

function Results({plans,names,real}) {
  const [a,b] = plans;
  const changes = useMemo(() => baselineChanges(a.inputs,b.inputs), [a,b]);
  const valid = !a.issue && !b.issue;
  const report = useMemo(() => valid ? comparisonReport(a,b,real) : null,[a,b,valid,real]);
  const notices = plans.flatMap((plan,i) => (plan.results?.summary.modelNotices ?? []).map(text => (i ? 'B · ' : 'A · ')+text));
  return <>
    {plans.map((plan,i) => plan.issue && <p className="cp-warning" role="alert" key={i}>
      <strong>{i ? 'B' : 'A'} · {names[i]}</strong> — {plan.issue} Review this plan before comparing results.
    </p>)}
    {valid && <>
      {!report.samePeriod && <p className="cp-warning">These plans cover different years. Each result uses its own dates. Differences for totals and success rates are hidden.{real && !report.sameStart && ' Each plan uses its own start year for today’s dollars.'}</p>}
      <table aria-label="Plan outcomes"><Head title="Steady returns" names={names}/>
        <tbody>
          <Row title="Plan years" values={plans.map(p => p.start+'–'+p.end)} format={number} comparable={false}/>
          <Row title={a.spouseAge != null || b.spouseAge != null ? 'Primary retirement age' : 'Retirement age'} values={plans.map(p => p.retirementAge)} format={number}/>
          {(a.spouseAge != null || b.spouseAge != null) && <Row title="Spouse retirement age" values={plans.map(p => p.spouseAge)} format={number}/>}
          <Row title="Annual lifestyle budget¹" values={plans.map(p => p.display.baseExpenses)} comparable={report.sameStart}/>
          <Row title="First unpaid bill" values={plans.map(p => p.gap == null ? 'None' : p.gap+' (age '+(p.display.currentAge+p.gap-p.start)+')')} format={number} comparable={false}/>
          <Row title="Taxes over plan²" values={report.taxes} comparable={report.samePeriod}/>
          <Row title="Ending portfolio" values={report.totals} comparable={report.samePeriod} highlight/>
        </tbody>
      </table>
      <p>¹ Today’s dollars, excluding healthcare. ² Includes income tax on wages and modeled penalties, excluding payroll tax. Projected totals use {real ? 'today’s' : 'future'} dollars.</p>
      {(a.spouseAge != null || b.spouseAge != null) && <p>For couples, the age at the first unpaid bill is the primary person’s age.</p>}
      {notices.length > 0 && <details><summary>Assumptions to review ({notices.length})</summary>
        <ul>{notices.map((n,i) => <li key={i}>{n}</li>)}</ul></details>}
    </>}
    <details className="cp-diff"><summary>Different settings ({changes.length})</summary>
      {changes.length ? <div className="cp-scroll" tabIndex={0} role="region" aria-label="Changed settings">
        <table><Head title="Setting" names={names} difference={false}/>
          <tbody>{changes.map(c => <tr key={c.path}><th scope="row">{c.label}</th><td>{c.before}</td><td>{c.after}</td></tr>)}</tbody>
        </table>
      </div> : <p>The settings match.</p>}
    </details>
    {valid && <>
      <MarketTest plans={plans} names={names} samePeriod={report.samePeriod}/>
      <AnnualComparison report={report} names={names} real={real}/>
    </>}
  </>;
}

export default function ComparePlans({saved,activeId,draft,real,onEdit,onSave}) {
  const [selected,setSelected] = useState([]);
  const {choices,a,b} = comparisonChoices(saved,activeId,draft,selected);
  const left = a?.inputs;
  const right = b?.inputs;
  const plans = useMemo(() => left && right ? [projectChoice(left),projectChoice(right)] : null,[left,right]);
  if (!plans) return <section className="cp-view">
    <h3>{saved.length ? 'Try a second version' : 'Save your first plan'}</h3>
    <p>{saved.length ? 'Change a setting such as retirement age, then return here to compare your edits with the saved plan. Choose More → Save as new… to keep both.' :
      'Enter your information and save a plan. Then change a setting and return here to compare the two versions.'}</p>
    <button type="button" className="primary-action" onClick={onSave || onEdit}>{onSave ? 'Save as new…' : 'Your information'}</button>
  </section>;
  return <div className="cp-view">
    <h2 className="cp-print-title">Compare plans · {real ? 'Today’s dollars' : 'Future dollars'}</h2>
    <div className="cp-choices print:hidden">
      {[a,b].map((item,i) => <label key={i} className={i ? 'cp-b' : 'cp-a'}>Plan {i ? 'B' : 'A'}
        <select value={item.key} onChange={event => setSelected(i ? [a.key,event.target.value] : [event.target.value,b.key])}>
          {choices.map(option => <option key={option.key} value={option.key} disabled={option === (i ? a : b)}>{option.label}</option>)}
        </select>
      </label>)}
      <button type="button" onClick={() => setSelected([b.key,a.key])}>Swap plans</button>
    </div>
    <p className="print:hidden">Choosing plans here leaves your saved plans and current edits untouched. Differences show Plan B minus Plan A.</p>
    <Results key={JSON.stringify([a.key,b.key])} plans={plans} names={[a.label,b.label]} real={real}/>
  </div>;
}
