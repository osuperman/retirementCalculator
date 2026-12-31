import { useEffect, useState } from 'react';
import { readTracking, writeTracking } from './trackingStore.js';
import './TrackingPanel.css';

export function TrackingPanel({scenarioId,draftKey,inputs,scenarioLabel,children}) {
  const scope={scenarioId,draftKey,mode:inputs.mode};
  return <Journal key={JSON.stringify([scenarioId,scenarioId==null?draftKey:null,inputs.mode])}
    scope={scope} label={scenarioLabel}>{children}</Journal>;
}

function Journal({scope,label,children}) {
  const [data,setData]=useState(()=>readTracking(scope));
  const [error,setError]=useState('');
  const [message,notify]=useState('');
  useEffect(()=>{
    // Other tracking screens can remain mounted while following a link.
    function refresh(event) {
      if (event.detail.scenarioId===scope.scenarioId && event.detail.draftKey===scope.draftKey)
        setData(readTracking(scope));
    }
    window.addEventListener('planner-journal',refresh);
    return ()=>window.removeEventListener('planner-journal',refresh);
  },[scope]);
  function update(patch,status) {
    try {
      setData(writeTracking(scope,data,{...data.group,...patch}));
      window.dispatchEvent(new CustomEvent('planner-journal',{detail:scope}));
      setError('');
      notify(status);
      return true;
    } catch (err) {
      setError(err.name==='QuotaExceededError'?'Your browser is out of space. We couldn’t save these changes.':
        err.name==='SecurityError'?'We couldn’t save your changes. Check that this browser allows the planner to store data on this device.':err.message);
      notify('');
      return false;
    }
  }
  const draft=scope.scenarioId==null;
  return <section className="tracking-panel print:hidden">
    <p className="notice"><strong>{label} · {scope.mode==='couple'?'Couple':'Individual'}</strong>
      {draft ? ' · These entries are temporary. Save your plan before you leave or reload this page.'
        : ' · This browser keeps your history and tasks separately. A regular plan export or copy leaves them out.'}</p>
    {(error || data.error) && <div role="alert" className="notice" data-level="problem">{error || data.error}{' '}
      <button className="text-action" onClick={()=>{setError('');notify('');setData(readTracking(scope));}}>Reload records</button></div>}
    <div role="status">{message}</div>
    {!data.error && children(data.group,update)}
  </section>;
}
