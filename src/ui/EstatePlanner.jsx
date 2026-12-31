import { confirmAction } from './confirmAction.js';
import { useId, useRef, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from './ChartTooltip.jsx';
import { homeSaleFor, saleDetail } from './homeSale.js';
import { SaleAmount, SaleNotice } from './HomeSale.jsx';
import { selectedYearLine, saleMarker, inheritanceMarkers } from './saleMarker.jsx';
import { InheritanceNotice } from './InheritanceNotice.jsx';
import { inheritancesFor } from './inheritance.js';
import { MoneyYearPanel } from './MoneyYearPanel.jsx';
import { yearLabel, yearTick } from './yearLabels.js';
import { estateSteps } from './estateSteps.js';
import { PORTFOLIO_KEYS } from './accountPalette.js';
import { estateDefaults, estateError, estateReport, setEstate } from '../finance/estate.js';
import { hasSettingsChanges } from './saveState.js';
import { COST_SECTIONS } from './navigation.js';
import { EditSummary } from './EditSummary.jsx';
import { revealSection } from './revealSection.js';
import './EstatePlanner.css';

const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const compact=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:1,notation:'compact'});
const money=n=>dollars.format(n);
const number=s=>s===''?'':Number(s);

function Projection({rows,onPick,row,setYear,real,sale,deposits}) {
  const gifts=inheritanceMarkers(deposits);
  return <section data-jump="estate-years">
    <h3>How the amount changes over time</h3>
    <p>Each year shows what you could leave behind at that point. We deduct gifts and settlement costs once for the year you choose.</p>
    <div className="estate-key"><span>For beneficiaries</span><span>After a decline</span><span>Goal</span></div>
    <MoneyYearPanel legend={<><SaleNotice sale={sale} onSelect={setYear}/><InheritanceNotice deposit={deposits} onSelect={setYear}/></>} title="Estimated legacy" rows={rows} year={row.year} pick={setYear} real={real}
      fields={[['For beneficiaries',money(row.available)],['After a decline',money(row.downside)],['Goal',row.target?money(row.target):'Not set']]}
      onYear={onPick} link={'See the estimate for '+yearLabel(row.year,row)}>
    <div className="estate-chart">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={rows} margin={{top:8+gifts.space,right:22,left:0,bottom:0}} accessibilityLayer aria-label="Estimated legacy by year"
          onClick={point=>{if (point?.activeLabel!=null) setYear(Number(point.activeLabel));}}>
          <CartesianGrid vertical={false} stroke="var(--line-soft)"/>
          <XAxis dataKey="year" minTickGap={22} interval="preserveStartEnd" tickFormatter={year=>yearTick(year,rows)} tick={{fontSize:12,fill:'var(--ink-muted)'}}/>
          <YAxis width={68} tickFormatter={value=>compact.format(value)} tick={{fontSize:12,fill:'var(--ink-muted)'}}/>
          <Tooltip content={<ChartTooltip lines deposits={deposits} sales={[sale]}/>} formatter={money} labelFormatter={year=>yearLabel(year,rows)+', '+(real?'today’s dollars':'future dollars')} isAnimationActive={false}/>
          <Line dataKey="available" name="For beneficiaries" stroke="var(--chart-comparison)" dot={rows.length===1} strokeWidth={2.5} isAnimationActive={false}/>
          <Line dataKey="downside" name="After a decline" stroke="var(--chart-range)" dot={rows.length===1} strokeDasharray="5 3" strokeWidth={2} isAnimationActive={false}/>
          <Line dataKey="target" name="Goal" stroke="var(--interactive)" dot={rows.length===1} strokeDasharray="3 4" strokeWidth={2} isAnimationActive={false}/>
          {selectedYearLine(row.year)}
          {saleMarker(sale)}
            {gifts.lines}
        </LineChart>
      </ResponsiveContainer>
    </div>
    </MoneyYearPanel>
    <details>
      <summary>Annual estimates</summary>
      <div role="region" aria-label="Annual estate estimates" tabIndex={0} className="estate-scroll">
        <table><thead><tr><th>Year</th><th>Net estate</th><th>Charity</th><th>For beneficiaries</th><th>After a decline</th><th>Goal</th></tr></thead>
          <tbody>{rows.map(row=><tr key={row.year}>
            <th scope="row"><button className="text-action" type="button" onClick={()=>onPick(row.year)}>{yearLabel(row.year,row)}</button>{sale?.year===row.year && <SaleAmount sale={sale}/>}</th>
            {['net','charity','available','downside','target'].map(key=><td key={key}>{money(row[key])}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
    </details>
  </section>;
}

// Locate the entry behind the validator's first message, including the
// second of two duplicate nicknames or the share that takes the sum over 100%.
function estateCorrection(draft,issue,invalid) {
  if (!issue) return {};
  const defaults=estateDefaults();
  if (invalid) {
    const key=Object.keys(defaults).find(key=>key!=='beneficiaries' &&
      estateError({...defaults,[key]:draft[key]})===issue);
    const labels={target:'goal',homeValue:'home value',costs:'settlement costs',charity:'charitable gift',
      homeGrowth:'home growth',exitRate:'tax on deferred funds',feeRate:'additional fees',shock:'investment decline'};
    return {key,action:'Edit '+labels[key]};
  }
  const index=draft.beneficiaries.findIndex((_,i)=>estateError({...defaults,
    beneficiaries:draft.beneficiaries.slice(0,i+1)})===issue);
  if (index<0) return {};
  const names=draft.beneficiaries.slice(0,index+1).map(({label})=>({label,percent:1}));
  return estateError({...defaults,beneficiaries:names})
    ? {key:'label'+index,action:'Edit beneficiary '+(index+1)}
    : {key:'percent'+index,action:'Edit share '+(index+1)};
}

function Split({settings,change,allocation,issue,correction,errorId}) {
  // setEstate trims names for storage. Preserve spaces while typing a nickname.
  const [typing,setTyping]=useState(null);
  const list=settings.beneficiaries;
  const assign=beneficiaries=>change({beneficiaries});
  const edit=(index,patch)=>assign(list.map((row,i)=>i===index?{...row,...patch}:row));
  const total=list.reduce((sum,item)=>sum+Number(item.percent),0);
  return <section data-jump="beneficiaries">
    <h3>Divide the remaining amount</h3>
    <p>Divide what’s left after your charitable gift. Use nicknames because they appear in saved plans and exports. Changing these shares leaves your actual beneficiaries and accounts untouched.</p>
    {list.map(({label,percent},i)=><div className="estate-recipient" key={i}>
      <label>Beneficiary {i+1}<input {...correction('label'+i)} type="text" maxLength={60} value={typing?.index===i?typing.label:label}
        onChange={e=>{setTyping({index:i,label:e.target.value});edit(i,{label:e.target.value});}}
        onBlur={()=>setTyping(null)}/></label>
      <label>Share (%)<input {...correction('percent'+i)} type="number" aria-label={'Share (%) '+(i+1)} min={0} max={100} step="any" value={percent} onChange={e=>edit(i,{percent:number(e.target.value)})}/></label>
      <strong>{allocation ? money(allocation.allocations[i].amount) : '—'}</strong>
      <button className="text-action" type="button" aria-label={'Remove beneficiary '+(i+1)} onClick={()=>assign(list.filter((_,j)=>i!==j))}>Remove</button>
    </div>)}
    <div className="estate-actions">
      <button className="text-action" type="button" disabled={list.length>=50}
        onClick={()=>assign([...list,{label:'',percent:total<100?Number((100-total).toFixed(6)):''}])}>+ Add beneficiary</button>
      {list.length>1 && <button className="text-action" type="button" onClick={()=>{
        const share=Math.floor(10000/list.length);
        assign(list.map((item,i)=>({...item,percent:(i===list.length-1 ? 10000-share*i : share)/100})));
      }}>Split equally</button>}
      {allocation && <b>{money(allocation.unallocated)} unassigned</b>}
    </div>
    {issue && <p id={errorId} role="alert" className="notice" data-level="problem">{issue}</p>}
  </section>;
}

function Estimate({sale,row,balances,shared,settings,real,onYear,onGo,onHomeValue,onGoal}) {
  const gap=row.margin;
  const hasGoal=settings.target>0;
  const status=!row.funded?<>Your income and portfolio may fall short of expenses.{' '}
    <button type="button" className="text-action print:hidden" onClick={()=>onGo({tab:'plan'})}>Open Summary</button></>
    :row.net<0?'Your debts and costs could exceed what you own by '+money(-row.net)+'.'
    :row.charity<row.requestedGift?'The charitable gift falls short by '+money(row.requestedGift-row.charity)+'.'
    :!hasGoal?'How much would you like to leave behind? Enter a goal to see how close you are.'
    :row.goalsMet?'You could meet your goal with '+money(gap)+' to spare.'
    :money(-gap)+' below the legacy goal.';
  const steps=estateSteps(row);
  return <>
    <div className="estate-highlight">
      <p>End of {yearLabel(row.year,row)}, in {real?'today’s dollars':'future dollars'}</p>
      <dl className="estate-metrics">
        <div><dt>For beneficiaries</dt><dd>{money(row.available)}</dd></div>
        <div><dt>Legacy goal</dt><dd>{hasGoal?money(row.target):<>
          <span className="hidden print:inline">Not set</span>
          <button type="button" className="text-action print:hidden" onClick={onGoal}>Enter a goal</button>
        </>}</dd></div>
        <div><dt>Charitable gift</dt><dd>{money(row.charity)}</dd></div>
        <div><dt>After a {settings.shock}% investment decline</dt><dd>{money(row.downside)}</dd></div>
      </dl>
      <p className="estate-status" role="status">{status}</p>
      {settings.shock>0 && !PORTFOLIO_KEYS.some(key=>key!=='cash' && balances[key]>0) &&
        <p>The estimate stays the same because no investments remain at year-end. The decline leaves cash and property values unchanged.</p>}
      {row.funded && row.goalsMet && !row.downsideMet && <p>The decline leaves too little for the same costs, gift or legacy goal.</p>}
      {!settings.homeValue && row.mortgage>0 && <p role="alert" className="notice" data-level="problem">We’ve subtracted your mortgage, but your home value is still $0. Enter what your home is worth so we can include your equity.{' '}
        <button type="button" className="text-action print:hidden" onClick={onHomeValue}>Enter home value</button></p>}
    </div>
    <details>
        <summary>How the estimate was calculated for {yearLabel(row.year,row)}</summary>
      <p>Read from the top down. Each step adds to or subtracts from what you could leave. Amounts are rounded to the nearest dollar.</p>
      <dl className="estate-steps">{steps.map(({label,value,total,left,width,zero})=>
        <div key={label} className={total?'estate-total':''}>
          <dt>{label}</dt>
          <dd>
            <span aria-hidden="true" className="estate-track">
              <i style={{left:zero+'%'}}/>
              <b style={{left:left+'%',width:width+'%',background:total?'var(--chart-comparison)':value<0?'var(--chart-milestone)':'var(--chart-savings)'}}/>
            </span>
            <span>{!total && value>0?'+':''}{money(value)}</span>
          </dd>
        </div>)}
      </dl>
      {shared.saleYear>0 && row.year>=shared.saleYear && <p>{sale && <>Home sale, {sale.date}: {saleDetail(sale)}. </>}The main home and mortgage are no longer counted here.</p>}
      <div className="estate-actions">
        <button className="text-action" type="button" onClick={()=>onYear(row.year,'accounts')}>See accounts in {yearLabel(row.year,row)}</button>
        <button className="text-action" type="button" onClick={()=>onGo({tab:'budget',section:COST_SECTIONS[0]})}>Edit mortgage and home sale in Spending</button>
        <button className="text-action" type="button" onClick={()=>onGo({tab:'property'})}>Edit additional properties in Spending</button>
      </div>
    </details>
  </>;
}

function Planner({inputs,shared,results,real,onGo,onYear,onApply,onSave,year,setYear,initialEstate,incomplete,onIncomplete,saveAction}) {
  const draft=incomplete ?? shared.estatePlan ?? estateDefaults();
  const picker=useRef(null);
  const home=useRef(null);
  const goal=useRef(null);
  const errorId=useId();
  const issue=estateError(draft);
  const financial={...draft,beneficiaries:[]};
  const invalid=estateError(financial);
  const {key:keyToFix,action}=estateCorrection(draft,issue,invalid);
  const correction=key=>keyToFix===key ? {'aria-invalid':true,'aria-describedby':errorId,'data-estate-correction':''} : {};
  const fix=keyToFix && <button type="button" className="text-action" onClick={event=>{
    const target=event.currentTarget.closest('.estate-view').querySelector('[data-estate-correction]');
    revealSection(target?.closest('label'),true);
  }}>{action}</button>;
  const preview=issue?financial:draft;
  const plan=invalid?null:setEstate(inputs,preview);
  const sale=homeSaleFor(inputs,results,real);
  const report=plan && estateReport(plan,results,real);
  const row=report?.rows.find(item=>item.year===year) ?? report?.last;
  const change=patch=>{
    const next={...draft,...patch};
    // An incomplete row must stay editable without invalidating the retirement projection.
    if (estateError(next)) return onIncomplete(next);
    onIncomplete(null);
    // A plan without estate settings stays unconfigured when all edits are undone.
    const undo=!initialEstate && !hasSettingsChanges(next,estateDefaults());
    onApply(setEstate(inputs,undo ? null : next));
  };
  const field=(key,label,max=1e12,min=0)=><label ref={key==='homeValue' ? home : key==='target' ? goal : null}>{label}
    <input {...correction(key)} type="number" min={min} max={max} step="any" value={label.includes('($)') ? draft[key] || '' : draft[key]} onChange={e=>change({[key]:label.includes('($)') ? Number(e.target.value) : number(e.target.value)})}/>
  </label>;
  return <div className="estate-view">
    <section>
      <h3>What could you leave behind?</h3>
      <p>Choose a year to estimate what your household could pass on after debt, taxes, costs and giving. These settings affect this estimate only. They do not change retirement withdrawals or spending.</p>
      <div className="estate-fields">
        <label>Year to review<select ref={picker} value={year} onChange={e=>setYear(Number(e.target.value))}>
          {results.yearlyData.map(r=><option key={r.year} value={r.year}>{yearLabel(r.year,r)}</option>)}
        </select></label>
        {field('target','Goal for beneficiaries ($)')}
        {field('charity','Gift to charity ($)')}
      </div>
      <p>Enter amounts in today’s dollars. The goal is the total for all beneficiaries after the charitable gift.</p>
      <details>
        <EditSummary>Home value, estimated taxes, settlement costs and investment decline</EditSummary>
        <div className="estate-fields">
        {field('homeValue','Main home value today ($)')}
        {field('homeGrowth','Annual home growth (%)',100,-100)}
        {field('exitRate','Tax on deferred funds (%)',100)}
        {field('costs','Fixed settlement costs ($)')}
        {field('feeRate','Additional fees (%)',100)}
        {field('shock','Investment decline (%)',100)}
      </div>
      <p>Fees use the positive estate value after estimated tax and debt, before fixed costs. A decline reduces noncash financial assets once at year-end. Earlier returns and home values stay unchanged.</p>
      </details>
      {invalid ? <p id={errorId} role="alert" className="notice" data-level="problem">{invalid} {fix}</p> : !row ? <p role="alert" className="notice" data-level="problem">We couldn’t finish the estimate. Check the home growth rate and the years in your plan.{' '}
        <button type="button" className="text-action" onClick={()=>onGo({tab:'settings',page:'basics'})}>Edit plan dates</button></p> :
        <Estimate sale={sale} row={row} balances={results.yearlyData.find(item=>item.year===row.year)}
          onHomeValue={()=>revealSection(home.current,true)}
          onGoal={()=>revealSection(goal.current,true)}
          settings={draft} shared={shared} real={real} onYear={onYear} onGo={onGo}/>}
    </section>
    <Split settings={draft} change={change} allocation={!issue && row} issue={!invalid && issue} {...{correction,errorId}}/>
    <section data-jump="save-legacy">
      <h3>Keep these assumptions</h3>
      <p>{issue?<>{invalid?'Correct the estate assumption before saving.':'Correct the beneficiary details before saving.'} {!invalid && fix}</>
        :!shared.estatePlan?'Enter your own assumptions or use the defaults to include this estimate in your plan.'
        :saveAction?<>Choose <strong>{saveAction}</strong> at the top to keep these assumptions and beneficiary shares.</>
        :'Your saved plan includes these assumptions and beneficiary shares.'}</p>
      <div className="estate-actions">
        {!shared.estatePlan && <button className="text-action" type="button" disabled={!!issue || !row} onClick={()=>onApply(plan)}>Use default assumptions</button>}
        <button className="text-action" type="button" disabled={!!issue || !row} onClick={()=>onSave(plan,'Legacy goal')}>Save as new plan</button>
        {(shared.estatePlan || incomplete) && <button className="text-action" type="button" onClick={async()=>{
          if (await confirmAction('Remove these assumptions and beneficiary shares from your current plan?')) {
            onIncomplete(null);
            onApply(setEstate(inputs,null));
          }
        }}>Clear estate assumptions</button>}
      </div>
    </section>
    {report && <Projection sale={sale} deposits={inheritancesFor(inputs,results,real)} rows={report.rows} {...{row,setYear,real}} onPick={value=>{
      setYear(value);
      const select=picker.current;
      select?.scrollIntoView({block:'center'});
      select?.focus({preventScroll:true});
    }}/>}
    <section>
      <h3>What this estimate assumes</h3>
      <p>You can adjust the estimated tax rate. As in Roth conversions, it applies to pre-tax workplace balances and the amounts in traditional IRAs and inherited accounts above the after-tax contributions you’ve recorded. HSA, brokerage and Roth balances use their projected values. Separate estate taxes, sales costs and beneficiary-specific taxes are excluded unless you allow for them in costs.</p>
      <p>Main home growth here estimates unsold equity only. After a planned sale, the projection already includes net proceeds. Add the value of the main home only once. Additional properties and loans use their projected balances.</p>
      {inputs.mode==='couple' && <p>Figures cover the remaining household assets together. Transfers already modeled between spouses are reflected in the balances. Assets excluded from the household after a death stay excluded.</p>}
      <p>This estimate assumes your assets could pass to others at year-end. It’s for planning only. It won’t create a will or change any instructions on your accounts.</p>
    </section>
  </div>;
}

export function EstatePlanner(props) {
  const {inputs,results,onGo}=props;
  const [selected,setYear]=useState(null);
  const shared=inputs.mode==='couple'?inputs.couple.shared:inputs;
  if (!results.summary.calculationValid || !results.yearlyData.length) return <div className="estate-view">
    <section><h3>Check the plan before estimating a legacy</h3>
      <p>{results.summary.blockers?.[0]?.message || results.summary.modelNotices?.[0] || 'Check your plan details so we can finish this estimate.'}</p>
      <button className="text-action" type="button" onClick={()=>onGo({tab:'history'})}>Open Things to check</button>
    </section>
  </div>;
  const year=results.yearlyData.some(r=>r.year===selected)?selected:results.yearlyData.at(-1).year;
  return <Planner shared={shared} year={year} setYear={setYear} {...props}/>;
}
