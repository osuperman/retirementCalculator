import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { selectedYearLine } from './saleMarker.jsx';
import { ChartTooltip } from './ChartTooltip.jsx';
import { getDisplayInputs } from '../finance/engine.js';
import { personName } from '../finance/fieldLabels.js';
import { conversionLinks } from './editSources.js';
import { marketplaceStatus } from '../finance/marketplaceStatus.js';
import { COST_SECTIONS, healthcareSection, PAGE_TITLES, taxSettingsTitle } from './navigation.js';
import { costRows, costSeries, costSummary, periodRows } from './costModel.js';
import { MoneyYearPanel } from './MoneyYearPanel.jsx';
import { fieldMoneyRole, moneyRole } from './moneyRoles.js';
import { healthcareCoverage } from './planCoverage.js';
import { ProjectionBlocker, ProjectionNotices } from './ProjectionNotices.jsx';
import { yearLabel, yearSpan, yearTick } from './yearLabels.js';
import { PageTabs, TabPanel } from './PageTabs.jsx';
import './CostDashboards.css';

const dollar = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const compact = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1});
const money = value => Number.isFinite(value) ? dollar.format(value) : '—';
// These are tax and healthcare components specific to costRows. Income
// measures used for tax calculations and premium assistance stay neutral.
const costs = new Set(['payroll','combinedTax','ordinary','gains','investment','state','penalties','care','combinedCare','pre','post']);
const costRole = (key,value) => costs.has(key) ? moneyRole(value,'out')
  : fieldMoneyRole(key==='qualified'?'hsaWithdrawal':key,value);
const palette = ['var(--chart-savings)','var(--chart-range)','var(--chart-milestone)','var(--chart-comparison)','var(--negative)'];
const strokes = [undefined,'8 4','3 3','12 3 2 3','5 3 2 3'];
const periods = {all:'Whole plan',working:'Before retirement',retirement:'In retirement',decade:'First 10 retirement years'};
const taxViews = [
  {label:'Total taxes',series:[['tax','Income tax and penalties'],['payroll','Employee payroll tax']], total:['combinedTax','Total taxes'],
    note:'Before retirement, this total includes tax on your salary. For those years, Year by year shows only the extra income tax above what you’d owe on salary alone.'},
  {label:'Retirement tax breakdown',retired:true,series:[['ordinary','Federal ordinary'],['gains','Federal gains'],['investment','Net investment income tax'],['state','State'],['penalties','Penalties and recapture']],total:['tax','Income tax and penalties'],
    note:'You can see the full breakdown for retirement years. Rounding can make the numbers add up to slightly more or less than the total. Payroll tax is separate.'},
  {label:'Income and transfers',lines:true,series:[['magi','Modified adjusted gross income'],['taxableBenefits','Taxable Social Security'],['conversion','Roth conversions'],['rmd','Required withdrawals'],['inheritedRmd','Required withdrawals from inherited accounts']],
    note:'These amounts can affect your taxes. Some are already part of your modified adjusted gross income, so don’t add them together.'},
];
const healthViews = [
  {label:'Health and care costs',series:[['medical','Net medical costs'],['care','Long-term care']],total:['combinedCare','Health and care'],
    note:'Your retirement medical costs include estimated Medicare surcharges and Marketplace premium assistance. We show long-term care separately.'},
  {label:'Before and after Medicare',series:[['pre','Before Medicare'],['post','With Medicare']],
    note:'These costs are before credits and surcharges. If Medicare starts midyear, you’ll see costs in both groups. For couples, we use each person’s coverage dates.'},
  {label:'Credits and surcharges',lines:true,series:[['subsidy','Marketplace premium assistance'],['surcharge','Medicare surcharge'],['qualified','Qualified HSA withdrawals']],
    note:'Marketplace premium assistance reduces medical costs. Medicare surcharges raise them. Health savings account withdrawals pay part of the bill and do not reduce the expense itself.'},
];

// A pale column with a solid edge. The edge keeps stacked amounts apart in grayscale.
function CostBar({x,y,width,height,fill}) {
  return height>0 ? <g><rect {...{x,y,width,height,fill}} fillOpacity={.2}/><rect {...{x,y,width,fill}} height={Math.min(height,2.5)}/></g> : null;
}

