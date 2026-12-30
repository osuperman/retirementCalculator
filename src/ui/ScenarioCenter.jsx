import { yearLabel } from './yearLabels.js';
import { createContext, useContext, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Archive, ArchiveRestore, Copy, FilePenLine, FolderOpen, Pencil, ShieldCheck, ShieldOff, X } from 'lucide-react';
import { projectChoice } from './savedComparison.js';
import { visiblePlans } from './scenarioLibrary.js';
import { fmtMoney } from '../finance/engine.js';
import './ScenarioCenter.css';

// One temporary tooltip at a time, or all explanations inline for touch and reading.
const ActionTips = createContext(null);

function PlanAction({icon, tip, onClick, children, buttonRef, className='secondary-action', ...props}) {
  const Icon = icon;
  const [shown, setShown] = useContext(ActionTips);
  const id = useId();
  const hint = useRef(null);
  const inline = shown === 'all';
  const open = shown === id;
  const show = () => { if (!inline && !props.disabled) setShown(id); };
  const hide = () => { if (open) setShown(null); };

  useLayoutEffect(() => {
    if (!open) return;
    const node = hint.current;
    const place = () => {
      const box = node.parentElement.getBoundingClientRect();
      const width = node.offsetWidth;
      const center = box.left + box.width / 2;
      const left = Math.max(12, Math.min(center - width / 2, document.documentElement.clientWidth - width - 12));
      node.style.setProperty('--tip-left', (left - box.left) + 'px');
      node.style.setProperty('--tip-center', (center - left) + 'px');
      const style = getComputedStyle(node);
      const above = box.top - (parseFloat(style.getPropertyValue('--workspace-header-height')) || 0);
      const below = window.innerHeight - box.bottom - (parseFloat(style.getPropertyValue('--cue-height')) || 0);
      node.toggleAttribute('data-below', above < node.offsetHeight + 12 && below > above);
    };
    const escape = event => { if (event.key === 'Escape') setShown(null); };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    document.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      document.removeEventListener('keydown', escape);
    };
  }, [open,setShown]);

  return <div className="library-action" onPointerEnter={event=>{ if (event.pointerType==='mouse') show(); }}
    onPointerLeave={hide}>
    <button type="button" ref={buttonRef} className={className} {...props} aria-describedby={id}
      onFocus={event=>{ if (event.currentTarget.matches(':focus-visible')) show(); }}
      onBlur={hide} onClick={()=>{ hide(); onClick(); }}>
      <Icon size={18} aria-hidden="true" focusable="false"/>{children}
    </button>
    <span ref={hint} id={id} role={inline ? undefined : 'tooltip'} hidden={!inline && !open}
      className="library-tip">{tip}</span>
  </div>;
}

function PlanRow({item,active,selected,full,real,busy,hasBase,onSelect,onOpen,onCopy,onChange}) {
  const [editing,setEditing] = useState(false);
  const editButton = useRef(null);
  const closeEditor = () => {
    setEditing(false);
    requestAnimationFrame(()=>editButton.current?.focus());
  };
  const projection = useMemo(() => item.archived ? null : projectChoice(item.inputs), [item.archived,item.inputs]);
  const p = projection;
  const ending = p && !p.issue ? p.results.summary.portfolioAtEnd /
    (real ? (1+p.display.inflation) ** (p.end-p.start+1) : 1) : null;
  return <li className={selected?'library-picked':active?'library-current':''}>
    <div className="library-line">
      <div className="library-name">
        {!item.archived && <input type="checkbox" aria-label={'Compare '+item.name} checked={selected}
          disabled={!selected && full} onChange={onSelect}/>}
        <div><strong>{item.name}</strong>
          {item.archived ? <span>Archived</span> : <>
            {item.isBase && <span>Protected base</span>}{active && <span>Current plan</span>}
            {!active && !item.isBase && <span>Saved</span>}
          </>}
          {item.notes && <p>{item.notes}</p>}
        </div>
      </div>
      {p && (p.issue ? <p>{p.issue}</p> : <dl>
        <div><dt>Retire at</dt><dd>{p.retirementAge}{p.spouseAge != null && ' / '+p.spouseAge}</dd></div>
        <div><dt>First year with a shortfall</dt><dd>{p.gap ? yearLabel(p.gap,p.results) : 'None'}</dd></div>
        <div><dt>End of {yearLabel(p.end,p.results)}</dt><dd>{Number.isFinite(ending) ? fmtMoney(ending) : '—'}</dd></div>
      </dl>)}
    </div>
    <div className="library-actions" role="group" aria-label={'Actions for '+item.name}>
      {item.archived ? <PlanAction icon={ArchiveRestore} disabled={busy} onClick={()=>onChange('archive')}
        tip="Return this plan to Saved plans without opening it.">Restore</PlanAction> : <>
        <PlanAction icon={active ? Pencil : FolderOpen} className="primary-action" disabled={busy} onClick={onOpen}
          tip={active ? 'Open Basics and keep your unsaved edits.' : 'Make this your current plan and open Basics. You’ll be asked about unsaved edits first.'}>
          {active ? 'Edit current plan' : 'Open & edit'}
        </PlanAction>
        <PlanAction icon={Copy} disabled={busy} onClick={onCopy}
          tip="Copy the last saved numbers into a new plan. Your current plan stays open.">Duplicate saved plan</PlanAction>
        <PlanAction icon={editing ? X : FilePenLine} buttonRef={editButton} disabled={busy} aria-expanded={editing} onClick={()=>setEditing(!editing)}
          tip={editing ? 'Close the form and discard unsaved changes to the name and notes.' : 'Change the plan’s name or notes without changing its numbers.'}>
          {editing?'Close name & notes':'Edit name & notes'}<span className="sr-only"> for {item.name}</span>
        </PlanAction>
        <PlanAction icon={item.isBase ? ShieldOff : ShieldCheck} disabled={busy} onClick={()=>onChange('base')}
          tip={item.isBase ? 'Allow this plan to be overwritten, archived or deleted again.'
            : hasBase ? 'Move protection from the current base to this plan. You’ll save edits to this plan as a copy.'
            : 'Protect this plan from being overwritten. You’ll save edits as a separate copy.'}>
          {item.isBase ? 'Release base' : 'Set as base'}
        </PlanAction>
        {!item.isBase && <PlanAction icon={Archive} disabled={busy} onClick={()=>onChange('archive')}
          tip={active ? 'Move the saved version to Archived plans. Your current numbers stay open as an unsaved plan.'
            : 'Move this plan to Archived plans. You can restore it later.'}>Archive</PlanAction>}
      </>}
    </div>
    {editing && !item.archived && <form onSubmit={async e=>{
      e.preventDefault();
      const details = Object.fromEntries(new FormData(e.currentTarget));
      if (await onChange('details',details)) closeEditor();
    }}>
      <label>Plan name<input autoFocus name="name" defaultValue={item.name} maxLength={100} required pattern=".*\S.*"/></label>
      <label>Notes<textarea name="notes" defaultValue={item.notes || ''} maxLength={2000} rows={3}/></label>
      <div className="library-form-actions">
        <button type="submit" className="primary-action" disabled={busy}>Save details</button>
        <button type="button" className="secondary-action" onClick={closeEditor}>Cancel</button>
      </div>
    </form>}
  </li>;
}

