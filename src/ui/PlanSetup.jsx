import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { coverageKey, planCoverage, readCoverage } from './planCoverage.js';
import { readChecks, savingDraft, setupKey, steps } from './planSetup.js';
import { healthcareSection } from './navigation.js';
import { Dialog } from './Dialog.jsx';
import './PlanSetup.css';

export function PlanSetup({ active, page, onPage, onNavigate, onCost, onSetting, scenarioId, mode, draftKey, saved, guided, inputs, invalid, coverageRequest, spending, shortcut, footer, below }) {
  const [review, setReview] = useState(null);
  const [view, setView] = useState(null);
  const key = setupKey(scenarioId, mode);
  const noteKey=coverageKey(scenarioId,mode);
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
    setView(null);
  }, [ready, review, key, noteKey, scenarioId, mode, draftKey]);

  useEffect(()=>{
    if (!coverageRequest || !ready || lastRequest.current===coverageRequest) return;
    lastRequest.current=coverageRequest;
    setView('coverage');
  },[coverageRequest,ready]);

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
  const remaining = steps.filter(step => step !== current && !checked.includes(step.id));
  const following = remaining.find(step=>steps.indexOf(step)>steps.indexOf(current)) ?? remaining[0];
  const nextPage = steps[steps.indexOf(current)+1];
  const unreviewed = current && !checked.includes(current.id);
  function visit(step, target=step.targets?.[0]) {
    setView(null);
    if (target) onSetting(target);
    else if (step.id==='healthcare') onCost(healthcareSection);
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
  const nextAction = next && <button className="primary-action" type="button" onClick={() => visit(next)}>{checked.length ? 'Continue' : 'Start'} with {next.label}</button>;
  const reviewAndGo = () => {
    toggle(current);
    if (following) visit(following);
    else onNavigate('plan');
  };
  const panel = <section aria-label="Plan setup" className={'plan-setup print:hidden'+(guided && next?' guided-setup':'')}>
    <div className="setup-bar">
      <button type="button" aria-haspopup="dialog" className="setup-toggle" onClick={() => setView('setup')}>
        <strong>Plan setup</strong>
        {active==='plan' ? <span className="setup-progress" aria-hidden="true">
          {steps.map(step=><i key={step.id} data-reviewed={checked.includes(step.id)}/>)}
        </span> : <progress aria-hidden="true" value={checked.length} max={steps.length} />}
        <span aria-live="polite">{checked.length} of {steps.length} pages reviewed</span>
      </button>
      <button type="button" aria-haspopup="dialog" className="text-action coverage-toggle" onClick={() => setView('coverage')}>
        How complete is my plan? <span>{warnings.length ? warnings.length+' '+(warnings.length===1?'detail':'details')+' to confirm' : 'Review your estimates'}</span>
      </button>
      {!current && next && (shortcut ? createPortal(nextAction, shortcut) : nextAction)}
    </div>
    {/* Under the form, where a page is finished. Only a new plan's next step is a solid button. */}
    {current && footer && createPortal(guided ? <>
      <button className="secondary-action" type="button" onClick={()=>nextPage ? visit(nextPage) : onNavigate('plan')}>
        {unreviewed ? 'Skip review for now' : nextPage ? nextPage.label : 'See your results'}
      </button>
      {unreviewed && <button className="primary-action" type="button" onClick={reviewAndGo}>Mark {current.label} reviewed and {following?'continue':'see results'}</button>}
    </> : <button className="text-action" type="button" onClick={()=>toggle(current)}>
      {unreviewed ? 'Mark '+current.label+' as reviewed' : current.label+' reviewed. Undo'}
    </button>,footer)}
    {guided && next && <div className="setup-path">
      {steps.map((step,i)=><button key={step.id} onClick={()=>visit(step)} aria-current={step===current?'step':undefined}>
        {checked.includes(step.id)?'✓':i+1} {step.label}
      </button>)}
    </div>}
    {review.storageError && <p role="status">This browser couldn’t save your checklist. Check marks may reset when you switch plans.</p>}
    {view==='setup' && <Dialog title="Plan setup" dismissible onClose={()=>setView(null)}><div className="setup-list">
      <p>Mark each page after you’ve reviewed it. Skipping leaves it unchecked. Reviewing a page keeps plan alerts and details to confirm visible until you address them.</p>
      <ol>{steps.map(step => <li key={step.id}>
        <input type="checkbox" aria-label={step.label + ' reviewed'} checked={checked.includes(step.id)} onChange={() => toggle(step)} />
        <button type="button" aria-current={current === step ? 'step' : undefined} onClick={() => visit(step)}>
          <strong>{step.label}</strong> {step.detail}
        </button>
      </li>)}</ol>
    </div></Dialog>}
    {view==='coverage' && <Dialog title="How complete is my plan?" dismissible onClose={()=>setView(null)}><div className="coverage-review">
      <p>Check the amounts you’ve entered and tell us which ones are estimates. Your answers here don’t change the numbers. {key?'These notes stay with this plan in your browser.':'Save this plan to keep your answers.'}</p>
      <ul>{checks.map(item=><li key={item.id}>
        <div><button className="text-action" onClick={()=>visit(item)}>{item.name}</button>
          <strong className={item.attention?'needs-check':''}>{item.status}</strong>
          {item.targets?.length && item.attention ? <div>Enter each missing yearly estimate, or 0 if you expect no costs.
            {item.targets.map(target=><div key={target.owner+target.fields[0]}>
              <button className="text-action" type="button" onClick={()=>visit(item,target)}>{target.label}</button>
            </div>)}
          </div> : <div>{item.detail}</div>}</div>
        <select aria-label={'Review '+item.name} value={!item.optional && review.notes[item.id]==='na'?'':review.notes[item.id] || ''} onChange={e=>mark(item.id,e.target.value)}>
          <option value="">Use automatic check</option>
          <option value="estimate">This is an estimate</option>
          <option value="confirmed">I’ve checked this</option>
          {item.optional && <option value="na">Doesn’t apply</option>}
        </select>
      </li>)}</ul>
    </div></Dialog>}
    {spending}
  </section>;
  return below ? createPortal(panel, below) : panel;
}
