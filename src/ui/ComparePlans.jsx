import { useMemo, useState } from 'react';
import { OptionChart } from './OptionChart.jsx';
import { homeSaleFor } from './homeSale.js';
import { comparisonInheritances } from './inheritance.js';
import { SaleAmount } from './HomeSale.jsx';
import { baselineChanges } from './baselineChanges.js';
import { differenceTarget } from './editSources.js';
import { buildReviewItems } from './reviewModel.js';
import { ReviewActions } from './ReviewActions.jsx';
import { comparisonStory, hasRetirementSpending } from './planStories.js';
import { groupReport, measures } from './savedComparison.js';
import { matchedResult } from './decisionReview.js';
import { fieldMoneyRole } from './moneyRoles.js';
import { Fold } from './SectionRow.jsx';
import './ComparePlans.css';
import { ageLabel, yearLabel, yearSpan } from './yearLabels.js';

const dollars = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0});
const money = n => Number.isFinite(n) ? dollars.format(n) : '—';
const percent = n => (n*100).toFixed(1)+'%';
const rate = s => s.unresolved ? percent(s.lower)+'–'+percent(s.upper) : percent(s.lower);
const sign = n => n > 0 ? '+' : n < 0 ? '−' : '';
const number = n => String(n);
const letters = 'ABCD';
const settingLabel=(path,value,source)=>/year$/i.test(path) && /^\d{4}$/.test(value)
  ? yearLabel(Number(value),source) : value;
const classFor = i => 'cp-' + letters[i].toLowerCase();
function difference(a, b, format = money) {
  if (![a,b].every(Number.isFinite)) return '—';
  const delta = Math.round(b)-Math.round(a);
  return sign(delta)+format(Math.abs(delta));
}

function Row({title, values, target, moneyField, format=money, comparable=true, highlight=false}) {
  return <tr className={highlight ? 'cp-highlight' : undefined}>
    <th scope="row">{title}</th>
    {values.map((value, i) => <td key={i} data-money={fieldMoneyRole(moneyField,value)}>{value == null ? '—' : format(value)}</td>)}
    <td>{comparable ? difference(values[0],values[target],format) : '—'}</td>
  </tr>;
}

function Head({title, names, target}) {
  return <thead><tr><th scope="col">{title}</th>
    {names.map((name,i) => <th scope="col" key={i} className={classFor(i)}>{letters[i]}: {name}</th>)}
    {target && <th scope="col">{letters[target]} − A</th>}
  </tr></thead>;
}

function MarketTest({plans, names, target, samePeriod, test:current}) {
  const {source,setSource,running,scores,toggle} = current;
  const market = plans[source].display;
  const delta = matchedResult(current,target,samePeriod)?.difference;
  return <section className="cp-market" aria-label="Matched market test">
    <div className="cp-flex">
      <h3>Chance of paying every bill</h3>
      <div className="cp-flex print:hidden">
        <label>Markets from <select value={source} onChange={e => setSource(Number(e.target.value))}>
          {names.map((_,i) => <option value={i} key={i}>Plan {letters[i]}</option>)}
        </select></label>
        <button type="button" className="primary-action" onClick={toggle}>{running ? 'Cancel test' : scores ? 'Run again' : 'Run 500 matched simulations'}</button>
      </div>
    </div>
    <p>All plans use Plan {letters[source]}’s market assumptions for each calendar year. Each keeps its own fees and inflation. The test counts a plan as successful only if it covers every bill without spending cuts.</p>
    {plans.some(p=>p.display.retirementShockRate != null) && <p className="notice" data-level="warning">Matched simulations replace the one-time retirement shock with a simulated return in that year.</p>}
    <Fold title="Market assumptions" value={percent(market.preReturn)+', then '+percent(market.postReturn)} detail="Average return before and after retirement">
      <p>Average return of {percent(market.preReturn)} before {yearLabel(market.projectionStartYear + Math.max(0,market.retirementAge-market.currentAge),plans[source].results)} and {percent(market.postReturn)} from then on. Annual volatility is {percent(market.portfolioVolatility ?? .09)}. Cash earns {percent(market.cashReturn)}. All investment accounts use the same simulated return before fees.</p>
    </Fold>
    <div role="status">
      {running && <div className="cp-flex"><progress value={current.done || 0} max={500}/>{current.done || 0} of 500 paired runs</div>}
      {current.error && <p className="notice" data-level="warning">{current.error}</p>}
      {scores && <>
        <div className="cp-grid"><table aria-label="Full budget success"><Head title="Matched markets" names={names} target={target}/>
          <tbody><tr className="cp-highlight"><th scope="row">All bills paid</th>
            {scores.map((s,i) => <td key={i}>{rate(s)}</td>)}
            <td>{delta!=null ? sign(delta)+Math.abs(delta).toFixed(1)+' pp' : '—'}</td></tr>
            <tr><th scope="row">95% sampling interval</th>
              {scores.map((s,i) => <td key={i}>{s.sampling?.map(percent).join('–') ?? '—'}</td>)}<td>—</td></tr>
          </tbody>
        </table></div>
        <p>500 matched runs, seed {scores[0].seed}. Sampling intervals show simulation noise. Differences are in percentage points (pp).</p>
        {scores.some(s=>s.unresolved) && <p className="notice" data-level="warning">Unresolved runs widen the success range. {scores.map((s,i)=>'Plan '+letters[i]+' had '+s.unresolved).join(', ')}.</p>}
      </>}
    </div>
  </section>;
}

