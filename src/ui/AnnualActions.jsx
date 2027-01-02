import { confirmAction } from './confirmAction.js';
import { useRef, useState } from 'react';
import { annualTasks, months, newCustomTask, newYear, taskList } from './trackingModel.js';
import { TrackingPanel } from './TrackingPanel.jsx';
import { groupActions } from './projectionView.js';
import { yearInText } from './yearLabels.js';
import { YearControls } from './ProjectionExplorer.jsx';
import { Fold } from './SectionRow.jsx';
import { ProjectionBlocker } from './ProjectionNotices.jsx';

function Checklist({tasks,record,year,date,save,onGo,onYear}) {
  const [issue,warn]=useState('');
  const [note,edit]=useState(record.note);
  const [added,setAdded]=useState(null);
  const list=useRef(null);
  const groups=groupActions(tasks,year);
  const newItem=tasks.find(t=>t.id===added);
  function reveal(id) {
    const item=Array.from(list.current.querySelectorAll('input')).find(input=>input.value===id);
    if (!item) return;
    const fold=item.closest('details');
    if (fold) fold.open=true;
    item.focus({preventScroll:true});
    item.scrollIntoView({block:'center'});
  }
  function toggle(id) {
    const fields=Array.from(list.current.querySelectorAll('input'));
    const index=fields.indexOf(document.activeElement);
    const done=record.done.includes(id) ? record.done.filter(value=>value!==id) : [...record.done,id];
    if (save({done},'Checklist updated for '+date+'.') && index>=0) {
      requestAnimationFrame(()=>{
        if (!list.current) return;
        if (!done.includes(id)) return reveal(id);
        const next=fields[index+1];
        const target=next?.getClientRects().length?next:list.current.querySelector('summary');
        target?.focus();
      });
    }
  }
  async function remove(task) {
    if (!await confirmAction('Remove “'+task.title+'” from '+date+'?')) return;
    save({custom:record.custom.filter(t=>t.id!==task.id),done:record.done.filter(id=>id!==task.id)},'Action removed.');
  }
  function add(event) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    try {
      const task=newCustomTask(form.get('title'),Number(form.get('month')));
      warn('');
      if (save({custom:[...record.custom,task]},'Your action was added to '+date+'.')) {
        event.currentTarget.reset();
        setAdded(task.id);
      }
    } catch (err) { warn(err.message); }
  }
  function entries(items) {
    return <ul className="track-list">{items.map(task=><li key={task.id}>
      <label>
        <input type="checkbox" aria-label={task.title} value={task.id} checked={task.done} onChange={()=>toggle(task.id)}/>
        <span><strong>{task.title}</strong>{task.detail && (!task.custom || task.done) && <small>{task.detail}</small>}</span>
      </label>
      {task.id==='snapshot' && <button className="text-action" onClick={()=>onGo({tab:'snapshots',anchor:'.balance-review'})}>Update balances in Plan history</button>}
      {task.custom ? <button className="text-action destructive-action track-remove" aria-label={'Remove '+task.title} onClick={()=>remove(task)}>Remove</button> :
        <button className="text-action" onClick={()=>task.target.yearTab ? onYear(year,task.target.yearTab) : onGo(task.target)}>{task.link}</button>}
    </li>)}</ul>;
  }
  return <>
    <div ref={list}>
      {tasks.every(t=>t.done) && <p>You’ve finished your checklist for {date}.</p>}
      {groups.map(({month,done,items,past})=>done?
        <Fold key="complete" className="track-complete" title="Completed actions" value={items.length+(items.length===1?' action':' actions')}>
          {entries(items)}
        </Fold>:
        <section key={month || 'any'} className="track-group">
          <h4>{month?months[month-1]:'Any time this year'} ({items.length}){' '}
            {past && <span>Past due</span>}</h4>
          {entries(items)}
        </section>)}
    </div>
    <section className="track-section track-add">
      <h3>Add an action for {date}</h3>
      <form className="track-entry" onSubmit={add}>
        <label>Action<input name="title" required maxLength={160} placeholder="Review beneficiary designations"/></label>
        <label>When<select name="month" defaultValue="">
          <option value="">Any month</option>{months.map((month,i)=><option key={month} value={i+1}>{month}</option>)}
        </select></label>
        <button className="primary-action">Add action</button>
      </form>
      {issue && <p role="alert" className="notice" data-level="problem">{issue}</p>}
      {newItem && <p role="status">Added “{newItem.title}”. <button className="text-action" onClick={()=>reveal(newItem.id)}>View action</button></p>}
    </section>
    <section className="track-section track-notes">
      <label>Private notes for {date}<textarea rows={3} maxLength={2000} value={note} onChange={e=>edit(e.target.value)}/></label>
      <button className="text-action" disabled={note===record.note} onClick={()=>save({note},'Notes saved for '+date+'.')}>Save notes</button>
      {note!==record.note && <small> Save edits before leaving this year.</small>}
    </section>
  </>;
}

function Actions({inputs,results,real,onYear,onGo,onSetting,group,update,initialYear}) {
  const rows=results.yearlyData;
  const [picked,choose]=useState(initialYear);
  if (!rows.length) return <ProjectionBlocker {...{inputs,results,onSetting,onGo,onYear}}>We need a projection to build this year’s checklist.</ProjectionBlocker>;
  const index=Math.max(0,rows.findIndex(r=>r.year===(picked ?? new Date().getFullYear())));
  const row=rows[index];
  const {year}=row;
  const date=yearInText(year,rows);
  const record=group.actions[year] || newYear();
  const tasks=taskList(annualTasks(inputs,results,year,real),record);
  const count=tasks.filter(t=>t.done).length;
  function save(patch,message) {
    return update({actions:{...group.actions,[year]:{...record,...patch}}},message);
  }
  return <>
    {!results.summary.calculationValid && <ProjectionBlocker {...{inputs,results,onSetting,onGo,onYear}}>Complete the projection before relying on this checklist.</ProjectionBlocker>}
    <div className="track-row track-checklist">
      <div><h3>Your checklist for {date}</h3><p>Check off what you’ve done and add reminders for later.</p>
        <div className="review-actions">
          <button className="text-action" onClick={()=>onGo({tab:'timeline'})}>Open Financial timeline</button>
          <button className="text-action" onClick={()=>onGo({tab:'reports',reportRange:{decision:true,year}})}>Open decision summary in Reports</button>
        </div></div>
      <YearControls rows={rows} index={index} onSelect={choose} label="Action year"/>
    </div>
    <div className="track-progress">
      <strong aria-live="polite">{count} of {tasks.length} completed</strong>
      <progress max={tasks.length} value={count} aria-label="Checklist progress"/>
      <button className="text-action" onClick={()=>onYear(year)}>See the numbers for {date}</button>
    </div>
    <p>Amounts use {real?'today’s':'future'} dollars. Checking a box won’t change your plan. If you edit your numbers, take another look at the items you’ve already checked.</p>
    <Checklist key={year} {...{year,date,tasks,record,save,onGo,onYear}}/>
  </>;
}

export function AnnualActions(props) {
  return <TrackingPanel {...props}>{(group,update)=><Actions {...props} group={group} update={update}/>}</TrackingPanel>;
}
