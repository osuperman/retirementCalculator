import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { layouts, reportSections, reportCsv, retirementReport } from './retirementReport.js';
import { headings, openReportLink, presetName, reportPeriod, reportSelection, selectPreset, toggleSection } from './reportView.js';
import { PrintGraphic, ReportTable, SectionVisual } from './ReportVisuals.jsx';
import { SaleNotice } from './HomeSale.jsx';
import { InheritanceNotice } from './InheritanceNotice.jsx';
import { yearLabel, yearSpan } from './yearLabels.js';
import './RetirementReports.css';
import { DecisionSummary } from './DecisionSummary.jsx';
import { decisionPreset } from './decisionReview.js';
import { buildReviewItems } from './reviewModel.js';
import { ProjectionBlocker, ProjectionNotice } from './ProjectionNotices.jsx';

const prefKey='retirement-report-sections-v1';
const sectionCount=n=>n+' '+(n===1?'section':'sections');
const dollars=report=>report.real?'Today’s dollars':'Future dollars';
const period=({from,to,yearRows},source=yearRows)=>from===to?yearLabel(from,source):yearSpan(from,to,source);
const hasChart=key=>['outlook','spending','assets','taxes','health','property'].includes(key);

function getInitial(range) {
  let saved;
  try { saved=JSON.parse(localStorage.getItem(prefKey)); }
  catch { /* Local preferences are optional. */ }
  return reportSelection(saved,range);
}

function Notes({notes,actions}) {
  if (!notes.length) return null;
  const items=actions && buildReviewItems(notes,actions.inputs,[],actions.results.yearlyData);
  return <section className="rr-notes"><h3>Financial notes for the full plan</h3>
    <ul>{notes.map((note,i)=><li key={i}>{!actions ? note :
      actions.results.summary.modelNotices.includes(note)
        ? <ProjectionNotice item={items[i]} {...actions}/>
        : <>{note} <button type="button" className="metric-jump" onClick={()=>actions.onGo({tab:'lifestyle'})}>Review everyday costs</button></>
    }</li>)}</ul></section>;
}

function ReportBody({report,actions}) {
  return <article className="rr-document">
    <p className="rr-kicker">Retirement Planner · {period(report)} · {dollars(report)}</p>
    <h2>{report.title}</h2>
    <p>Prepared {new Date().toLocaleDateString('en-US',{dateStyle:'long'})} · Projected figures, rounded to the nearest dollar.</p>
    {report.blocks.map(block=><section key={block.key}>
      <h3>{block.heading}</h3>
      <SaleNotice sale={block.sale}/>
      <InheritanceNotice deposit={block.deposits}/>
      <PrintGraphic block={block} report={report}/>
      {block.data.length?<ReportTable block={block} yearRows={report.yearRows}/>:<p>No entries for this period.</p>}
      {block.note && <p>{block.note}</p>}
    </section>)}
    <Notes notes={report.notes} actions={actions}/>
  </article>;
}

function SectionNav({blocks,active,go,id,index}) {
  function move(event) {
    const last=blocks.length-1;
    const direction={ArrowLeft:index?index-1:last,ArrowRight:index===last?0:index+1,Home:0,End:last}[event.key];
    if (direction==null) return;
    event.preventDefault();
    const target=blocks[direction].key;
    go(target);
    document.getElementById(id+target)?.focus();
  }
  return <>
    <div role="tablist" className="control-switch rr-tabs" aria-label="Report sections" onKeyDown={move}>
      {blocks.map(({key,heading})=><button role="tab" key={key} id={id+key} aria-selected={key===active}
        tabIndex={key===active?0:-1} aria-controls={key===active?id+'panel':undefined} onClick={()=>go(key)}>
        {heading}
      </button>)}
    </div>
    <label className="rr-jump">Section {index+1} of {blocks.length}
      <select value={active} onChange={e=>go(e.target.value)}>
        {blocks.map(({key,heading})=><option key={key} value={key}>{heading}</option>)}
      </select>
    </label>
  </>;
}

