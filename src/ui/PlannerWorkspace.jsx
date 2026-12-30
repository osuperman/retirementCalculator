import { yearLabel } from './yearLabels.js';
import { ChartNoAxesColumn, FileText, Folder, HeartPulse, House, Menu, Pencil, SlidersHorizontal, UsersRound, X } from 'lucide-react';
import { useHeaderMenu } from './useHeaderMenu.js';
import { finishFieldEdit } from './finishFieldEdit.js';
import { useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { fmtMoneyFull } from '../finance/engine.js';
import { fieldLabel, personName } from '../finance/fieldLabels.js';
import { fieldLabels } from './searchFields.js';
import { ReviewActions } from './ReviewActions.jsx';
import { reviewTopics } from './sectionSummaries.js';
import { PAGE_TITLES, SETTINGS_PAGES, PLANNER_MENU, YEAR_TABS, SettingsPageContext, healthcareSection } from './navigation.js';
import { ReviewContext, ReviewLinkContext } from './ReviewContext.js';
import { navigationYears } from './yearNavigation.js';
import { YearList } from './YearList.jsx';
import { roundingNote, yearAnswer } from './yearAnswer.js';
import { withdrawalLabel } from './accountPalette.js';
import { yearFigures } from './projectionView.js';
import { fieldMoneyRole, moneyRole } from './moneyRoles.js';
import { MoneyKey } from './MoneyKey.jsx';
import { findSection, revealSection, scrollToWorkspaceElement, workspaceScrollOffset } from './revealSection.js';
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
      const {valid,badInput}=event.target.validity;
      finishFieldEdit(()=>{
        if (wholeRange) setRejected((draft === '' && !nullable) || !valid);
        if (draft === '' && !badInput && nullable && value!=null) onValue(null);
        else if (draft === '' && !badInput && emptyZero && value) onValue(0);
        else setDraft(display);
      });
    }} />
    {rejected && <span className="block text-xs text-amber-800 mt-1" role="status">
        Please enter a whole number from {min} to {max}. {value == null ? 'We’ve kept the default for now.' : 'We’ve kept '+value+' for now.'}
    </span>}
  </>;
}

const groupTitles = PLANNER_MENU.filter(([,items]) => items.length > 1).map(([title]) => title);
const menuIcons = {
  Summary:House, 'Edit my plan':Pencil, 'Timeline & results':ChartNoAxesColumn,
  [PAGE_TITLES.estate]:UsersRound,
  'What if?':SlidersHorizontal, 'Tax & healthcare projections':HeartPulse,
  'Saved plans':Folder, Reports:FileText,
};

function MenuLabel({title}) {
  const Icon = menuIcons[title];
  return Icon ? <span className="planner-menu-label">
    <Icon size={20} strokeWidth={1.9} aria-hidden="true" focusable="false"/>{title}
  </span> : title;
}

function NavGroup({title, open, current, onToggle, children}) {
  const id = useId();
  return <div className="workspace-nav-group" role="group" aria-label={title} data-current={current || undefined}>
    <button type="button" className="workspace-nav-title" aria-expanded={open} aria-controls={id}
      aria-current={current && !open ? 'true' : undefined} onClick={onToggle}>
      <MenuLabel title={title}/>
      <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 8l5 5 5-5"/></svg>
    </button>
    <div className="workspace-nav-pages" id={id} hidden={!open}>{children}</div>
  </div>;
}

function NavPage({item, current, onOpen, reviewCount, reviewHint, changesOpen}) {
  const {tab, label, hint} = item;
  const id = useId();
  const reviews = tab === 'history';
  const changes = tab === 'changes';
  return <div className="workspace-nav-row">
    <button type="button" className="planner-destination" onClick={onOpen}
      id={changes ? 'try-changes-button' : undefined} aria-expanded={changes ? changesOpen : undefined}
      aria-label={reviews ? label+' '+reviewCount : label} aria-describedby={id}
      aria-current={current ? 'page' : undefined} disabled={reviews && !reviewCount}>
      <span><MenuLabel title={label}/>{reviews && <span className="workspace-nav-badge">{reviewCount}</span>}</span>
      <small id={id}>{reviews ? reviewHint || 'Nothing needs a second look.' : hint}</small>
    </button>
  </div>;
}

