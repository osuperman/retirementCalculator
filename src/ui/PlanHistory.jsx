import { useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { baselineChanges } from './baselineChanges.js';
import { localDate } from './trackingStore.js';
import { captureSnapshot, comparisonRows, money, projectionFigures, saveBalance } from './trackingModel.js';
import { TrackingPanel } from './TrackingPanel.jsx';

const signed=n=>n==null?'—':(n>=.5?'+':'')+money(n);
const actual=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const change=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',signDisplay:'exceptZero'});
const dateText=stamp=>new Date(stamp).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
const compact=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1});
const yearEnd=(projection,date)=>projection?.years.find(row=>row.year===Number(date.slice(0,4)))?.total;

function Balances({group,update,open,snapshot}) {
  const [edit,setEdit]=useState(null);
  const [error,warn]=useState('');
  const {balances}=group;
  const active=balances.find(row=>row.date===edit);
  function save(event) {
    event.preventDefault();
    try {
      const next=saveBalance(balances,Object.fromEntries(new FormData(event.currentTarget)),edit);
      if (update({balances:next},edit?'Balance updated.':'Balance recorded.')) {
        event.currentTarget.reset();
        warn('');
        setEdit(null);
      }
    } catch (err) { warn(err.message); }
  }
  function remove(date) {
    if (!window.confirm('Delete the balance and note recorded for '+date+'?')) return;
    if (update({balances:balances.filter(row=>row.date!==date)},'Balance removed.') && edit===date) setEdit(null);
  }
  return <section className="track-section">
    <h3>Actual portfolio balances</h3>
    <p>Add up the balances on your statements and subtract what you owe on credit cards. Leave out real estate. Use the amounts as shown, without adjusting for inflation. Recording a balance here won’t change your plan.</p>
    <form key={edit || 'new'} onSubmit={save}>
      <div className="track-entry">
        <label>Balance date<input type="date" name="date" required max={localDate()} defaultValue={active?.date || localDate()}/></label>
        <label>Portfolio balance ($)<input type="number" name="amount" step=".01" required autoFocus={!!active} defaultValue={active?.amount}/></label>
        <label>Balance note (optional)<input name="note" maxLength={400} defaultValue={active?.note}/></label>
      </div>
      <div className="track-buttons">
        <button className="primary-action">{active?'Update balance':'Record balance'}</button>
        {active && <button type="button" onClick={()=>{setEdit(null);warn('');}}>Cancel edit</button>}
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
    {balances.length>0 && <>
      <div className="track-scroll" role="region" aria-label="Recorded balances" tabIndex={0}>
        <table>
          <thead><tr><th>Date</th><th>Actual</th><th>Change since prior entry</th><th>Current plan at year end</th>
            {snapshot && <th>Snapshot at year end</th>}<th>Actions</th></tr></thead>
          <tbody>{balances.map((row,i)=><tr key={row.date}>
            <th>{row.date}{row.note && <small>{row.note}</small>}</th>
            <td>{actual.format(row.amount)}</td><td>{balances[i+1] ? change.format(row.amount-balances[i+1].amount) : '—'}</td>
            <td>{money(yearEnd(open,row.date))}</td>
            {snapshot && <td>{money(yearEnd(snapshot,row.date))}</td>}
            <td><button aria-label={'Edit balance '+row.date} onClick={()=>{setEdit(row.date);warn('');}}>Edit</button>{' '}
              <button className="track-remove" aria-label={'Delete balance '+row.date} onClick={()=>remove(row.date)}>Delete</button></td>
          </tr>)}</tbody>
        </table>
      </div>
      <p>Your balance is for the day you chose. The estimate is for December 31, so a midyear statement covers a different period. Deposits and withdrawals also affect the change. A dash means there’s no figure to compare.</p>
    </>}
  </section>;
}

