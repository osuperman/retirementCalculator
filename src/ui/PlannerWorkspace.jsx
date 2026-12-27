import { yearLabel } from './yearLabels.js';
import { useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { fmtMoneyFull } from '../finance/engine.js';
import { fieldLabel } from '../finance/fieldLabels.js';
import { buildReviewItems } from './reviewModel.js';
import { PAGE_TITLES, SETTINGS_PAGES, COST_SECTIONS, PAGE_HINTS, SETTING_HINTS, YEAR_TABS, SettingsPageContext } from './navigation.js';
import { ReviewContext } from './ReviewContext.js';
import { coreMenu, extraMenu, isExtra } from './learningMode.js';
import { navigationYears } from './yearNavigation.js';
import { YearList } from './YearList.jsx';
import { pageLinks } from './pageLinks.js';
import { sectionHint } from './sectionHints.js';
import { roundingNote, yearAnswer } from './yearAnswer.js';
import { withdrawalLabel } from './accountPalette.js';
import { yearFigures } from './projectionView.js';
import { findSection, revealSection, scrollToWorkspaceElement } from './revealSection.js';
import './PlannerNavigation.css';

export function NumericField({ value, onValue, nullable = false, emptyZero = false, wholeRange, ...props }) {
  const display = emptyZero && value===0 ? '' : value ?? '';
  const [draft, setDraft] = useState(display);
  const [rejected, setRejected] = useState(false);
  useEffect(() => { setDraft(display); setRejected(false); }, [display]);
  const [min,max] = wholeRange ?? [props.min,props.max];
  return <><input {...props} type="number" value={draft} min={min} max={max}
    onKeyDown={wholeRange ? event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        event.currentTarget.blur();
      }
    } : props.onKeyDown}
    onChange={event => {
      const text = event.target.value;
      setDraft(text);
      // A single digit is part of typing a two-digit age, not a new projection.
      if (wholeRange) {
        setRejected(false);
        if (!event.target.validity.valid) return;
      }
      if (text !== '' && Number.isFinite(Number(text))) onValue(Number(text));
    }}
    onBlur={event => {
      if (wholeRange) setRejected((draft === '' && !nullable) || !event.target.validity.valid);
      if (draft === '' && !event.target.validity.badInput && nullable && value!=null) onValue(null);
      else if (draft === '' && !event.target.validity.badInput && emptyZero && value) onValue(0);
      else setDraft(display);
    }} />
    {rejected && <span className="block text-xs text-amber-800 mt-1" role="status">
        Please enter a whole number from {min} to {max}. {value == null ? 'We’ve kept the default for now.' : 'We’ve kept '+value+' for now.'}
    </span>}
  </>;
}

// Keep the page tree mounted so folding a group preserves its open submenus.
function NavGroup({title,open,onToggle,children}) {
  const id = useId();
  return <div className="workspace-nav-group" role="group" aria-label={title}>
    <button type="button" className="workspace-nav-title" aria-expanded={open} aria-controls={id} onClick={onToggle}>
      {title}
      <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 8l5 5 5-5"/></svg>
    </button>
    <div className="workspace-nav-pages" id={id} hidden={!open}>{children}</div>
  </div>;
}

// Start folded on ordinary visits. An explicit toggle takes precedence over
// automatic expansion for the remainder of this visit.
function NavPage({ pageKey, label, hint, current, sections, section, onOpen, onSection, className, icon, children, visit, targeted, tracking }) {
  const [expanded, setExpanded] = useState(null);
  useLayoutEffect(() => setExpanded(null), [current,visit]);
  const open = expanded ?? (current && Boolean(children || targeted || tracking));
  const id = useId();
  return <>
    <div className="workspace-nav-row">
      <button className={className} aria-label={label} aria-describedby={hint ? id+'-hint' : undefined} aria-current={current ? 'page' : undefined} onClick={onOpen}>
        {icon && <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon}/></svg>}
        <span>{label}{hint && <small id={id+'-hint'}>{hint}</small>}</span>
      </button>
      {(sections.length > 0 || children) && <button className="workspace-nav-toggle" aria-expanded={open} aria-controls={id} aria-label={`${open ? 'Hide' : 'Show'} the parts of ${label}`} title={`${open ? 'Hide' : 'Show'} the parts of ${label}`}
        onClick={() => setExpanded(!open)}><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 5l5 5-5 5"/></svg></button>}
    </div>
    {children && <div id={id} className="workspace-subnav" hidden={!open}>{children}</div>}
    {sections.length > 0 && <ul id={id} className="workspace-nav-sections" hidden={!open}>{sections.map((title,index) => {
      const description = id+'-section-'+index;
      return <li key={title}>
        <button aria-label={label+' · '+title} aria-describedby={description}
          aria-current={current && section === title ? 'location' : undefined} onClick={() => onSection(title)}>
          <span>{title}</span>
          <small id={description}>{sectionHint(pageKey,title)}</small>
        </button>
      </li>;
    })}</ul>}
  </>;
}