function ReportSection({block,report,props,year,pick}) {
  const [table,setTable]=useState(false);
  const [expanded,expand]=useState(false);
  const {key,data,note}=block;
  const view=key==='timeline'?'Timeline':key==='actions'?'Checklist':key==='assumptions'?'Overview':'Chart';
  const {onGo,onYear}=props;
  return <div className={'rr-panel'+(expanded?' rr-expanded':'')}>
    <div className="rr-line">
      <h3>{headings[key]}</h3>
      {!!data.length && <div className="rr-buttons">
        {!table && hasChart(key) && (block.trend || data).length>1 &&
          <button onClick={()=>expand(!expanded)} aria-pressed={expanded}>{expanded?'Reduce chart':'Expand chart'}</button>}
        <div role="group" aria-label="Display section" className="control-switch rr-switch">
          <button aria-pressed={!table} onClick={()=>setTable(false)}>{view}</button>
          <button aria-pressed={table} onClick={()=>setTable(true)}>Table</button>
        </div>
      </div>}
    </div>
    <p className="rr-basis">{report.title} · {period(report)} · {dollars(report)} · Projected amounts</p>
    <SaleNotice sale={block.sale} onSelect={key==='estate' || data.length===1 ? onYear : pick}/>
    <InheritanceNotice deposit={block.deposits} onSelect={data.length===1 ? onYear : pick}/>
    {(block.sale || block.inheritance) && key==='spending' && <p>Deposits go to cash or your brokerage account. We show them separately from regular income and withdrawals. Spending and investment returns also affect your year-end balance.</p>}
    {block.sale && key==='estate' && <p>After the sale, the estimate leaves out your main home and its mortgage. The portfolio already reflects the deposit.</p>}
    {!data.length ? <div className="rr-empty">
      <p>{key==='property'?'There are no additional properties or loans to show for these years.':
        key==='estate'?'We need your estate settings to show this estimate.':'There are no entries for these years.'}</p>
      {key==='estate' && <button onClick={()=>onGo({tab:'estate'})}>Review estate settings →</button>}
      {key==='property' && <button onClick={()=>onGo({tab:'property'})}>Review additional properties in Spending →</button>}
    </div>:table ? <>
      <ReportTable yearRows={report.yearRows} {...{block,onYear,year}}/>
      {block.trend && <><h4>Year-end portfolio value</h4>
        <ReportTable yearRows={report.yearRows} block={{heading:'Year-end portfolio value',columns:['Year','Year-end portfolio value'],data:block.trend,sale:block.sale}} {...{onYear,year}}/></>}
    </>:<SectionVisual {...{block,report,year,pick,onGo,onYear}}/>}
    {note && <p className="rr-note">{note}</p>}
  </div>;
}

