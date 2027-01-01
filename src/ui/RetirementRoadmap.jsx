import { plainDetail, yearInText, yearLabel } from './yearLabels.js';
import { TIMELINE_SECTIONS } from './navigation.js';
import { PageTabs, TabPanel } from './PageTabs.jsx';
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
    <h3>{TIMELINE_SECTIONS.roadmap}</h3>
    <PageTabs id="roadmap" label="How far ahead to look" tabs={[[1,'Next 12 months'],[3,'3 years'],[5,'5 years']]} value={horizon} onChange={setHorizon}/>
    <TabPanel id="roadmap" value={horizon}>
    {journal.error && <p role="alert" className="notice" data-level="problem">{journal.error}</p>}
    {!items.length && <p>Your plan doesn’t cover these dates. It starts in {yearInText(first,results)} and ends in {yearInText(results.yearlyData.at(-1)?.year,results)}. <button className="text-action" onClick={()=>onGo({tab:'settings',page:'basics'})}>Check my dates</button></p>}
    {items.map(group=><div className="roadmap-year" key={group.year}>
      <h4>{yearLabel(group.year,group)}{group.period && <span> {group.period}</span>}</h4>
      {group.dates.map((date,i)=><p key={i}><b>{plainDetail(date.label)}.</b> {plainDetail(date.detail)}</p>)}
      {group.nextTask && <p><b>{group.nextTask.title}.</b> {group.nextTask.detail}</p>}
      {group.reminders.map(task=><p key={task.id}><b>{task.detail || 'Reminder'}.</b> {task.title}</p>)}
      {!journal.error && <p>
        <button className="text-action" onClick={()=>onGo({tab:'annual',actionYear:group.year})}>Open {group.year} checklist</button>
        <span>{group.remaining>0 ? group.remaining+(group.remaining===1?' item':' items')+' left' : 'All caught up for this period.'}</span>
      </p>}
    </div>)}
    {items.length>0 && <p className="tl-quiet">Some events have only a year, so check the month before making arrangements.</p>}
    </TabPanel>
  </section>;
}
