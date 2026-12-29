import { useLayoutEffect, useRef, useState } from 'react';
import { PAGE_TITLES, SETTINGS_PAGES, YEAR_TABS, YEAR_TABLES } from './navigation.js';
import { editAccountsTitle } from './accountSections.js';
import { pageLinks, rothSteps } from './pageLinks.js';
import { reportSections } from './retirementReport.js';
import { usePageLocation } from './pageLocation.js';
import { CurrentPage } from './PlannerPage.jsx';
import './PlannerTrail.css';

function sectionName(route) {
  if (route.readingSection !== undefined) return route.readingSection;
  if (route.anchor) return pageLinks[route.activeTab]?.find(link=>link.anchor===route.anchor)?.label;
  if (route.activeTab==='reports') return reportSections[route.reportSection];
  if (route.activeTab==='years') return route.showAllYears
    ? 'All years · '+YEAR_TABLES[route.fullYearTable?'full':'compact'] : YEAR_TABS[route.yearTab];
  if (route.activeTab==='settings') return SETTINGS_PAGES.find(([id])=>id===route.settingsPage)?.[1];
}

function label(route) {
  if (route.activeTab==='roth') return rothSteps[route.searchTarget?.mode] || PAGE_TITLES.roth;
  if (route.reviewOpen) return 'Things to check';
  if (route.activeTab==='years' && route.showAllYears) return 'All years';
  if (route.activeTab==='accounts') return 'Review balances';
  if (route.activeTab==='settings') return route.settingsPage==='savings' ? editAccountsTitle : sectionName(route) || PAGE_TITLES.settings;
  if (route.activeTab==='years' && route.selectedYear) return 'Year '+(route.selectedYearLabel || route.selectedYear);
  return PAGE_TITLES[route.activeTab];
}

// Save screen context only. Browser history receives a session marker and
// position, never the working plan, a saved plan ID, or a financial value.
function capture(route,reading) {
  const reviewOpen=route.activeTab==='settings' && document.querySelector('.plan-review')?.open;
  const readingSection = pageLinks[route.activeTab]?.some(link=>link.anchor) ? reading.getSnapshot().section : undefined;
  const toolbar = document.querySelector('.compact-layout .planner-header')?.offsetHeight;
  let source = document.activeElement || document.body;
  // In a short laptop form several headings can share the same end scroll position.
  // Back takes focus, so remember the open row for Forward as well as the offset.
  if (toolbar && route.activeTab==='settings' && source.closest('.return-path')) {
    const title = reading.getSnapshot().section;
    const rows = document.querySelectorAll('[data-settings-page]:not([hidden]) [data-settings-title] > .section-row');
    source = [...rows].find(row => {
      if (row.parentElement.dataset.settingsTitle !== title) return false;
      if (!row.parentElement.open && row.getAttribute('aria-expanded') !== 'true') return false;
      const { top } = row.getBoundingClientRect();
      return top >= toolbar && top < window.innerHeight;
    }) ?? source;
  }
  return {...route,readingSection,reviewOpen,toolbar,top:window.scrollY,focus:window.WeakRef ? new window.WeakRef(source) : null};
}

export function usePlannerTrail(enabled,route,restore,heading,compact) {
  const reading = usePageLocation(enabled,route.activeTab,route.settingsPage);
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
      entries[current.trail.position]=capture(current.route,reading);
      setTrail({...current.trail,entries,position});
      current.restore(target);
      restoreLocation(target,heading);
    }
  },[enabled,session,heading,reading]);

  function remember() {
    if (!enabled) return;
    const entries=trail.entries.slice(0,trail.position);
    entries.push(capture(route,reading));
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
    entries[trail.position]=capture(route,reading);
    setTrail({...trail,entries,position});
    restore(target);
    restoreLocation(target,heading);
  }
  const {position,entries}=trail;
  // Preserve local forms, active charts and worker results across nearby
  // pages. Limit retained screens so long sessions have a bounded footprint.
  const keep=new Set(entries.slice(Math.max(0,position-6),position+4).map(e=>e?.activeTab));
  const prev=entries[position-1],next=entries[position+1];
  const currentSection=sectionName(route);
  const destination=target=>{
    if (target.activeTab!==route.activeTab || target.reviewOpen) return label(target);
    if (route.activeTab==='roth' && target.searchTarget?.mode!==route.searchTarget?.mode) return label(target);
    const section=sectionName(target);
    if (section && section!==currentSection) return section;
    if (route.anchor && !target.anchor) return target.top===0?'the top':'your previous spot';
    return label(target);
  };
  const backLabel=prev && 'Back to '+destination(prev);
  const controls=<nav className="return-path" aria-label="Recent pages">
    {prev && <button className="return-back" title={compact ? backLabel : undefined} onClick={()=>go(-1)}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 4L3 10l6 6M3 10h11a6 6 0 0 1 6 6v4"/></svg>
      <span>{backLabel}</span>
    </button>}
    <CurrentPage title={route.activeTab==='settings' ? currentSection : PAGE_TITLES[route.activeTab]} reading={reading}
      detail={route.activeTab==='settings' || pageLinks[route.activeTab]?.some(link=>link.anchor) ? null : currentSection}/>
    {next && <button className="return-forward" onClick={()=>go(1)} aria-label={'Forward to '+destination(next)} title={'Forward to '+destination(next)}><span>Forward</span> →</button>}
  </nav>;
  return {remember,controls,keep,reading};
}

function restoreLocation(target,heading) {
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const source=target.focus?.deref();
    const review=target.activeTab==='settings' && document.querySelector('.plan-review');
    if (review) review.open=!!target.reviewOpen;
    const focus=source?.isConnected && source.getClientRects().length && !source.closest('.return-path')
      ? source : heading.current;
    focus?.focus({preventScroll:true});
    // Adding Forward or Save can make the laptop toolbar wrap on return.
    const toolbar = document.querySelector('.compact-layout .planner-header')?.offsetHeight;
    const shift = target.top && target.toolbar && toolbar ? toolbar - target.toolbar : 0;
    window.scrollTo({top:target.top + shift,behavior:'instant'});
  }));
}