export function RetirementReports(props) {
  const {results,onGo,initialRange,onReportSection}=props;
  const requestedDecision=initialRange?.decision || initialRange?.section==='decision';
  const [decision,setDecision]=useState(requestedDecision);
  const id=useId();
  const [selection,setSelection]=useState(()=>getInitial(initialRange));
  const [message,notify]=useState('');
  const [previous,remember]=useState(null);
  const [editing,edit]=useState(false);
  const [preview,show]=useState(false);
  const controls=useRef(null);
  const editButton=useRef(null);
  const request=initialRange?.request ?? initialRange;
  const incoming=useRef(request);
  const [revision,refresh]=useState(0);
  const years=results.yearlyData.map(r=>r.year);
  const {from,to,year}=reportPeriod(selection,years);
  const {sections,active,title}=selection;
  useLayoutEffect(()=>{
    // Leaving this page clears the active link. Back restores that same link
    // and should keep the year, selections and table the reader was viewing.
    if (initialRange && incoming.current!==request) {
      incoming.current=request;
      setDecision(requestedDecision);
      if (!requestedDecision) setSelection(current=>openReportLink(current,initialRange));
      remember(null);
      notify('');
      edit(false);
      show(false);
      refresh(n=>n+1);
    }
  },[initialRange,request,requestedDecision]);
  useEffect(()=>{onReportSection?.(decision?'decision':active || null);},[active,decision,onReportSection]);

  if (!decision && (!results.summary.calculationValid || !years.length)) return <div className="rr-page rr-panel">
    <ProjectionBlocker {...props}>We need a projection before we can create your report.</ProjectionBlocker>
  </div>;
  const report=!decision && sections.length?retirementReport(props,{sections,title,from,to}):null;
  const index=report?.blocks.findIndex(b=>b.key===active);
  const count=sections.length;
  const preset=presetName(sections);
  const yearOptions=list=>list.map(y=><option key={y} value={y}>{yearLabel(y,results)}</option>);
  function revealChange() {
    // Keep controls in view while bringing the updated result above the fold.
    // Never move focus away from an active date field or keyboard control.
    requestAnimationFrame(()=>{
      const editor=controls.current;
      if (!editor?.getClientRects().length) return;
      const panel=document.getElementById(id+'panel') || editor.parentElement.querySelector('.rr-document');
      if (!panel || panel.getBoundingClientRect().top > window.innerHeight-350) {
        editor.scrollIntoView({block:'start'});
      }
    });
  }
  function change(patch,text) {
    remember(selection);
    setSelection({...selection,...patch});
    notify(text);
    show(false);
    revealChange();
  }
  function undo() {
    setSelection(previous);
    remember(null);
    notify('Your previous report settings are back.');
    show(false);
    revealChange();
  }
  function choose(name) {
    setDecision(name===decisionPreset);
    if (name===decisionPreset || decision) {
      requestAnimationFrame(()=>document.querySelector('.workspace-reports .rr-controls select')?.focus({preventScroll:true}));
      if (name===decisionPreset || name==='restore') return;
    }
    const next=selectPreset(name,from);
    change(next,name+' selected. '+sectionCount(next.sections.length)+' for '+period(reportPeriod(next,years),results)+'.');
    edit(false);
  }
  function toggle(key) {
    const next=toggleSection(selection,key);
    const action=sections.includes(key)?' removed. ':' added. ';
    change(next,reportSections[key]+action+sectionCount(next.sections.length)+' selected.');
    if (controls.current.clientWidth<810 || window.innerHeight<760) {
      edit(false);
      editButton.current.focus({preventScroll:true});
    }
  }
  function go(key) {
    setSelection({...selection,active:key});
    notify('');
    remember(null);
    revealChange();
  }
  function saveLayout() {
    try {
      localStorage.setItem(prefKey,JSON.stringify(sections));
      remember(null);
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
    remember(null);
    notify('CSV prepared with all '+sectionCount(count)+'. Check your downloads.');
  }
  function focusPreview() {
    requestAnimationFrame(()=>{
      const panel=document.getElementById(id+'panel');
      panel?.focus({preventScroll:true});
      panel?.scrollIntoView({block:'start'});
    });
  }
  const picker=<label>Report
    <select value={decision?decisionPreset:preset} onChange={e=>choose(e.target.value)}>
      {decision ? <option value="restore">Return to previous report</option> : !preset && <option value="" disabled>Custom report</option>}
      {Object.keys(layouts).map(name=><option key={name}>{name}</option>)}
      <option>{decisionPreset}</option>
    </select>
  </label>;
  if (decision) return <DecisionSummary key={revision} picker={picker} review={props.review}
    real={props.real} initialYear={initialRange?.year ?? selection.year} onGo={onGo}/>;
  return <div className="rr-page">
    <section className="rr-editor" aria-label="Build a report" ref={controls}>
      <div className="rr-controls">
        {picker}
        <label>From year<select value={from} onChange={e=>{
          const start=Number(e.target.value),end=Math.max(to,start);
          change({from:start,to:end},'Showing '+period({from:start,to:end},results)+'.');
        }}>{yearOptions(years)}</select></label>
        <label>Through year<select value={to} onChange={e=>{
          const end=Number(e.target.value);
          change({from,to:end},'Showing '+period({from,to:end},results)+'.');
        }}>{yearOptions(years.filter(y=>y>=from))}</select></label>
        <button className="secondary-action rr-outline" ref={editButton} data-collapse-on-visit aria-expanded={editing} aria-controls={id+'edit'}
          onClick={()=>{edit(!editing);show(false);revealChange();}}>Edit sections ({count})</button>
        <button className="secondary-action rr-outline" disabled={!report} aria-pressed={preview}
          onClick={()=>{show(!preview);edit(false);revealChange();}}>{preview?'Back to sections':'Preview full report'}</button>
      </div>
      <div id={id+'edit'} hidden={!editing} className="rr-edit">
        <div className="rr-line">
          <label>Report title<input value={title} maxLength={90} onChange={e=>{
            setSelection({...selection,title:e.target.value});remember(null);notify('');
          }}/></label>
          <button onClick={saveLayout} disabled={!report}>Remember sections</button>
          <button onClick={()=>{edit(false);editButton.current.focus();revealChange();}}>Done</button>
        </div>
        <fieldset><legend>Include in this report</legend>
          {Object.entries(reportSections).map(([key,name])=><label key={key}>
            <input type="checkbox" checked={sections.includes(key)} onChange={()=>toggle(key)}/>{name}</label>)}
        </fieldset>
      </div>
      <div className="rr-line rr-tools">
        <div className="rr-line rr-feedback" role="status">
          <span>{message || (report?sectionCount(count)+' · '+period(report)+' · '+dollars(report):'Choose at least one report section.')}</span>
          {previous && <button onClick={undo}>Undo</button>}
        </div>
        <div className="rr-buttons">
          {(from!==years[0] || to!==years.at(-1)) && <button onClick={()=>change({from:undefined,to:undefined},'Showing your full plan.')}>Full plan</button>}
          <button disabled={!report} onClick={download}>Download CSV</button>
          <button disabled={!report} className="primary-action" onClick={()=>window.print()}>Print or save PDF</button>
        </div>
      </div>
      {report && <p className="rr-privacy">Exports include {sectionCount(count)}. Check for names{sections.includes('actions')?', personal tasks':''} and private details before sharing.</p>}
    </section>
    {report ? <>
      {preview?<ReportBody report={report} actions={props}/>:<>
        <SectionNav {...{active,go,id,index}} blocks={report.blocks}/>
        <div id={id+'panel'} role="tabpanel" aria-label={reportSections[active]} tabIndex={-1}>
          <ReportSection key={active+revision} block={report.blocks[index]} {...{report,props,year}}
            pick={value=>setSelection({...selection,year:value})}/>
          {count>1 && <div className="rr-line rr-next">
            {[index-1,index+1].map(i=>report.blocks[i]?<button key={i} onClick={()=>{go(report.blocks[i].key);focusPreview();}}>
              {i<index?'← ':''}{report.blocks[i].heading}{i>index?' →':''}
            </button>:<span key={i}/>)}
          </div>}
        </div>
        <Notes notes={report.notes} actions={props}/>
      </>}
      {createPortal(<div className="rr-print"><ReportBody report={report}/></div>,document.body)}
    </>:<p className="rr-empty">Select <button onClick={()=>{edit(true);revealChange();}}>Edit sections</button> or choose a report to get started.</p>}
  </div>;
}
