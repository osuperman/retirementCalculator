import { useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { fmtMoneyFull } from '../finance/engine.js';
import { buildReviewItems } from './reviewModel.js';
import { NAV_GROUPS, PAGE_TITLES, SETTINGS_PAGES, COST_SECTIONS, SettingsPageContext } from './navigation.js';
import { ReviewContext } from './ReviewContext.js';
import { coreMenu, extraMenu, isExtra } from './learningMode.js';
import { YearList } from './YearList.jsx';
import { yearAnswer } from './yearAnswer.js';
import { findSection, revealSection, scrollToWorkspaceElement } from './revealSection.js';
import './PlannerNavigation.css';

export function NumericField({ value, onValue, nullable = false, wholeRange, ...props }) {
  const [draft, setDraft] = useState(value ?? '');
  const [rejected, setRejected] = useState(false);
  useEffect(() => { setDraft(value ?? ''); setRejected(false); }, [value]);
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
      if (wholeRange) setRejected(draft === '' || !event.target.validity.valid);
      if (draft === '' && nullable) onValue(null);
      else setDraft(value ?? '');
    }} />
    {rejected && <span className="block text-xs text-amber-800 mt-1" role="status">
      Enter a whole number from {min} to {max}. Kept {value}.
    </span>}
  </>;
}

// A page with its sections under it. The current page opens by itself; the arrow opens any other.
function NavPage({ label, current, sections, section, onOpen, onSection, className, icon, children }) {
  const [open, setOpen] = useState(current);
  useEffect(() => setOpen(current), [current]);
  const id = useId();
  return <>
    <div className="workspace-nav-row">
      <button className={className} aria-current={current ? 'page' : undefined} onClick={() => { setOpen(true); onOpen(); }}>
        {icon && <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon}/></svg>}
        <span>{label}</span>
      </button>
      {(sections.length > 0 || children) && <button className="workspace-nav-toggle" aria-expanded={open} aria-controls={id} aria-label={`${open ? 'Hide' : 'Show'} the parts of ${label}`} title={`${open ? 'Hide' : 'Show'} the parts of ${label}`}
        onClick={() => setOpen(!open)}><span aria-hidden="true">›</span></button>}
    </div>
    {children && <div id={id} className="workspace-subnav" hidden={!open}>{children}</div>}
    {sections.length > 0 && <ul id={id} className="workspace-nav-sections" hidden={!open}>{sections.map(title => <li key={title}>
      <button aria-current={current && section === title ? 'location' : undefined} onClick={() => onSection(title)}>{title}</button></li>)}</ul>}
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

export function WorkspaceNav({ beginner, active, onNavigate, reviewCount = 0, page, sections = [], section, onSection, onPage, onAssistant, assistantOpen, onChanges, changesOpen }) {
  const [expanded, setExpanded] = useState(false);
  const menu = useId();
  const toggle = useRef(null);
  const choose = callback => (...args) => { setExpanded(false); callback(...args); };
  const renderGroup = ([title,items]) => <div className="workspace-nav-group" role="group" aria-label={title} key={title}>
      <p className="workspace-nav-title">{title}</p>
      {items.map(([key, label]) => <div className="workspace-nav-item" key={key}>
        <NavPage label={label} icon={icons[key]} current={active === key} className={active === key ? 'selected' : ''} onOpen={choose(() => onNavigate(key))}
          sections={key === 'budget' ? COST_SECTIONS : []} section={section} onSection={choose(title => onSection(key, title))}>
          {key === 'settings' && SETTINGS_PAGES.map(([id, name]) =>
            <NavPage key={id} label={name} current={active === 'settings' && page === id} onOpen={choose(() => onPage(id))}
              sections={sections.filter(item => item.page === id).map(item => item.title)} section={section} onSection={choose(title => onSection(key, title))} />)}
        </NavPage>
        {key === 'settings' && reviewCount > 0 && <button className="nav-review-link" onClick={choose(() => onNavigate('history'))}>
          Things to check <span className="workspace-nav-badge">{reviewCount}</span>
        </button>}
      </div>)}
    </div>;
  return <nav className="workspace-nav planner-navigation" aria-label="Planner pages" onKeyDown={event => {
    if (event.key === 'Escape' && expanded && toggle.current.offsetWidth) {
      setExpanded(false);
      toggle.current.focus();
    }
  }}>
    <button ref={toggle} className="planner-menu-toggle" aria-expanded={expanded} aria-controls={menu} onClick={() => setExpanded(!expanded)}>
      <span>Planner menu</span><span>{PAGE_TITLES[active]} <span aria-hidden="true">{expanded ? '⌃' : '⌄'}</span></span>
    </button>
    <div id={menu} className="planner-menu-pages">
      {(beginner ? coreMenu : NAV_GROUPS).map(renderGroup)}
      {beginner && <details className="more-planner-tools" key={isExtra(active)?active:'essentials'} open={isExtra(active)}>
        <summary>More planning tools</summary>
        {extraMenu.map(renderGroup)}
      </details>}
      <div className="workspace-nav-tools">
        <button id="try-changes-button" className="assistant-launch" aria-expanded={changesOpen} onClick={choose(onChanges)}>Try changes</button>
        <button className="assistant-launch" aria-expanded={assistantOpen} onClick={choose(onAssistant)}>Ask about this plan</button>
      </div>
    </div>
  </nav>;
}

