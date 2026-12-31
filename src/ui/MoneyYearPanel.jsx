import { useLayoutEffect, useRef, useState } from 'react';
import { AccountChart } from './AccountChart.jsx';
import { yearLabel } from './yearLabels.js';
import './Dialog.css';
import './MoneyYearPanel.css';

/* A titled chart by year, used on every page that compares amounts. The year
   picker and that year's amounts sit at the left. `raw` defaults to the rows,
   so a filtered period keeps its own years. Other props go to the chart. */
export function MoneyYearPanel({title,note,rows,raw=rows,year,pick,real,amounts,onYear,link,legend,marks,formatYear,children,...chart}) {
  const [expanded,expand]=useState(false);
  const dialog=useRef(null);
  useLayoutEffect(()=>{
    if (expanded) dialog.current.showModal();
  },[expanded]);
  if (!rows.some(row=>row.year===year)) return null;
  const label=formatYear ? formatYear(year) : yearLabel(year,rows);
  const content=inDialog=><>
    <div className="option-chart-head">
      <div><strong>{title}</strong> in {real?'today’s dollars':'future dollars'}{note && <p>{note}</p>}</div>
      <button type="button" className="secondary-action print:hidden" onClick={()=>{
        if (inDialog) dialog.current.close();
        else expand(true);
      }}>{inDialog?'Close chart':'Expand chart'}</button>
    </div>
    {legend}
    <AccountChart picker={title+' year'} formatYear={formatYear} rows={rows} raw={raw} year={year} onSelect={pick}
      label={title+'. Select a year for exact amounts.'} {...chart}
      list={<div className="pv-worth option-amounts">
        <div aria-live="polite" aria-atomic="true">
          <span className="sr-only print:not-sr-only">{label}</span>
          {amounts}
        </div>
        {onYear && <button className="text-action print:hidden" type="button" onClick={()=>{
          if (expanded) dialog.current.close();
          onYear(year);
        }}>{link || 'See the details for '+label}</button>}
      </div>}>
      {children}
    </AccountChart>
    {marks}
  </>;
  return <div className="option-chart">
    {content(false)}
    <dialog className="app-dialog" ref={dialog} aria-label={title} onClose={()=>expand(false)}>{expanded && content(true)}</dialog>
  </div>;
}
