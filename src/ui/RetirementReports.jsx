import { useState } from 'react';
import { createPortal } from 'react-dom';
import { layouts, reportSections, reportCsv, retirementReport } from './retirementReport.js';
import './RetirementReports.css';

const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const format=n=>typeof n==='number'?currency.format(n):n;
const prefKey='retirement-report-sections-v1';
function initialSections() {
  try {
    const list=JSON.parse(localStorage.getItem(prefKey));
    if (Array.isArray(list)) {
      const valid=Object.keys(reportSections).filter(key=>list.includes(key));
      if (valid.length) return valid;
    }
  } catch { /* Local preferences are optional. */ }
  return layouts.Overview;
}

function ReportBody({report}) {
  const {blocks,notes,real,title,from,to}=report;
  return <article className="rr-document">
    <p className="rr-kicker">Retirement Planner · {from===to?from:from+'–'+to} · {real?'Today’s dollars':'Future dollars'}</p>
    <h2>{title}</h2>
    <p>Prepared {new Date().toLocaleDateString('en-US',{dateStyle:'long'})} · Projected figures, rounded to the nearest dollar.</p>
    {blocks.map(({key,heading,columns,data,note})=><section key={key}>
      <h3>{heading}</h3>
      {data.length ? <div className="rr-scroll" role="region" aria-label={heading} tabIndex={0}>
        <table className={['actions','timeline','assumptions'].includes(key)?'rr-text':''}>
          <thead><tr>{columns.map(value=><th scope="col" key={value}>{value}</th>)}</tr></thead>
          <tbody>{data.map((row,i)=><tr key={i}>
            <th scope="row">{row[0]}</th>
            {row.slice(1).map((value,j)=><td key={j}>{format(value)}</td>)}
          </tr>)}</tbody>
        </table>
      </div> : <p>No entries for this period.</p>}
      {note && <p>{note}</p>}
    </section>)}
    {notes.length>0 && <section><h3>Financial notes for the full plan</h3><ul>{notes.map((note,i)=><li key={i}>{note}</li>)}</ul></section>}
  </article>;
}

export function RetirementReports(props) {
  const {inputs,results,onGo}=props;
  const years=results.yearlyData.map(r=>r.year);
  const [sections,select]=useState(initialSections);
  const [title,rename]=useState('Retirement report');
  const [range,setRange]=useState(null);
  const [message,notify]=useState('');
  const from=years.includes(range?.from)?range.from:years[0];
  const to=years.includes(range?.to)&&range.to>=from?range.to:years.at(-1);
  if (!results.summary.calculationValid || !years.length) return <div className="rr-editor">
    <p>Please check the warnings in your plan before creating a report.</p>
    <button onClick={()=>onGo({tab:'history'})}>Review details →</button>
  </div>;
  const options={sections,title,from,to};
  const report=sections.length?retirementReport(props,options):null;
  function saveLayout() {
    try {
      localStorage.setItem(prefKey,JSON.stringify(sections));
      notify('This browser will remember your sections. You can choose a new title and dates each time.');
    } catch {notify('We couldn’t save your section choices in this browser. You can still export the report.');}
  }
  function download() {
    const blob=new Blob(['\uFEFF',reportCsv(report)],{type:'text/csv;charset=utf-8;'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;
    link.download='retirement-report-'+from+'-'+to+'.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  function preset(name) {
    select(layouts[name]);
    setRange(name==='Annual review'?{from,to:from}:null);
    notify('');
  }
  return <div className="rr-page">
    <section className="rr-editor">
      <h3>Build a report</h3>
      <p>Your report uses the current plan and forecast. Before you share it, check the preview for names, personal tasks and other private details.</p>
      <div className="rr-options">{Object.keys(layouts).map(name=>
        <button type="button" key={name} onClick={()=>preset(name)}>{name}</button>)}</div>
      <div className="rr-params">
        <label>Report title<input value={title} maxLength={90} onChange={e=>rename(e.target.value)}/></label>
        <label>From year<select value={from} onChange={e=>setRange({from:+e.target.value,to:Math.max(to,+e.target.value)})}>
          {years.map(year=><option key={year}>{year}</option>)}</select></label>
        <label>Through year<select value={to} onChange={e=>setRange({from,to:+e.target.value})}>
          {years.filter(y=>y>=from).map(year=><option key={year}>{year}</option>)}</select></label>
      </div>
      <fieldset><legend>Include in this report</legend>
        {Object.entries(reportSections).map(([key,name])=><label key={key}>
          <input type="checkbox" checked={sections.includes(key)}
            onChange={e=>{select(e.target.checked?[...sections,key]:sections.filter(s=>s!==key));notify('');}}/>{name}</label>)}
      </fieldset>
      {sections.includes('actions') && <p>The checklist uses {from}. <button onClick={()=>onGo({tab:'annual',actionYear:from})}>Review your actions →</button></p>}
      {sections.includes('estate') && !(inputs.mode==='couple'?inputs.couple.shared:inputs).estatePlan &&
        <p>To include what you might leave behind, apply your settings in Estate and legacy. <button onClick={()=>onGo({tab:'estate'})}>Review estate settings →</button></p>}
      <div className="rr-actions">
        <button disabled={!report} onClick={saveLayout}>Remember sections</button>
        <button disabled={!report} onClick={download}>Download CSV</button>
        <button disabled={!report} className="primary-action" onClick={()=>window.print()}>Print or save PDF</button>
      </div>
      <p role="status">{report?message:'Choose at least one section to see your report.'}</p>
    </section>
    {report && <>
      <ReportBody report={report}/>
      {createPortal(<div className="rr-print"><ReportBody report={report}/></div>,document.body)}
    </>}
  </div>;
}
