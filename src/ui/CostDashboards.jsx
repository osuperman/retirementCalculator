import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getDisplayInputs } from '../finance/engine.js';
import { marketplaceStatus } from '../finance/marketplaceStatus.js';
import { COST_SECTIONS } from './navigation.js';
import { costRows, costSummary, periodRows } from './costModel.js';
import './CostDashboards.css';

const dollar = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const compact = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1});
const money = value => Number.isFinite(value) ? dollar.format(value) : '—';
const palette = ['#604bce','#00816b','#ce7735','#3169af','#b03e5a'];
const periods = {all:'Whole plan',working:'Before retirement',retirement:'In retirement',decade:'First 10 retirement years'};
const taxViews = [
  {label:'Total taxes',series:[['tax','Income tax and penalties'],['payroll','Employee payroll tax']], total:['combinedTax','Total taxes'],
    note:'Before retirement, this total includes tax on your salary. For those years, Year by year shows only the extra income tax above what you’d owe on salary alone.'},
  {label:'Retirement tax breakdown',retired:true,series:[['ordinary','Federal ordinary'],['gains','Federal gains'],['investment','Net investment income tax'],['state','State'],['penalties','Penalties and recapture']],total:['tax','Income tax and penalties'],
    note:'You can see the full breakdown for retirement years. Rounding can make the numbers add up to slightly more or less than the total. Payroll tax is separate.'},
  {label:'Income and transfers',series:[['magi','Modified adjusted gross income'],['taxableBenefits','Taxable Social Security'],['conversion','Roth conversions'],['rmd','Required withdrawals'],['inheritedRmd','Required from inherited accounts']],
    note:'Look at when each amount changes. Some amounts overlap, so adding them together could count the same income twice.'},
];
const healthViews = [
  {label:'Health and care costs',series:[['medical','Net medical costs'],['care','Long-term care']],total:['combinedCare','Health and care'],
    note:'Your retirement medical costs include estimated Medicare surcharges and Marketplace savings. We show long-term care separately.'},
  {label:'Before and after Medicare',series:[['pre','Before Medicare'],['post','After Medicare enrollment']],
    note:'These costs are before credits and surcharges. If Medicare starts midyear, you’ll see costs in both groups. For couples, we use each person’s coverage dates.'},
  {label:'Credits and surcharges',series:[['subsidy','Marketplace savings'],['surcharge','Medicare surcharge'],['qualified','Qualified HSA withdrawals']],
    note:'Marketplace savings reduce medical costs. Medicare surcharges raise them. Health savings account withdrawals pay part of the bill and do not reduce the expense itself.'},
];

function History({rows,view,onYear,real}) {
  const fields = view.total ? [...view.series,view.total] : view.series;
  const {totals} = costSummary(rows,fields[0][0]);
  const stacked = view.total || view.series[0][0] === 'pre';
  const first = rows[0].year;
  const last = rows.at(-1).year;
  return <>
    <div className="cost-key">{view.series.map(([key,label],i)=>
      <div key={key}><i aria-hidden="true" style={{background:palette[i]}}/>{label}<b>{money(totals[key])}</b></div>)}</div>
    <div className="cost-chart" role="group" aria-label={view.label+' by year. Annual values follow the chart.'}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={rows} accessibilityLayer maxBarSize={42} margin={{top:8,right:12,left:0,bottom:0}}
          onClick={point=>{ if (point?.activeLabel != null) onYear(Number(point.activeLabel)); }}>
          <CartesianGrid vertical={false} strokeDasharray="3 4" stroke="#dce0eb"/>
          <XAxis dataKey="year" minTickGap={25} tickLine={false} axisLine={false} tick={{fontSize:12}}/>
          <YAxis width={62} tickFormatter={n=>compact.format(n)} tickLine={false} axisLine={false} tick={{fontSize:12}}/>
          <Tooltip isAnimationActive={false} formatter={money} cursor={{fill:'var(--brand-tint)'}}/>
          {view.series.map(([key,label],i)=><Bar key={key} name={label} dataKey={key} fill={palette[i]} stackId={stacked?'total':undefined} isAnimationActive={false}/>)}
        </BarChart>
      </ResponsiveContainer>
    </div>
    <p>{first}{last !== first && '–'+last} · {real ? 'Today’s dollars' : 'Future dollars'} · Choose a year to see where the numbers come from.</p>
    <p>{view.note}</p>
    <details className="cost-ledger">
      <summary>Annual breakdown ({rows.length} {rows.length === 1 ? 'year' : 'years'})</summary>
      <div role="region" aria-label="Annual amounts" tabIndex={0}>
        <table aria-label={view.label}>
          <thead><tr><th scope="col">Year</th><th scope="col">{rows[0].spouseAge != null ? 'Ages' : 'Age'}</th>
            {fields.map(([key,label])=><th scope="col" key={key}>{label}</th>)}</tr></thead>
          <tbody>{rows.map(row=><tr key={row.year}>
            <th scope="row"><button type="button" onClick={()=>onYear(row.year)}>{row.year} →</button></th>
            <td>{row.age}{row.spouseAge != null && ' / '+row.spouseAge}</td>
            {fields.map(([key])=><td key={key}>{money(row[key])}</td>)}
          </tr>)}</tbody>
          <tfoot><tr><th scope="row" colSpan={2}>Total</th>
            {fields.map(([key])=><td key={key}>{money(totals[key])}</td>)}</tr></tfoot>
        </table>
      </div>
    </details>
  </>;
}

