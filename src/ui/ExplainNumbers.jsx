import { yearLabel } from './yearLabels.js';
import { homeSaleFor, saleDetail } from './homeSale.js';
import { hasRetirementSpending } from './planStories.js';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { defaultTopic, explainNumbers, milestones, topics } from './explainNumbers.js';
import './ExplainNumbers.css';

export function ExplainNumbers(props) {
  const {results,real,initialYear,initialTopic,activeTab,onGo,onYear,onClose}=props;
  const {summary,yearlyData}=results;
  const [topic,chooseTopic]=useState(initialTopic ?? defaultTopic(activeTab));
  const [pickedYear,chooseYear]=useState(initialYear);
  const modal=useRef(null);
  const heading=useId();
  useEffect(()=>{
    const dialog=modal.current;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  function close() {
    modal.current.close();
    onClose();
  }
  const {year,label,value,note,steps,action,yearTab,detail}=explainNumbers(props,topic,pickedYear);
  const dates=milestones(results);
  const available=yearlyData.length>0 && summary.calculationValid && !summary.blocked;
  const selectable=yearTab && topic!=='rate';
  const sale=selectable && ['savings','cash'].includes(topic) ? homeSaleFor(props.inputs,results,real) : null;
  const jumps=[
    ['Retirement',dates.retirement],['Last year',dates.final],['First year with a shortfall',dates.gap],
    ['Home sale',sale?.year],
    ...(topic==='social'?[['First payment',dates.social]]:[]),
    ...(topic==='roth'?[['First conversion',dates.conversion]]:[]),
  ].filter(([,date])=>date!=null);
  const noSpending=available && !hasRetirementSpending(props.inputs,results);
  return createPortal(
    <dialog className="explain-numbers" ref={modal} aria-labelledby={heading}
      onCancel={e=>{e.preventDefault();close();}}>
      <div className="explain-title">
        <h2 id={heading}>Explain my numbers</h2>
        <button type="button" onClick={close}>Close ×</button>
      </div>
      <div className="explain-body">
        {available && <div className="explain-choose">
          <label>Result
            <select value={topic} onChange={e=>chooseTopic(e.target.value)}>
              {Object.entries(topics).map(([id,name])=><option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          {selectable && <label>Projection year
            <select value={year} onChange={e=>chooseYear(Number(e.target.value))}>
              {yearlyData.map(row=><option key={row.year} value={row.year}>
                {row.year} · {row.spouseAge==null?'Age '+row.age:'Ages '+row.age+' / '+row.spouseAge}
              </option>)}
            </select>
          </label>}
        </div>}
        {selectable && jumps.length>0 && <div className="control-switch explain-dates" role="group" aria-label="Jump to a year">
          {jumps.map(([name,date])=><button type="button" key={name}
            aria-pressed={date===year} onClick={()=>chooseYear(date)}>{name} · {yearLabel(date,yearlyData)}</button>)}
        </div>}
        <div className="explain-result" aria-live="polite" aria-atomic="true">
          {label}<strong>{value}</strong>
        </div>
        {steps.length>0 && <dl>
          {steps.map(([key,amount])=><div key={key}><dt>{key}</dt><dd>{amount}</dd></div>)}
        </dl>}
        {sale && sale.year===year && <p>Home sale · {saleDetail(sale)}. Your plan already includes this deposit in cash before withdrawals and growth.</p>}
        <p>{note}</p>
        {detail && <p>{detail}</p>}
        {available && <p className="explain-basis">
          Current plan · {topic==='market'?'Full projection':yearLabel(year,yearlyData)+' · '+(real?'Today’s':'Future')+' dollars, rounded. Parts may differ slightly from totals.'}
          {summary.modelNotices?.length>0?' Some of these figures depend on estimates.':''}
        </p>}
        {noSpending && <p className="explain-flag">How much do you expect to spend in retirement? Add that amount to see how long your portfolio could last.</p>}
        <div className="explain-links">
          {yearTab && <button type="button" onClick={()=>{close();onYear(year,yearTab);}}>Review {yearLabel(year,yearlyData)} →</button>}
          {(action.route.tab!==activeTab || action.route.page) &&
            <button type="button" onClick={()=>{close();onGo(action.route);}}>{action.label} →</button>}
        </div>
      </div>
    </dialog>,document.body,
  );
}