export function ScenarioDialog({ request, onSubmit, onClose, error }) {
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
      {request.kind === 'snapshot' && <p>This saves a separate copy. Your working plan stays open.</p>}
      {error && <p role="alert" className="save-error">{error}</p>}
      {request.kind !== 'delete' && <><label htmlFor={`${id}-name`}>Plan name</label>
      <input id={`${id}-name`} autoFocus value={name} maxLength={100} onChange={event => setName(event.target.value)} /></>}
      <div className="dialog-actions"><button autoFocus={request.kind === 'delete'} type="button" onClick={onClose}>Cancel</button>
        <button className="primary-action" disabled={!name.trim()}>{request.kind === 'delete' ? 'Delete plan' : 'Save plan'}</button></div>
    </form>
  </dialog>;
}

export function BaselineControls({ comparison, onCapture, onRestore, simulationStatus }) {
  const modeChanged = comparison?.changes.some(change => change.path === 'mode');
  const { beforeAge, afterAge, beforeEndAge, endAge } = comparison ?? {};
  let timing = beforeEndAge === endAge ? `Your money lasts to age ${endAge} both ways.` : 'Your money lasts to the end of the plan both ways.';
  if (comparison) {
    const { beforeShortfall: before, afterShortfall: after } = comparison;
    if (before && after) timing = before === after ? `Your money still runs short at age ${afterAge}.`
      : `Your money runs short ${Math.abs(after - before)} year${Math.abs(after - before) === 1 ? '' : 's'} ${after < before ? 'sooner' : 'later'}, at age ${afterAge}.`;
    else if (after) timing = `Your money now runs short at age ${afterAge}.`;
    else if (before) timing = beforeEndAge === endAge ? `Your money now lasts to age ${endAge}.` : `Your plan now ends at age ${endAge} instead of ${beforeEndAge}, and your money lasts that long.`;
  }
  const signed = value => `${value > 0 ? '+' : value < 0 ? '−' : ''}${fmtMoneyFull(Math.abs(value))}`;
  const list = changes => <ul className="baseline-changes">{changes.map(change => <li key={change.path}><strong>{change.label}</strong>: {change.before} → {change.after}</li>)}</ul>;
  const shown = modeChanged ? 1 : 2;
  return <section className="baseline-controls" aria-label="What changed">
    <h3>What changed</h3>
    {!comparison?.changed ? <p>Nothing yet. Move a slider to see what it does.</p> : <>
      <p role="status"><strong>{timing}</strong></p>
      <dl className="baseline-impact">
        <div><dt>Age money runs short</dt><dd>{beforeAge ?? 'Never'} → {afterAge ?? 'Never'}</dd></div>
        {comparison.beforeEnding !== null && comparison.afterEnding !== null ? <>
          <div><dt>Money left at age {endAge}</dt><dd>{fmtMoneyFull(comparison.beforeEnding)} → {fmtMoneyFull(comparison.afterEnding)}</dd></div>
          <div><dt>Difference</dt><dd>{signed(comparison.ending)}</dd></div>
        </> : <div><dt>Age the plan ends</dt><dd>{beforeEndAge} → {endAge}</dd></div>}
      </dl>
      <p className="muted">These are future dollars.</p>
      {comparison.changes.length > 0 ? list(comparison.changes.slice(0, shown)) : <p>You changed only details this plan does not use right now.</p>}
      {modeChanged && <p>A plan for one person and a plan for a couple use different details.</p>}
      {comparison.changes.length > shown && <details><summary>See all {comparison.changes.length} changes</summary>{list(comparison.changes)}</details>}
      {comparison.provisional && <p>Some details are missing, so these numbers may be wrong. See “Things to check” in Your information.</p>}
    </>}
    {simulationStatus && <p>{simulationStatus}</p>}
    <div className="baseline-actions"><button onClick={onRestore} disabled={!comparison?.changed}>Undo these changes</button>
      <button onClick={onCapture} disabled={!comparison?.changed}>Compare from here instead</button></div>
  </section>;
}