const icons = {
  annual:'M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M8 15l3 3 5-5',
  snapshots:'M3 12a9 9 0 1 0 3-7L3 8m0-5v5h5m4 0v5l4 2',
  estate:'M12 20V4M5 20h14M3 6h18M7 6l-4 8h8L7 6m10 0-4 8h8l-4-8',
  property:'M2 10l10-8 10 8M5 9v12h14V9m-9 12v-8h4v8',
  reports:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',
  decisions: 'M12 21V9M12 13l-7-7m0 5V6h5M12 13l7-7m-5 0h5v5',
  guardrails: 'M4 4h16M4 20h16M3 15l5-5 5 4 8-7',
  lifestyle: 'M3 3h18v18H3z M3 9h18 M9 9v12 M13 13h4 M13 17h4',
  accounts: 'M3 9h18L12 3z M5 12v6 M12 12v6 M19 12v6 M3 21h18',
  taxReport: 'M5 3h14v18l-4-2-3 2-3-2-4 2z M9 15l6-8 M9 8h.5 M15 14h.5',
  healthReport: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  roth: 'M3 7h17l-4-4 M21 17H4l4 4 M16 11l4-4 M8 13l-4 4',
  center: 'M3 4h8v6H3z M14 4h7v6h-7z M3 14h8v6H3z M14 14h7v6h-7z',
  forecast: 'M3 18l6-6 4 2 8-10 M3 18l6-3 4 3 8-5 M3 18l6 1 4-1 8 3',
  timeline: 'M5 5h14M5 12h14M5 19h14M8 2v6M16 9v6M10 16v6',
  stress: 'M12 2l8 4v6c0 4-4 8-8 10-4-2-8-6-8-10V6z M12 7v6m0 3v1',
  plan: 'M3 3v17h18 M7 14l4-5 4 3 6-8',
  years: 'M4 4h16v16H4z M4 9h16 M9 9v11 M4 14h16',
  savedCompare: 'M10 5H3v14h7z M14 3h7v14h-7z',
  settings: 'M4 6h5m5 0h6M4 12h10m5 0h1M4 18h2m5 0h9 M9 4h5v4H9z M14 10h5v4h-5z M6 16h5v4H6z',
  budget: 'M2 11l10-8 10 8 M5 9v12h14V9 M10 21v-7h4v7',
  compare: 'M6 3v4m12-4v4M3 10h18M3 5h18v16H3z M8 15h8m-3-3 3 3-3 3',
  strategies: 'M5 20v-5a5 5 0 0 1 5-5h10m-4-4 4 4-4 4 M5 10V3M2 6l3-3 3 3',
  risk: 'M3 6l7 7 4-4 7 8 M15 17h6v-6',
};

