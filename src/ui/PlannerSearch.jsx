import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { searchCatalog } from './searchCatalog.js';
import { findPageAnchor } from './pageLinks.js';
import { fieldLabels } from './searchFields.js';
import { ScrollCue } from './ScrollCue.jsx';
import { groupResults, predict, searchAction, searchIndex } from './predictiveSearch.js';
import { chatApiUrl } from './chatAddress.js';
import { questionCatalog, questionResults } from './retirementQuestions.js';
import './PlannerSearch.css';

const suggestions = ['Social Security', 'Retirement age', 'Roth', 'Medicare', 'Healthcare costs', 'Pension', 'Mortgage', 'Inheritance', 'Cash reserve', 'Withdrawal order', 'Market crash'];
const apple = /Mac|iPhone|iPad/.test(navigator.platform);
function Magnifier() {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
  </svg>;
}

function SearchOption({item,active,id,choose,featured}) {
  return <div role="option" id={id} aria-selected={active}
    onMouseDown={e=>e.preventDefault()} onClick={()=>choose(item)}>
    <div>
      <strong>{item.who && <span className="search-person">{item.who}: </span>}{item.title}</strong>
      {item.value && <p className="search-value">{item.preview
        ? <>{item.preview.name} preview {item.value}. Current plan {item.preview.current}</>
        : <>{featured && 'Current plan: '}{item.value}</>}</p>}
      {item.note ? <p>{item.note}</p> : (!item.key || !item.value) && <p>{item.field?.label || item.description}</p>}
      <span className="search-path">{item.area==='Help' ? 'Help' : searchAction(item)+' in '+item.area}</span>
    </div>
  </div>;
}