function AnnualComparison({report, plans, names, real, target, selectedYear, onSelectYear}) {
  const [metric,setMetric] = useState('total');
  const moneyField = {withdrawal:'grossWithdrawal', gap:'unmetCashFlow', inheritance:'inheritanceAmount', homeSale:'netProceeds'}[metric] ?? metric;
  const sales=plans.flatMap((plan,i)=>{
    const sale=homeSaleFor(plan.inputs,plan.results,real);
    return sale ? [{...sale,plan:'Plan '+letters[i]}] : [];
  });
  const rows = report.years.map(({year,records}) => ({
    year,...Object.fromEntries(records.map((row,i)=>[letters[i],row?.[metric] ?? null])),
  }));
  const active=year=>plans.flatMap((p,i)=>year>=p.start && year<=p.end ? [i] : []);
  const yearCaption=year=>{
    const ages=active(year).map(i=>[letters[i],ageLabel(year,plans[i].results)]);
    return new Set(ages.map(([,age])=>age)).size>1
      ? year+', '+ages.map(([name,age])=>name+' '+age).join(', ')
      : yearLabel(year,plans[active(year)[0]]?.results);
  };
  const differentAges=rows.some(({year})=>new Set(active(year).map(i=>ageLabel(year,plans[i].results))).size>1);
  function tickAge(year) {
    const i=active(year)[0];
    return (differentAges && i!=null ? letters[i]+': ' : '')+ageLabel(year,plans[i]?.results).replace(/^Ages? /,'').replace(' / ','/');
  }
  return <section className="cp-annual">
    <div className="cp-flex">
      <h3>Year by year</h3>
      <label>Show <select value={metric} onChange={e => setMetric(e.target.value)}>
        {Object.entries(measures).map(([key,label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
    </div>
    {differentAges && <p>These plans use different ages. The letter on each date identifies the plan used for the age on the chart. Choose a year to see every plan’s ages.</p>}
    <OptionChart title={measures[metric]} moneyField={moneyField} rows={rows} real={real} labelYear={yearCaption} tickAge={tickAge}
      selectedYear={selectedYear} onSelectYear={onSelectYear}
      sales={metric==='total' || metric==='homeSale' ? sales : []}
      deposits={metric==='total' || metric==='inheritance' ? comparisonInheritances(plans.map((p,i)=>({...p,plan:'Plan '+letters[i]})),real) : []}
      series={names.map((name,i)=>[letters[i],letters[i]+': '+name])}
      details={row=> <p>{letters[target]} compared with A: {real && !report.sameStart?'Different starting years':difference(row.A,row[letters[target]])}</p>}/>
    <p>{real ? 'Today’s dollars' : 'Future dollars'}. Projected using each plan’s own assumptions.</p>
    {metric === 'income' && <p>Includes pay allocated to this plan after payroll deductions, part-time pay, Social Security and pensions, before income taxes. Inheritance and withdrawals are shown separately.</p>}
    {metric === 'spending' && <p>Includes healthcare and scheduled costs. Unassigned wages spent outside the plan are excluded.</p>}
    <Fold title="Annual figures" value={rows.length+(rows.length===1?' year':' years')} detail={measures[metric]}>
      <div className="cp-scroll" tabIndex={0} role="region" aria-label="Annual comparison">
        <table><Head title="Year" names={names} target={target}/>
          <tbody>{rows.map(row => <Row key={row.year} title={<>{yearCaption(row.year)}{metric==='total' && sales.filter(s=>s.year===row.year).map(s=><SaleAmount key={s.plan} sale={s}/>)}</>} values={names.map((_,i)=>row[letters[i]])} target={target}
            moneyField={moneyField} comparable={!real || report.sameStart}/>)}</tbody>
        </table>
      </div>
    </Fold>
  </section>;
}

function Explanation({bridge, target, real}) {
  const {net, factors} = bridge;
  const max = Math.abs(factors[0]?.value ?? 1);
  return <section className="cp-reasons">
    <h3>Why ending portfolio values differ</h3>
    <p>Plan {letters[target]} ends with <strong>{net ? money(Math.abs(net)) + (net > 0 ? ' more' : ' less') : 'the same balance'}</strong> {net ? 'than' : 'as'} Plan A, in {real ? 'today’s' : 'future'} dollars.</p>
    {factors.length ? <>
      <p>Positive amounts add to the difference. Negative amounts reduce it. Lower expenses appear as a positive amount.</p>
      <dl>
        {factors.map(({label,value})=><div key={label}>
          <dt>{label}</dt>
          <dd className={value<0 ? 'cp-minus' : 'cp-plus'}>
            <span aria-hidden="true" style={{width:Math.abs(value)*50/max+'%'}}/>
            <strong>{sign(value)}{money(Math.abs(value))}</strong>
          </dd>
        </div>)}
        <div className="cp-net"><dt>Net difference</dt><dd>{sign(net)}{money(Math.abs(net))}</dd></div>
      </dl>
      <p>Withdrawals fund the expenses shown and are counted only once. You can still have money in your accounts if some costs couldn’t be covered.</p>
      <Fold title="How the amounts fit together" value="What each line includes">
        <p>These are differences in projected cash flows. Income excludes payroll deductions and unassigned pay. Contributions include employer matches and additional contributions. Spending excludes the healthcare line shown separately.</p>
        <p>Growth and other effects is the remainder needed to match the ending portfolio values. It includes investment returns, timing, fees, changes in debt, transfers, interactions between assumptions, {real ? 'inflation adjustments, ' : ''}and rounding. The figures describe what changed without assigning a separate causal effect to each setting.</p>
      </Fold>
    </> : <p>No differences in the modeled totals after rounding.</p>}
  </section>;
}

function reveal(selector) {
  const field=document.querySelector('.cp-view '+selector);
  field?.focus({preventScroll:true});
  field?.scrollIntoView({block:'center'});
}

function MarketSummary({test, plans, target, samePeriod, onReport}) {
  const match=matchedResult(test,target,samePeriod);
  return <div className="cp-result">
    <div role="status">
      {match ? <>
        <strong>All bills paid: Plan A {match.rates[0]}, Plan {letters[target]} {match.rates[1]}</strong>
        <p>{match.message}</p><small>{match.caption}</small>
      </> : <small>{test.running ? 'Testing '+(test.done || 0)+' of ' : test.error || ''}
        {!test.error && <>500 matched markets, Plan {letters[test.source]} returns, no spending cuts</>}</small>}
      {plans.some(p=>p.display.retirementShockRate!=null) && <p>Matched markets replace the one-time retirement shock with simulated returns.</p>}
    </div>
    <div className="cp-actions print:hidden">
      <button className="primary-action" type="button" onClick={test.toggle}>{test.running?'Cancel market test':match?'Test again':
        plans.length===2?'Test both in the same markets':'Test all in the same markets'}</button>
      <button className="text-action" type="button" onClick={()=>reveal('.cp-market select')}>Full market test</button>
      <button className="text-action" type="button" onClick={()=>reveal('.cp-annual .pv-years select')}>Review selected year</button>
      <button className="text-action" type="button" onClick={onReport}>Open decision summary in Reports</button>
    </div>
  </div>;
}

function Results({plans,items,names,real,target,test,onReport,onOpenSetting,onPreview,forecastPreview}) {
  const [year,setYear]=useState(null);
  const a = plans[0];
  const b = plans[target];
  const changes = useMemo(() => baselineChanges(a.inputs,b.inputs), [a,b]);
  const valid = plans.every(plan => !plan.issue);
  const missing = plans.map(plan=>!plan.issue && !hasRetirementSpending(plan.inputs,plan.results));
  const report = useMemo(() => valid ? groupReport(plans,real,target) : null,[plans,valid,real,target]);
  const story = report && comparisonStory(plans,report,target,real);
  const notices = plans.flatMap((plan,i) =>
    buildReviewItems(plan.results?.summary.modelNotices,plan.inputs).map(review=>({i,review})));
  function editLink(i,destination,label) {
    const item=items[i];
    if (item.key==='preview') return <button type="button" className="text-action print:hidden" onClick={onPreview}>Open Retirement age &amp; spending</button>;
    if (item.key==='draft' && forecastPreview) return 'Choose Expected under Forecast before editing your plan.';
    return <button type="button" className="text-action print:hidden"
      aria-label={label+' in Plan '+letters[i]+', '+names[i]}
      onClick={()=>onOpenSetting(item,destination)}>{label} in Plan {letters[i]}</button>;
  }
  function reviewLinks(i,review) {
    const item=items[i];
    if (!review.targets.length || item.key==='preview' || (item.key==='draft' && forecastPreview))
      return editLink(i,{review:true},'Review details');
    const targets=review.targets.map(target=>({...target,name:[target.name,'Plan '+letters[i]].filter(Boolean).join(', ')}));
    return <ReviewActions item={{...review,targets}} onSetting={target=>onOpenSetting(item,target)}/>;
  }
  const couples = plans.some(p=>p.spouseAge != null);
  return <>
    {plans.map((plan,i) => plan.issue && <p className="notice" data-level="warning" role="alert" key={i}>
      <strong>{letters[i]}. {names[i]}</strong>. {plan.issue}{' '}
      {reviewLinks(i,buildReviewItems([plan.issue],plan.inputs)[0])}
    </p>)}
    {valid && <>
      <section className="comparison-story" aria-label="What you gain and give up">
        <h3>What would change if you chose Plan {letters[target]}?</h3>
        <div className="cp-summary" aria-live="polite">
          <div>Plan A<strong>{names[0]}</strong><span>{yearSpan(a.start,a.end,a.results)}</span></div>
          <div>Plan {letters[target]}<strong>{names[target]}</strong><span>{yearSpan(b.start,b.end,b.results)}</span></div>
          {report.samePeriod && <>
            <div>Ending portfolio value<strong>{difference(report.totals[0],report.totals[target])}</strong><span>{real?'Today’s dollars':'Future dollars'}</span></div>
            <div>Income tax and penalties<strong>{difference(report.taxes[0],report.taxes[target])}</strong><span>{real?'Today’s dollars':'Future dollars'}</span></div>
          </>}
        </div>
        {!missing.some(Boolean) && <MarketSummary test={test} plans={plans} target={target}
          samePeriod={report.samePeriod} onReport={()=>onReport(year ?? report.years.at(-1).year)}/>}
        <p>{story.join(' ')}</p>
        {changes.length > 1 && <small>These estimates include all the differences between the plans. Open “Different settings” below to see each one.</small>}
      </section>
      {missing.some(Boolean) && <div className="notice" data-level="warning">
        <strong>Enter everyday costs before comparing market tests.</strong>
        {missing.map((flag,i)=>flag && <p key={i}>Plan {letters[i]}. {names[i]}. {plans[i].display.baseExpenses
          ? 'Check that the spending categories cover your retirement years.'
          : 'Enter an annual budget or confirm $0 if you expect no everyday costs.'}{' '}
          {editLink(i,{budget:true},'Edit everyday costs')}</p>)}
      </div>}
      {report.unequalPeriods && <p className="notice" data-level="warning">These plans cover different years. Each result uses its own dates. Use plans with matching start and end years to compare totals and success rates.{real && ' Each plan uses its own start year for today’s dollars.'}</p>}
      <div className="cp-grid" tabIndex={0} role="region" aria-label="Plan outcomes"><table aria-label="Plan outcomes"><Head title="Projected outcomes" names={names} target={target}/>
        <tbody>
          <Row target={target} title="Plan years" values={plans.map(p => yearSpan(p.start,p.end,p.results))} format={number} comparable={false}/>
          <Row target={target} title={couples ? 'Primary retirement age' : 'Retirement age'} values={plans.map(p => p.retirementAge)} format={number}/>
          {couples && <Row target={target} title="Spouse retirement age" values={plans.map(p => p.spouseAge)} format={number}/>}
          <Row target={target} moneyField="baseExpenses" title={plans.some(p=>p.display.lifestyleBudget?.enabled) ? "Annual everyday budget before phases¹" : "Annual lifestyle budget¹"}
            values={plans.map((p,i) => missing[i] && !p.display.baseExpenses ? null : p.display.baseExpenses)} comparable={report.sameStart}/>
          <Row target={target} title="First year with a shortfall" values={plans.map((p,i) => p.gap != null ? yearLabel(p.gap,p.results) : missing[i] ? 'Check everyday costs' : 'None')} format={number} comparable={false}/>
          <Row target={target} title="Total still needed" moneyField="unmetCashFlow" values={report.gaps} comparable={report.samePeriod}/>
          <Row target={target} title="Taxes over plan²" moneyField="fullYearTax" values={report.taxes} comparable={report.samePeriod}/>
          <Row target={target} title="Healthcare in retirement" moneyField="medical" values={report.medical} comparable={report.samePeriod}/>
          <Row target={target} title="Total account withdrawals" moneyField="grossWithdrawal" values={report.withdrawals} comparable={report.samePeriod}/>
          <Row target={target} title="Ending portfolio value" values={report.totals} comparable={report.samePeriod} highlight/>
        </tbody>
      </table></div>
      <p>¹ Today’s dollars, excluding healthcare. ² Includes income tax on wages and modeled penalties, excluding payroll tax. Projected totals use {real ? 'today’s' : 'future'} dollars. Healthcare includes modeled retirement medical expenses. Separate long-term care costs are part of other spending.</p>
      {couples && <p>For couples, we show the primary person’s age first, then the spouse’s.</p>}
      {notices.length > 0 && <Fold title="Assumptions to review" value={notices.length+(notices.length===1?' assumption':' assumptions')}>
        <ul>{notices.map(({i,review}) => <li key={i+'-'+review.id}>
          Plan {letters[i]}: {review.message} {reviewLinks(i,review)}
        </li>)}</ul></Fold>}
    </>}
    <Fold className="cp-diff" title="Different settings" value={changes.length ? changes.length+(changes.length===1?' setting':' settings') : 'None'}
      detail={'Plan '+letters[target]+' compared with Plan A'}>
      {changes.length ? <div className="cp-scroll" tabIndex={0} role="region" aria-label="Changed settings">
        <table><thead><tr><th scope="col">Setting</th>
          {[0,target].map(i=><th scope="col" key={i} className={classFor(i)}>{letters[i]}: {names[i]}</th>)}
        </tr></thead>
          <tbody>{changes.map(c => <tr key={c.path}><th scope="row">{c.label}</th>
            {[0,target].map(i=>{
              const item=items[i];
              const destination=item.key==='preview' || (item.key==='draft' && forecastPreview)
                ? null : differenceTarget(c.path,plans[i].inputs);
              return <td key={i}>{settingLabel(c.path,i===0 ? c.before : c.after,plans[i].inputs)}
                {destination && <button type="button" className="text-action print:hidden"
                  aria-label={'Open Plan '+letters[i]+' to edit '+c.label+' in '+names[i]}
                  onClick={()=>onOpenSetting(item,destination)}>Open Plan {letters[i]} to edit</button>}
              </td>;
            })}</tr>)}</tbody>
        </table>
      </div> : <p>The settings match.</p>}
    </Fold>
    {valid && <>
      <AnnualComparison report={report} plans={plans} names={names} real={real} target={target}
        selectedYear={year} onSelectYear={setYear}/>
      {report.bridge && <Explanation bridge={report.bridge} target={target} real={real}/>}
      {!missing.some(Boolean) && <MarketTest plans={plans} names={names} target={target} samePeriod={report.samePeriod} test={test}/>}
    </>}
  </>;
}

export default function ComparePlans({saved,review,real,onEdit,onSave,onReport,onPreview,onOpenSetting,forecastPreview}) {
  const {choices,items,plans,keys,target,select:setSelected,setFocus,test,expired}=review;
  if (!expired && plans.length < 2) return <section className="cp-view">
    <h3>{saved.length ? 'Try a second version' : 'Save your first plan'}</h3>
    <p>{saved.length ? 'Change a setting such as retirement age, then return here to compare your edits with the saved plan. Choose Plan actions → Save a copy to keep both.' :
      'Enter your information and save a plan. Then change a setting and return here to compare the two versions.'}</p>
    <button type="button" className="primary-action" onClick={onSave || onEdit}>{onSave ? 'Save a copy' : 'Edit my plan'}</button>
  </section>;
  const next = choices.find(option=>!keys.includes(option.key));
  const swap = () => setSelected(keys.map((key,i)=>i === target ? keys[0] : i ? key : keys[target]));
  return <div className={`cp-view cp-count-${plans.length}`}>
    <h2 className="cp-print-title">Compare plans in {real ? 'today’s dollars' : 'future dollars'}</h2>
    <div className="cp-choices print:hidden">
      {items.map((item,i) => <label key={i} className={classFor(i)}>Plan {letters[i]}
        <select value={item.key} onChange={event => setSelected(keys.map((key,j) => i === j ? event.target.value : key))}>
          {choices.map(option => <option key={option.key} value={option.key} disabled={option.expired || (item.key !== option.key && keys.includes(option.key))}>{option.label}</option>)}
        </select>
      </label>)}
    </div>
    {expired ? <>
      <p className="notice" data-level="warning" role="alert">The preview expired when the plan changed. {next
        ? 'Choose a replacement for Plan '+letters[keys.indexOf('preview')]+' above or start a new preview.'
        : 'Start a new preview in Retirement age & spending.'}</p>
      <div className="cp-actions print:hidden">
        <button className="secondary-action" onClick={onPreview}>Open Retirement age &amp; spending</button>
        {items.length>2 && <button className="secondary-action" onClick={()=>{setSelected(keys.filter(key=>key!=='preview'));setFocus(1);}}>Remove expired preview</button>}
      </div>
    </> : <>
    <div className="cp-actions print:hidden">
      {next && items.length < 4 && <button className="secondary-action" onClick={()=>{setSelected([...keys,next.key]);setFocus(keys.length);}}>+ Add plan</button>}
      {items.length > 2 && <button className="secondary-action" onClick={()=>{setSelected(keys.slice(0,-1));setFocus(Math.min(target,items.length-2));}}>Remove Plan {letters[items.length-1]}</button>}
      <button className="secondary-action" onClick={swap}>{items.length === 2 ? 'Swap plans' : 'Swap A and '+letters[target]}</button>
      {items.length > 2 && <label>Show difference from A
        <select value={target} onChange={e=>setFocus(Number(e.target.value))}>
          {items.slice(1).map((item,i)=><option key={item.key} value={i+1}>{letters[i+1]}: {item.label}</option>)}
        </select>
      </label>}
    </div>
    <p className="print:hidden">Choosing plans here leaves your saved plans and current edits untouched. Differences show Plan {letters[target]} minus Plan A.</p>
    <Results key={JSON.stringify(keys)} plans={plans} names={items.map(item=>item.label)} real={real} target={target}
      test={test} onReport={onReport} items={items} onOpenSetting={onOpenSetting} onPreview={onPreview} forecastPreview={forecastPreview}/>
    </>}
  </div>;
}