function ReviewCosts({health,plan,couple,rows,totals,onYear,onSetting,onPage,onCost}) {
  const target = field => onSetting({owner:couple?'shared':'individual',fields:[field]});
  const surcharges = rows.filter(row=>row.surcharge>0);
  const required = rows.find(row=>row.rmd>0 || row.inheritedRmd>0);
  return <section className="cost-review">
    {health ? <>
      <h3>How you’d pay for care</h3>
      <p>{marketplaceStatus(plan)} Estimated Marketplace savings in this period are <strong>{money(totals.subsidy)}</strong>.</p>
      <p>Qualified HSA withdrawals cover <strong>{money(totals.qualified)}</strong> of your estimated medical costs. This leaves out taxable HSA withdrawals.</p>
    </> : <>
      <h3>Income that can affect taxes</h3>
      <p>Roth conversions total <strong>{money(totals.conversion)}</strong>. The taxable portion depends on your plan’s account details.</p>
      <p>{required ? <>Projected required withdrawals total <strong>{money(totals.rmd + totals.inheritedRmd)}</strong>, including {money(totals.inheritedRmd)} from inherited accounts. <button onClick={()=>onYear(required.year)}>Review {required.year} →</button></> : 'No required withdrawals appear in this period.'}</p>
    </>}
    <p>Extra Medicare charges (IRMAA) total <strong>{money(totals.surcharge)}</strong> across {surcharges.length} {surcharges.length===1?'year':'years'}.
      {surcharges.length>0 && <> The plan normally uses income from two years earlier. Approved amounts or missing history can change the income used. <button onClick={()=>onYear(surcharges[0].year,'taxes')}>See {surcharges[0].year} →</button></>}
    </p>
    <div className="cost-links">
      <button onClick={()=>onPage(health?'spending':'taxes')}>{health?'Edit health spending':'Review tax settings'} →</button>
      {health && <button onClick={()=>target('useAcaSubsidyEstimate')}>Marketplace coverage →</button>}
      <button onClick={()=>target('historicalMagi')}>Medicare income history →</button>
      <button onClick={()=>onCost(COST_SECTIONS[health?1:2])}>{health?'Health inflation and care':'State taxes and giving'} →</button>
    </div>
  </section>;
}

function CostDashboard({health=false,inputs,results,real,onPage,onYear,onSetting,onCost,initialView=0}) {
  const [period,setPeriod] = useState(!health && taxViews[initialView].retired ? 'retirement' : 'all');
  const [viewIndex,setViewIndex] = useState(initialView);
  const plan = getDisplayInputs(inputs);
  const views = health ? healthViews : taxViews;
  const all = costRows(results.yearlyData,plan.inflation,real);
  const selected = periodRows(all,period);
  const active = selected.length ? period : 'all';
  const rows = selected.length ? selected : all;
  const retirementOnly = active==='retirement' || active==='decade';
  const view = views[viewIndex].retired && !retirementOnly ? views[0] : views[viewIndex];
  const totalKey = health ? 'combinedCare' : 'combinedTax';
  const {peak,totals} = costSummary(rows,totalKey);
  const inspect = (year,tab=health?'summary':'taxes') => onYear(year,tab);
  const notices = results.summary.modelNotices ?? [];
  if (!rows.length || !results.summary.calculationValid || !Number.isFinite(totals[totalKey])) return <section className="cost-report">
    <p role="status">We need a few more details before we can show your costs. {results.summary.blockers?.[0]?.message ?? notices[0]}</p>
    <button onClick={()=>onPage('taxes')}>Review tax and health settings →</button>
  </section>;
  const metrics = health ? [['combinedCare','Health and care'],['medical','Net medical costs'],['care','Long-term care']]
    : [['combinedTax','Total taxes'],['tax','Income tax and penalties'],['payroll','Employee payroll tax']];
  return <div className="cost-report">
    <section>
      <div className="cost-toolbar">
        <h3>{health?'Projected healthcare costs':'Projected tax bills'}</h3>
        <select aria-label="Projection period" value={active} onChange={e=>{
          setPeriod(e.target.value);
          if (view.retired && ['working','all'].includes(e.target.value)) setViewIndex(0);
        }}>
          {Object.entries(periods).map(([key,label])=><option key={key} value={key} disabled={!periodRows(all,key).length}>{label}</option>)}
        </select>
      </div>
      <dl className="cost-metrics">
        {metrics.map(([key,label])=><div key={key}><dt>{label}</dt><dd>{money(totals[key])}</dd></div>)}
        <div><dt>Highest year</dt><dd>{peak ? <button onClick={()=>inspect(peak.year)}>{money(peak[totalKey])} <span>in {peak.year} →</span></button> : 'None'}</dd></div>
      </dl>
      <div role="group" className="cost-switch" aria-label="Breakdown">
        {views.map((v,i)=><button type="button" key={v.label} disabled={v.retired && !rows.some(row=>row.retired)}
          aria-pressed={view===v} onClick={()=>{
            if (v.retired && !retirementOnly) setPeriod('retirement');
            setViewIndex(i);
          }}>{v.label}</button>)}
      </div>
      <History rows={rows} view={view} real={real} onYear={inspect}/>
      {notices.length>0 && <details className="cost-notices">
        <summary>{notices.length} financial {notices.length===1?'note':'notes'} behind this projection</summary>
        <ul>{notices.map(note=><li key={note}>{note}</li>)}</ul>
      </details>}
    </section>
    <ReviewCosts health={health} plan={plan} couple={inputs.mode==='couple'} rows={rows} totals={totals}
      onYear={inspect} onPage={onPage} onCost={onCost} onSetting={onSetting}/>
  </div>;
}

export function TaxDashboard(props) { return <CostDashboard {...props}/>; }
export function HealthcareDashboard(props) { return <CostDashboard {...props} health/>; }