function useMenuDismissal(root, open, setOpen) {
  useEffect(() => {
    if (!open) return;
    const dismiss = event => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [root, open, setOpen]);
}

export function PlanMenu({children}) {
  const root = useRef(null);
  const [open,setOpen] = useState(false);
  useMenuDismissal(root, open, setOpen);
  return <details className="scenario-menu" ref={root} open={open} onToggle={event=>setOpen(event.currentTarget.open)}
    onKeyDown={event=>{
      if (event.key==='Escape' && open) {
        setOpen(false);
        root.current.querySelector('summary').focus({preventScroll:true});
      }
    }}>
    <summary>More <span aria-hidden="true">⌄</span></summary>
    <div onClick={event=>{if (event.target.closest('button')) setOpen(false);}}>{children}</div>
  </details>;
}

// Scroll only the menu's own viewport. Scrolling the window here would
// change the section we're following, or displace a restored Back position.
function followMenuLocation(pages, mobile) {
  if (!pages.offsetWidth || pages.querySelector(':focus-visible')) return;
  const scroller = mobile ? pages : pages.closest('.quick-sidebar');
  const current = [...pages.querySelectorAll('[aria-current]')].findLast(node => node.offsetWidth);
  if (!current) return;
  const bounds = scroller.getBoundingClientRect();
  const top = Math.max(bounds.top, 0) + pages.querySelector('.menu-groups-toggle').offsetHeight + 8;
  const bottom = Math.min(bounds.bottom, window.innerHeight) - 8;
  const rect = current.getBoundingClientRect();
  if (rect.top < top || rect.bottom > bottom) {
    const padding = Math.max(0, Math.min(70, (bottom - top - rect.height) / 2));
    scroller.scrollTop += rect.top < top || rect.height > bottom - top
      ? rect.top - top - padding : rect.bottom - bottom + padding;
  }
}

export function WorkspaceNav({ beginner, active, onNavigate, onLink, location, reading, couple, reviewCount = 0, page, sections = [], section, onSection, onPage, onAssistant, assistantOpen, onChanges, changesOpen }) {
  const [expanded, setExpanded] = useState(false);
  const [folded, setFolded] = useState([]);
  const {section:visible, first, available, view, scrolled} = useSyncExternalStore(reading.subscribe,reading.getSnapshot);
  const linksFor=key=>(pageLinks[key] || []).filter(link=>(link.kind!=='survivor'||couple)
    && (link.couple==null || link.couple===couple)
    && (!link.conditional || (active===key && available.includes(link.anchor))));
  const currentSection = visible || linksFor(active).find(link=>link.reportSection?link.reportSection===location.reportSection:
    link.table?link.table===location.table:link.yearTab?(!location.table && link.yearTab===location.yearTab):
    String(link.view ?? link.mode ?? link.kind)===view)?.label;
  const tracking = Boolean(currentSection && (visible || scrolled));
  const menu = useId();
  const nav = useRef(null);
  const toggle = useRef(null);
  const pages = useRef(null);
  useMenuDismissal(nav, expanded, setExpanded);
  const choose = callback => (...args) => { setExpanded(false); callback(...args); };
  const destination = [active,location.visit,location.anchor,location.reportSection,location.yearTab,location.table,page,section].join('|');
  const groups = [...coreMenu, ...extraMenu];
  const activeGroup = groups.find(([,items])=>items.some(([key])=>key===active))?.[0];
  const allFolded = groups.every(([title])=>folded.includes(title));
  useLayoutEffect(() => {
    setFolded(old=>old.includes(activeGroup) ? old.filter(title=>title!==activeGroup) : old);
  },[activeGroup,destination]);
  useLayoutEffect(() => {
    const panel = pages.current;
    const button = toggle.current;
    const follow = () => followMenuLocation(panel, Boolean(button.offsetWidth));
    const frame = requestAnimationFrame(follow);
    const resize = new ResizeObserver(follow);
    resize.observe(panel.closest('.quick-sidebar'));
    return () => { cancelAnimationFrame(frame); resize.disconnect(); };
  },[destination,currentSection,expanded,beginner]);
  useLayoutEffect(() => {
    if (!expanded) return;
    const button = toggle.current;
    const panel = pages.current;
    const fit = () => {
      if (!button.offsetWidth) return setExpanded(false);
      const {top,bottom} = button.getBoundingClientRect();
      const below = window.innerHeight - bottom;
      // A tall header can leave little room below the button in landscape
      // or at large text sizes. Open upward without scrolling the document.
      const above = below < 260 && top > below;
      panel.toggleAttribute('data-above', above);
      panel.style.maxHeight = Math.max(0,(above ? top : below) - 8)+'px';
    };
    fit();
    window.addEventListener('resize',fit);
    window.addEventListener('scroll',fit,{passive:true});
    return () => {
      panel.style.removeProperty('max-height');
      panel.removeAttribute('data-above');
      window.removeEventListener('resize',fit);
      window.removeEventListener('scroll',fit);
    };
  },[expanded]);
  const toggleGroups = () => {
    setFolded(allFolded ? [] : groups.map(([title])=>title));
    const scroller = toggle.current.offsetWidth ? pages.current : pages.current.closest('.quick-sidebar');
    scroller.scrollTop = 0;
  };
  const renderGroup = ([title,items]) => <NavGroup title={title} key={title} open={!folded.includes(title)}
      onToggle={()=>setFolded(old=>old.includes(title) ? old.filter(item=>item!==title) : [...old,title])}>
      {items.map(([key, label]) => <div className="workspace-nav-item" key={key}>
        <NavPage pageKey={key} label={label} hint={PAGE_HINTS[key]} icon={icons[key]} current={active === key} className={active === key ? 'selected' : ''} onOpen={choose(() => onNavigate(key))}
          visit={location.visit} targeted={key==='budget' ? section : location.anchor || location.detail}
          sections={key === 'budget' ? COST_SECTIONS : linksFor(key).map(item=>item.label)}
          section={currentSection || first} tracking={tracking}
          onSection={choose(title => key==='budget'?onSection(key,title):onLink(key,linksFor(key).find(item=>item.label===title)))}>
          {key === 'settings' && SETTINGS_PAGES.map(([id, name]) =>
            <NavPage pageKey={key} key={id} label={name} hint={SETTING_HINTS[id]} current={active === 'settings' && page === id} onOpen={choose(() => onPage(id))}
              visit={location.visit} targeted={section} tracking={tracking}
              sections={sections.filter(item => item.page === id).map(item => item.title)} section={currentSection || first} onSection={choose(title => onSection(key, title))} />)}
        </NavPage>
        {key === 'settings' && reviewCount > 0 && <button className="nav-review-link" aria-label={'Things to check '+reviewCount} aria-describedby={menu+'-review'} onClick={choose(() => onNavigate('history'))}>
          <span>Things to check <span className="workspace-nav-badge">{reviewCount}</span></span>
          <small id={menu+'-review'}>Which entries need another look?</small>
        </button>}
      </div>)}
    </NavGroup>;
  const pageName = active === 'settings' ? SETTINGS_PAGES.find(([id])=>id===page)?.[1] : PAGE_TITLES[active];
  return <nav ref={nav} className="workspace-nav planner-navigation" aria-label="Planner pages" onKeyDown={event => {
    if (event.key === 'Escape' && expanded && toggle.current.offsetWidth) {
      setExpanded(false);
      toggle.current.focus({preventScroll:true});
    } else if (event.key === 'Escape') {
      if (event.target.matches('.workspace-nav-toggle[aria-expanded=true],.workspace-nav-title[aria-expanded=true]')) {
        event.target.click();
        return;
      }
      const list = event.target.closest('.workspace-nav-sections, .workspace-subnav, .workspace-nav-pages');
      const control = list?.previousElementSibling;
      const button = control?.matches('button') ? control : control?.querySelector('.workspace-nav-toggle');
      button?.click();
      button?.focus();
    }
  }}>
    <button ref={toggle} className="planner-menu-toggle" aria-expanded={expanded} aria-controls={menu} onClick={() => setExpanded(!expanded)}>
      <span>Planner menu</span><span>{currentSection || pageName}</span>
      <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 8l5 5 5-5"/></svg>
    </button>
    <div id={menu} ref={pages} className="planner-menu-pages">
      <button type="button" className="menu-groups-toggle" onClick={toggleGroups}>
        <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d={allFolded ? 'M5 8l5-5 5 5M5 12l5 5 5-5' : 'M5 3l5 5 5-5M5 17l5-5 5 5'}/>
        </svg>
        {allFolded ? 'Expand groups' : 'Collapse groups'}
      </button>
      {coreMenu.map(renderGroup)}
      <details className="more-planner-tools" key={beginner ? (isExtra(active)?active:'essentials') : 'advanced'} open={!beginner || isExtra(active)}>
        <summary>More planning tools</summary>
        {extraMenu.map(renderGroup)}
      </details>
      <div className="workspace-nav-tools">
        <button id="try-changes-button" className="assistant-launch" aria-label="Try changes" aria-describedby={menu+'-try'} aria-expanded={changesOpen} onClick={choose(onChanges)}>
          Try changes<small id={menu+'-try'}>What if I change a few numbers?</small>
        </button>
        <button className="assistant-launch" aria-label="Ask about this plan" aria-describedby={menu+'-ask'} aria-expanded={assistantOpen} onClick={choose(onAssistant)}>
          Ask about this plan<small id={menu+'-ask'}>How do I make sense of my results?</small>
        </button>
      </div>
    </div>
  </nav>;
}

export function ScenarioDialog({ request, onSubmit, onClose, error, fromSample }) {
  const ref = useRef(null);
  const id = useId();
  const [name, setName] = useState(request.initial || '');
  useEffect(() => {
    const previous = document.activeElement;
    ref.current.showModal();
    return () => previous?.focus();
  }, []);
  return <dialog ref={ref} className="workspace-dialog" aria-labelledby={id}
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <form onSubmit={event => { event.preventDefault(); if (name.trim()) onSubmit(name.trim()); }}>
      <h2 id={id}>{request.kind === 'delete' ? 'Delete this plan?' : request.kind === 'rename' ? 'Rename plan' : 'Save a new plan'}</h2>
      <p>{request.kind === 'delete' ? `Delete “${request.initial}” and its action plans, snapshots and balance history from this browser? This cannot be undone. A plan export does not include these records.` : 'Your plan is saved in this browser only.'}</p>
      {fromSample && ['new','snapshot'].includes(request.kind) && <p>This copy keeps all sample amounts you haven’t changed. To start with blank amounts, choose More → Set up a new plan.</p>}
      {request.kind === 'snapshot' && <p>This saves a separate copy. Your working plan stays open.</p>}
      {error && <p role="alert" className="save-error">{error}</p>}
      {request.kind !== 'delete' && <><label htmlFor={`${id}-name`}>Plan name</label>
      <input id={`${id}-name`} autoFocus value={name} maxLength={100} onChange={event => setName(event.target.value)} /></>}
      <div className="dialog-actions"><button autoFocus={request.kind === 'delete'} type="button" onClick={onClose}>Cancel</button>
        <button className="primary-action" disabled={!name.trim()}>{request.kind === 'delete' ? 'Delete plan' : 'Save plan'}</button></div>
    </form>
  </dialog>;
}

export { ChangeReview as BaselineControls } from './ChangeReview.jsx';

export function ExploreDetails({ onNavigate, noticeCount }) {
  return <section className="explore-details">
    <h2>Explore the details</h2>
    {[
      ['years', PAGE_TITLES.years, 'Income, tax, withdrawals and account balances for each year'],
      ['history', 'Things to check', noticeCount ? `${noticeCount} details may change your results` : 'Your information has nothing left to check'],
      ['risk', PAGE_TITLES.risk, 'Test your plan against 500 possible futures'],
    ].map(([key, label, description]) => <button key={key} aria-label={label} onClick={() => onNavigate(key)}>
      <span><strong>{label}</strong><small>{description}</small></span>
    </button>)}
  </section>;
}

function targetElement(root, target) {
  const field = target.fields.map(key => root.querySelector(`[data-review-owner="${target.owner}"] [data-review-field="${key}"]`)).find(Boolean);
  return [field ?? root.querySelector(`.financial-details[data-review-owner="${target.owner}"]`), Boolean(field)];
}

// Fields stay mounted on every page, so a link can find one before its page opens.
export function SettingsPage({ id, children }) {
  return <div data-settings-page={id} hidden={useContext(SettingsPageContext) !== id}>{children}</div>;
}

export function SettingsWorkspace({ children, page, setPage, onPage, onBeforeReview, guided, historyRequest, sectionRequest, onSections, notices = [], blockers = [], valid = true, inputs, active = true, onYear }) {
  const root = useRef(null);
  const reviewList = useRef(null);
  const [reveal, setReveal] = useState(null);
  const reviews = useMemo(() => buildReviewItems(notices, inputs, blockers), [notices, inputs, blockers]);
  const show = useCallback((element, focusInput = false) => {
    if (!element) return;
    if (reviewList.current) reviewList.current.open = false;
    setPage(element.closest('[data-settings-page]').dataset.settingsPage);
    setReveal({ element, focusInput });
  }, [setPage]);
  useEffect(() => { if (reviewList.current) reviewList.current.open = false; }, [page]);
  // Runs after the page holding the element is visible, so it can be scrolled to.
  useEffect(() => { if (reveal) revealSection(reveal.element, reveal.focusInput); }, [reveal]);
  useEffect(() => {
    if (!active || !historyRequest) return;
    if (!reviewList.current) return show(root.current.querySelector('.financial-details'));
    const frame = requestAnimationFrame(() => {
      reviewList.current.open = true;
      scrollToWorkspaceElement(reviewList.current);
      reviewList.current.querySelector('summary').focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [active, historyRequest, show]);
  useEffect(() => {
    if (!active || !sectionRequest) return;
    if (sectionRequest.element && root.current.contains(sectionRequest.element)) show(sectionRequest.element,true);
    else if (sectionRequest.fields) show(...targetElement(root.current, sectionRequest));
    else {
      const section=findSection(root.current, sectionRequest.title);
      show((sectionRequest.anchor && section?.querySelector(sectionRequest.anchor)) || section);
    }
  }, [active, sectionRequest, show]);
  // The menu lists what is really on each page, so it always matches the plan type and names.
  useEffect(() => {
    onSections?.([...root.current.querySelectorAll('[data-settings-title]')]
      .filter(item => !item.parentElement.closest('[data-settings-title]'))
      .map(item => ({ page: item.closest('[data-settings-page]').dataset.settingsPage, title: item.dataset.settingsTitle })));
  }, [inputs, onSections]);
  const step = SETTINGS_PAGES.findIndex(([id]) => id === page);
  const [, title, description] = SETTINGS_PAGES[step];
  const [previous, next] = [SETTINGS_PAGES[step - 1], SETTINGS_PAGES[step + 1]];
  return <ReviewContext.Provider value={reviews}><SettingsPageContext.Provider value={page}><section className="settings-workspace" aria-label="Your information">
    <div className="settings-heading"><p>{guided ? 'Step' : 'Page'} {step + 1} of {SETTINGS_PAGES.length}</p><h2>{title}</h2><p>{description}</p></div>
    <div ref={root} className="settings-editor">
      {reviews.length > 0 && <details ref={reviewList} className="settings-notices plan-review"><summary>Things to check ({reviews.length})
        {blockers.length > 0 && <strong className="review-must">We need more information</strong>}</summary>
        <p>{blockers.length ? 'Start with the items marked “Must fix” so we can calculate your results.' : !valid ? 'We couldn’t calculate every year. Check these details before using your results.' : 'These details can change how long your money lasts. Choose one to check the numbers you entered.'}</p>
        <ul className="review-list">{reviews.map(item => <li className="review-item" key={item.id}>
          <p className="review-impact">{item.blocking && <strong className="review-must">Must fix</strong>}Affects {item.impact}</p>
          <p id={item.id}>{item.message}</p>
          <div className="review-actions">{item.targets.length ? item.targets.map(target => <button type="button" key={target.owner} aria-describedby={item.id} onClick={() => {onBeforeReview?.();show(...targetElement(root.current, target));}}>
            {item.action}{target.owner !== 'individual' ? ` · ${target.owner === 'shared' ? 'Household' : target.owner === 'primary' ? 'Primary' : 'Spouse'}` : ''}
          </button>) : <button type="button" aria-describedby={item.id} onClick={() => {
            if (item.year) return onYear?.(item.year);
            onBeforeReview?.();
            show(root.current.querySelector('.financial-details'));
          }}>{item.action}</button>}</div>
        </li>)}</ul></details>}
      {children}
      <nav className="settings-steps" aria-label="Move between pages">
        {previous ? <button type="button" onClick={() => onPage(previous[0])}>← {previous[1]}</button> : <span />}
        {next ? <button type="button" className="primary-action" onClick={() => onPage(next[0])}>Next: {next[1]} →</button>
          : <button type="button" className="primary-action" onClick={() => onPage(null)}>See your results →</button>}
      </nav>
    </div>
  </section></SettingsPageContext.Provider></ReviewContext.Provider>;
}

const YEAR_GROUPS = [
  ['Income and spending', [['wagesAvailable','Salary allocated to the plan'],['partTimeGross','Part-time gross pay'],['partTime','Part-time spendable income'],['ss','Social Security'],['pension','Pension'],['spending','Spending'],['fullYearTax','Income taxes and penalties'],['ficaTax','Employee payroll tax'],['unmetCashFlow','Unfunded need']]],
  ['Withdrawals and transfers', [['fromCash',withdrawalLabel('cash')],['fromTaxable',withdrawalLabel('taxable')],['from401k','Employer plan'],['fromIra','Traditional IRA (including SEPP)'],['fromRoth','Roth accounts'],['fromRoth401k','Included employer Roth'],['fromInherited','Inherited account'],['hsaWithdrawal','HSA'],['seppIncome','Included SEPP income'],['qcd','Direct charitable IRA gifts'],['debtPayment','Credit card payments'],['debtInterest','Credit card interest'],['conversion','Roth conversion (transfer)'],['surplusToCash','Surplus saved to cash'],['surplusToTaxable','Added to brokerage account'],['flexCut','Lifestyle reduction']]],
  ['Tax detail', [['magi','Modified adjusted gross income'],['federalOrdinary','Federal ordinary income tax'],['federalGains','Federal capital gains tax'],['investmentTax','Net investment income tax'],['stateTax','State income tax'],['recaptureTax','SEPP recapture and interest'],['taxableSs','Taxable Social Security'],['realizedGain','Realized capital gains'],['rmdAmount','Required distributions'],['inheritedRmdAmount','Inherited required distribution'],['taxableHsaWithdrawal','Taxable HSA withdrawal'],['irmaaSurcharge','IRMAA surcharge'],['acaSubsidy','Marketplace premium assistance'],['earlyPenalty','Early withdrawal penalty']]],
  ['End-of-year accounts', [['cash','Cash'],['taxable',fieldLabel('balanceTaxable')],['k401',fieldLabel('balance401k')],['tradIra','Traditional IRA (including SEPP)'],['roth','Roth accounts'],['roth401k','Included employer Roth'],['hsa','HSA'],['inherited','Inherited account'],['seppBalance','Included SEPP account'],['debtBalance','Remaining credit card debt'],['total','Year-end portfolio value']]],
];

const yearTabs = Object.entries(YEAR_TABS);

function FlowBar({ title, amount, items, scale, money, children }) {
  return <div className="year-flow">
    <h3>{title} <strong>{money(amount)}</strong></h3>
    <div className="year-flow-track" aria-hidden="true">{items.map(item => <span key={item.key} style={{ width: `${item.amount/scale*100}%`, background: item.color }} />)}</div>
    <ul>{items.map(item => <li key={item.key} className={item.key === 'gap' ? 'is-gap' : ''}><i style={{ background: item.color }} aria-hidden="true" /><span>{item.label}</span> <strong>{money(item.amount)}</strong></li>)}</ul>
    {children}
  </div>;
}

function BrokerageSale({ row, inputs, money, onSetting }) {
  const shared = inputs.mode === 'couple';
  const accounts = (shared ? inputs.couple.shared : inputs).accountList?.balanceTaxable;
  const available = row.fundingTrace?.accounts?.find(account => account.key === 'taxable')?.available;
  return <div className="year-brokerage">
    {row.phase === 'accumulation' && <p>You’d get <strong>{money(row.fromTaxable)}</strong> from selling investments in your brokerage account.</p>}
    <p>{Number.isFinite(available)
      ? <>Before the sale, your brokerage account would hold <strong>{money(available)}</strong> in investments outside your retirement accounts.</>
      : 'Your brokerage account holds investments outside your retirement accounts.'}
      {' '}You may owe tax on any profit from the sale.</p>
    {accounts?.length > 1 && <p>We project sales for all your brokerage accounts together. You decide which investments to sell.</p>}
    <button type="button" className="text-action print:hidden" onClick={() => onSetting({owner:shared ? 'shared' : 'individual',fields:['balanceTaxable']})}>
      Review starting brokerage balance →
    </button>
  </div>;
}

export function YearInspector({ tab, setTab, row, rows, years, inputs, hidden, onSelect, onShowAll, onReport, onSetting, missingBudget, onSpending, real, inflation, firstYear, couple, composition, children, fundingExplanation }) {
  const [showZeros, setShowZeros] = useState(false);
  const id = useId();
  if (!row) return null;
  const factor = real ? Math.pow(1 + inflation, row.year - firstYear) : 1;
  const closingFactor = real ? factor*(1+inflation) : 1;
  const index = rows.findIndex(item => item.year === row.year);
  const money = value => fmtMoneyFull(value/factor);
  const choices = navigationYears(rows, inputs).map((item,i) => ({...item,...years[i]}));
  const choice = choices[index];
  const balance = row.total / closingFactor;
  const change = index > 0 ? balance - rows[index-1].total / factor : null;
  const answer = yearAnswer(row, { money, missingBudget, homeSale:choice?.homeSale, closingMoney: value => fmtMoneyFull(value/closingFactor), couple, short: choice?.short });
  const { income, withdrawals, gap, out, received, costs, saved } = answer.flow;
  const brokerageNote = withdrawals.some(item => item.key === 'taxable') &&
    <BrokerageSale row={row} inputs={inputs} money={money} onSetting={onSetting} />;
  const scale = Math.max(1, received+(row.unmetCashFlow || 0), costs, saved?.amount || 0);
  const rounding = roundingNote(answer.flow,factor);
  const missingCosts = row.phase !== 'accumulation' && missingBudget;
  const reviewCosts = missingCosts || (row.phase !== 'accumulation' && row.spending === 0);
  const descriptions = ['Salary is the pay allocated to the plan after payroll deductions and before income tax.', 'Account withdrawals and transfers.', row.phase === 'accumulation' ? 'This breakdown shows taxes above the tax on your salary. The annual total includes both.' : 'Income measures, taxes and surcharges.', 'Balances after withdrawals, transfers and growth.'];
  const values = {...row, fullYearTax:row.fullYearTax ?? row.tax};
  const renderFields = fields => <><dl>{fields.filter(([key]) => values[key] !== undefined).map(([key, label]) => {
    const isZero = values[key] === 0;
    const included = label.startsWith('Included ');
    return <div key={key} hidden={!showZeros && isZero && key !== 'total' && key !== 'unmetCashFlow'}
      className={`year-value${isZero ? ' is-zero' : ''}${included ? ' is-included' : ''}${key === 'total' ? ' is-total' : ''}${key === 'unmetCashFlow' && row[key] > 0 ? ' is-shortfall' : ''}`}>
      <dt>{label}</dt><dd>{fmtMoneyFull(values[key] / (YEAR_GROUPS[3][1].some(([field])=>field===key) ? closingFactor : factor))}</dd>
    </div>;
  })}</dl>{!showZeros && fields.every(([key]) => values[key] === undefined || values[key] === 0) && !fields.some(([key]) => key === 'total' || key === 'unmetCashFlow') && <p className="year-empty">There’s nothing to show here for this year.</p>}</>;
  const nestIncluded = fields => fields.filter(([key]) => !['seppIncome', 'seppBalance'].includes(key)).flatMap(field => {
    const includedKey = field[0] === 'fromIra' ? 'seppIncome' : field[0] === 'tradIra' ? 'seppBalance' : null;
    const included = fields.find(([key]) => key === includedKey);
    return included ? [field, included] : [field];
  });
  const group = index => {
    const [title, fields] = YEAR_GROUPS[index];
    return <section className={index === 3 ? 'year-portfolio-panel' : ''}><header><h3>{title}</h3><p>{descriptions[index]}</p></header>
      <div className="year-panel-body">
      {index === 0 ? <>
        <h4>Income</h4>{renderFields(fields.slice(0, 5))}
        <h4>Spending and taxes</h4>{renderFields(fields.slice(5, 8))}
        <h4>Shortfall</h4>{renderFields(fields.slice(8))}
      </> : renderFields(nestIncluded(fields))}
      </div>
    </section>;
  };
  const zeroToggle = <label className="year-zero-toggle"><input type="checkbox" checked={showZeros} onChange={event => setShowZeros(event.target.checked)} />Show zero values</label>;
  const moveTab = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = yearTabs.findIndex(([key]) => key === tab);
    const next = {ArrowRight:index+1, ArrowLeft:index-1, Home:0, End:yearTabs.length-1}[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setTab(yearTabs[(next + yearTabs.length) % yearTabs.length][0]);
  };
  const panel = (key, content) => <div role="tabpanel" id={`${id}-${key}-panel`} aria-labelledby={`${id}-${key}`}
    tabIndex={0} className={`year-tab-panel${tab === key ? '' : ' is-closed'}`}>
    {content}
    <div className="year-panel-actions">
      {key !== 'summary' && <button type="button" className="year-show-all year-return" onClick={() => setTab('summary')}>
        Back to {YEAR_TABS.summary}
      </button>}
      <button type="button" className="text-action" onClick={()=>onReport(row.year)}>Review {yearLabel(row.year,row)} in Reports →</button>
    </div>
  </div>;
  return <section className={`year-inspector${hidden ? ' is-closed' : ''}`} aria-label="Selected year breakdown">
    <YearList years={choices} selected={row.year} onSelect={onSelect} onShowAll={onShowAll} valueLabel="Year-end balance" />
    <div className="year-detail">
      <div className="year-view-header">
        <div className="year-inspector-heading">
          <div aria-live="polite"><strong>{choice.phase}</strong><h2 tabIndex={-1}>{choice.age} in {row.year}</h2>
            <p>{real ? "Today's dollars" : 'Future dollars'}</p></div>
          <div className="year-tools">
            <button type="button" className="year-show-all" disabled={!index} onClick={() => onSelect(rows[index-1].year)}>Previous</button>
            <button type="button" className="year-show-all" disabled={index === rows.length-1} onClick={() => onSelect(rows[index+1].year)}>Next year</button>
          </div>
        </div>
        <div className="year-tabs" role="tablist" aria-label="Year details" onKeyDown={moveTab}>
          {yearTabs.map(([key, label]) =>
            <button type="button" role="tab" key={key} id={`${id}-${key}`} aria-controls={`${id}-${key}-panel`}
              aria-selected={tab === key} tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}>{label}</button>)}
        </div>
      </div>
      {choice.events.length > 0 && <div className="year-notes">{choice.events.map(({tag,text}) =>
        <p key={tag}>{text}</p>)}</div>}
      <dl className="year-balance">
        <div><dt>Year-end balance</dt><dd>{fmtMoneyFull(balance)}</dd></div>
        <div><dt>Change from last year</dt><dd>{change == null ? 'First year' : (Math.round(change) > 0 ? '+' : Math.round(change) < 0 ? '−' : '') + fmtMoneyFull(Math.abs(Math.round(change)))}</dd></div>
      </dl>
      {answer.highlights.length>0 && <ul className="year-highlights" aria-label="Important changes this year" aria-live="polite">
        {answer.highlights.map(({label,tone,amount,before,after})=><li key={label} data-event={tone}>
          <strong>{label}</strong>
          <span>{before}<b>{amount}</b>{after}</span>
        </li>)}
      </ul>}
      {row.calculationNotice && <p role="status">{row.calculationNotice}</p>}
      {panel('summary', <>
        <div className="year-answer" aria-live="polite"><p>{answer.text}</p>
          {reviewCosts && <button type="button" className="text-action print:hidden" onClick={onSpending}>
            {missingBudget ? 'Review everyday costs in retirement' : 'Review spending by age'} →
          </button>}
        </div>
        <dl className="year-figures">{yearFigures(row,firstYear,inflation,real).map(([label,value],i)=>{
          const expenses = i===2 && missingCosts;
          return (i!==4 || value>0) && <div key={label} className={i===4?'is-shortfall':''}>
            <dt>{expenses && value>0 ? 'Other expenses' : label}</dt>
            <dd>{expenses && value===0 ? 'Not entered' : Number.isFinite(value)?fmtMoneyFull(value):'—'}</dd>
          </div>;
        })}</dl>
        {row.phase === 'accumulation' ? brokerageNote : <>
          <FlowBar title="Where the money comes from" amount={received} items={[...income,...withdrawals,...gap]} scale={scale} money={money}>
            {brokerageNote}
          </FlowBar>
          <FlowBar title={gap.length ? 'Bills and taxes due' : 'Where the money goes'} amount={costs} items={out} scale={scale} money={money} />
          {saved && <FlowBar title="Kept in your portfolio" amount={saved.amount} items={[saved]} scale={scale} money={money} />}
          {rounding && <p className="help-note">{rounding}</p>}
        </>}
        <div className="year-flow"><h3>Year-end portfolio value <strong>{fmtMoneyFull(row.total/closingFactor)}</strong></h3>{composition}</div>
      </>)}
      {panel('accounts', <>
        {zeroToggle}
        <div className="year-groups">{group(1)}{group(3)}</div>
        {children}
        {fundingExplanation && <details className="year-why"><summary>How the planner calculated withdrawals by account</summary>{fundingExplanation}</details>}
        <p className="muted">Roth conversions transfer assets between accounts; they are not spending withdrawals. Employer Roth is included in the Roth total, and SEPP is included in the traditional IRA total.</p>
      </>)}
      {panel('taxes', <>
        {zeroToggle}
        <div className="year-groups">{group(0)}{group(2)}</div>
        <details className="raw-year"><summary>All calculated fields for this year</summary><p>Unadjusted engine output in future dollars; includes flags and per-owner detail.</p><pre>{JSON.stringify(row,null,2)}</pre></details>
      </>)}
    </div>
  </section>;
}

export function CompactMetric({ label, value, detail, tone, basis, onOpen, action, onExplain }) {
  return <div className={`compact-metric ${tone || ''}`}><span>{label}</span><strong>{value}</strong>
    {basis && <small className="metric-basis">{basis}</small>}
    <details className="metric-detail"><summary title="How to read this"><span aria-hidden="true">i</span><span className="sr-only">How to read this for {label}</span></summary>
      <p>{detail}</p>
      {onExplain && <button type="button" className="metric-jump print:hidden" aria-haspopup="dialog" onClick={onExplain}>
        Show the numbers<span className="sr-only"> for {label}</span> →
      </button>}
    </details>
    {onOpen && action && <button type="button" className="metric-jump print:hidden" onClick={onOpen}>{action}</button>}
  </div>;
}
