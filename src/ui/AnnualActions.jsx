import { useState } from 'react';
import { annualTasks, months, newCustomTask, newYear, taskList } from './trackingModel.js';
import { TrackingPanel } from './TrackingPanel.jsx';

function Checklist({tasks,record,year,save,onGo,onYear}) {
  const [issue,warn]=useState('');
  const [note,edit]=useState(record.note);
  function toggle(id) {
    const done=record.done.includes(id) ? record.done.filter(value=>value!==id) : [...record.done,id];
    save({done},'Checklist updated for '+year+'.');
  }
  function remove(task) {
    if (!window.confirm('Remove “'+task.title+'” from '+year+'?')) return;
    save({custom:record.custom.filter(t=>t.id!==task.id),done:record.done.filter(id=>id!==task.id)},'Action removed.');
  }
  function add(event) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    try {
      const task=newCustomTask(form.get('title'),Number(form.get('month')));
      warn('');
      if (save({custom:[...record.custom,task]},'Your action was added to '+year+'.')) event.currentTarget.reset();
    } catch (err) { warn(err.message); }
  }
  return <>
    <ul className="track-list">{tasks.map(task=><li key={task.id}>
      <label>
        <input type="checkbox" aria-label={task.title} checked={task.done} onChange={()=>toggle(task.id)}/>
        <span><strong>{task.title}</strong>{task.detail && <small>{task.detail}</small>}</span>
      </label>
      {task.custom ? <button className="track-remove" aria-label={'Remove '+task.title} onClick={()=>remove(task)}>Remove</button> :
        <button onClick={()=>task.target.yearTab ? onYear(year,task.target.yearTab) : onGo(task.target)}>{task.link} →</button>}
    </li>)}</ul>
    <section className="track-section">
      <h3>Add an action for {year}</h3>
      <form className="track-entry" onSubmit={add}>
        <label>Action<input name="title" required maxLength={160} placeholder="Review beneficiary designations"/></label>
        <label>When<select name="month" defaultValue="">
          <option value="">Any month</option>{months.map((month,i)=><option key={month} value={i+1}>{month}</option>)}
        </select></label>
        <button className="primary-action">Add action</button>
      </form>
      {issue && <p role="alert">{issue}</p>}
      <label>Private notes for {year}<textarea rows={3} maxLength={2000} value={note} onChange={e=>edit(e.target.value)}/></label>
      <button disabled={note===record.note} onClick={()=>save({note},'Notes saved for '+year+'.')}>Save notes</button>
      {note!==record.note && <small> Save edits before leaving this year.</small>}
    </section>
  </>;
}

function Actions({inputs,results,real,onYear,onGo,group,update,initialYear}) {
  const rows=results.yearlyData;
  const [picked,choose]=useState(initialYear);
  if (!rows.length) return <p>Check the plan’s inputs to see annual actions. <button onClick={()=>onGo({tab:'history'})}>Review details →</button></p>;
  const index=Math.max(0,rows.findIndex(r=>r.year===(picked ?? new Date().getFullYear())));
  const row=rows[index];
  const {year}=row;
  const record=group.actions[year] || newYear();
  const tasks=taskList(annualTasks(inputs,results,year,real),record);
  const count=tasks.filter(t=>t.done).length;
  function save(patch,message) {
    return update({actions:{...group.actions,[year]:{...record,...patch}}},message);
  }
  return <>
    <div className="track-row">
      <div><h3>Your {year} checklist</h3><p>Check off what you’ve done and add reminders for later.</p>
        <button onClick={()=>onGo({tab:'timeline'})}>See what’s coming up on my timeline →</button></div>
      <div className="track-steps">
        <button aria-label="Previous action year" disabled={index===0} onClick={()=>choose(rows[index-1].year)}>‹</button>
        <select aria-label="Action year" value={year} onChange={e=>choose(Number(e.target.value))}>
          {rows.map(item=><option key={item.year} value={item.year}>
            {item.year} · {item.spouseAge!=null?'Ages '+item.age+' / '+item.spouseAge:'Age '+item.age}
          </option>)}
        </select>
        <button aria-label="Next action year" disabled={index===rows.length-1} onClick={()=>choose(rows[index+1].year)}>›</button>
      </div>
    </div>
    <div className="track-progress">
      <strong aria-live="polite">{count} of {tasks.length} completed</strong>
      <progress max={tasks.length} value={count} aria-label="Checklist progress"/>
      <button onClick={()=>onYear(year)}>See the numbers for {year} →</button>
    </div>
    <p>Amounts use {real?'today’s':'future'} dollars. Checking a box won’t change your plan. If you edit your numbers, take another look at the items you’ve already checked.</p>
    <Checklist key={year} {...{year,tasks,record,save,onGo,onYear}}/>
  </>;
}

export function AnnualActions(props) {
  return <TrackingPanel {...props}>{(group,update)=><Actions {...props} group={group} update={update}/>}</TrackingPanel>;
}
