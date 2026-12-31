import { useState } from 'react';
import { createPortal } from 'react-dom';
import { decisionCsv, decisionPreset, decisionSheet, letter } from './decisionReview.js';
import { yearLabel } from './yearLabels.js';
import './DecisionSummary.css';

function Sheet({sheet}) {
  return <article className="rr-document decision-sheet" aria-label="Decision summary preview">
    <p className="rr-kicker">Prepared {sheet.date} · {sheet.basis} · Full projections</p>
    <h2>{decisionPreset}</h2>
    <p className="decision-answer">{sheet.summary}</p>
    <table>
      <thead><tr>{sheet.headers.map(text=><th scope="col" key={text}>{text}</th>)}</tr></thead>
      <tbody>{sheet.rows.map(([label,a,b])=><tr key={label}><th scope="row">{label}</th><td>{a}</td><td>{b}</td></tr>)}</tbody>
    </table>
    <p className="decision-market">{sheet.market}</p>
    <h3>Two questions to review</h3>
    <ol>{sheet.questions.map(text=><li key={text}>{text}</li>)}</ol>
    <div className="decision-notes">
      {sheet.notes.map(text=><p key={text}>{text}</p>)}
      <p>Personal labels and notes omitted. This page still contains financial estimates.</p>
    </div>
  </article>;
}

export function DecisionSummary({review,real,initialYear,onGo,picker}) {
  const [year,pick]=useState(initialYear);
  const [notice,notify]=useState('');
  const {choices,keys,items,plans,target,test,select,expired}=review;
  const pair=[plans[0],plans[target]];
  const sheet=decisionSheet(review,real,year);
  const dates=new Map();
  if (sheet) for (const plan of pair) {
    for (const {year:y} of plan.results.yearlyData) {
      const label=yearLabel(y,plan.results);
      if (!dates.has(y)) dates.set(y,label);
      else if (dates.get(y)!==label) dates.set(y,'A '+dates.get(y)+' · '+letter(target)+' '+label);
    }
  }
  const download=()=>{
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob(['\uFEFF',decisionCsv(sheet)],{type:'text/csv;charset=utf-8;'}));
    link.download='decision-summary.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),2000);
    notify('Decision summary CSV prepared. Check your downloads.');
  };
  return <div className="rr-page decision-view">
    <section className="rr-editor" aria-label="Build a decision summary">
      <div className="rr-controls">
        {picker}
        {items.length>=2 && [0,target].map(i=><label key={i}>
          Plan {letter(i)} · {i?'Alternative':'Baseline'}
          <select value={keys[i]} onChange={event=>{
            const next=keys.slice();
            const swap=keys.indexOf(event.target.value);
            if (swap>=0) next[swap]=keys[i];
            next[i]=event.target.value;
            select(next);
            notify('');
          }}>
            {choices.map(option=><option key={option.key} value={option.key}
              disabled={option.expired || option.key===keys[i?0:target]}>{option.label}</option>)}
          </select>
        </label>)}
        {sheet && <label>Year to review<select value={sheet.year} onChange={e=>{pick(Number(e.target.value));notify('');}}>
          {[...dates].sort(([a],[b])=>a-b).map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select></label>}
      </div>
      <div className="rr-line rr-tools">
        <button className="text-action" onClick={()=>onGo({tab:'savedCompare'})}>Open Compare plans →</button>
        {sheet && <div className="rr-buttons">
          {!test.scores && !sheet.blocked && <button className="text-action" onClick={test.toggle}>
            {test.running?'Cancel market test':plans.length===2?'Test both in the same markets':'Test all in the same markets'}</button>}
          <button className="text-action" onClick={download} disabled={test.running}>Download CSV</button>
          <button className="primary-action" disabled={test.running} onClick={()=>window.print()}>Print or save PDF</button>
        </div>}
      </div>
      {sheet?.blocked && <div className="notice rr-line">
        <p>{sheet.market} You can also remove the other plans from this comparison. Saved plans stay the same.</p>
        <button className="text-action" onClick={()=>{
          select([keys[0],keys[target]]);
          review.setFocus(1);
          notify('The comparison now includes only the two plans shown here.');
        }}>Keep only these two plans</button>
      </div>}
      <p role="status">{test.running?'Testing '+(test.done||0)+' of 500 matched markets…':test.error || (sheet && notice)}</p>
      {sheet && <p className="rr-privacy">Only the page below goes into the PDF. Names, notes, account labels and personal tasks stay out of both exports. Check the figures before sharing.</p>}
    </section>
    {sheet ? <Sheet sheet={sheet}/> : expired ? <p className="notice" role="alert">
      The preview expired when the plan changed. Replace Plan {letter(keys.indexOf('preview'))} in Compare plans or start a new preview before exporting.{' '}
      <button className="text-action" onClick={()=>onGo({tab:'compare'})}>Open Retirement age &amp; spending →</button>
    </p> : <p className="notice">
      {items.length>=2?'Check the selected plans and their retirement budgets in Compare plans before printing.':
        'You need two plans for this report. Choose an alternative in Retirement age & spending to compare without saving a copy.'}
      {items.length<2 && <button className="text-action" onClick={()=>onGo({tab:'compare'})}>Open Retirement age &amp; spending →</button>}
    </p>}
    {createPortal(<div className="rr-print">{sheet?<Sheet sheet={sheet}/>:<p>Select two complete plans for a decision summary.</p>}</div>,document.body)}
  </div>;
}