function History({rows,view,onYear,real,selectedYear,onSelectYear}) {
  const fields = view.total ? [...view.series,view.total] : view.series;
  const {totals} = costSummary(rows,fields[0][0]);
  // Grouped bars can shrink to fractions of a pixel over long periods.
  // Stack only additive components. Separate lines keep overlapping measures independent.
  const Chart=view.lines?LineChart:BarChart;
  const [solo,setFocus]=useState(null);
  const {series,visible,empty}=costSeries(rows,view.series,solo);
  const mark=rows.length>1?'line':'point';
  const showAll=rows.length>1?'All lines':'All points';
  const first = rows[0].year;
  const last = rows.at(-1).year;
  const [local,pickLocal]=useState(selectedYear);
  const selected=rows.find(row=>row.year===(onSelectYear?selectedYear:local)) || rows[0];
  const pick=onSelectYear || pickLocal;
  const legend=<>
    <p>Totals for {yearSpan(first,last,rows)}, in {real ? 'today’s dollars' : 'future dollars'}</p>
    {view.lines?<div className="cost-series" role="group" aria-label="Choose an amount to view on its own">
      <button type="button" aria-pressed={!solo} onClick={()=>setFocus(null)}>{showAll}</button>
      {series.map(({key,label,index})=><button type="button" key={key} aria-pressed={solo===key} onClick={()=>setFocus(solo===key?null:key)}>
        <svg width="32" height="12" aria-hidden="true">{rows.length>1?<line x1="0" x2="32" y1="6" y2="6" stroke={palette[index]} strokeWidth="3" strokeDasharray={strokes[index]}/>:<circle cx="12" cy="6" r="5" fill={palette[index]}/>}</svg>
        <span>{label}</span> <b>{money(totals[key])}</b>
      </button>)}
    </div>:<div className="cost-key">{series.map(({key,label,index})=>
      <div key={key}><i aria-hidden="true" style={{color:palette[index]}}/>{label}<b>{money(totals[key])}</b></div>)}</div>}
    {view.lines && <p>{view.note} Select a label to see its {mark} on its own.</p>}
    {!empty && rows.length>1 && <p className="cost-marker"><i aria-hidden="true"/>Selected year: <strong>{yearLabel(selected.year,selected)}</strong>. Choose another year on the chart or with the arrows.</p>}
  </>;
  return <>
    <MoneyYearPanel title={view.label} rows={rows} year={selected.year} pick={pick} legend={legend}
      fields={fields.map(([key,label])=>[label,money(selected[key]),costRole(key,selected[key])])} real={real} onYear={onYear}>
    {empty?<p className="cost-empty" role="status">{solo?visible[0].label:view.label}: $0 in {rows.length===1?yearLabel(first,rows):'every year in this period'}. {solo?'Choose '+showAll+' to see the other amounts.':'Try a different period to see other years.'}</p>:
    <div className="cost-chart" role="group" aria-label={(solo?visible[0].label:view.label)+' by year. Pick a year for its breakdown.'}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        {/* Mouse focus would reset the tooltip to the first keyboard tick on click. */}
        <Chart data={rows} accessibilityLayer aria-label={(solo?visible[0].label:view.label)+' by year'} maxBarSize={42} margin={{top:10,right:26,left:0,bottom:0}}
          onMouseDown={(_,event)=>event.preventDefault()}
          onClick={point=>{ if (point?.activeLabel != null) pick(Number(point.activeLabel)); }}>
          <CartesianGrid vertical={false} strokeDasharray="3 4" stroke="var(--line)"/>
          <XAxis dataKey="year" tickFormatter={year=>yearTick(year,rows)} minTickGap={22} interval="preserveStartEnd" tickLine={false} axisLine={false} tick={{fontSize:12,fill:'var(--ink-muted)'}}/>
          <YAxis width={62} tickFormatter={n=>compact.format(n)} tickLine={false} axisLine={false} tick={{fontSize:12,fill:'var(--ink-muted)'}}/>
          <Tooltip content={<ChartTooltip lines={view.lines}/>} labelFormatter={year=>(year===selected.year?'Selected':'Preview')+': '+yearLabel(year,rows)+', '+(real?'today’s dollars':'future dollars')} isAnimationActive={false} formatter={money} cursor={view.lines?{stroke:'var(--ink-secondary)'}:{fill:'var(--brand-tint)'}}/>
          {visible.map(({key,label,index,hasAmount})=>view.lines?
            <Line key={key} name={label} dataKey={key} type="linear" stroke={palette[index]} strokeDasharray={strokes[index]} strokeWidth={3}
              strokeOpacity={hasAmount?1:0} activeDot={hasAmount?{r:5}:false} dot={false} isAnimationActive={false}/>:
            <Bar key={key} name={label} dataKey={key} fill={palette[index]} stackId="total" shape={<CostBar/>} isAnimationActive={false}/>)}
          {rows.length>1 && selectedYearLine(selected.year)}
          {view.lines && visible.map(({key,index,hasAmount})=>hasAmount && <ReferenceDot key={key} x={selected.year}
            y={selected[key]} r={5} stroke="var(--surface)" strokeWidth={2} fill={palette[index]} isFront/>)}
        </Chart>
      </ResponsiveContainer>
    </div>}
    </MoneyYearPanel>
    {!view.lines && <p>{view.note}</p>}
    <details className="cost-ledger">
      <summary>Annual breakdown ({rows.length} {rows.length === 1 ? 'year' : 'years'})</summary>
      <div role="region" aria-label="Annual amounts" tabIndex={0}>
        <table aria-label={view.label}>
          <thead><tr><th scope="col">Year and {rows[0].spouseAge != null ? 'ages' : 'age'}</th>
            {fields.map(([key,label])=><th scope="col" key={key}>{label}</th>)}</tr></thead>
          <tbody>{rows.map(row=><tr key={row.year} aria-current={selected.year===row.year?'true':undefined}>
            <th scope="row"><button className="text-action" type="button" onClick={()=>onYear(row.year)}>{yearLabel(row.year,row)}</button></th>
            {fields.map(([key])=><td key={key} data-money={costRole(key,row[key])}>{money(row[key])}</td>)}
          </tr>)}</tbody>
          <tfoot><tr><th scope="row">Total</th>
            {fields.map(([key])=><td key={key} data-money={costRole(key,totals[key])}>{money(totals[key])}</td>)}</tr></tfoot>
        </table>
      </div>
    </details>
  </>;
}

