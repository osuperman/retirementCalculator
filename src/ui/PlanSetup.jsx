import { useEffect, useId, useState } from 'react';
import { readChecks, savingDraft, setupKey, steps } from './planSetup.js';
import './PlanSetup.css';

export function PlanSetup({ active, page, onPage, onNavigate, scenarioId, mode, draftKey, saved, guided }) {
  const id = useId();
  const [review, setReview] = useState(null);
  const [open, setOpen] = useState(false);
  const key = setupKey(scenarioId, mode);
  const ready = review?.scenarioId === scenarioId && review?.mode === mode && review?.draftKey === draftKey;

  useEffect(() => {
    if (ready) return;
    const transfer = savingDraft(review, scenarioId, mode, draftKey) && review.checked.length > 0;
    let checked = transfer ? review.checked : [];
    let storageError = false;
    try {
      if (transfer) localStorage.setItem(key, JSON.stringify(checked));
      else if (key) checked = readChecks(localStorage.getItem(key));
    } catch { storageError = true; }
    setReview({ scenarioId, mode, draftKey, checked, storageError });
    setOpen(false);
  }, [ready, review, key, scenarioId, mode, draftKey]);

  if (!ready || !['plan', 'settings', 'budget'].includes(active)) return null;

  const { checked } = review;
  const current = steps.find(step => step.id === (active === 'settings' ? page : active));
  const next = steps.find(step => !checked.includes(step.id));
  const following = steps.find(step => step !== current && !checked.includes(step.id));
  function visit(step) {
    setOpen(false);
    if (step.id === 'budget') onNavigate('budget');
    else onPage(step.id);
  }
  function toggle(step) {
    const updated = checked.includes(step.id) ? checked.filter(item => item !== step.id) : [...checked, step.id];
    let storageError = false;
    try {
      if (key) localStorage.setItem(key, JSON.stringify(updated));
    } catch { storageError = true; }
    setReview({ ...review, savedIds: saved.map(plan => plan.id), checked: updated, storageError });
  }

  return <section aria-label="Plan setup" className={'plan-setup print:hidden'+(guided && next?' guided-setup':'')}>
    <div className="setup-bar">
      <button type="button" aria-expanded={open} aria-controls={id} className="setup-toggle" onClick={() => setOpen(!open)}>
        <span aria-hidden="true">›</span> Plan setup
        <progress aria-hidden="true" value={checked.length} max={steps.length} />
        <span aria-live="polite">{checked.length} of {steps.length} reviewed</span>
      </button>
      {current && !checked.includes(current.id)
        ? <button type="button" onClick={() => {
          toggle(current);
          if (guided) {
            if (following) visit(following);
            else onNavigate('plan');
          }
        }}>{guided ? following ? 'Mark reviewed and continue →' : 'Mark reviewed and see results →' : 'Mark reviewed'}</button>
        : next
          ? <button type="button" onClick={() => visit(next)}>{checked.length ? 'Continue' : 'Start'} with {next.label} →</button>
          : current && <button type="button" onClick={() => onNavigate('plan')}>See results →</button>}
    </div>
    {guided && next && !open && <div className="setup-path">
      {steps.map((step,i)=><button key={step.id} onClick={()=>visit(step)} aria-current={step===current?'step':undefined}>
        {checked.includes(step.id)?'✓':i+1} {step.label}
      </button>)}
    </div>}
    {review.storageError && <p role="status">This browser couldn’t save your checklist. Check marks may reset when you switch plans.</p>}
    <div className="setup-list" id={id} hidden={!open}>
      <p>Open each section, enter or review your values and check it off when finished. This tracks your review only. Financial warnings stay visible.</p>
      <ol>{steps.map(step => <li key={step.id}>
        <input type="checkbox" aria-label={step.label + ' reviewed'} checked={checked.includes(step.id)} onChange={() => toggle(step)} />
        <button type="button" aria-current={current === step ? 'step' : undefined} onClick={() => visit(step)}>
          <strong>{step.label} →</strong> {step.detail}
        </button>
      </li>)}</ol>
    </div>
  </section>;
}
