import { useEffect, useRef, useState } from 'react';
import { yearLabel } from './yearLabels.js';
import './Dialog.css';
import './MoneyYearPanel.css';

// Use the displayed rows for every control, including when a period is filtered.
// The caller determines the optional role from the amount before formatting.
export function MoneyYearPanel({title,rows,year,pick,fields,real,children,onYear,link,legend}) {
  const [expanded,expand]=useState(false);
  const modal=useRef(null);
  useEffect(()=>{
    if (!expanded) return;
    const dialog=modal.current;
    dialog.showModal();
    return ()=>dialog.close();
  },[expanded]);
  const index=rows.findIndex(row=>row.year===year);
  if (index<0) return null;
  const content=<>
    <div className="myp-heading">
      <b>{title} · {real?'Today’s':'Future'} dollars</b>
      <button type="button" className="secondary-action" onClick={()=>expand(!expanded)}>{expanded?'Close chart':'Expand chart'}</button>
    </div>
    {legend}
    <div className="myp-layout">
      <div className="myp-plot">{children}</div>
      <div className="myp-detail">
        <div className="year-stepper myp-controls">
          <button type="button" aria-label="Previous year" disabled={!index} onClick={()=>pick(rows[index-1].year)}>‹</button>
          <select aria-label={title+' year'} value={year} onChange={e=>pick(Number(e.target.value))}>
            {rows.map(r=><option key={r.year} value={r.year}>{yearLabel(r.year,r)}</option>)}
          </select>
          <button type="button" aria-label="Next year" disabled={index===rows.length-1} onClick={()=>pick(rows[index+1].year)}>›</button>
        </div>
        <div aria-live="polite" aria-atomic="true">
          <span className="sr-only print:not-sr-only">{yearLabel(year,rows)}</span>
          {fields.map(([label,amount,role])=><div className="myp-amount" key={label}><span>{label}</span><b data-money={role}>{amount}</b></div>)}
        </div>
        {onYear && <button type="button" className="text-action myp-jump" onClick={()=>{expand(false);onYear(year);}}>{link || 'See the details for '+yearLabel(year,rows)} →</button>}
      </div>
    </div>
  </>;
  return <div className="myp-shell">
    {expanded ? <dialog aria-label={title} className="app-dialog myp-dialog" ref={modal} onCancel={()=>expand(false)}>{content}</dialog> : content}
  </div>;
}