export function ScenarioCenter({plans,activeId,real,busy,onOpen,onSave,onCopy,onChange,onCompare,canCreate,dirty,previewing}) {
  const [picked,setPicked] = useState([]);
  const tips = useState(null);
  const [shown,setShown] = tips;
  const visible = visiblePlans(plans);
  const hasBase = visible.some(item=>item.isBase);
  const archived = plans.filter(p => p.archived);
  const selected = visible.filter(p => picked.includes(p.id)).map(p => p.id);
  const active=visible.find(p=>p.id===activeId);
  const pending=dirty || previewing || !active;
  const chosen=visible.filter(p=>selected.includes(p.id));
  const row = item => <PlanRow key={item.id} item={item} active={item.id === activeId} hasBase={hasBase}
    selected={selected.includes(item.id)} full={selected.length >= 4} real={real} busy={busy}
    onSelect={()=>setPicked(selected.includes(item.id) ? selected.filter(id => id !== item.id) : [...selected,item.id])}
    onOpen={()=>onOpen(item)} onCopy={()=>onCopy(item)}
    onChange={async (action,details)=>{
      const ok = await onChange(item,action,details);
      if (ok && action === 'archive') setPicked(selected.filter(id => id !== item.id));
      return ok;
    }}/>;
  return <ActionTips.Provider value={tips}><section className="scenario-library print:hidden" data-tips={shown==='all' || undefined}>
    <div className="library-heading">
      <h3>{previewing?'Forecast preview':dirty || !active?'Unsaved draft':'Current plan'}{active && ' · '+active.name}</h3>
      <PlanAction className="primary-action" icon={Copy} disabled={!canCreate} onClick={onSave}
        tip="Save your numbers, including unsaved edits, and make the copy your current plan.">Save current plan as a copy…</PlanAction>
    </div>
    {pending && <div className="library-draft" role="status">Save a copy to include {previewing?'this forecast':'your current numbers'} in the list below. Duplicating a saved plan uses its last saved amounts.</div>}
    <div className="library-saved">
      <h3>Saved plans ({visible.length})</h3>
      {plans.length>0 && <label><input type="checkbox" checked={shown==='all'}
        onChange={event=>setShown(event.target.checked?'all':null)}/>Show action tips</label>}
    </div>
    <p>Choose “Set as base” to keep an original safe while you experiment. When you edit the base, you’ll save your changes in a separate copy.</p>
    {visible.length ? <>
      <div className="library-heading">
        <p>Choose 2–4 saved plans to compare. If you include your base plan, you’ll see it first.</p>
        <button className="primary-action" disabled={selected.length<2} onClick={()=>onCompare(selected)}>Compare selected ({selected.length})</button>
      </div>
      <p>Saved values only · {real ? 'Today’s dollars' : 'Future dollars'}</p>
      {chosen.length>0 && <div className="library-selection">
        <div role="status"><b>Selected for comparison</b> · {chosen.map(item=>item.name).join(' · ')}</div>
        <button onClick={()=>setPicked([])}>Clear selection</button>
      </div>}
      <ul>{visible.map(row)}</ul>
      {chosen.length>=2 && <button className="primary-action" onClick={()=>onCompare(selected)}>Compare these plans →</button>}
    </> : <p>Save your first plan here, then duplicate it to try a different retirement date or budget.</p>}
    {archived.length > 0 && <details><summary>Archived plans ({archived.length})</summary><ul>{archived.map(row)}</ul></details>}
  </section></ActionTips.Provider>;
}
