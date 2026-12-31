import { Dialog } from './Dialog.jsx';

// A view change keeps the same working plan. Switching plans replaces it, so
// require an explicit choice before loading the other plan.
export function SavePrompt({canSave, saveLabel, saving, previewing, invalid, issue, onFix, onExport, onSave, pending, onCancel, onDiscard}) {
  if (!pending) return null;
  return <Dialog form className="workspace-dialog" title={'Save before opening “'+pending.name+'”?'}
    aria-describedby="save-prompt-detail" onClose={onCancel}>
    <p id="save-prompt-detail">Opening another plan replaces your current edits and resets any custom forecast settings.</p>
    {previewing && <p>Saving creates a new plan using the forecast you’re previewing.</p>}
    {!canSave && !saving && <p role="alert" className="notice" data-level="problem">
      {invalid ? issue : 'Saving is unavailable. Export your current plan before opening another one.'}{' '}
      <button type="button" className="text-action" onClick={()=>{
        onCancel();
        if (invalid) onFix();
        else onExport();
      }}>{invalid ? 'Review entry' : 'Export this plan'} →</button>
    </p>}
    <div className="dialog-actions">
      <button type="button" className="secondary-action" onClick={onCancel}>Cancel</button>
      <button type="button" className="secondary-action destructive-action" onClick={()=>{onCancel();onDiscard();}}>Discard edits and open</button>
      <button type="button" className="primary-action save-now" disabled={!canSave} onClick={()=>{onCancel();onSave();}}>{saveLabel}</button>
    </div>
  </Dialog>;
}