function ReviewCosts({health,plan,couple,rows,totals,onYear,onSetting,onPage,onCost,conversions}) {
  const target = field => onSetting({owner:couple?'shared':'individual',fields:[field]});
  const surcharges = rows.filter(row=>row.surcharge>0);
  const required = rows.find(row=>row.rmd>0 || row.inheritedRmd>0);
  return <section className="cost-review">
    {health ? <>
      <h3>How you’d pay for care</h3>
      <p>{marketplaceStatus(plan)} Estimated Marketplace premium assistance for this period is <strong>{money(totals.subsidy)}</strong>.</p>
      <p>Qualified HSA withdrawals cover <strong data-money={costRole('qualified',totals.qualified)}>{money(totals.qualified)}</strong> of your estimated medical costs. This leaves out taxable HSA withdrawals.</p>
    </> : <>
      <h3>Income that can affect taxes</h3>
      <p>Roth conversions total <strong data-money={costRole('conversion',totals.conversion)}>{money(totals.conversion)}</strong>.{' '}
        {conversions} The taxable portion depends on your plan’s account details.</p>
      <p>{required ? <>Projected required withdrawals total <strong data-money={moneyRole(totals.rmd + totals.inheritedRmd,'transfer')}>{money(totals.rmd + totals.inheritedRmd)}</strong>, including <span data-money={costRole('inheritedRmd',totals.inheritedRmd)}>{money(totals.inheritedRmd)}</span> from inherited accounts. <button className="text-action" onClick={()=>onYear(required.year)}>See {yearLabel(required.year,rows)}</button></> : 'No required withdrawals appear in this period.'}</p>
    </>}
    <p>Medicare surcharges (IRMAA) total <strong data-money={costRole('surcharge',totals.surcharge)}>{money(totals.surcharge)}</strong> across {surcharges.length} {surcharges.length===1?'year':'years'}.
        {surcharges.length>0 && <> The plan normally uses income from two years earlier. Approved amounts or missing history can change the income used. <button className="text-action" onClick={()=>onYear(surcharges[0].year,'taxes')}>See {yearLabel(surcharges[0].year,rows)}</button></>}
    </p>
    <div className="cost-links">
      <button className="text-action" onClick={()=>health ? onCost(healthcareSection) : onPage('taxes')}>{health?'Edit healthcare costs and Medicare start date':'Edit '+taxSettingsTitle}</button>
      {health && <button className="text-action" onClick={()=>target('useAcaSubsidyEstimate')}>Edit Marketplace coverage</button>}
      <button className="text-action" onClick={()=>target('historicalMagi')}>Edit Medicare income history</button>
      <button className="text-action" onClick={()=>onCost(COST_SECTIONS[health?1:2])}>{health?'Edit health inflation and care':'Edit state taxes and giving'}</button>
    </div>
  </section>;
}

