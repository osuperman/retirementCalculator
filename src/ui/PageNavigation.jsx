import { useSyncExternalStore } from 'react';
import { PAGE_TITLES, PAGE_HINTS, healthcareHeading, healthcareSection, healthcareShortcut, pageAction } from './navigation.js';
import { editAccountsTitle } from './accountSections.js';
import { pageLinks } from './pageLinks.js';
import { sectionHint } from './sectionHints.js';
import { useHeaderMenu } from './useHeaderMenu.js';
import './PageNavigation.css';

const projections = ['plan', 'timeline', 'portfolio', 'years'];
const explained = ['plan', 'years', 'taxReport', 'healthReport', 'roth', 'risk'];

// Only this control subscribes to the reading position. The projection stays
// mounted and forms keep their drafts when the section list opens and closes.
function PageSections({active, page, sections, reading, couple, reportSection, table, yearTab, beginner, onLink, onSection, tools}) {
  const {section, first, available, view} = useSyncExternalStore(reading.subscribe,reading.getSnapshot);
  const {open,rootProps,triggerProps,panelProps} = useHeaderMenu();
  const list = panelProps.id;
  const links = active==='settings'
    ? sections.filter(item=>item.page===page).map(item=>({label:item.title}))
    : (pageLinks[active] || []).filter(link=>(link.kind!=='survivor' || couple)
      && (link.couple==null || link.couple===couple)
      && (!link.conditional || available.includes(link.anchor)));
  if (!links.length && !tools.length) return null;
  const current = section || links.find(link=>link.reportSection ? link.reportSection===reportSection
    : link.table ? link.table===table : link.yearTab ? !table && link.yearTab===yearTab
    : String(link.view ?? link.mode ?? link.kind)===view)?.label || first;
  return <nav className="page-sections" aria-label="On this page" data-tools-only={!links.length || undefined} {...rootProps}>
    <button type="button" {...triggerProps}>
      On this page
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2"/></svg>
    </button>
    <ul hidden={!open} {...panelProps}>
      {links.map((link,i)=>{
        const hint = sectionHint(active,link.label);
        const label = link.label === healthcareSection ? healthcareHeading : link.label;
        return <li key={link.anchor || link.label}>
          <button type="button" aria-label={label} aria-current={current===link.label ? 'location' : undefined}
            aria-describedby={hint ? list+'-'+i : undefined}
            onClick={()=>{
              if (active==='settings') onSection(active,link.label);
              else onLink(active,link);
            }}>
            {label}
            {hint && <small id={list+'-'+i} className={beginner?'':'sr-only'}>{hint}</small>}
          </button>
        </li>;
      })}
      {tools.map(([label,run])=><li className="page-tool-choice" key={label}>
        <button type="button" onClick={()=>run()}>{label}</button>
      </li>)}
    </ul>
  </nav>;
}

// Row one of every page header. Each tool keeps its slot. A tool that has no use
// on this page leaves the slot empty, and phones list the first two in the menu.
export function PageTools({printReport,explain,children,...props}) {
  const {active,reviewing}=props;
  const canPrint = active!=='reports';
  const printLabel = active==='savedCompare' ? 'Print comparison' : 'Print summary';
  const tools = [
    ...(explained.includes(active) ? [['Explain my numbers',()=>explain()]] : []),
    ...(canPrint ? [[printLabel,printReport]] : []),
  ];
  return <div className="page-navigation">
    <button type="button" className="explain-tool" data-unused={!explained.includes(active) || undefined} onClick={()=>explain()}>Explain my numbers</button>
    <PageSections key={active==='settings'?reviewing?'review':props.page:active} {...props} sections={reviewing?[]:props.sections} tools={tools}/>
    <button type="button" className="save-pdf" data-unused={!canPrint || undefined} onClick={printReport}>
      <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 7V2h10v5M5 14H2V7h16v7h-3M5 11h10v7H5zM14 9h2"/>
      </svg>
      {printLabel}
    </button>
    {children}
  </div>;
}

// Row two: views of the same plan on the left, the page's main button on the right.
export function PageViews({active,page,reviewing,navigate,onPage,onSection,setSetupSlot}) {
  const editing = active==='settings' && !reviewing;
  const action = active==='accounts'
    ? <button type="button" className="primary-action" onClick={()=>onPage('savings')}>{editAccountsTitle}</button>
    : editing && page==='savings'
      ? <button type="button" className="secondary-action" onClick={()=>navigate('accounts')}>{pageAction('accounts')}</button>
      : active==='healthReport' || (editing && ['taxes','spending'].includes(page))
        ? <button type="button" className={(editing ? 'secondary-action' : 'primary-action')+' healthcare-shortcut'} aria-label={healthcareShortcut+' before and after Medicare starts'}
          onClick={()=>onSection('settings',healthcareSection)}>{healthcareShortcut} <span aria-hidden="true">→</span></button>
        : active==='plan' && setSetupSlot ? <div className="setup-shortcut" ref={setSetupSlot}/> : null;
  const views = projections.includes(active);
  if (!views && !action) return null;
  return <div className="page-views">
    {views && <nav className="control-switch plan-views" aria-label="Plan views">
      {projections.map(id=><button type="button" key={id} title={PAGE_HINTS[id]} aria-current={active===id ? 'page' : undefined}
        onClick={()=>{ if (active!==id) navigate(id); }}>{PAGE_TITLES[id]}</button>)}
    </nav>}
    {action}
  </div>;
}

// Say which part of a setup page is open without moving the title or its tools.
export function OpenSection({reading}) {
  const section = useSyncExternalStore(reading.subscribe, ()=>reading.getSnapshot().openSection);
  return section ? <span className="open-section">{section===healthcareSection ? healthcareHeading : section}</span> : null;
}