export function PlanMenu({children}) {
  const {open,rootProps,triggerProps,panelProps} = useHeaderMenu();
  return <details className="scenario-menu" open={open} {...rootProps}>
    <summary id="plan-actions-trigger" {...triggerProps}>Plan actions <span aria-hidden="true"/></summary>
    <div {...panelProps}>{children}</div>
  </details>;
}

// Keep the selected page visible without scrolling the document away from
// a section reached via Search, a review link or browser Back.
function followMenuLocation(panel) {
  const target = panel.querySelector('[aria-current=page]');
  if (!target?.offsetWidth || panel.querySelector('.planner-destination:focus-visible')) return;
  const scroller = panel.open ? panel : panel.closest('.quick-sidebar');
  const top = panel.querySelector('.planner-menu-controls').getBoundingClientRect().bottom + 4;
  const bottom = scroller.getBoundingClientRect().bottom - 4;
  const rect = target.getBoundingClientRect();
  if (rect.top < top || rect.bottom > bottom) {
    scroller.scrollTop += rect.top < top || rect.height > bottom-top ? rect.top-top : rect.bottom-bottom;
  }
}

export function WorkspaceNav({beginner, active, onNavigate, location, reviews = [], page, onPage, onSection, onChanges, changesOpen}) {
  const [media] = useState(() => window.matchMedia('(max-width:760px)'));
  const [mobile, setMobile] = useState(media.matches);
  const [expanded, setExpanded] = useState(false);
  const menu = useId();
  const toggle = useRef(null);
  const panel = useRef(null);
  const atHealthcare = useSyncExternalStore(location.reading.subscribe, () =>
    active === 'settings' && page === 'spending' && location.reading.getSnapshot().section === healthcareSection);
  const current = item => {
    if (active !== 'settings') return item.tab === active;
    return atHealthcare ? item.section === healthcareSection : item.page === page;
  };
  const [activeGroup, activeItems] = PLANNER_MENU.find(([,items]) => items.some(current)) || [];
  const pageName = activeItems?.find(current)?.label ?? PAGE_TITLES[active];
  const selected = activeItems?.length > 1 ? activeGroup : null;
  const [openGroups, setOpenGroups] = useState(() => selected ? [selected] : []);
  const allOpen = openGroups.length === groupTitles.length;

  useLayoutEffect(() => {
    const change = () => {
      if (panel.current.open) panel.current.close();
      setExpanded(false);
      setMobile(media.matches);
    };
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, [media]);

  // Start each new page with its own group open. Respect an explicit choice
  // to see all groups. Section changes on the same page leave the menu alone.
  useLayoutEffect(() => {
    setOpenGroups(old => old.length === groupTitles.length ? old : selected ? [selected] : []);
  }, [selected, active, page, location.visit]);
  useLayoutEffect(() => {
    const element = panel.current;
    if (mobile && !expanded) return;
    if (mobile && !element.open) element.showModal();
    const follow = () => followMenuLocation(element);
    const frame = requestAnimationFrame(follow);
    const observer = new ResizeObserver(follow);
    observer.observe(mobile ? element : element.closest('.quick-sidebar'));
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [mobile, expanded, pageName, beginner, location.visit]);

  const close = () => {
    if (!expanded) return;
    panel.current.close();
    setExpanded(false);
    toggle.current.focus({preventScroll:true});
  };
  const open = item => {
    close();
    if (item.tab === 'changes') onChanges();
    else if (item.section) onSection(item.tab, item.section);
    else if (item.tab === 'settings') onPage(item.page);
    else onNavigate(item.tab);
  };
  const keyDown = event => {
    if (event.key === 'Escape') {
      if (expanded) {
        event.preventDefault();
        close();
      } else {
        const heading = event.target.closest('.workspace-nav-group')?.querySelector('.workspace-nav-title[aria-expanded=true]');
        heading?.click();
        heading?.focus();
      }
    }
    if (expanded && event.key === 'Tab') {
      const buttons = panel.current.querySelectorAll('button:not(:disabled)');
      const first = buttons[0], last = buttons[buttons.length-1];
      if (event.shiftKey ? event.target===first : event.target===last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
  };
  const renderPage = item => <NavPage key={item.section || item.page || item.tab} item={item} current={current(item)}
    onOpen={() => open(item)} reviewCount={reviews.length} reviewHint={reviewTopics(reviews)} changesOpen={changesOpen}/>;
  const Panel = mobile ? 'dialog' : 'div';
  return <nav className="workspace-nav planner-navigation" aria-label="Planner pages"
    data-show-questions={beginner || undefined} onKeyDown={keyDown}>
    <button ref={toggle} type="button" className="planner-menu-toggle" aria-haspopup="dialog"
      aria-expanded={expanded} aria-controls={menu} aria-label="Menu" aria-describedby={menu+'-page'}
      onClick={() => setExpanded(true)}>
      <span className="planner-menu-label"><Menu size={20} aria-hidden="true"/>Menu</span><span id={menu+'-page'}>{pageName}</span>
      <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 8l5 5 5-5"/></svg>
    </button>
    <Panel id={menu} ref={panel} className="planner-menu-pages" aria-label={mobile ? 'Planner menu' : undefined}
      onCancel={mobile ? event => { event.preventDefault(); close(); } : undefined}>
      <div className="planner-menu-controls">
        {mobile && <button type="button" className="planner-menu-close" onClick={close}>Close menu</button>}
        <button type="button" className="menu-groups-toggle" onClick={() => {
          setOpenGroups(allOpen ? [] : groupTitles);
          const scroller = mobile ? panel.current : panel.current.closest('.quick-sidebar');
          scroller.scrollTop = 0;
        }}>
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d={allOpen ? 'M5 3l5 5 5-5M5 17l5-5 5 5' : 'M5 8l5-5 5 5M5 12l5 5 5-5'}/>
          </svg>
          {allOpen ? 'Collapse groups' : 'Expand groups'}
        </button>
      </div>
      {PLANNER_MENU.map(([title, items]) => items.length === 1 ? renderPage(items[0]) : (
        <NavGroup key={title} title={title} current={selected===title} open={openGroups.includes(title)}
          onToggle={() => setOpenGroups(old => old.includes(title) ? old.filter(name => name!==title) : [...old,title])}>
          {items.map(renderPage)}
        </NavGroup>
      ))}
    </Panel>
  </nav>;
}

export function ScenarioDialog({ request, onSubmit, onClose, error, fromSample, children }) {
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
      {fromSample && ['new','snapshot'].includes(request.kind) && <p>This copy keeps all sample amounts you haven’t changed. To start with blank amounts, choose Plan actions → New blank plan.</p>}
      {request.kind === 'snapshot' && <p>This saves a separate copy. Your current plan stays open.</p>}
      {request.kind === 'new' && <p>{request.openAfterSave
        ? <>After saving, you’ll open “{request.openAfterSave}”.</>
        : 'The new plan will open. Your other saved plans stay unchanged.'}</p>}
      {children}
      {error && <p role="alert" className="save-error">{error}</p>}
      {request.kind !== 'delete' && <><label htmlFor={`${id}-name`}>Plan name</label>
      <input id={`${id}-name`} autoFocus value={name} maxLength={100} onChange={event => setName(event.target.value)} /></>}
      <div className="dialog-actions"><button className="secondary-action" autoFocus={request.kind === 'delete'} type="button" onClick={onClose}>Cancel</button>
        <button className="primary-action" disabled={!name.trim()}>{request.kind === 'delete' ? 'Delete plan' : request.edited ? 'Apply rates and save copy' : 'Save plan'}</button></div>
    </form>
  </dialog>;
}

export { ChangeReview as BaselineControls } from './ChangeReview.jsx';

export function ExploreDetails({ onNavigate, reviews }) {
  return <section className="explore-details">
    <h2>Explore the details</h2>
    {[
      ['years', PAGE_TITLES.years, 'Income, tax, withdrawals and account balances for each year'],
      ['history', 'Things to check', reviewTopics(reviews) || 'Nothing to check'],
      ['risk', PAGE_TITLES.risk, 'Test your plan against 500 possible futures'],
    ].map(([key, label, description]) => <button key={key} aria-label={label} disabled={key==='history' && !reviews.length} onClick={() => onNavigate(key)}>
      <span><strong>{label}</strong><small>{description}</small></span>
    </button>)}
  </section>;
}

function targetElement(root, target, couple) {
  const field = target.fields.map(key => root.querySelector(`[data-review-owner="${target.owner}"] [data-review-field="${key}"]`)).find(Boolean);
  const account = target.accountIndex!=null && field?.querySelector(`[data-account-index="${target.accountIndex}"]:not(:disabled)`);
  if (account) return [account,true];
  if (!field) {
    // The search index also covers ordinary settings without review warnings.
    // Resolve after any plan switch, when the correct controls have mounted.
    const labels=[...fieldLabels().values()].flat();
    for (const key of target.fields) {
      const match=labels.find(label=>(label.key===key || (!label.key && label.label===fieldLabel(key))) && root.contains(label.element) &&
        (couple ? label.owner || 'shared' : 'individual')===target.owner);
      if (match) return [match.element,true];
    }
  }
  return [field ?? root.querySelector(`.financial-details[data-review-owner="${target.owner}"]`), Boolean(field)];
}

// Fields stay mounted on every page, so a link can find one before its page opens.
export function SettingsPage({ id, children }) {
  return <div data-settings-page={id} hidden={useContext(SettingsPageContext) !== id}>{children}</div>;
}

export function ReviewPrompt({reviews,triggerRef,onOpen}) {
  const single=reviews.length===1;
  return <button type="button" className="panel-review-link" ref={triggerRef} onClick={onOpen} aria-controls="plan-review">
    <strong>{single ? '1 item to review' : reviews.length+' items to review'}</strong>
    <span>{reviews[0].blocking && 'Must fix · '}{reviewTopics(reviews)}</span>
    <span className="review-cta">{single ? 'Review item' : 'Review items'} →</span>
  </button>;
}

export function SettingsWorkspace({ children, page, setPage, onPage, onBeforeReview, guided, setSetupFooter, reviewRequest, setReviewRequest, reviewTrigger, reviewPrompt, sectionRequest, onSections, reviews = [], inputs, active = true, onYear }) {
  const root = useRef(null);
  const reviewList = useRef(null);
  const [reveal, setReveal] = useState(null);
  const show = useCallback((element, focusInput = false) => {
    if (!element) return;
    setReviewRequest(0);
    setPage(element.closest('[data-settings-page]').dataset.settingsPage);
    setReveal({ element, focusInput });
  }, [setPage,setReviewRequest]);
  const reviewSetting = useCallback((target, button) => {
    onBeforeReview?.();
    // A missing amount can occur in both inheritance lists. Start in the
    // section the person is reading, then look across the rest of the form.
    const local = button?.closest('[data-settings-title]');
    const couple = inputs.mode==='couple';
    const destination = local && targetElement(local, target, couple);
    show(...(destination?.[0] ? destination : targetElement(root.current, target, couple)));
  }, [inputs.mode, onBeforeReview, show]);
  const closeReview=()=>{
    setReviewRequest(0);
    requestAnimationFrame(()=>{
      const trigger=reviewTrigger.current;
      if (trigger && root.current?.contains(trigger)) scrollToWorkspaceElement(trigger);
      (trigger || root.current)?.focus();
    });
  };
  // Runs after the page holding the element is visible, so it can be scrolled to.
  useEffect(() => { if (reveal) revealSection(reveal.element, reveal.focusInput); }, [reveal]);
  useEffect(() => {
    if (!active || !reviewRequest) return;
    const frame = requestAnimationFrame(() => {
      if (reviewList.current.contains(document.activeElement)) return;
      const top=reviewList.current.getBoundingClientRect().top;
      if (top<workspaceScrollOffset() || top>window.innerHeight/3) scrollToWorkspaceElement(reviewList.current);
      reviewList.current.querySelector('.review-close').focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [active, reviewRequest]);
  useEffect(() => {
    if (!active || !sectionRequest) return;
    if (sectionRequest.element && root.current.contains(sectionRequest.element)) show(sectionRequest.element,true);
    else if (sectionRequest.fields) show(...targetElement(root.current, sectionRequest, inputs.mode==='couple'));
    else {
      const section=sectionRequest.title && findSection(root.current, sectionRequest.title);
      const anchor=sectionRequest.anchor && (section || root.current).querySelector(sectionRequest.anchor);
      show(anchor || section,!!anchor && anchor.matches('input,select,textarea,label,[data-review-field]'));
    }
  }, [active, sectionRequest, show, inputs.mode]);
  // The menu lists what is really on each page, so it always matches the plan type and names.
  useEffect(() => {
    onSections?.([...root.current.querySelectorAll('[data-settings-title]')]
      .filter(item => !item.parentElement.closest('[data-settings-title]'))
      .map(item => ({ page: item.closest('[data-settings-page]').dataset.settingsPage, title: item.dataset.settingsTitle })));
  }, [inputs, onSections]);
  const step = SETTINGS_PAGES.findIndex(([id]) => id === page);
  const [, , description] = SETTINGS_PAGES[step];
  const [previous, next] = [SETTINGS_PAGES[step - 1], SETTINGS_PAGES[step + 1]];
  return <ReviewContext.Provider value={reviews}><SettingsPageContext.Provider value={page}><section className="settings-workspace" aria-label={PAGE_TITLES.settings}>
    <div className="settings-heading"><p><strong>{guided ? 'Step' : 'Page'} {step + 1} of {SETTINGS_PAGES.length}</strong></p><p>{description}</p></div>
    <div ref={root} className="settings-editor" tabIndex={-1}>
      {reviewPrompt}
      <section id="plan-review" hidden={!reviewRequest} ref={reviewList} className="plan-review" aria-labelledby="review-heading"
        onKeyDown={event=>{if(event.key==='Escape') {event.stopPropagation(); closeReview();}}}>
        <div className="review-heading">
          <h2 id="review-heading" aria-live="polite">{reviews.length ? 'Things to check ('+reviews.length+')' : 'Nothing left to check'}</h2>
          <button type="button" className="review-close" onClick={closeReview} aria-describedby="review-heading"><X size={17} aria-hidden="true"/>Close</button>
        </div>
        {reviews.length>0 && <ol className="review-list">{reviews.map((item,index) => <li className="review-item" key={item.message}>
          <span className="review-number">{index+1}</span>
          <div className="review-topic"><h3>{item.topic || item.action}</h3>
            <span className={item.blocking ? 'review-must' : ''}>{item.blocking ? 'Must fix' : item.informational ? 'For information' : 'Optional'}</span>
          </div>
          <p id={item.id}>{item.hint || item.message}</p>
          {(item.year || item.targets.length>0) && <div className="review-actions">
            <ReviewActions item={item} descriptionId={item.id} onSetting={reviewSetting} onYear={onYear}/>
          </div>}
        </li>)}</ol>}
      </section>
      <ReviewLinkContext.Provider value={reviewSetting}>{children}</ReviewLinkContext.Provider>
      <nav className="settings-steps" aria-label="Move between pages">
        {previous ? <button type="button" className="secondary-action" onClick={()=>onPage(previous[0])}>← {previous[1]}</button> : <span />}
        {guided ? <div ref={setSetupFooter}/> : next
          ? <button type="button" className="secondary-action" onClick={()=>onPage(next[0])}>Go to {next[1]} →</button>
          : <button type="button" className="secondary-action" onClick={()=>onPage(null)}>See your results →</button>}
      </nav>
    </div>
  </section></SettingsPageContext.Provider></ReviewContext.Provider>;
}

const YEAR_GROUPS = [
  ['Income and spending', [['wagesAvailable','Salary allocated to the plan'],['partTimeGross','Part-time gross pay'],['partTime','Part-time spendable income'],['ss','Social Security'],['pension','Pension'],['spending','Spending'],['fullYearTax','Income taxes and penalties'],['ficaTax','Employee payroll tax'],['unmetCashFlow','Amount still needed']]],
  ['Withdrawals and transfers', [['fromCash',withdrawalLabel('cash')],['fromTaxable',withdrawalLabel('taxable')],['from401k',withdrawalLabel('k401')],['fromIra','Traditional IRA (including SEPP)'],['fromRoth','Roth accounts'],['fromRoth401k','Included Roth workplace withdrawals'],['fromInherited','Inherited account'],['hsaWithdrawal','HSA'],['seppIncome','Included SEPP income'],['qcd','Direct charitable IRA gifts'],['debtPayment','Credit card payments'],['debtInterest','Credit card interest'],['conversion','Roth conversion (transfer)'],['surplusToCash','Surplus saved to cash'],['surplusToTaxable','Added to brokerage account'],['flexCut','Everyday spending cut']]],
  ['Tax detail', [['magi','Modified adjusted gross income'],['federalOrdinary','Federal ordinary income tax'],['federalGains','Federal capital gains tax'],['investmentTax','Net investment income tax'],['stateTax','State income tax'],['recaptureTax','SEPP recapture and interest'],['taxableSs','Taxable Social Security'],['realizedGain','Realized capital gains'],['rmdAmount','Required withdrawals'],['inheritedRmdAmount','Required withdrawals from inherited accounts'],['taxableHsaWithdrawal','Taxable HSA withdrawal'],['irmaaSurcharge','Medicare surcharge (IRMAA)'],['acaSubsidy','Marketplace premium assistance'],['earlyPenalty','Early withdrawal penalty']]],
  ['Year-end accounts', [['cash','Cash'],['taxable',fieldLabel('balanceTaxable')],['k401',fieldLabel('balance401k')],['tradIra','Traditional IRA (including SEPP)'],['roth','Roth accounts'],['roth401k','Included Roth workplace balance'],['hsa','HSA'],['inherited','Inherited account'],['seppBalance','Included SEPP account'],['debtBalance','Remaining credit card debt'],['total','Year-end portfolio value']]],
];

const yearTabs = Object.entries(YEAR_TABS);

function IncomeEditorLinks({inputs, benefit, onSetting}) {
  const people=inputs.mode==='couple' ? ['primary','spouse'] : ['individual'];
  const amount=benefit ? 'ssIncome' : 'pensionIncome';
  const age=benefit ? 'ssAge' : 'pensionStartAge';
  return people.map(owner=>{
    const individual=owner==='individual';
    const name=individual ? '' : personName(inputs,owner);
    const link=(key,text)=><button type="button" className="text-action"
      aria-label={name ? text+' for '+name : text}
      onClick={()=>onSetting({owner,fields:[key]})}>{text}</button>;
    return <span className="year-edit-income print:hidden" key={owner}>
      {name && <strong>{name}</strong>}
      {link(amount,benefit?'Edit benefit':'Edit pension')}
      {(benefit || !individual || inputs.pensionIncome>0) && link(age,benefit?'Edit claiming age':'Edit start age')}
    </span>;
  });
}

function FlowBar({ title, amount, items, scale, money, factor, role, children }) {
  const figure = (value,type) => <strong data-money={moneyRole(value/factor,type)}>{money(value)}</strong>;
  return <div className="year-flow">
    <h3>{title} {figure(amount,role)}</h3>
    <div className="year-flow-track" aria-hidden="true">{items.map(item => <span key={item.key} style={{ width: `${item.amount/scale*100}%`, background: item.color }} />)}</div>
    <ul>{items.map(item => <li key={item.key} className={item.key === 'gap' ? 'is-gap' : ''}><i style={{ background: item.color }} aria-hidden="true" /><span>{item.label}</span> {figure(item.amount,item.role ?? role)}</li>)}</ul>
    {children}
  </div>;
}

function BrokerageSale({ row, inputs, money, factor, onSetting }) {
  const shared = inputs.mode === 'couple';
  const accounts = (shared ? inputs.couple.shared : inputs).accountList?.balanceTaxable;
  const available = row.fundingTrace?.accounts?.find(account => account.key === 'taxable')?.available;
  return <div className="year-brokerage">
    {row.phase === 'accumulation' && <p>You’d get <strong data-money={fieldMoneyRole('fromTaxable',row.fromTaxable/factor)}>{money(row.fromTaxable)}</strong> from selling investments in your brokerage account.</p>}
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
  const sources = [
    ...income.map(item=>({...item,role:'in'})),
    ...withdrawals.map(item=>({...item,role:'transfer'})),
    ...gap.map(item=>({...item,role:'gap'})),
  ];
  const brokerageNote = withdrawals.some(item => item.key === 'taxable') &&
    <BrokerageSale row={row} inputs={inputs} money={money} factor={factor} onSetting={onSetting} />;
  const scale = Math.max(1, received+(row.unmetCashFlow || 0), costs, saved?.amount || 0);
  const flowProps = {scale,money,factor};
  const rounding = roundingNote(answer.flow,factor);
  const missingCosts = row.phase !== 'accumulation' && missingBudget;
  const reviewCosts = missingCosts || (row.phase !== 'accumulation' && row.spending === 0);
  const descriptions = ['Salary is the pay allocated to the plan after payroll deductions and before income tax.', 'Account withdrawals and transfers.', row.phase === 'accumulation' ? 'This breakdown shows taxes above the tax on your salary. The annual total includes both.' : 'Income measures, taxes and surcharges.', 'Balances after withdrawals, transfers and growth.'];
  const values = {...row, fullYearTax:row.fullYearTax ?? row.tax};
  const renderFields = fields => <><dl>{fields.filter(([key]) => values[key] !== undefined).map(([key, label]) => {
    const isZero = values[key] === 0;
    const amount = values[key] / (YEAR_GROUPS[3][1].some(([field])=>field===key) ? closingFactor : factor);
    const included = label.startsWith('Included ');
    return <div key={key} hidden={!showZeros && isZero && key !== 'total' && key !== 'unmetCashFlow'}
      className={`year-value${isZero ? ' is-zero' : ''}${included ? ' is-included' : ''}${key === 'total' ? ' is-total' : ''}${key === 'unmetCashFlow' && row[key] > 0 ? ' is-shortfall' : ''}`}>
      <dt>{label}
        {(key==='ss' || key==='pension') && <IncomeEditorLinks inputs={inputs} benefit={key==='ss'} onSetting={onSetting}/>}
      </dt><dd data-money={fieldMoneyRole(key,amount)}>{fmtMoneyFull(amount)}</dd>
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
      {key !== 'summary' && <button type="button" className="secondary-action year-show-all year-return" onClick={() => setTab('summary')}>
        Back to {YEAR_TABS.summary}
      </button>}
      <button type="button" className="text-action" onClick={()=>onReport(row.year)}>Review {yearLabel(row.year,row)} in Reports →</button>
    </div>
  </div>;
  return <section className={`year-inspector${hidden ? ' is-closed' : ''}`} aria-label="Selected year breakdown">
    <YearList years={choices} selected={row.year} onSelect={onSelect} onShowAll={onShowAll} valueLabel="Year-end portfolio value" />
    <div className="year-detail">
      <div className="year-view-header">
        <div className="year-inspector-heading">
          <div aria-live="polite"><strong>{choice.phase}</strong><h2 tabIndex={-1}>{choice.age} in {row.year}</h2>
            <p>{real ? "Today's dollars" : 'Future dollars'}</p></div>
          <div className="year-tools">
            <button type="button" className="secondary-action year-show-all" disabled={!index} onClick={() => onSelect(rows[index-1].year)}>Previous</button>
            <button type="button" className="secondary-action year-show-all" disabled={index === rows.length-1} onClick={() => onSelect(rows[index+1].year)}>Next year</button>
          </div>
        </div>
        <div className="control-switch year-tabs" role="tablist" aria-label="Year details" onKeyDown={moveTab}>
          {yearTabs.map(([key, label]) =>
            <button type="button" role="tab" key={key} id={`${id}-${key}`} aria-controls={`${id}-${key}-panel`}
              aria-selected={tab === key} tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}>{label}</button>)}
        </div>
      </div>
      {choice.events.length > 0 && <div className="year-notes">{choice.events.map(({tag,text}) =>
        <p key={tag}>{text}</p>)}</div>}
      <dl className="year-balance">
        <div><dt>Year-end portfolio value</dt><dd>{fmtMoneyFull(balance)}</dd></div>
        <div><dt>Change from last year</dt><dd>{change == null ? 'First year' : (Math.round(change) > 0 ? '+' : Math.round(change) < 0 ? '−' : '') + fmtMoneyFull(Math.abs(Math.round(change)))}</dd></div>
      </dl>
      {answer.highlights.length>0 && <ul className="year-highlights" aria-label="Important changes this year" aria-live="polite">
        {answer.highlights.map(({label,tone,value,role,amount,before,after})=><li key={label} data-event={tone}>
          <strong>{label}</strong>
          <span>{before}<b data-money={moneyRole(value/factor,role)}>{amount}</b>{after}</span>
        </li>)}
      </ul>}
      {row.calculationNotice && <p role="status">{row.calculationNotice}</p>}
      {panel('summary', <>
        <div className="year-answer" aria-live="polite"><p>{answer.parts.map((part,i)=>typeof part==='string' ? part :
          <span key={i} data-money={moneyRole(part.value/factor,part.role)}>{part.amount}</span>)}</p>
          {reviewCosts && <button type="button" className="text-action print:hidden" onClick={onSpending}>
            {missingBudget ? 'Review everyday costs in retirement' : 'Review spending by age'} →
          </button>}
        </div>
        <dl className="year-figures">{yearFigures(row,firstYear,inflation,real).map(([label,value,role],i)=>{
          const expenses = i===2 && missingCosts;
          return (i!==4 || value>0) && <div key={label} className={i===4?'is-shortfall':''}>
            <dt>{expenses && value>0 ? 'Other expenses' : label}</dt>
            <dd data-money={moneyRole(value,role)}>{expenses && value===0 ? 'Not entered' : Number.isFinite(value)?fmtMoneyFull(value):'—'}</dd>
          </div>;
        })}</dl>
        <MoneyKey/>
        {row.phase === 'accumulation' ? brokerageNote : <>
          <FlowBar title="Where the money comes from" amount={received} items={sources} {...flowProps}>
            {brokerageNote}
          </FlowBar>
          <FlowBar title={gap.length ? 'Bills and taxes due' : 'Where the money goes'} amount={costs} role="out" items={out} {...flowProps} />
          {saved && <FlowBar title="Kept in your portfolio" amount={saved.amount} role="transfer" items={[saved]} {...flowProps} />}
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

export function CompactMetric({ label, value, detail, tone, basis, onOpen, action, onExplain, role }) {
  return <div className={`compact-metric ${tone || ''}`}><span>{label}</span><strong data-money={role}>{value}</strong>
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
