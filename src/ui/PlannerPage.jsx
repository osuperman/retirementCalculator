import { memo, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, History } from 'lucide-react';
import { healthcareHeading, healthcareSection } from './navigation.js';

export function Direction({forward=false,name,go}) {
  const direction=forward?'Forward':'Back';
  const action=name ? direction+' to '+name : direction;
  const Icon=forward?ArrowRight:ArrowLeft;
  return <button type="button" className={forward?'return-forward':'return-back'}
    disabled={!name} aria-label={action} onClick={()=>go(forward?1:-1)}>
    <Icon size={20} aria-hidden="true"/>
    {name && <span className="return-hint" aria-hidden="true">{action}</span>}
  </button>;
}

export function RecentPages({entries,position,destination,go,reading,detail}) {
  const [open,setOpen]=useState(false);
  const [menuLocation,setMenuLocation]=useState(null);
  const id=useId();
  const trigger=useRef(null);
  const panel=useRef(null);
  const {section,openSection}=useSyncExternalStore(reading.subscribe, reading.getSnapshot);
  const subtitle=menuLocation || detail || openSection || section;
  const current=subtitle===healthcareSection ? healthcareHeading : subtitle;
  useLayoutEffect(()=>{
    if (!open) return;
    const bottom=panel.current.getBoundingClientRect().bottom;
    const cue=parseFloat(document.documentElement.style.getPropertyValue('--cue-height')) || 0;
    const overflow=bottom+cue+12-window.innerHeight;
    if (overflow>0) window.scrollBy({top:overflow,behavior:'instant'});
  },[open]);
  const recent=entries.flatMap((entry,i)=>entry && i!==position && Math.abs(i-position)<=5
    ? [{step:i-position,name:(i<position?'Back':'Forward')+' to '+destination(entry)}] : []);
  // Taking focus from a section must not shrink the trigger under the pointer.
  return <div className="return-recent print:hidden" onFocus={event=>{
    if (!event.currentTarget.contains(event.relatedTarget)) setMenuLocation(subtitle);
  }} onBlur={event=>{
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setOpen(false);
      setMenuLocation(null);
    }
  }} onKeyDown={event=>{
    if (event.key==='Escape' && open) {
      event.preventDefault();
      setOpen(false);
      trigger.current.focus({preventScroll:true});
    }
  }}>
    <button ref={trigger} className="return-current" type="button" aria-label="Recent pages"
      aria-describedby={current ? id+'-location' : undefined}
      title={current ? 'Recent pages · '+current : 'Recent pages'} aria-controls={id} aria-expanded={open} onClick={()=>setOpen(!open)}>
      <History className="return-icon" size={19} aria-hidden="true"/>
      {current && <>
        <span id={id+'-location'}>{current}</span>
        <ChevronDown size={16} aria-hidden="true"/>
      </>}
    </button>
    <div className="return-list" id={id} hidden={!open} ref={panel}>
      <strong>Recent pages</strong>
      {current && <p aria-current="location">Here · {current}</p>}
      {!recent.length && <p>Pages you visit will appear here.</p>}
      {recent.sort((a,b)=>Math.abs(a.step)-Math.abs(b.step) || a.step-b.step).map(({name,step})=>
        <button type="button" key={step} onClick={()=>{setOpen(false);go(step);}}>{name}</button>)}
    </div>
  </div>;
}

// Keep nearby drafts mounted without feeding edits into hidden pages.
const Content=memo(function Content({children}) { return children; },(_,next)=>!next.active);
export function PlannerPage({id,active,keep,children}) {
  const visible=id===active;
  if (!visible && !keep.has(id)) return null;
  return <div className="planner-page" hidden={!visible}>
    <Content active={visible}>{children}</Content>
  </div>;
}
