import { yearLabel } from './yearLabels.js';
import { useMemo, useState } from 'react';
import { projectChoice } from './savedComparison.js';
import { visiblePlans } from './scenarioLibrary.js';
import { fmtMoney } from '../finance/engine.js';
import './ScenarioCenter.css';

function PlanRow({item,active,selected,full,real,busy,onSelect,onOpen,onCopy,onChange}) {
  const [editing,setEditing] = useState(false);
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
            {item.isBase && <span>Protected base</span>}{active && <span>Active</span>}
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
    <div className="library-actions">
      {item.archived ? <button disabled={busy} onClick={()=>onChange('archive')}>Restore</button> : <>
        <button disabled={busy} onClick={onOpen}>{active ? 'Edit current plan' : 'Open & edit'}</button>
        <button disabled={busy} onClick={onCopy}>Duplicate saved plan</button>
        <button disabled={busy} aria-expanded={editing} onClick={()=>setEditing(!editing)}>
          {editing?'Close name & notes':'Edit name & notes'}<span className="sr-only"> for {item.name}</span>
        </button>
        <button disabled={busy} onClick={()=>onChange('base')}>{item.isBase ? 'Release base' : 'Set as base'}</button>
        {!item.isBase && <button disabled={busy} onClick={()=>onChange('archive')}>Archive</button>}
      </>}
    </div>
    {editing && !item.archived && <form onSubmit={async e=>{
      e.preventDefault();
      const details = Object.fromEntries(new FormData(e.currentTarget));
      if (await onChange('details',details)) setEditing(false);
    }}>
      <label>Plan name<input name="name" defaultValue={item.name} maxLength={100} required pattern=".*\S.*"/></label>
      <label>Notes<textarea name="notes" defaultValue={item.notes || ''} maxLength={2000} rows={3}/></label>
      <div className="library-actions">
        <button type="submit" disabled={busy}>Save details</button>
        <button type="button" onClick={()=>setEditing(false)}>Cancel</button>
      </div>
    </form>}
  </li>;
}

export function ScenarioCenter({plans,activeId,real,busy,onOpen,onSave,onCopy,onChange,onCompare,canCreate,dirty,previewing}) {
  const [picked,setPicked] = useState([]);
  const visible = visiblePlans(plans);
  const archived = plans.filter(p => p.archived);
  const selected = visible.filter(p => picked.includes(p.id)).map(p => p.id);
  const active=visible.find(p=>p.id===activeId);
  const pending=dirty || previewing || !active;
  const chosen=visible.filter(p=>selected.includes(p.id));
  const row = item => <PlanRow key={item.id} item={item} active={item.id === activeId}
    selected={selected.includes(item.id)} full={selected.length >= 4} real={real} busy={busy}
    onSelect={()=>setPicked(selected.includes(item.id) ? selected.filter(id => id !== item.id) : [...selected,item.id])}
    onOpen={()=>onOpen(item)} onCopy={()=>onCopy(item)}
    onChange={async (action,details)=>{
      const ok = await onChange(item,action,details);
      if (ok && action === 'archive') setPicked(selected.filter(id => id !== item.id));
      return ok;
    }}/>;
  return <section className="scenario-library print:hidden">
    <div className="library-heading">
      <h3>{previewing?'Forecast preview':dirty || !active?'Unsaved draft':'Active plan'}{active && ' · '+active.name}</h3>
      <button className="primary-action" disabled={!canCreate} onClick={onSave}>Save current plan as a copy…</button>
    </div>
    {pending && <div className="library-draft" role="status">Save a copy to include {previewing?'this forecast':'your current numbers'} in the list below. Duplicating a saved plan uses its last saved amounts.</div>}
    <h3 className="library-saved">Saved plans ({visible.length})</h3>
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
  </section>;
}
