import { useId, useRef, useState, useSyncExternalStore } from 'react';
import { PAGE_TITLES, PAGE_HINTS, healthcareHeading, healthcareSection, healthcareShortcut } from './navigation.js';
import { editAccountsTitle } from './accountSections.js';
import { pageLinks } from './pageLinks.js';
import { sectionHint } from './sectionHints.js';
import './PageNavigation.css';

const projections = ['plan', 'timeline', 'portfolio', 'years'];

function RelatedViews({active, page, navigate, onPage}) {
  const balances = active === 'settings' && page === 'savings';
  const accounts = active === 'accounts' || balances;
  if (!accounts && !projections.includes(active)) return null;
  const views = accounts ? [
    ['accounts', 'Review balances', 'What are my starting balances?'],
    ['settings', editAccountsTitle, 'Where do I enter balances, contributions and my cash reserve?'],
  ] : projections.map(id => [id, PAGE_TITLES[id], PAGE_HINTS[id]]);
  return <nav className={accounts ? 'control-switch related-views' : 'control-switch related-views plan-views'} aria-label={accounts ? 'Account views' : 'Plan views'}>
    {views.map(([id,label,hint])=><button type="button" key={id} title={hint}
      aria-current={active===id ? 'page' : undefined}
      onClick={()=>{ if (active!==id) id==='settings' ? onPage('savings') : navigate(id); }}>
      {label}
    </button>)}
  </nav>;
}

// Only this control subscribes to the reading position. The projection stays
// mounted and forms keep their drafts when the section list opens and closes.
function PageSections({active, page, sections, reading, couple, reportSection, table, yearTab, beginner, onLink, onSection, compact}) {
  const {section, first, available, view} = useSyncExternalStore(reading.subscribe,reading.getSnapshot);
  const [open,setOpen] = useState(false);
  const trigger = useRef(null);
  const list = useId();
  const links = active==='settings'
    ? sections.filter(item=>item.page===page).map(item=>({label:item.title}))
    : (pageLinks[active] || []).filter(link=>(link.kind!=='survivor' || couple)
      && (link.couple==null || link.couple===couple)
      && (!link.conditional || available.includes(link.anchor)));
  if (!links.length) return null;
  const current = section || links.find(link=>link.reportSection ? link.reportSection===reportSection
    : link.table ? link.table===table : link.yearTab ? !table && link.yearTab===yearTab
    : String(link.view ?? link.mode ?? link.kind)===view)?.label || first;
  function dismiss() {
    setOpen(false);
    trigger.current.focus({preventScroll:true});
  }
  return <nav className="page-sections" aria-label="On this page" onBlur={event=>{
    if (compact && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={event=>{
    if (event.key==='Escape' && open) {
      event.stopPropagation();
      dismiss();
    }
  }}>
    <button type="button" ref={trigger} aria-expanded={open} aria-controls={list} onClick={()=>setOpen(!open)}>
      On this page
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2"/></svg>
    </button>
    <ul id={list} hidden={!open}>
      {open && links.map((link,i)=>{
        const hint = sectionHint(active,link.label);
        const label = link.label === healthcareSection ? healthcareHeading : link.label;
        return <li key={link.anchor || link.label}>
          <button type="button" aria-label={label} aria-current={current===link.label ? 'location' : undefined}
            aria-describedby={hint ? list+'-'+i : undefined}
            onClick={()=>{
              dismiss();
              if (active==='settings') onSection(active,link.label);
              else onLink(active,link);
            }}>
            {label}
            {hint && <small id={list+'-'+i} className={beginner?'':'sr-only'}>{hint}</small>}
          </button>
        </li>;
      })}
    </ul>
  </nav>;
}

export function PageNavigation({navigate,onPage,printReport,explain,setSetupSlot,...props}) {
  const {active,page}=props;
  return <div className="page-navigation print:hidden">
    <RelatedViews active={active} page={page} navigate={navigate} onPage={onPage}/>
    <PageSections key={active==='settings'?page:active} {...props}/>
    {['plan','years','taxReport','healthReport','roth','risk'].includes(active) &&
      <button type="button" onClick={()=>explain()}>Explain my numbers</button>}
    {active!=='reports' && <button type="button" className="save-pdf" onClick={printReport}>
      <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 7V2h10v5M5 14H2V7h16v7h-3M5 11h10v7H5zM14 9h2"/>
      </svg>
      {active==='plan' || active==='savedCompare' ? 'Save as PDF' : 'Save summary as PDF'}
    </button>}
    {(active==='healthReport' || (active==='settings' && ['taxes','spending'].includes(page))) &&
      <button type="button" className="healthcare-shortcut" onClick={()=>props.onSection('settings',healthcareSection)}>
        <span>{healthcareShortcut} <span className={props.compact ? 'sr-only' : undefined}>before and after Medicare starts</span></span>
        <span aria-hidden="true">→</span>
      </button>}
    {props.compact && active==='plan' && <div className="setup-shortcut" ref={setSetupSlot}/>}
  </div>;
}
