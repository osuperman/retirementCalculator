import { confirmAction } from './confirmAction.js';
import { useId, useRef, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { ChartTooltip } from './ChartTooltip.jsx';
import { SaleAmount } from './HomeSale.jsx';
import { OptionChart } from './OptionChart.jsx';
import { dollarAxis } from './dollarAxis.jsx';
import { largestChange } from './projectionView.js';
import { baselineChanges } from './baselineChanges.js';
import { localDate } from './trackingStore.js';
import { captureSnapshot, comparisonRows, money, projectionFigures, saveBalance } from './trackingModel.js';
import { TrackingPanel } from './TrackingPanel.jsx';
import { BalanceReview } from './BalanceReview.jsx';
import { Fold } from './SectionRow.jsx';
import { hasSeparateCards, separateCardNote } from './balanceReview.js';
import { yearLabel, yearSpan, yearTick, ageLabel } from './yearLabels.js';

const signed=n=>n==null?'—':(n>=.5?'+':'')+money(n);
const actual=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const change=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',signDisplay:'exceptZero'});
const dateText=stamp=>new Date(stamp).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
const yearEnd=(projection,date)=>projection?.years.find(row=>row.year===Number(date.slice(0,4)))?.total;
const chartDate=time=>new Date(time).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'});

function comparisonDate(year,first,second) {
  const other=ageLabel(year,second.inputs);
  const date=yearLabel(year,first.inputs);
  return other && other!==ageLabel(year,first.inputs)?date+' vs. '+other:date;
}

function settingValue(path,value,plan) {
  return /year$/i.test(path) && /^\d{4}$/.test(value)?yearLabel(value,plan.inputs):value;
}

function BalanceMark({cx,cy,dataKey,stroke}) {
  if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;
  // Leave both projections visible even if they land on the same amount.
  if (dataKey==='plan') return <rect x={cx-7} y={cy-7} width={14} height={14} stroke={stroke} strokeWidth={2} fill="none"/>;
  return <circle cx={cx} cy={cy} r={dataKey==='recorded'?4:5} stroke={stroke} strokeWidth={2} fill={dataKey==='recorded'?stroke:'none'}/>;
}

function BalanceChart({balances,open,snapshot}) {
  // A statement and a projection can share a calendar year without sharing a date.
  const dates=new Map(balances.map(({date,amount})=>[date,{date,recorded:amount}]));
  for (const {date} of balances) {
    const end=date.slice(0,4)+'-12-31';
    const plan=yearEnd(open,end);
    const saved=yearEnd(snapshot,end);
    if (plan!=null || saved!=null) dates.set(end,{...dates.get(end),date:end,plan,saved});
  }
  const rows=Array.from(dates.values(),row=>({...row,time:Date.parse(row.date)})).sort((a,b)=>a.time-b.time);
  const dateTick=time=>{
    const row=rows.find(point=>point.time===time);
    if (row?.plan==null && row?.saved==null) return chartDate(time);
    const year=Number(row.date.slice(0,4));
    return 'Dec 31, '+yearTick(year,row.plan==null?snapshot.inputs:open.inputs);
  };
  const projectedValue=(value,name,item)=>{
    const {date}=item.payload;
    const source=item.dataKey==='saved'?snapshot:open;
    return [actual.format(value),item.dataKey==='recorded'?name:name+', '+ageLabel(date.slice(0,4),source.inputs)];
  };
  const series=[
    ['recorded','Recorded balance','var(--account-taxable)'],
    ['plan','Current plan, Dec 31','var(--chart-savings)'],
    ['saved','Snapshot, Dec 31','var(--chart-comparison)','6 4'],
  ].filter(([key])=>rows.some(row=>row[key]!=null));
  const shown=series.map(([key])=>key);
  return <>
    <div className="track-key">{series.map(([key,name,color])=>
      <span key={key}><b aria-hidden="true" style={{color}}>{key==='recorded'?'●':key==='plan'?'□':'○'}</b> {name}</span>)}</div>
    <div className="track-chart" role="group" aria-label="Recorded balances and available year-end projections. Exact values follow.">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={rows} accessibilityLayer aria-label="Recorded balances and year-end projections" margin={{top:22,right:16,bottom:0,left:64}}>
          <CartesianGrid vertical={false} syncWithTicks stroke="var(--line)"/>
          <XAxis dataKey="time" type="number" domain={rows.length===1?[rows[0].time-1,rows[0].time+1]:['dataMin','dataMax']} ticks={rows.map(row=>row.time)}
            tickFormatter={dateTick} minTickGap={22} interval="preserveEnd" tick={{fontSize:14,fill:'var(--ink-secondary)'}} tickLine={false}/>
          {dollarAxis(rows,shown,[],4)}
          <Tooltip content={<ChartTooltip lines/>} isAnimationActive={false} labelFormatter={chartDate} formatter={projectedValue}/>
          {series.map(([key,name,color,dash])=><Line key={key} name={name} dataKey={key}
            stroke={color} strokeDasharray={dash} strokeWidth={2.5} connectNulls isAnimationActive={false}
            dot={<BalanceMark dataKey={key} stroke={color}/>}/>)}
        </LineChart>
      </ResponsiveContainer>
    </div>
  </>;
}

function ForecastBalance({plan,date}) {
  const value=yearEnd(plan,date);
  return <td>{money(value)}{value!=null && <small>{yearLabel(date.slice(0,4),plan.inputs)}</small>}</td>;
}

function Balances({group,update,open,snapshot,inputs}) {
  const [edit,setEdit]=useState(null);
  const [error,warn]=useState('');
  const [shown,show]=useState(null);
  const detailId=useId();
  const opener=useRef(null);
  const detail=useRef(null);
  const {balances}=group;
  const active=balances.find(row=>row.date===edit);
  const separateCards=active?active.separateCards:hasSeparateCards(inputs);
  const recorded=balances.find(row=>row.date===shown && row.accounts);
  function save(event) {
    event.preventDefault();
    const fields=Object.fromEntries(new FormData(event.currentTarget));
    try {
      const next=saveBalance(balances,{...fields,separateCards},edit);
      if (update({balances:next},edit?'Balance updated.':'Balance recorded.')) {
        if (edit && shown===edit) show(fields.date);
        event.currentTarget.reset();
        warn('');
        setEdit(null);
      }
    } catch (err) {
      warn({message:err.message, duplicate:balances.some(row=>row.date===fields.date && row.date!==edit)});
    }
  }
  async function remove(date) {
    if (!await confirmAction('Delete the balance and note recorded for '+date+'?')) return;
    if (update({balances:balances.filter(row=>row.date!==date)},'Balance removed.')) {
      if (edit===date) setEdit(null);
      if (shown===date) show(null);
    }
  }
  return <section className="track-section track-balances">
    <h3>Actual portfolio values</h3>
    <p>If you already have a total, record it here. Leave out real estate and use the amounts as shown, without adjusting for inflation. Recording a balance here won’t change your plan.</p>
    <p>{separateCards ? separateCardNote : 'Subtract only the combined credit card balance. Leave out cards and other debts listed individually in Your loans.'}</p>
    {active?.accounts && <p>The total comes from the recorded accounts. You can edit the date and note here.</p>}
    <form key={edit || 'new'} onSubmit={save} onChange={()=>warn('')}>
      <div className="track-entry">
        <label>Balance date<input type="date" name="date" required max={localDate()} defaultValue={active?.date || localDate()}/></label>
        <label>Portfolio value ($)<input type="number" name="amount" step=".01" required readOnly={!!active?.accounts} autoFocus={!!active} defaultValue={active?.amount}/></label>
        <label>Balance note (optional)<input name="note" maxLength={400} defaultValue={active?.note}/></label>
      </div>
      <div className="track-buttons">
        <button className="primary-action">{active?'Update balance':'Record balance'}</button>
        {active && <button className="text-action" type="button" onClick={()=>{setEdit(null);warn('');}}>Cancel edit</button>}
      </div>
      {error && <p role="alert" className="notice" data-level="problem">{error.message}{' '}
        <button type="button" className="text-action" onClick={e=>e.currentTarget.form.elements.namedItem('date').focus()}>Edit balance date</button>
        {!active?.accounts && !error.duplicate && <button type="button" className="text-action"
          onClick={e=>e.currentTarget.form.elements.namedItem('amount').focus()}>Edit portfolio value</button>}
      </p>}
    </form>
    {balances.length>0 && <>
      <BalanceChart {...{balances,open,snapshot}}/>
      <div className="track-scroll" role="region" aria-label="Recorded balances" tabIndex={0}>
        <table>
          <thead><tr><th>Date</th><th>Actual</th><th>Change since prior entry</th><th>Current plan at year end</th>
            {snapshot && <th>Snapshot at year end</th>}<th>Actions</th></tr></thead>
          <tbody>{balances.map((row,i)=><tr key={row.date}>
            <th>{row.date}{row.note && <small>{row.note}</small>}
              {row.separateCards && <small>Individual cards excluded</small>}
              {row.accounts && <button className="text-action br-show" aria-controls={detailId} aria-expanded={shown===row.date}
                aria-label={'View balances for '+row.date} onClick={event=>{
                  if (shown===row.date) return show(null);
                  opener.current=event.currentTarget;
                  show(row.date);
                  requestAnimationFrame(()=>{
                    detail.current?.focus({preventScroll:true});
                    detail.current?.scrollIntoView({block:'center'});
                  });
                }}>{shown===row.date?'Hide balances':'View balances'}</button>}
            </th>
            <td>{actual.format(row.amount)}</td><td>{balances[i+1] ? change.format(row.amount-balances[i+1].amount) : '—'}</td>
            <ForecastBalance plan={open} date={row.date}/>
            {snapshot && <ForecastBalance plan={snapshot} date={row.date}/>}
            <td><button className="text-action" aria-label={'Edit balance '+row.date} onClick={()=>{setEdit(row.date);warn('');}}>Edit</button>{' '}
              <button className="text-action destructive-action track-remove" aria-label={'Delete balance '+row.date} onClick={()=>remove(row.date)}>Delete</button></td>
          </tr>)}</tbody>
        </table>
      </div>
      <div id={detailId} hidden={!recorded} className="recorded-accounts">
        {recorded && <>
          <h4 ref={detail} tabIndex={-1}>Balances recorded on {recorded.date}</h4>
          {recorded.separateCards && <p>{separateCardNote}</p>}
          <dl>
            {recorded.accounts.map(a=><div key={a.id}><dt>{a.debt?'Less ':''}{a.label}</dt><dd>{actual.format(a.amount)}</dd></div>)}
            <div><dt>Portfolio value</dt><dd>{actual.format(recorded.amount)}</dd></div>
          </dl>
          <button className="text-action" onClick={()=>{show(null);opener.current?.focus();}}>Close balances</button>
        </>}
      </div>
      <p>Your balance is for the day you chose. The estimate is for December 31, so a midyear statement covers a different period. Deposits and withdrawals also affect the change. A dash means there’s no figure to compare.</p>
    </>}
  </section>;
}

function SnapshotComparison({first,second,onYear}) {
  const [year,pick]=useState(null);
  const rows=comparisonRows(first,second);
  // Do not recalculate older snapshots using today's projection rules.
  const deposits=[first,second].flatMap(snapshot=>(snapshot.deposits??[])
    .filter(d=>rows.some(r=>r.year===d.year)).map(d=>({...d,plan:snapshot.title})));
  const sales=[first,second].flatMap(({inputs,title})=>{
    const plan=inputs.mode==='couple'?inputs.couple.shared:inputs;
    const year=plan.saleYear;
    return rows.some(r=>r.year===year) ? [{year,date:yearLabel(year,inputs),amount:plan.netProceeds ?? 0,real:false,plan:title}] : [];
  });
  const last=rows.at(-1);
  const largest=largestChange(rows);
  const current=rows.find(row=>row.year===year) || last;
  const changes=baselineChanges(first.inputs,second.inputs);
  const describe=y=>comparisonDate(y,first,second);
  const gapDate=plan=>plan.gap==null?'None':yearLabel(plan.gap,plan.inputs);
  const differentAges=last && ageLabel(last.year,first.inputs)!==ageLabel(last.year,second.inputs);
  return <div className="track-compare">
    <h4>{second.title} compared with {first.title}</h4>
    <p>{first.title}, {dateText(first.time)} &nbsp; / &nbsp; {second.title}, {dateText(second.time ?? Date.now())}</p>
    <p>First year with a shortfall: {first.title}, {gapDate(first)}. {second.title}, {gapDate(second)}.</p>
    {last ? <>
      <div className="track-progress">
        {Math.abs(largest.difference)<.5 ? <strong>{largest.difference===0?'Year-end portfolio values match in every shared year.':'Balances differ by less than $1 in every shared year.'}</strong> :
          <><strong>Biggest difference in {describe(largest.year)}: {signed(largest.difference)}</strong>
            {current!==largest && <button className="text-action" onClick={()=>pick(largest.year)}>Show {describe(largest.year)}</button>}</>}
        {current!==last && <button className="text-action" onClick={()=>pick(last.year)}>End of {describe(last.year)}: {signed(last.difference)}</button>}
      </div>
      {differentAges && <p>The ages under the chart are from {first.title}. Choose a year to see both plans’ ages.</p>}
      <OptionChart title="Year-end portfolio values" rows={rows} real={false} labelYear={describe}
        tickAge={value=>ageLabel(value,first.inputs).replace(/^Ages? /,'').replace(' / ','/')}
        selectedYear={current.year} onSelectYear={pick} sales={sales} deposits={deposits}
        series={[['after',second.title],['before',first.title]]}
        details={row=><p>Difference: {signed(row.difference)}</p>}
        onYear={second.id?undefined:onYear} link={value=>'See '+yearLabel(value,second.inputs)+' in your current plan'}/>
      <p>You’re comparing year-end portfolio values for the years both plans cover. Each plan keeps its own assumptions.</p>
      <Fold title="Compare all shared years" value={rows.length+(rows.length===1?' year':' years')}>
        <div className="track-scroll" role="region" tabIndex={0} aria-label="Annual comparisons"><table>
          <thead><tr><th>Year</th><th>{first.title}</th><th>{second.title}</th><th>Difference</th></tr></thead>
          <tbody>{rows.map(({year,before,after,difference})=><tr key={year} aria-current={current.year===year?'true':undefined}>
            <th>{second.id ? <button className="text-action" onClick={()=>pick(year)}>{describe(year)}</button> : <button className="text-action" aria-label={'See '+yearLabel(year,second.inputs)+' in your current plan'} onClick={()=>onYear(year)}>{describe(year)}</button>}</th>
            <td>{money(before)}{sales.filter(s=>s.year===year && s.plan===first.title).map(s=><SaleAmount key={s.plan} sale={s}/>)}</td>
            <td>{money(after)}{sales.filter(s=>s.year===year && s.plan===second.title).map(s=><SaleAmount key={s.plan} sale={s}/>)}</td><td>{signed(difference)}</td>
          </tr>)}</tbody>
        </table></div>
      </Fold>
    </> : <p>These plans cover different years. Choose a snapshot that overlaps this one to compare balances.</p>}
    {changes.length>0 ? <Fold title="Changed settings" value={changes.length+(changes.length===1?' setting':' settings')}>
      <div className="track-scroll" role="region" tabIndex={0} aria-label="Changed settings">
        <table><thead><tr><th>Setting</th><th>{first.title}</th><th>{second.title}</th></tr></thead>
          <tbody>{changes.map(({path,label,before,after})=><tr key={path}><th>{label}</th><td>{settingValue(path,before,first)}</td><td>{settingValue(path,after,second)}</td></tr>)}</tbody>
        </table>
      </div>
    </Fold> : <p>Both plans use the same financial details.</p>}
  </div>;
}

function History({inputs,results,onSave,onApply,onYear,onGo,onSetting,group,update,scenarioId}) {
  const {snapshots}=group;
  const nameField=useRef(null);
  const snapshotPicker=useRef(null);
  const [selected,pick]=useState(null);
  const [compare,against]=useState('');
  const [error,warn]=useState('');
  const snapshot=snapshots.find(s=>s.id===selected) ?? snapshots[0];
  const figures=projectionFigures(results,inputs);
  const open=figures && {...figures,inputs};
  const blocker=results.summary.blockers?.[0];
  const previous=snapshots.find(s=>s.id===compare && s!==snapshot);
  const currentTitle=snapshot?.title.toLowerCase()==='current plan' ? 'Current plan (live)' : 'Current plan';
  const second=previous ?? (open && {...open,title:currentTitle});
  function capture(event) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    try {
      const next=captureSnapshot(inputs,results,form.get('title'),form.get('note'));
      if (snapshots.some(s=>s.title.toLowerCase()===next.title.toLowerCase()) || next.title.toLowerCase()==='open plan')
        throw Error('A snapshot already has that name. Try adding a date to the new one.');
      if (update({snapshots:[next,...snapshots]},'Snapshot captured.')) {
        event.currentTarget.reset();
        pick(next.id);
        against('');
        warn('');
      }
    } catch (err) { warn(err.message); }
  }
  async function remove() {
    if (!await confirmAction('Permanently delete the snapshot “'+snapshot.title+'”, including its recorded settings, projections and note? Your current plan, saved plans and recorded balances will stay as they are.','Delete snapshot')) return;
    if (update({snapshots:snapshots.filter(s=>s!==snapshot)},'Snapshot deleted.')) {
      pick(null);
      against('');
      requestAnimationFrame(()=>(snapshotPicker.current ?? nameField.current)?.focus());
    }
  }
  return <>
    <h3 className="track-snapshots">Plan snapshots</h3>
    <p>A snapshot records your plan as it looks right now, including unsaved changes and the forecast you’re viewing. It keeps your original projections and everything you entered, including account and beneficiary names. We show comparisons in future dollars so you can check them against your statements.</p>
    <form onSubmit={capture} onChange={()=>warn('')}>
      <div className="track-entry">
        <label>Snapshot name<input ref={nameField} name="title" required maxLength={80} placeholder="Annual review"/></label>
        <label>Snapshot note (optional)<input name="note" maxLength={400} placeholder="What changed?"/></label>
        <button className="primary-action" disabled={!open}>Capture snapshot</button>
      </div>
      {error && <p role="alert" className="notice" data-level="problem">{error}{' '}
        <button type="button" className="text-action" onClick={()=>nameField.current.focus()}>Edit snapshot name</button>
      </p>}
    </form>
    {!open && <p role="alert" className="notice" data-level="problem">
      A snapshot needs a complete projection. {blocker?.message || results.summary.modelNotices?.[0]}{' '}
      {blocker?.fields?.length && blocker.owner ?
        <button type="button" className="text-action" onClick={()=>onSetting(blocker)}>Review the entry</button> :
        <button type="button" className="text-action" onClick={()=>onGo({tab:'history'})}>Open Things to check</button>}
    </p>}
    {snapshot && <>
      <div className="track-entry">
        <label>Snapshot ({snapshots.length})<select ref={snapshotPicker} value={snapshot.id} onChange={e=>{pick(e.target.value);against('');}}>
          {snapshots.map(s=><option key={s.id} value={s.id}>{dateText(s.time)}: {s.title}</option>)}
        </select></label>
        <label>Compare with<select value={previous?.id || ''} onChange={e=>against(e.target.value)}>
          <option value="">{currentTitle}</option>
          {snapshots.filter(s=>s!==snapshot).map(s=><option key={s.id} value={s.id}>{dateText(s.time)}: {s.title}</option>)}
        </select></label>
      </div>
      <p>Captured {new Date(snapshot.time).toLocaleString()}. Opening balance {money(snapshot.opening)}. {yearSpan(snapshot.years[0].year,snapshot.years.at(-1).year,snapshot.inputs)}</p>
      {snapshot.note && <p>{snapshot.note}</p>}
      <div className="track-buttons">
        <button className="text-action" onClick={()=>onSave(structuredClone(snapshot.inputs),'Copy of '+snapshot.title,'history')}>Save snapshot as new plan</button>
        <button className="text-action destructive-action track-remove" onClick={remove}>Delete snapshot</button>
      </div>
      {second && <SnapshotComparison key={snapshot.id+second.id} first={snapshot} second={second} onYear={onYear}/>}
    </>}
    <BalanceReview {...{inputs,results,onSave,onApply,onGo,update}} balances={group.balances} temporary={scenarioId==null}/>
    <Balances {...{group,update,open,snapshot,inputs}}/>
    <div className="track-buttons"><button className="text-action" onClick={()=>onGo({tab:'annual'})}>Open This year’s checklist</button></div>
  </>;
}

export function PlanHistory(props) {
  return <TrackingPanel {...props}>{(group,update)=><History {...props} group={group} update={update}/>}</TrackingPanel>;
}