function SnapshotComparison({first,second,onYear}) {
  const rows=comparisonRows(first,second);
  const last=rows.at(-1);
  const changes=baselineChanges(first.inputs,second.inputs);
  return <div className="track-compare">
    <h4>{second.title} compared with {first.title}</h4>
    <p>First unpaid bill · {first.title} — {first.gap ?? 'None'} · {second.title} — {second.gap ?? 'None'}</p>
    {last ? <>
      <div className="track-figures">
        <div>{first.title}<strong>{money(last.before)}</strong></div>
        <div>{second.title}<strong>{money(last.after)}</strong></div>
        <div>Difference at end of {last.year}<strong>{signed(last.difference)}</strong></div>
      </div>
      <p>You’re comparing year-end balances for the years both plans cover. Each plan keeps its own assumptions.</p>
      <div className="track-key"><span>– – {first.title}</span><strong>━━ {second.title}</strong></div>
      <div className="track-chart" aria-label="Projected savings by year. Values follow the chart." role="group">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart data={rows} margin={{top:8,bottom:0,right:12,left:0}}>
            <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#dce0eb"/>
            <XAxis dataKey="year" tickLine={false} minTickGap={26} tick={{fontSize:12}}/>
            <YAxis width={68} axisLine={false} tickLine={false} tickFormatter={n=>compact.format(n)} tick={{fontSize:12}}/>
            <Tooltip isAnimationActive={false} formatter={money}/>
            <Line dataKey="before" strokeDasharray="5 4" stroke="#536687" strokeWidth={2} name={first.title} isAnimationActive={false} dot={rows.length===1}/>
            <Line dataKey="after" stroke="var(--chart-comparison)" strokeWidth={2.5} name={second.title} isAnimationActive={false} dot={rows.length===1}/>
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details>
        <summary>Compare all {rows.length} shared {rows.length===1?'year':'years'}</summary>
        <div className="track-scroll" role="region" tabIndex={0} aria-label="Annual comparisons"><table>
          <thead><tr><th>Year</th><th>{first.title}</th><th>{second.title}</th><th>Difference</th></tr></thead>
          <tbody>{rows.map(({year,before,after,difference})=><tr key={year}>
            <th>{second.id ? year : <button aria-label={'See '+year+' in your current plan'} onClick={()=>onYear(year)}>{year} →</button>}</th>
            <td>{money(before)}</td><td>{money(after)}</td><td>{signed(difference)}</td>
          </tr>)}</tbody>
        </table></div>
      </details>
    </> : <p>These plans cover different years. Choose a snapshot that overlaps this one to compare balances.</p>}
    {changes.length>0 ? <details>
      <summary>Review {changes.length} changed {changes.length===1?'setting':'settings'}</summary>
      <div className="track-scroll" role="region" tabIndex={0} aria-label="Changed settings">
        <table><thead><tr><th>Setting</th><th>{first.title}</th><th>{second.title}</th></tr></thead>
          <tbody>{changes.map(({path,label,before,after})=><tr key={path}><th>{label}</th><td>{before}</td><td>{after}</td></tr>)}</tbody>
        </table>
      </div>
    </details> : <p>Both plans use the same financial details.</p>}
  </div>;
}

function History({inputs,results,onSave,onYear,onGo,group,update}) {
  const {snapshots}=group;
  const [selected,pick]=useState(null);
  const [compare,against]=useState('');
  const [error,warn]=useState('');
  const snapshot=snapshots.find(s=>s.id===selected) ?? snapshots[0];
  const open=projectionFigures(results);
  const previous=snapshots.find(s=>s.id===compare && s!==snapshot);
  const second=previous ?? (open && {...open,inputs,title:'Open plan'});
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
  function remove() {
    if (!window.confirm('Permanently delete “'+snapshot.title+'” and the plan it recorded? Your current plan will stay as it is.')) return;
    if (update({snapshots:snapshots.filter(s=>s!==snapshot)},'Snapshot deleted.')) {
      pick(null);
      against('');
    }
  }
  return <>
    <h3>Plan snapshots</h3>
    <p>A snapshot records your plan as it looks right now, including unsaved changes and the forecast you’re viewing. It keeps your original projections and everything you entered, including account and beneficiary names. We show comparisons in future dollars so you can check them against your statements.</p>
    <form onSubmit={capture}>
      <div className="track-entry">
        <label>Snapshot name<input name="title" required maxLength={80} placeholder="Annual review"/></label>
        <label>Snapshot note (optional)<input name="note" maxLength={400} placeholder="What changed?"/></label>
        <button className="primary-action" disabled={!open}>Capture snapshot</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
    {!open && <p role="alert">Check your plan details before saving a new snapshot. <button onClick={()=>onGo({tab:'history'})}>Review details →</button></p>}
    {snapshot && <>
      <div className="track-entry">
        <label>Snapshot ({snapshots.length})<select value={snapshot.id} onChange={e=>{pick(e.target.value);against('');}}>
          {snapshots.map(s=><option key={s.id} value={s.id}>{dateText(s.time)} · {s.title}</option>)}
        </select></label>
        <label>Compare with<select value={previous?.id || ''} onChange={e=>against(e.target.value)}>
          <option value="">Open plan</option>
          {snapshots.filter(s=>s!==snapshot).map(s=><option key={s.id} value={s.id}>{dateText(s.time)} · {s.title}</option>)}
        </select></label>
      </div>
      <p>Captured {new Date(snapshot.time).toLocaleString()} · Opening balance {money(snapshot.opening)} · {snapshot.years[0].year}–{snapshot.years.at(-1).year}</p>
      {snapshot.note && <p>{snapshot.note}</p>}
      <div className="track-buttons">
        <button onClick={()=>onSave(structuredClone(snapshot.inputs),'Copy of '+snapshot.title)}>Save snapshot as new plan</button>
        <button className="track-remove" onClick={remove}>Delete snapshot</button>
      </div>
      {second && <SnapshotComparison first={snapshot} second={second} onYear={onYear}/>}
    </>}
    <Balances {...{group,update,open,snapshot}}/>
    <div className="track-buttons"><button onClick={()=>onGo({tab:'annual'})}>Review annual actions →</button></div>
  </>;
}

export function PlanHistory(props) {
  return <TrackingPanel {...props}>{(group,update)=><History {...props} group={group} update={update}/>}</TrackingPanel>;
}
