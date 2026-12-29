import { useEffect, useId, useRef } from 'react';

// A view change keeps the same working plan. Switching plans replaces it, so
// require an explicit choice before loading the other plan.
export function SavePrompt({canSave, saveLabel, saving, previewing, invalid, onSave, pending, onCancel, onDiscard}) {
  const dialog=useRef(null);
  const title=useId();
  const open=!!pending;
  useEffect(()=>{
    if (!open) return;
    const node=dialog.current;
    node.showModal();
    return ()=>node.close();
  },[open]);
  function close() {
    if (pending) onCancel();
  }
  return <dialog ref={dialog} aria-labelledby={title} aria-describedby={title+'-detail'} className="workspace-dialog save-question"
    onCancel={event=>{event.preventDefault();close();}}>
    <h2 id={title}>Save before opening “{pending?.name}”?</h2>
    <p id={title+'-detail'}>Opening another plan replaces your current edits and resets any custom forecast settings.</p>
    {previewing && <p>Saving creates a new plan using the forecast you’re previewing.</p>}
    {!canSave && !saving && <p role="alert">{invalid?'Correct the highlighted entries before saving.':'Saving is unavailable. Choose Cancel, then Plan actions → Export this plan before leaving.'}</p>}
    <div className="dialog-actions">
      <button type="button" onClick={close}>Cancel</button>
      {pending && <button type="button" className="discard-edits" onClick={()=>{close();onDiscard();}}>Discard edits and open</button>}
      <button type="button" className="save-now" disabled={!canSave} onClick={()=>{close();onSave();}}>{saveLabel}</button>
    </div>
  </dialog>;
}
