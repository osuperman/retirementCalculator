import { useEffect, useId, useState } from 'react';
import { pageGuide } from './pageGuides.js';
import './PageHelp.css';

const icons = {
  guide:'M12 6c-4-3-7-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-6-1-10 2Zm0 0v15',
  numbers:'M4 2h16v20H4z M7 6h10v3H7z M8 13h.2m3.8 0h.2m3.8 0h.2M8 17h.2m3.8 0h.2m3.8 0h.2',
  glossary:'M5 3h14v18H5z M9 3v18M12 7h4m-4 4h3',
};
function Icon({name}) {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={icons[name]}/></svg>;
}

export function PageHelp({tab,page,beginner,expanded,onToggle,onView,onGlossary,onExplain,onGo,temporary,guided}) {
  const id = useId();
  const guide = pageGuide(tab,page);
  const [narrow,setNarrow]=useState(()=>window.matchMedia('(max-width:760px)').matches);
  useEffect(()=>{
    const media=window.matchMedia('(max-width:760px)');
    const resize=()=>setNarrow(media.matches);
    media.addEventListener('change',resize);
    return ()=>media.removeEventListener('change',resize);
  },[]);
  const showIntro = beginner && tab!=='roth';
  const open = expanded ?? (showIntro && !narrow);
  const [more,setMore]=useState(false);
  return <section aria-label="Planning help and view" className="page-help print:hidden">
    {narrow && <div className="help-short">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={()=>onToggle(!open)}><Icon name="guide"/> Page guide {open?'−':'+'}</button>
      <button type="button" aria-expanded={more} aria-controls={id+'-tools'} onClick={()=>setMore(!more)}>Help &amp; view {more?'−':'+'}</button>
    </div>}
    <div id={id+'-tools'} className="help-row" hidden={narrow && !more}>
      <div className="help-actions">
        {!narrow && <button type="button" aria-expanded={open} aria-controls={id} onClick={()=>onToggle(!open)}>
          <Icon name="guide"/>Page guide <span aria-hidden="true">⌄</span>
        </button>}
        <button type="button" aria-haspopup="dialog" onClick={onExplain}><Icon name="numbers"/>Explain my numbers</button>
        <button type="button" aria-haspopup="dialog" onClick={()=>onGlossary('')}><Icon name="glossary"/>Glossary</button>
        <button type="button" aria-haspopup="dialog" onClick={()=>onGo({tool:'questions'})}>Retirement questions</button>
      </div>
      <div className="help-mode" role="group" aria-label="Planner view" aria-describedby={id+'-view'}>
        <span>View</span>
        <button type="button" aria-pressed={beginner} title="Show guidance and a shorter menu" onClick={()=>onView('beginner')}>Beginner</button>
        <button type="button" aria-pressed={!beginner} title="Show the full menu and close page guides" onClick={()=>onView('advanced')}>Advanced</button>
      </div>
    </div>
    <p className="sr-only" id={id+'-view'}>Beginner adds guidance and groups less common tools. Advanced shows the full menu with guides closed. Both use the same calculations.</p>
    {temporary && <p role="status">This browser could not save your view preference. It will apply during this visit.</p>}
    {showIntro && narrow && expanded==null && <p className="help-purpose">{guide.purpose}</p>}
    <div className="help-guide" id={id} hidden={!open}>
      <h3>{guide.purpose}</h3>
      <ol>{guide.steps.map((step,i)=><li key={step}><span aria-hidden="true">{i+1}</span>{step}</li>)}</ol>
      <div className="help-links">
        <div><span>Terms</span>{guide.terms.map(term=>
          <button type="button" key={term} aria-haspopup="dialog" onClick={()=>onGlossary(term)}>{term}</button>)}</div>
        {!(guided && ['settings','budget'].includes(tab)) &&
          <button type="button" onClick={()=>onGo(guide.next.route)}>{guide.next.label} →</button>}
      </div>
    </div>
  </section>;
}
