import { useEffect, useMemo, useState } from 'react';
import { comparisonChoices, projectChoice } from './savedComparison.js';
import { readyToCompare } from './decisionReview.js';

// Compare plans and Decision summary share one selection and worker. Nothing
// here belongs in a saved plan, browser history or the private journal.
export function useDecisionReview({saved, activeId, inputs, draft, draftLabel, selected, setSelected, active}) {
  const [preview, setPreview] = useState(null);
  const [focus, setFocus] = useState(1);
  const [source, setSource] = useState(0);
  const [job, setJob] = useState(null);
  const [reply, setReply] = useState(null);
  const {choices, items, expired} = useMemo(() => comparisonChoices(saved, activeId, draft, selected,
    draftLabel, preview?.original === inputs ? preview : null),
  [saved,activeId,draft,selected,draftLabel,preview,inputs]);
  const keys = items.map(item=>item.key);
  const target = focus < items.length ? focus : 1;
  const market = source < items.length ? source : 0;
  // Use the exact selected inputs, including unsaved changes and forecasts.
  // Changing the dollar display or reviewing a different year is presentation only.
  const current = !expired && job && job.original===inputs && job.source===market &&
    job.entries.length===items.length && job.entries.every((entry,i)=>
      entry.key===items[i].key && entry.inputs===items[i].inputs) ? job : null;
  const plans = useMemo(()=>active && !expired ? items.map(item=>projectChoice(item.inputs)) : [],[active,expired,items]);
  const state = current && reply?.job===current ? reply.data : {};
  const running = !!current && !state.scores && !state.error;
  useEffect(()=>{
    if (!running) return;
    let worker;
    let stopped = false;
    const respond = data => {
      if (stopped) return;
      setReply({job:current,data});
      if (data.scores || data.error) {
        stopped = true;
        worker?.terminate();
      }
    };
    const failed = () => respond({error:'We couldn’t finish the market test. Try again.'});
    try {
      worker = new Worker(new URL('../finance/pairedMarkets.worker.js',import.meta.url),{type:'module'});
      worker.onmessage = ({data}) => {
        if (data.error) failed();
        else if (data.scores || data.done % 50===0) respond(data);
      };
      worker.onerror = failed;
      worker.postMessage({inputs:current.inputs,source:current.source});
    } catch { failed(); }
    return () => { stopped=true; worker?.terminate(); };
  },[current,running]);
  function select(next) {
    setSelected(next);
    setSource(0);
    setJob(null);
  }
  function run(entries, projections, from) {
    if (projections.length<2 || !projections.every(readyToCompare)) return;
    setJob({entries, original:inputs, inputs:projections.map(p=>p.inputs), source:from,
      date:new Date().toLocaleDateString('en-US',{dateStyle:'medium'})});
  }
  function testPreview(option) {
    const baseline = choices.find(c=>c.key===(draft?'draft':'saved:'+activeId)) ?? choices[0];
    if (!baseline) return;
    const alternative = {key:'preview',original:inputs,...option};
    const pair = [baseline,alternative];
    setPreview(alternative);
    select(pair.map(entry=>entry.key));
    setFocus(1);
    run(pair,pair.map(entry=>projectChoice(entry.inputs)),0);
  }
  return {choices,items,keys,plans,target,setFocus,select,testPreview,expired,
    test:{...state, date:current?.date, running, source:market,
      setSource:value=>{setSource(value);setJob(null);},
      toggle:()=>running ? setJob(null) : run(items,plans,market)}};
}
