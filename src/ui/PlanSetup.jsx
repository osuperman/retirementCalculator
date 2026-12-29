import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { coverageKey, planCoverage, readCoverage } from './planCoverage.js';
import { readChecks, savingDraft, setupKey, steps } from './planSetup.js';
import { healthcareSection } from './navigation.js';
import './PlanSetup.css';

export function PlanSetup({ active, page, onPage, onNavigate, onCost, scenarioId, mode, draftKey, saved, guided, inputs, invalid, coverageRequest, spending, shortcut }) {
  const id = useId();
  const [review, setReview] = useState(null);
  const [open, setOpen] = useState(false);
  const key = setupKey(scenarioId, mode);
  const noteKey=coverageKey(scenarioId,mode);
  const coverage=useRef(null);
  const lastRequest=useRef(0);
  const ready = review?.scenarioId === scenarioId && review?.mode === mode && review?.draftKey === draftKey;

  useEffect(() => {
    if (ready) return;
    const transfer = savingDraft(review, scenarioId, mode, draftKey);
    let checked = transfer ? review.checked : [];
    let notes = transfer ? review.notes : {};
    let storageError = false;
    try {
      if (transfer) localStorage.setItem(key, JSON.stringify(checked));
      else if (key) checked = readChecks(localStorage.getItem(key));
    } catch { storageError = true; }
    try {
      if (transfer) localStorage.setItem(noteKey,JSON.stringify(notes));
      else if (noteKey) notes=readCoverage(localStorage.getItem(noteKey));
    } catch { storageError=true; }
    setReview({ scenarioId, mode, draftKey, checked, notes, storageError });
    setOpen(false);
  }, [ready, review, key, noteKey, scenarioId, mode, draftKey]);

  useEffect(()=>{
    if (!coverageRequest || !ready || !coverage.current || lastRequest.current===coverageRequest) return;
    lastRequest.current=coverageRequest;
    coverage.current.open=true;
    coverage.current.querySelector('summary').focus({preventScroll:true});
    coverage.current.scrollIntoView({block:'center'});
  },[coverageRequest,ready,active]);

  if (!ready || !['plan', 'settings', 'budget'].includes(active)) return null;

  const { checked } = review;
  const checks=planCoverage(inputs,review.notes,invalid);
  const warnings=checks.filter(item=>item.attention);
  function mark(id,value) {
    const notes={...review.notes};
    if (value) notes[id]=value;
    else delete notes[id];
    let storageError=false;
    try { if(noteKey) localStorage.setItem(noteKey,JSON.stringify(notes)); }
    catch { storageError=true; }
    setReview({...review,notes,savedIds:saved.map(p=>p.id),storageError});
  }
  const current = steps.find(step => step.id === (active === 'settings' ? page : active));
  const next = steps.find(step => !checked.includes(step.id));
  const following = steps.find(step => step !== current && !checked.includes(step.id));
  function visit(step) {
    setOpen(false);
    if (coverage.current) coverage.current.open=false;
    if (step.id==='healthcare') onCost(healthcareSection);
    else onPage(step.page ?? step.id);
  }
  function toggle(step) {
    const updated = checked.includes(step.id) ? checked.filter(item => item !== step.id) : [...checked, step.id];
    let storageError = false;
    try {
      if (key) localStorage.setItem(key, JSON.stringify(updated));
    } catch { storageError = true; }
    setReview({ ...review, savedIds: saved.map(plan => plan.id), checked: updated, storageError });
  }

  // Compact Summary keeps the next action in its toolbar and the checklist below the chart.
  const nextAction = next && <button type="button" onClick={() => visit(next)}>{checked.length ? 'Continue' : 'Start'} with {next.label} →</button>;
  return <section aria-label="Plan setup" className={'plan-setup print:hidden'+(guided && next?' guided-setup':'')}>
    <div className="setup-bar">
      <button type="button" aria-expanded={open} aria-controls={id} className="setup-toggle" onClick={() => setOpen(!open)}>
        <span aria-hidden="true">›</span> Plan setup
        {active==='plan' ? <span className="setup-progress" aria-hidden="true">
          {steps.map(step=><i key={step.id} data-reviewed={checked.includes(step.id)}/>)}
        </span> : <progress aria-hidden="true" value={checked.length} max={steps.length} />}
        <span aria-live="polite">{checked.length} of {steps.length} reviewed</span>
      </button>
      {current && !checked.includes(current.id)
        ? <button type="button" onClick={() => {
          toggle(current);
          if (guided) {
            if (following) visit(following);
            else onNavigate('plan');
          }
        }}>{guided ? following ? 'I’ve reviewed this. Continue →' : 'I’ve reviewed this. See results →' : 'Mark as reviewed'}</button>
        : next
          ? (shortcut ? createPortal(nextAction, shortcut) : nextAction)
          : current && <button type="button" onClick={() => onNavigate('plan')}>See results →</button>}
    </div>
    {guided && next && !open && <div className="setup-path">
      {steps.map((step,i)=><button key={step.id} onClick={()=>visit(step)} aria-current={step===current?'step':undefined}>
        {checked.includes(step.id)?'✓':i+1} {step.label}
      </button>)}
    </div>}
    {review.storageError && <p role="status">This browser couldn’t save your checklist. Check marks may reset when you switch plans.</p>}
    <div className="setup-list" id={id} hidden={!open}>
      <p>Check off each section as you go. You can come back to any of them. We’ll still flag missing details below.</p>
      <ol>{steps.map(step => <li key={step.id}>
        <input type="checkbox" aria-label={step.label + ' reviewed'} checked={checked.includes(step.id)} onChange={() => toggle(step)} />
        <button type="button" aria-current={current === step ? 'step' : undefined} onClick={() => visit(step)}>
          <strong>{step.label} →</strong> {step.detail}
        </button>
      </li>)}</ol>
    </div>
    <details className="coverage-review" ref={coverage} key={JSON.stringify([scenarioId,mode,draftKey])}>
      <summary>How complete is my plan? <span>{warnings.length ? warnings.length+' '+(warnings.length===1?'item':'items')+' to check':'Review your estimates'}</span></summary>
      <p>Check the amounts you’ve entered and tell us which ones are estimates. Your answers here don’t change the numbers. {key?'These notes stay with this plan in your browser.':'Save this plan to keep your answers.'}</p>
      <ul>{checks.map(item=><li key={item.id}>
        <div><button onClick={()=>visit(item)}>{item.name} →</button>
          <strong className={item.attention?'needs-check':''}>{item.status}</strong>
          <div>{item.detail}</div></div>
        <select aria-label={'Review '+item.name} value={!item.optional && review.notes[item.id]==='na'?'':review.notes[item.id] || ''} onChange={e=>mark(item.id,e.target.value)}>
          <option value="">Use automatic check</option>
          <option value="estimate">This is an estimate</option>
          <option value="confirmed">I’ve checked this</option>
          {item.optional && <option value="na">Doesn’t apply</option>}
        </select>
      </li>)}</ul>
    </details>
    {spending}
  </section>;
}
