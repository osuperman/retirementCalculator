import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PAGE_TITLES, SETTINGS_PAGES } from './navigation.js';
import { financialCategories, financialTerms, searchFinancialTerms } from './financialTerms.js';
import './FinancialGlossary.css';

const byName=new Map(financialTerms.map(item=>[item.term,item]));
function targetName({tab,page,section,title}) {
  return title || section || SETTINGS_PAGES.find(([key])=>key===page)?.[1] || PAGE_TITLES[tab];
}

export function FinancialGlossary({initialTerm='',onClose,onGo}) {
  const modal=useRef(null);
  const search=useRef(null);
  const body=useRef(null);
  const previousFocus=useRef(null);
  const initial=byName.get(initialTerm) || (initialTerm && searchFinancialTerms(initialTerm)[0]);
  const [query,setQuery]=useState(initial?'':initialTerm);
  const [category,setCategory]=useState('');
  const [trail,setTrail]=useState(initialTerm && initial?[initial]:[]);
  const entry=trail.at(-1);
  const results=entry ? [] : searchFinancialTerms(query,category);

  useEffect(()=>{
    const dialog=modal.current;
    dialog.showModal();
    if (dialog.querySelector('article')) dialog.querySelector('article h3').focus();
    else search.current.focus();
    return ()=>dialog.close();
  },[]);

  useLayoutEffect(()=>{
    body.current.scrollTop=0;
    if (entry) body.current.querySelector('article h3').focus();
    else if (previousFocus.current) {
      const previous=previousFocus.current;
      body.current.scrollTop=previous.top;
      body.current.querySelectorAll('li button')[previous.index]?.focus({preventScroll:true});
      previousFocus.current=null;
    }
  },[entry,query,category]);

  function close() {
    modal.current.close();
    onClose();
  }
  function open(item,index) {
    previousFocus.current={index,top:body.current.scrollTop};
    setTrail([item]);
  }
  function browse() {
    setTrail([]);
    if (!previousFocus.current) requestAnimationFrame(()=>search.current?.focus());
  }
  function reset() {
    setQuery('');
    setCategory('');
    search.current.focus();
  }
  function moveResult(event) {
    if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const buttons=[...event.currentTarget.querySelectorAll('button')];
    const index=buttons.indexOf(event.target);
    const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:index+(event.key==='ArrowDown'?1:-1);
    if (next<0) search.current.focus();
    else buttons[next]?.focus();
  }

  return createPortal(<dialog ref={modal} className="financial-glossary" aria-label="Financial glossary"
    onCancel={event=>{event.preventDefault();close();}} onClick={event=>{if (event.target===modal.current) close();}}>
    <div className="fg-shell">
      <div className="fg-title">
        <h2>Financial glossary</h2>
        <button type="button" aria-label="Close glossary" onClick={close}>Close ×</button>
      </div>
      {entry ? <div className="fg-tools">
        {trail.length>1 && <button type="button" onClick={()=>setTrail(trail.slice(0,-1))}>← {trail.at(-2).term}</button>}
        <button type="button" onClick={browse}>{trail.length===1?'← ':''}{query || category?'Search results':'Browse all terms'}</button>
      </div> : <>
        <div className="fg-filters">
          <input type="search" ref={search} maxLength={90} autoComplete="off"
            aria-label="Search financial terms" placeholder="Try Roth, IRMAA or 401(k)"
            value={query} onChange={event=>setQuery(event.target.value)}
            onKeyDown={event=>{
              if (event.nativeEvent.isComposing || !results.length) return;
              if (event.key==='Enter') {event.preventDefault();open(results[0],0);}
              if (event.key==='ArrowDown') {event.preventDefault();body.current.querySelector('li button').focus();}
            }}/>
          <select aria-label="Filter by topic" value={category} onChange={event=>setCategory(event.target.value)}>
            <option value="">All topics</option>
            {financialCategories.map(name=><option key={name}>{name}</option>)}
          </select>
        </div>
        <div className="fg-count"><span role="status">{results.length} {results.length===1?'term':'terms'}</span>
          {(query || category) && <button type="button" onClick={reset}>Clear filters</button>}
        </div>
      </>}
      <div ref={body} className="fg-body">
        {entry ? <article>
          <p className="fg-category">{entry.category}</p>
          <h3 tabIndex={-1}>{entry.term}</h3>
          <p>{entry.definition}</p>
          <div className="fg-example"><strong>Example</strong><p>{entry.example}</p></div>
          <button type="button" className="fg-open" onClick={()=>{close();onGo(entry.route);}}>
            Open {targetName(entry.route)} →
          </button>
          <h4>Related terms</h4>
          <div className="fg-related">{entry.related.map(term=>
            <button key={term} type="button" onClick={()=>setTrail([...trail,byName.get(term)])}>{term}</button>
          )}</div>
        </article> : results.length ? <ul aria-label="Financial terms" onKeyDown={moveResult}>
          {results.map((item,i)=><li key={item.term}>
            <button type="button" onClick={()=>open(item,i)}>
              <span><strong>{item.term}</strong><small>{item.aliases[0]}</small></span>
              <span aria-hidden="true">→</span>
            </button>
          </li>)}
        </ul> : <p className="fg-empty">We couldn’t find that term. Try a shorter phrase or clear the topic filter.</p>}
      </div>
    </div>
  </dialog>,document.body);
}
