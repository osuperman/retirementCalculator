import { useLayoutEffect, useRef, useState } from 'react';
import { PAGE_TITLES, SETTINGS_PAGES } from './navigation.js';
import { reportSections } from './retirementReport.js';
import './PlannerTrail.css';

function label(route) {
  if (route.reviewOpen) return 'Things to check';
  if (route.activeTab==='years' && route.showAllYears) return 'All years';
  if (route.activeTab==='settings') return SETTINGS_PAGES.find(([id])=>id===route.settingsPage)?.[1] || 'Your information';
  if (route.activeTab==='years' && route.selectedYear) return 'Year '+(route.selectedYearLabel || route.selectedYear);
  return PAGE_TITLES[route.activeTab];
}

// Save screen context only. Browser history receives a session marker and
// position, never the working plan, a saved plan ID, or a financial value.
function capture(route) {
  const reviewOpen=route.activeTab==='settings' && document.querySelector('.plan-review')?.open;
  return {...route,reviewOpen,top:window.scrollY,focus:window.WeakRef ? new window.WeakRef(document.activeElement || document.body) : null};
}

export function usePlannerTrail(enabled,route,restore,heading) {
  const [trail,setTrail]=useState({position:0,entries:[],native:false});
  const live=useRef(null);
  const [session]=useState(()=>Math.random().toString(36).slice(2));
  useLayoutEffect(()=>{live.current={route,restore,trail};});
  useLayoutEffect(()=>{
    if (!enabled) return;
    const previous=history.scrollRestoration;
    let native=false;
    try {
      history.replaceState({...history.state,plannerTrail:session,position:0},'');
      history.scrollRestoration='manual';
      native=true;
    } catch { /* Standalone webviews can disallow history changes. */ }
    setTrail({position:0,entries:[],native});
    const pop=event=>{
      if (event.state?.plannerTrail===session) move(event.state.position);
    };
    window.addEventListener('popstate',pop);
    return ()=>{
      window.removeEventListener('popstate',pop);
      if (native) history.scrollRestoration=previous;
    };
    function move(position) {
      const current=live.current;
      const target=current.trail.entries[position];
      if (!target) return;
      const entries=current.trail.entries.slice();
      entries[current.trail.position]=capture(current.route);
      setTrail({...current.trail,entries,position});
      current.restore(target);
      restoreLocation(target,heading);
    }
  },[enabled,session,heading]);

  function remember() {
    if (!enabled) return;
    const entries=trail.entries.slice(0,trail.position);
    entries.push(capture(route));
    const position=trail.position+1;
    let native=trail.native;
    if (native) {
      try { history.pushState({plannerTrail:session,position},''); }
      catch { native=false; }
    }
    setTrail({entries,position,native});
  }
  function go(step) {
    const position=trail.position+step;
    const target=trail.entries[position];
    if (!target) return;
    if (trail.native) return history.go(step);
    const entries=trail.entries.slice();
    entries[trail.position]=capture(route);
    setTrail({...trail,entries,position});
    restore(target);
    restoreLocation(target,heading);
  }
  const {position,entries}=trail;
  // Preserve local forms, active charts and worker results across nearby
  // pages. Limit retained screens so long sessions have a bounded footprint.
  const keep=new Set(entries.slice(Math.max(0,position-6),position+4).map(e=>e?.activeTab));
  const prev=entries[position-1],next=entries[position+1];
  const destination=target=>target.activeTab==='reports' && route.activeTab==='reports' && target.reportSection
    ? reportSections[target.reportSection] : label(target);
  const controls=(prev || next) && <nav className="return-path print:hidden" aria-label="Recent pages">
    {prev && <button onClick={()=>go(-1)}>← Back to {destination(prev)}</button>}
    {next && <button onClick={()=>go(1)} aria-label={'Forward to '+destination(next)} title={'Forward to '+destination(next)}>Forward →</button>}
  </nav>;
  return {remember,controls,keep};
}

function restoreLocation(target,heading) {
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const source=target.focus?.deref();
    const review=target.activeTab==='settings' && document.querySelector('.plan-review');
    if (review) review.open=!!target.reviewOpen;
    const focus=source?.isConnected && source.getClientRects().length && !source.closest('.return-path')
      ? source : heading.current;
    focus?.focus({preventScroll:true});
    window.scrollTo({top:target.top,behavior:'instant'});
  }));
}