export function ExploreDetails({ onNavigate, noticeCount }) {
  return <section className="explore-details">
    <h2>Explore the details</h2>
    {[
      ['years', PAGE_TITLES.years, 'Income, tax, withdrawals and account balances for each year'],
      ['history', 'Things to check', noticeCount ? `${noticeCount} details may change your results` : 'Your information has nothing left to check'],
      ['risk', PAGE_TITLES.risk, 'Test your plan against 500 possible futures'],
    ].map(([key, label, description]) => <button key={key} aria-label={label} onClick={() => onNavigate(key)}>
      <span><strong>{label}</strong><small>{description}</small></span><span aria-hidden="true">→</span>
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

export function SettingsWorkspace({ children, page, setPage, onPage, onBeforeReview, onCosts, historyRequest, sectionRequest, onSections, notices = [], blockers = [], valid = true, inputs, active = true, onYear }) {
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
    else show(findSection(root.current, sectionRequest.title));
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
    <div className="settings-heading"><p>{onCosts ? 'Step' : 'Page'} {step + 1} of {SETTINGS_PAGES.length+(onCosts?1:0)}</p><h2>{title}</h2><p>{description}</p></div>
    <div ref={root} className="settings-editor">
      {reviews.length > 0 && <details ref={reviewList} className="settings-notices plan-review"><summary>Things to check ({reviews.length})
        {blockers.length > 0 && <strong className="review-must">Plan blocked</strong>}</summary>
        <p>{blockers.length ? 'Start with the items marked “Must fix” to get a projection.' : !valid ? 'Some years could not be calculated. Check these details before using your results.' : 'These assumptions can change your projection. Select an action to review the relevant entry.'}</p>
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
          : onCosts ? <button type="button" className="primary-action" onClick={onCosts}>Next · Home, care and big costs →</button>
          : <button type="button" className="primary-action" onClick={() => onPage(null)}>See your results →</button>}
      </nav>
    </div>
  </section></SettingsPageContext.Provider></ReviewContext.Provider>;
}

const YEAR_GROUPS = [
  ['Income and spending', [['wages','Salary'],['partTimeGross','Part-time gross pay'],['partTime','Part-time spendable income'],['ss','Social Security'],['pension','Pension'],['spending','Spending'],['tax','Income taxes and penalties'],['ficaTax','Employee payroll tax'],['unmetCashFlow','Unfunded need']]],
  ['Withdrawals and transfers', [['fromCash','Cash'],['fromTaxable','Taxable brokerage'],['from401k','Employer plan'],['fromIra','Traditional IRA (including SEPP)'],['fromRoth','Roth accounts'],['fromRoth401k','Included employer Roth'],['fromInherited','Inherited account'],['hsaWithdrawal','HSA'],['seppIncome','Included SEPP income'],['qcd','Direct charitable IRA gifts'],['debtPayment','Credit card payments'],['debtInterest','Credit card interest'],['conversion','Roth conversion (transfer)'],['surplusToCash','Surplus saved to cash'],['surplusToTaxable','Surplus invested'],['flexCut','Lifestyle reduction']]],
  ['Tax detail', [['magi','Modified adjusted gross income'],['federalOrdinary','Federal ordinary income tax'],['federalGains','Federal capital gains tax'],['investmentTax','Net investment income tax'],['stateTax','State income tax'],['recaptureTax','SEPP recapture and interest'],['taxableSs','Taxable Social Security'],['realizedGain','Realized capital gains'],['rmdAmount','Required distributions'],['inheritedRmdAmount','Inherited required distribution'],['taxableHsaWithdrawal','Taxable HSA withdrawal'],['irmaaSurcharge','IRMAA surcharge'],['acaSubsidy','ACA subsidy'],['earlyPenalty','Early withdrawal penalty']]],
  ['End-of-year accounts', [['cash','Cash'],['taxable','Taxable brokerage'],['k401','Employer plan'],['tradIra','Traditional IRA (including SEPP)'],['roth','Roth accounts'],['roth401k','Included employer Roth'],['hsa','HSA'],['inherited','Inherited account'],['seppBalance','Included SEPP account'],['debtBalance','Remaining credit card debt'],['total','Total portfolio']]],
];

const YEAR_TABS = [['summary','Summary'],['accounts','Accounts'],['taxes','Income and taxes']];

function FlowBar({ title, amount, items, scale, money }) {
  return <div className="year-flow">
    <h3>{title} <strong>{money(amount)}</strong></h3>
    <div className="year-flow-track" aria-hidden="true">{items.map(item => <span key={item.key} style={{ width: `${item.amount/scale*100}%`, background: item.color }} />)}</div>
    <ul>{items.map(item => <li key={item.key} className={item.key === 'gap' ? 'is-gap' : ''}><i style={{ background: item.color }} aria-hidden="true" />{item.label} <strong>{money(item.amount)}</strong></li>)}</ul>
  </div>;
}

export function YearInspector({ tab, setTab, row, rows, years, active, hidden, onSelect, onShowAll, real, inflation, firstYear, couple, composition, children, fundingExplanation }) {
  const [showZeros, setShowZeros] = useState(false);
  const id = useId();
  if (!row) return null;
  const factor = real ? Math.pow(1 + inflation, row.year - firstYear) : 1;
  const closingFactor = real ? factor*(1+inflation) : 1;
  const index = rows.findIndex(item => item.year === row.year);
  const money = value => fmtMoneyFull(value/factor);
  const answer = yearAnswer(row, { money, closingMoney: value => fmtMoneyFull(value/closingFactor), couple, short: years.find(item => item.year === row.year)?.short });
  const sum = items => items.reduce((total, item) => total+item.amount, 0);
  const { income, withdrawals, gap, out } = answer.flow;
  const moneyIn = [...income,...withdrawals];
  const scale = Math.max(1, sum(moneyIn)+sum(gap), sum(out));
  const descriptions = ['Income and annual costs.', 'Account withdrawals and transfers.', row.phase === 'accumulation' ? 'Incremental taxes above the salary-only baseline.' : 'Income measures, taxes and surcharges.', 'Balances after withdrawals, transfers and growth.'];
  const renderFields = fields => <><dl>{fields.filter(([key]) => row[key] !== undefined).map(([key, label]) => {
    const isZero = row[key] === 0;
    const included = label.startsWith('Included ');
    return <div key={key} hidden={!showZeros && isZero && key !== 'total' && key !== 'unmetCashFlow'}
      className={`year-value${isZero ? ' is-zero' : ''}${included ? ' is-included' : ''}${key === 'total' ? ' is-total' : ''}${key === 'unmetCashFlow' && row[key] > 0 ? ' is-shortfall' : ''}`}>
      <dt>{label}</dt><dd>{fmtMoneyFull(row[key] / (YEAR_GROUPS[3][1].some(([field])=>field===key) ? closingFactor : factor))}</dd>
    </div>;
  })}</dl>{!showZeros && fields.every(([key]) => row[key] === undefined || row[key] === 0) && !fields.some(([key]) => key === 'total' || key === 'unmetCashFlow') && <p className="year-empty">No nonzero amounts this year.</p>}</>;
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
    const step = {ArrowRight:1, ArrowLeft:-1}[event.key];
    if (!step) return;
    event.preventDefault();
    const next = YEAR_TABS[(YEAR_TABS.findIndex(([key]) => key === tab)+step+YEAR_TABS.length)%YEAR_TABS.length][0];
    setTab(next);
    document.getElementById(`${id}-${next}`)?.focus();
  };
  const panel = (key, content) => <div role="tabpanel" id={`${id}-${key}-panel`} aria-labelledby={`${id}-${key}`} className={`year-tab-panel${tab === key ? '' : ' is-closed'}`}>{content}</div>;
  return <section className={`year-inspector${hidden ? ' is-closed' : ''}`} aria-label="Selected year breakdown">
    <YearList years={years} selected={row.year} onSelect={onSelect} active={active && !hidden} />
    <div className="year-detail">
      <div className="year-inspector-heading"><div><h2 tabIndex={-1}>Age {row.age}{row.spouseAge != null ? ` / ${row.spouseAge}` : ''} in {row.year}</h2><p>{real ? "Today's dollars" : 'Future dollars'}</p></div>
        <div className="year-tools">
          <div className="year-picker"><button type="button" aria-label="Previous year" title="Previous year" disabled={index <= 0} onClick={() => onSelect(rows[index-1].year)}>‹</button>
            <label><span className="sr-only">Year</span><select value={row.year} onChange={event => onSelect(Number(event.target.value))}>{years.map(item => <option key={item.year} value={item.year}>{item.year} · Age {item.age}{item.short ? ' · Unpaid bills' : ''}</option>)}</select></label>
            <button type="button" aria-label="Next year" title="Next year" disabled={index < 0 || index === rows.length-1} onClick={() => onSelect(rows[index+1].year)}>›</button></div>
          <button type="button" className="year-show-all" onClick={onShowAll}>See all years</button>
        </div></div>
      <div className="year-answer" aria-live="polite"><p>{answer.text}</p>
        {answer.notes.map(note => <p key={note} className={note.includes('not covered') ? 'is-shortfall' : ''}>{note}</p>)}</div>
      {row.calculationNotice && <p role="status">{row.calculationNotice}</p>}
      <div className="year-tabs" role="tablist" aria-label="Year details" onKeyDown={moveTab}>{YEAR_TABS.map(([key, label]) =>
        <button type="button" role="tab" key={key} id={`${id}-${key}`} aria-controls={`${id}-${key}-panel`} aria-selected={tab === key} tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}>{label}</button>)}</div>
      {panel('summary', <>
        {row.phase !== 'accumulation' && <>
          <FlowBar title="Money in" amount={sum(moneyIn)} items={[...moneyIn,...gap]} scale={scale} money={money} />
          <FlowBar title={gap.length ? 'Bills and taxes due' : 'Money out'} amount={sum(out)} items={out} scale={scale} money={money} />
        </>}
        <div className="year-flow"><h3>Left in savings at year end <strong>{fmtMoneyFull(row.total/closingFactor)}</strong></h3>{composition}</div>
      </>)}
      {panel('accounts', <>
        {zeroToggle}
        <div className="year-groups">{group(1)}{group(3)}</div>
        {children}
        {fundingExplanation && <details className="year-why"><summary>How the planner chose these accounts</summary>{fundingExplanation}</details>}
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
    <details className="metric-detail"><summary>How to read this<span className="sr-only"> for {label}</span></summary>
      <p>{detail}</p>
      {onExplain && <button type="button" className="metric-jump print:hidden" aria-haspopup="dialog" onClick={onExplain}>
        Show the numbers<span className="sr-only"> for {label}</span> →
      </button>}
    </details>
    {onOpen && action && <button type="button" className="metric-jump print:hidden" onClick={onOpen}>{action} <span aria-hidden="true">→</span></button>}
  </div>;
}