function SearchDialog({index,rows,query,changeQuery,close,onPick,couple,blocked}) {
  const id = useId();
  const modal = useRef(null);
  const input = useRef(null);
  const list = useRef(null);
  const [selected,select] = useState(null);
  const [expanded,expand] = useState({});
  const {results:matches,suggestion} = useMemo(()=>predict(index,query,rows),[index,query,rows]);
  const results=questionResults(matches,query,{couple,blocked});
  const groups = groupResults(results).map(group=>{
    // Keep both periods visible for both people, even after the date shortcuts.
    const costs = group.items.findLastIndex(item=>item.key==='healthcarePre65' || item.key==='healthcarePost65');
    const limit=group.id==='best' || results.length<=6 ? group.items.length
      : group.id==='edit' ? Math.max(3,Math.min(6,costs+1)) : group.id==='compare' ? 2 : 0;
    const open=expanded[group.id] ?? (limit ? 'preview' : false);
    const visible=open===true ? group.items : open ? group.items.slice(0,limit) : [];
    return {...group,visible,open};
  });
  const visible=groups.flatMap(group=>group.visible);
  const active=visible.find(item=>item.id===selected) || visible[0];
  const activeGroup=groups.find(group=>group.visible.includes(active));
  const optionId=item=>id+'-option-'+item.id;
  const typed = !!query.trim();
  useEffect(()=>{
    const dialog=modal.current;
    dialog.showModal();
    input.current.focus();
    input.current.select();
    return ()=>dialog.close();
  },[]);
  function update(text) {
    select(null);
    expand({});
    changeQuery(text);
    if (list.current) list.current.scrollTop=0;
    input.current.focus();
  }
  function highlight(item) {
    select(item.id);
    input.current.focus({preventScroll:true});
    requestAnimationFrame(()=>document.getElementById(optionId(item))?.scrollIntoView({block:'nearest'}));
  }
  function toggle(group,more=false) {
    const open=more || !group.open;
    expand(previous=>({...previous,[group.id]:open}));
    if (open) highlight(group.items[more ? group.visible.length : 0]);
    else if (group.items.includes(active)) select(null);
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
      choose(active);
    } else if (['ArrowDown','ArrowUp'].includes(event.key)) {
      event.preventDefault();
      const next=(visible.indexOf(active)+(event.key==='ArrowDown'?1:-1)+visible.length)%visible.length;
      highlight(visible[next]);
    }
  }
  const count = results.length;
  return <dialog className="planner-search" aria-label="Search the planner" ref={modal}
    onCancel={e=>{e.preventDefault();modal.current.close();close();}} onClick={e=>{if(e.target===modal.current)close();}}>
    <div className="search-body">
      <div className="search-entry">
        <Magnifier/>
        <input type="text" role="combobox" autoComplete="off" spellCheck={false} maxLength={100}
          aria-label="Search the planner" aria-expanded={!!count} aria-controls={activeGroup ? id+'-'+activeGroup.id : undefined} aria-autocomplete="list"
          aria-activedescendant={active && optionId(active)} ref={input} value={query}
          placeholder="What would you like to do?" onChange={e=>update(e.target.value)} onKeyDown={keyDown}/>
        {typed && <button onClick={()=>update('')}>Clear</button>}
        <button aria-label="Close search" className="search-close" onClick={close}>×</button>
      </div>
      <p className={count?'sr-only':'search-count'} role="status">{typed ? count+' '+(count===1?'match':'matches')+' for “'+query.trim()+'”' : 'Common topics'}</p>
      {typed && !count && <p className="search-empty">{suggestion
        ? <>Did you mean <button onClick={()=>update(suggestion)}>{suggestion}</button>?</>
        : 'Try a shorter phrase, an account type or a financial term.'}</p>}
      {!count && <div className="search-topics">{suggestions.map(topic=>
        <button key={topic} onClick={()=>update(topic)}>{topic}</button>)}</div>}
      <div className="search-results" ref={list} hidden={!count}>
        <div>
        {groups.map(group=>{
          const best=group.id==='best';
          const groupId=id+'-'+group.id;
          return <section className={'search-group search-'+group.id} key={group.id}>
            {best ? <h3>{group.label}</h3> :
              <h3><button type="button" aria-expanded={!!group.open} aria-controls={groupId} onClick={()=>toggle(group)}>
                {group.label}<span className="search-total">{group.items.length}</span>
                <span className="search-chevron" aria-hidden="true"/>
              </button></h3>}
            <div id={groupId} role="listbox" aria-label={group.label} hidden={!group.open}>
              {group.visible.map(item=><SearchOption key={item.id} item={item} featured={best}
                id={optionId(item)} active={item===active} choose={choose}/>)}
            </div>
            {group.open && group.visible.length<group.items.length && <button className="search-more"
              aria-label={'Show all '+group.items.length+' results in '+group.label} onClick={()=>toggle(group,true)}>
              Show {group.items.length-group.visible.length} more
            </button>}
          </section>;
        })}
        </div>
      </div>
      <footer>{count>0 ? <>
        <span>↑ ↓ to move, Enter to open, Tab to change groups, Esc to close</span>
        <ScrollCue panel={list}/>
      </> : 'Your search stays on this device.'}</footer>
    </div>
  </dialog>;
}

export function PlannerSearch({sections,inputs,currentPlan,previewName,rows,onPick,blocked}) {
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
  const index = useMemo(()=>open ? searchIndex([
    ...searchCatalog({sections,couple:inputs.mode==='couple',inputs,hasAnchor:findPageAnchor}),
    ...questionCatalog(inputs.mode==='couple').filter(item=>chatApiUrl || item.tool!=='ai'),
  ],fieldLabels(),inputs,previewName ? {name:previewName,plan:currentPlan} : null) : [],[open,sections,inputs,currentPlan,previewName]);
  return <>
    <button type="button" className="search-launch" aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k /"
      aria-label="Search the planner" title="Search the planner" onClick={()=>setOpen(true)}>
      <Magnifier/><span>Search</span><kbd>{apple ? '⌘ K' : 'Ctrl K'}</kbd>
    </button>
    {open && createPortal(<SearchDialog index={index} rows={rows} query={query} changeQuery={changeQuery}
      close={()=>setOpen(false)} onPick={onPick} couple={inputs.mode==='couple'} blocked={blocked}/>,document.body)}
  </>;
}
