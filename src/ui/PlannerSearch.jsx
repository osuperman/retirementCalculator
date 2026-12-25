import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { searchCatalog } from './searchCatalog.js';
import { indexDestinations, searchDestinations } from './plannerSearch.js';
import { withHelp } from './helpSearch.js';
import { questionCatalog } from './retirementQuestions.js';
import './PlannerSearch.css';

const suggestions = ['Roth', 'Social Security', 'Medicare', 'RMD', 'Inflation', 'Withdrawal order'];
const apple = /Mac|iPhone|iPad/.test(navigator.platform);
function Magnifier() {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
  </svg>;
}

// The settings pages stay mounted. Read only label copy, omitting form
// contents, help popovers and select options. Do not index balances or notes.
function fieldLabels() {
  const labels = new Map();
  for (const label of document.querySelectorAll('[data-settings-page] [data-settings-title] label')) {
    if (!label.control || label.control.disabled) continue;
    const title = label.closest('[data-settings-title]').dataset.settingsTitle;
    const copy = label.cloneNode(true);
    copy.querySelectorAll('input,select,textarea,button,svg,[role=tooltip],[aria-hidden=true]').forEach(node=>node.remove());
    const text = copy.textContent.replace(/\s+/g,' ').trim();
    if (!text || text.length>130) continue;
    if (!labels.has(title)) labels.set(title,[]);
    labels.get(title).push({label:text,element:label.contains(label.control) ? label : label.parentElement});
  }
  return labels;
}

function SearchDialog({index,query,changeQuery,close,onPick}) {
  const id = useId();
  const modal = useRef(null);
  const input = useRef(null);
  const list = useRef(null);
  const [active,setActive] = useState(0);
  const {results,suggestion} = useMemo(()=>{
    const matches=searchDestinations(index,query);
    return {...matches,results:withHelp(matches.results,query)};
  },[index,query]);
  const typed = !!query.trim();
  useEffect(()=>{
    const dialog=modal.current;
    dialog.showModal();
    input.current.focus();
    input.current.select();
    return ()=>dialog.close();
  },[]);
  function update(text) {
    setActive(0);
    changeQuery(text);
    if (list.current) list.current.scrollTop=0;
    input.current.focus();
  }
  function choose(result) {
    modal.current.close();
    close();
    onPick(result);
  }
  function keyDown(event) {
    if (event.nativeEvent.isComposing || !results.length) return;
    if (event.key==='Enter') {
      event.preventDefault();
      choose(results[active]);
    } else if (['ArrowDown','ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const next=(active+(event.key==='ArrowDown'?1:-1)+results.length)%results.length;
      setActive(next);
      list.current.children[next]?.scrollIntoView({block:'nearest'});
    }
  }
  const count = results.length;
  return <dialog className="planner-search" aria-label="Search the planner" ref={modal}
    onCancel={e=>{e.preventDefault();modal.current.close();close();}} onClick={e=>{if(e.target===modal.current)close();}}>
    <div className="search-body">
      <div className="search-entry">
        <Magnifier/>
        <input type="text" role="combobox" autoComplete="off" spellCheck={false} maxLength={100}
          aria-label="Search the planner" aria-expanded={typed} aria-controls={id} aria-autocomplete="list"
          aria-activedescendant={count ? id+'-'+active : undefined} ref={input} value={query}
          placeholder="Search topics, settings and tools" onChange={e=>update(e.target.value)} onKeyDown={keyDown}/>
        {typed && <button onClick={()=>update('')}>Clear</button>}
        <button aria-label="Close search" className="search-close" onClick={close}>×</button>
      </div>
      <p className="search-count" role="status">{typed ? count+' '+(count===1?'match':'matches')+' for “'+query.trim()+'”' : 'Common topics'}</p>
      {typed && !count && <p className="search-empty">{suggestion
        ? <>Did you mean <button onClick={()=>update(suggestion)}>{suggestion}</button>?</>
        : 'Try a shorter phrase, an account type or a financial term.'}</p>}
      {!count && <div className="search-topics">{suggestions.map(topic=>
        <button key={topic} onClick={()=>update(topic)}>{topic}</button>)}</div>}
      <div id={id} role="listbox" aria-label="Matching areas" ref={list} hidden={!count}>
        {results.map((result,i)=><div key={result.id} role="option" id={id+'-'+i} aria-selected={i===active}
          onMouseDown={e=>e.preventDefault()} onClick={()=>choose(result)}>
          <div><span>{result.area}</span>
            <strong>{result.title}</strong>
            <p>{result.field?.label || result.description}</p>
          </div>
          <span aria-hidden="true">→</span>
        </div>)}
      </div>
      <footer>{count>0 ? <span>↑ ↓ to move · Enter to open · Esc to close</span> : 'Search across the planner. Your search stays on this device.'}</footer>
    </div>
  </dialog>;
}

export function PlannerSearch({sections,inputs,onPick}) {
  const [open,setOpen]=useState(false);
  const [query,changeQuery]=useState('');
  useEffect(()=>{
    function shortcut(event) {
      if (event.altKey || event.isComposing || event.defaultPrevented) return;
      const k=(event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='k';
      const slash=event.key==='/' && !event.ctrlKey && !event.metaKey && !event.target.closest('input,textarea,select,[contenteditable]');
      if (!(k || slash) || document.querySelector('dialog[open], [aria-modal=true]')) return;
      event.preventDefault();
      setOpen(true);
    }
    document.addEventListener('keydown',shortcut);
    return ()=>document.removeEventListener('keydown',shortcut);
  },[]);
  const index = useMemo(()=>open ? indexDestinations([
    ...searchCatalog({sections,couple:inputs.mode==='couple',inputs}),
    ...questionCatalog(inputs.mode==='couple'),
  ],fieldLabels()) : [],[open,sections,inputs]);
  return <>
    <button type="button" className="search-launch" aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k /"
      aria-label="Search the planner" title="Search the planner" onClick={()=>setOpen(true)}>
      <Magnifier/><span>Search</span><kbd>{apple ? '⌘ K' : 'Ctrl K'}</kbd>
    </button>
    {open && createPortal(<SearchDialog index={index} query={query} changeQuery={changeQuery}
      close={()=>setOpen(false)} onPick={onPick}/>,document.body)}
  </>;
}