function CostDashboard({health=false,inputs,results,real,onPage,onYear,onSetting,onCost,onGo,initialView=0,selectedYear,onSelectYear}) {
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
  const gaps = health ? healthcareCoverage(inputs).missing : [];
  if (!rows.length || !results.summary.calculationValid || !Number.isFinite(totals[totalKey])) return <section className="cost-report">
    <ProjectionBlocker {...{inputs,results,onSetting,onGo,onYear}}>We need a few more details before we can show your costs.</ProjectionBlocker>
  </section>;
  const metrics = health ? [['combinedCare','Health and care'],['medical','Net medical costs'],['care','Long-term care']]
    : [['combinedTax','Total taxes'],['tax','Income tax and penalties'],['payroll','Employee payroll tax']];
  return <div className="cost-report">
    <section>
      <PageTabs id={health?'health-costs':'tax-costs'} label="Breakdown" view={views.indexOf(view)} value={views.indexOf(view)}
        tabs={views.map((v,i)=>[i,v.label,v.retired && !rows.some(row=>row.retired)])}
        onChange={i=>{
          if (views[i].retired && !retirementOnly) setPeriod('retirement');
          setViewIndex(i);
        }}/>
      <TabPanel id={health?'health-costs':'tax-costs'} value={views.indexOf(view)}>
      <div className="cost-toolbar">
        <h3 className="sr-only">{health?PAGE_TITLES.healthReport:PAGE_TITLES.taxReport}</h3>
        <label>Projection period <select value={active} onChange={e=>{
          setPeriod(e.target.value);
          if (view.retired && ['working','all'].includes(e.target.value)) setViewIndex(0);
        }}>
          {Object.entries(periods).map(([key,label])=><option key={key} value={key} disabled={!periodRows(all,key).length}>{label}</option>)}
        </select></label>
      </div>
      {gaps.length > 0 && <div className="notice cost-missing" data-level="warning">
        <strong>Some healthcare estimates are missing.</strong> The plan counts each blank amount as $0. Enter a yearly estimate or enter 0 if you expect no costs.
        {gaps.map(target=><div key={target.owner+target.fields[0]}>
          <button className="text-action" type="button" onClick={()=>onSetting(target)}>{target.label}</button>
        </div>)}
      </div>}
      <dl className="cost-metrics">
        {metrics.map(([key,label])=><div key={key}><dt>{label}</dt><dd data-money={costRole(key,totals[key])}>{money(totals[key])}</dd></div>)}
        <div><dt>Highest year</dt><dd>{peak ? <button onClick={()=>inspect(peak.year)}><b data-money={costRole(totalKey,peak[totalKey])}>{money(peak[totalKey])}</b> <span>in {yearLabel(peak.year,rows)}</span></button> : 'None'}</dd></div>
      </dl>
      <History key={view.label} rows={rows} view={view} real={real} onYear={inspect} selectedYear={selectedYear} onSelectYear={onSelectYear}/>
      <ProjectionNotices className="cost-notices" shown={gaps} {...{inputs,results,notices,onSetting,onGo,onYear}}/>
      </TabPanel>
    </section>
    <ReviewCosts health={health} plan={plan} couple={inputs.mode==='couple'} rows={rows} totals={totals}
      conversions={!health && <span className="cost-conversions print:hidden">
        {conversionLinks(inputs,results.yearlyData,rows,selectedYear).map(({owner,year})=>
          <button className="text-action" type="button" key={owner} onClick={()=>onGo({tab:'roth',mode:'edit',view:owner,actionYear:year})}>
            Edit yearly Roth conversions{owner!=='individual' && ' for '+personName(inputs,owner)}, {yearLabel(year,rows)}
          </button>)}
      </span>}
      onYear={inspect} onPage={onPage} onCost={onCost} onSetting={onSetting}/>
  </div>;
}

export function TaxDashboard(props) { return <CostDashboard {...props}/>; }
export function HealthcareDashboard(props) { return <CostDashboard {...props} health/>; }
