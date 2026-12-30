import { useLayoutEffect, useRef, useState } from 'react';
import { PAGE_TITLES, SETTINGS_PAGES, YEAR_TABS, YEAR_TABLES, healthcareSection, healthcareHeading } from './navigation.js';
import { workspaceScrollOffset } from './revealSection.js';
import { editAccountsTitle } from './accountSections.js';
import { pageLinks, rothSteps } from './pageLinks.js';
import { reportSections } from './retirementReport.js';
import { usePageLocation } from './pageLocation.js';
import { Direction, RecentPages } from './PlannerPage.jsx';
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
  if (route.activeTab==='settings') {
    if (route.monthLabel) return route.monthLabel;
    if (route.rowTitle) return route.rowTitle===healthcareSection ? healthcareHeading : route.rowTitle;
    return route.settingsPage==='savings' ? editAccountsTitle : sectionName(route) || PAGE_TITLES.settings;
  }
  if (route.activeTab==='years' && route.selectedYear) return 'Year '+(route.selectedYearLabel || route.selectedYear);
  return PAGE_TITLES[route.activeTab];
}

const settingsRows = () => [...document.querySelectorAll('[data-settings-page]:not([hidden]) [data-settings-title]')]
  .filter(node=>!node.parentElement.closest('[data-settings-title]'));
const toggleFor = node => node?.querySelector(':scope > summary, :scope > [data-section-toggle]');
const expanded = node => node.open || toggleFor(node)?.getAttribute('aria-expanded')==='true';

// Save screen context only. Browser history receives a session marker and
// position, never the working plan, a saved plan ID, or a financial value.
function capture(route,reading,last) {
  const {reviewOpen}=route;
  const {section} = reading.getSnapshot();
  const readingSection = pageLinks[route.activeTab]?.some(link=>link.anchor) ? section : undefined;
  const toolbar = workspaceScrollOffset();
  let source = document.activeElement || document.body;
  const navigation = !source.closest('.workspace-content') || source.closest('.overview-heading,.page-navigation');
  // Reaching the heading to use Forward can scroll the previous section
  // offscreen. A round trip should still return to the same result.
  if (source.closest('.trail-heading') && last?.top && window.scrollY<=toolbar &&
      route.activeTab!=='settings' && route.activeTab===last.activeTab && route.anchor===last.anchor)
    return {...last,...route};
  let rowTitle, openRows, monthLabel, month;
  if (route.activeTab==='settings' && !reviewOpen) {
    // A menu choice or the history arrows can take focus and scroll back to
    // the heading. Keep the actual open editor even in a short form.
    const rows=settingsRows();
    const open=rows.filter(expanded);
    openRows=open.map(row=>row.dataset.settingsTitle);
    const row=rows.find(el=>el.contains(source)) || open.find(el=>el.dataset.settingsTitle===section)
      || (open.length===1 ? open[0] : rows.find(el=>el.dataset.settingsTitle===section));
    rowTitle=row?.dataset.settingsTitle;
    const opener=row?.querySelector('[data-budget-month][aria-expanded=true]');
    if (opener && (navigation || source.closest('[data-month-detail],[data-budget-month]'))) {
      source=opener;
      month=opener.dataset.budgetMonth;
      monthLabel=opener.dataset.trailLocation;
    } else if (navigation && row) source=toggleFor(row);
  }
  if (!source?.closest('.workspace-content') || source.closest('.overview-heading,.page-navigation')) source=null;
  return {...route,readingSection,toolbar,rowTitle,openRows,monthLabel,month,
    top:window.scrollY,focus:source && window.WeakRef ? new window.WeakRef(source) : null};
}

export function usePlannerTrail(enabled,route,restore,heading) {
  const reading = usePageLocation(enabled,route.activeTab,route.settingsPage);
  const [trail,setTrail]=useState({position:0,entries:[],native:false});
  const live=useRef(null);
  const pending=useRef(null);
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
      const request=pending.current;
      pending.current=null;
      if (!target) return;
      const entries=current.trail.entries.slice();
      entries[current.trail.position]=request?.position===position
        ? request.origin : capture(current.route,reading,entries[current.trail.position]);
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
    if (!target) return false;
    // A native traversal may clear focus before popstate fires. Capture the
    // source here so both the native and standalone paths restore the same row.
    const origin=capture(route,reading,trail.entries[trail.position]);
    if (trail.native) {
      pending.current={position,origin};
      history.go(step);
      return true;
    }
    const entries=trail.entries.slice();
    entries[trail.position]=origin;
    setTrail({...trail,entries,position});
    restore(target);
    restoreLocation(target,heading);
    return true;
  }
  const {position,entries}=trail;
  // Preserve local forms, active charts and worker results across nearby
  // pages. Limit retained screens so long sessions have a bounded footprint.
  const keep=new Set(entries.slice(Math.max(0,position-6),position+4).map(e=>e?.activeTab));
  const prev=entries[position-1],next=entries[position+1];
  const currentSection=sectionName(route);
  const destination=target=>{
    if (target.activeTab!==route.activeTab || target.reviewOpen) return label(target);
    if (route.activeTab==='settings')
      return route.settingsPage===target.settingsPage && !target.rowTitle ? label(target)+' overview' : label(target);
    if (route.activeTab==='roth' && target.searchTarget?.mode!==route.searchTarget?.mode) return label(target);
    const section=sectionName(target);
    if (section && section!==currentSection) return section;
    if (route.anchor && !target.anchor) return target.top===0?'the top':'your previous spot';
    return label(target);
  };
  const controls=<nav className="return-path print:hidden" aria-label="Page history">
    <Direction name={prev && destination(prev)} go={go}/>
    <Direction forward name={next && destination(next)} go={go}/>
  </nav>;
  const location=<RecentPages key={position} {...{entries,position,destination,go,reading}}
    detail={route.activeTab==='settings' || pageLinks[route.activeTab]?.some(link=>link.anchor) ? null : currentSection}/>;
  return {remember,controls,location,keep,reading,back:()=>go(-1)};
}

function restoreLocation(target,heading) {
  requestAnimationFrame(()=>{
    const review=target.reviewOpen ? document.querySelector('.plan-review') : null;
    const rows=target.openRows ? settingsRows() : [];
    for (const row of rows) {
      const open=target.openRows.includes(row.dataset.settingsTitle);
      if (row.tagName==='DETAILS') row.open=open;
      else if (expanded(row)!==open) toggleFor(row)?.click();
    }
    requestAnimationFrame(()=>{
      const row=rows.find(el=>el.dataset.settingsTitle===target.rowTitle);
      const month=target.month && row?.querySelector('[data-budget-month="'+target.month+'"]');
      const source=target.focus?.deref();
      const focus=month || (source?.getClientRects().length ? source : review?.querySelector('.review-close') || toggleFor(row) || heading.current);
      focus?.focus({preventScroll:true});
      const toolbar=workspaceScrollOffset();
      const top=target.top ? target.top+toolbar-target.toolbar : 0;
      window.scrollTo({top,behavior:'instant'});
      if ((row || review) && focus) {
        const rect=focus.getBoundingClientRect();
        if (rect.top<toolbar-24 || rect.bottom>window.innerHeight)
          window.scrollBy({top:rect.top-toolbar,behavior:'instant'});
      }
    });
  });
}
