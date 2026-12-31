import { yearLabel } from './yearLabels.js';
import { TIMELINE_SECTIONS } from './navigation.js';
import { useEffect, useState } from 'react';
import { readTracking } from './trackingStore.js';
import { roadmap } from './roadmap.js';

export function RetirementRoadmap({inputs,results,real,onGo,scenarioId,draftKey}) {
  const [horizon,setHorizon]=useState(1);
  const mode=inputs.mode;
  const [journal,update]=useState(()=>readTracking({scenarioId,draftKey,mode}));
  useEffect(()=>{
    const refresh=()=>update(readTracking({scenarioId,draftKey,mode}));
    window.addEventListener('planner-journal',refresh);
    window.addEventListener('storage',refresh);
    return ()=>{
      window.removeEventListener('planner-journal',refresh);
      window.removeEventListener('storage',refresh);
    };
  },[scenarioId,draftKey,mode]);
  const {items,first}=roadmap({inputs,results,real,horizon,actions:journal.group.actions});
  return <section className="retirement-roadmap print:hidden" aria-label={TIMELINE_SECTIONS.roadmap}>
    <div className="roadmap-heading">
      <h3>{TIMELINE_SECTIONS.roadmap}</h3>
      <div className="control-switch" role="group" aria-label="How far ahead to look">
        {[1,3,5].map(n=><button key={n} aria-pressed={horizon===n} onClick={()=>setHorizon(n)}>
          {n===1?'Next 12 months':n+' years'}
        </button>)}
      </div>
    </div>
    <p>See what’s coming up in the next year, three years or five years. Open a checklist for tasks and reminders. Some events have only a year, so check the month before making arrangements.</p>
    {journal.error && <p role="alert" className="notice" data-level="problem">{journal.error}</p>}
    {!items.length && <p>Your plan doesn’t cover these dates. It starts in {yearLabel(first,results)} and ends in {yearLabel(results.yearlyData.at(-1)?.year,results)}. <button className="text-action" onClick={()=>onGo({tab:'settings',page:'basics'})}>Check my dates →</button></p>}
    {items.map(group=><div className="roadmap-year" key={group.year}>
      <div><strong>{group.year}</strong> {group.period}<p>{group.spouseAge==null?'Age '+group.age:'Ages '+group.age+' and '+group.spouseAge}</p></div>
      <div>
        {group.dates.map((date,i)=><p key={i}><b>{date.label}</b> · {date.detail}</p>)}
        {group.nextTask && <p><b>{group.nextTask.title}</b> · {group.nextTask.detail}</p>}
        {group.reminders.map(task=><p key={task.id}><b>{task.detail || 'Reminder'}</b> · {task.title}</p>)}
        {!journal.error && <button className="text-action" onClick={()=>onGo({tab:'annual',actionYear:group.year})}>
          Open checklist · {yearLabel(group.year,group)} →</button>}
        {!journal.error && group.remaining>0 && <span> · {group.remaining} {group.remaining===1?'item':'items'} left</span>}
        {!journal.error && !group.remaining && <span> All caught up for this period.</span>}
      </div>
    </div>)}
  </section>;
}
