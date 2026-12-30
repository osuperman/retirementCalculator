import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { writeDraft } from './reloadDraft.js';
import { browserStorage } from './scenarioStore.js';
import { localDate } from './trackingStore.js';
import { encodeBackup, MAX_FILE_BYTES, readEnvelope, unlockBackup } from './backupFile.js';
import { backupCounts, captureBackup, reminderDue, REMINDER_KEY, restoreWorkspace, validateBackup } from './workspaceBackup.js';
import './BackupCenter.css';

const reminderEvent = 'planner-backup-reminder';
function readReminder() {
  try {
    const saved = JSON.parse(localStorage.getItem(REMINDER_KEY));
    if (typeof saved?.enabled === 'boolean' && (saved.confirmedAt === null ||
        Number.isFinite(new Date(saved.confirmedAt).getTime()))) return saved;
  } catch { /* The browser may not allow local storage. */ }
  return {enabled:false,confirmedAt:null};
}

export function BackupReminder({onOpen}) {
  const [due,setDue] = useState(()=>reminderDue(readReminder()));
  const [dismissed,setDismissed] = useState(false);
  useEffect(()=>{
    const update = ()=>setDue(reminderDue(readReminder()));
    window.addEventListener('focus',update);
    window.addEventListener('storage',update);
    window.addEventListener(reminderEvent,update);
    return ()=>{
      window.removeEventListener('focus',update);
      window.removeEventListener('storage',update);
      window.removeEventListener(reminderEvent,update);
    };
  },[]);
  if (!due || dismissed) return null;
  return <aside className="backup-reminder print:hidden" aria-label="Backup reminder">
    <span>Keep a copy of your saved plans and history outside this browser.</span>
    <button onClick={onOpen}>Make a backup</button>
    <button onClick={()=>setDismissed(true)}>Skip for now</button>
  </aside>;
}

function DownloadBackup({busy,run,clearError}) {
  const [protect,setProtect] = useState(false);
  const [download,setDownload] = useState(null);
  const [reminder,setReminder] = useState(readReminder);
  const [warning,setWarning] = useState('');
  const form = useRef(null);
  function remember(next) {
    try {
      localStorage.setItem(REMINDER_KEY,JSON.stringify(next));
      window.dispatchEvent(new Event(reminderEvent));
      setReminder(next);
      setWarning('');
    } catch { setWarning('This browser couldn’t save the reminder. Allow this site to store data, then set the reminder again. Your downloaded file is unaffected.'); }
  }
  function start(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setDownload(null);
    const short = protect && fields.get('password').trim().length < 12;
    const mismatch = protect && fields.get('password') !== fields.get('confirm');
    run(async()=>{
      if (short) throw Error('Use at least 12 characters, excluding spaces at the start and end.');
      if (mismatch) throw Error('The passwords don’t match. Enter the same password in both fields.');
      const data = await captureBackup(window.localStorage,browserStorage());
      const text = await encodeBackup(data,protect ? fields.get('password') : null);
      const link = document.createElement('a');
      const url = URL.createObjectURL(new Blob([text],{type:'application/json'}));
      link.href = url;
      link.download = 'retirement-backup-'+localDate()+(protect ? '-protected' : '')+'.json';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      if (protect) {
        form.current.elements.namedItem('password').value = '';
        form.current.elements.namedItem('confirm').value = '';
      }
      setDownload({filename:link.download, time:Date.now()});
    },short || mismatch ? <button type="button" className="underline" onClick={()=>{
      const input = form.current.elements.namedItem(short ? 'password' : 'confirm');
      input.focus();
      input.select();
    }}>{short ? 'Edit new backup password' : 'Re-enter confirmation'}</button> : null);
  }
  return <>
    <p>Take a copy of every saved plan, including archived plans, checklists, private notes, balances, snapshots and preferences. Save any edits first.</p>
    <form ref={form} onSubmit={start} onChange={clearError}>
      <label className="backup-check"><input type="checkbox" checked={protect} disabled={busy}
        onChange={e=>{setProtect(e.target.checked);setDownload(null);}}/>Protect this file with a password</label>
      {protect ? <>
        <p>Use at least 12 characters. Keep your password somewhere safe. The planner can’t recover it.</p>
        <label>New backup password<input type="password" name="password" minLength={12} required autoComplete="new-password"/></label>
        <label>Type it again<input type="password" name="confirm" minLength={12} required autoComplete="new-password"/></label>
      </> : <p className="backup-warning">Anyone who opens this file can read your financial details and notes. Keep it somewhere private.</p>}
      <button className="primary-action" disabled={busy}>Download complete backup</button>
    </form>
    {download && <div className="backup-confirm" role="status">
      <p>Check your downloads for <strong>{download.filename}</strong>. Once you have it, confirm below to update your reminder.</p>
      <button onClick={()=>{remember({...reminder,confirmedAt:download.time});setDownload(null);}}>I have my backup</button>
    </div>}
    <div className="backup-preference">
      <label className="backup-check"><input type="checkbox" checked={reminder.enabled} disabled={busy}
        onChange={e=>remember({...reminder,enabled:e.target.checked})}/>Remind me in the planner every 30 days</label>
      <p role="status">{reminder.confirmedAt ? 'You last confirmed a backup on '+new Date(reminder.confirmedAt).toLocaleDateString()+'.' :
        'You haven’t confirmed a backup yet.'} {reminder.enabled && 'The reminder appears when you use the planner.'}</p>
      {warning && <p role="alert">{warning}</p>}
    </div>
  </>;
}

function RestoreBackup({busy,run,dirty,clearError,onImport}) {
  const [locked,setLocked] = useState(null);
  const [preview,setPreview] = useState(null);
  const [prefs,setPrefs] = useState(true);
  const [confirmed,setConfirmed] = useState(false);
  const fileField = useRef(null);
  const passwordField = useRef(null);
  const chooseFile = <button type="button" className="underline" onClick={()=>fileField.current.click()}>Choose another backup</button>;
  const counts = preview && backupCounts(preview);
  function choose(event) {
    const file = event.target.files[0];
    if (!file) return;
    setPreview(null);
    setLocked(null);
    setConfirmed(false);
    run(async()=>{
      if (file.size > MAX_FILE_BYTES) throw Error('Choose a complete backup file under 32 MB.');
      const {locked,value} = readEnvelope(await file.text());
      if (locked) setLocked(value);
      else setPreview(validateBackup(value));
    },<>{chooseFile}<button type="button" className="underline" onClick={onImport}>Import a single plan →</button></>);
  }
  function unlock(event) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get('password');
    run(async()=>{
      setPreview(validateBackup(await unlockBackup(locked,password)));
      setLocked(null);
    },<><button type="button" className="underline" onClick={()=>{
      passwordField.current.focus();
      passwordField.current.select();
    }}>Re-enter backup password</button>{chooseFile}</>);
  }
  function restore() {
    run(async()=>{
      await restoreWorkspace(preview,window.localStorage,browserStorage(),prefs);
      writeDraft(null);
      window.location.reload();
    });
  }
  return <>
    <p>Choose a complete backup from your device. You can review it here before anything changes.</p>
    <label>Backup file<input ref={fileField} type="file" accept=".json,application/json" onChange={choose} disabled={busy}/></label>
    {locked && <form onSubmit={unlock} onChange={clearError}>
      <label>Backup password<input ref={passwordField} type="password" name="password" required autoComplete="off"/></label>
      <button className="primary-action" disabled={busy}>Open backup</button>
    </form>}
    {preview && <section className="backup-review">
      <h3>Backup from {new Date(preview.createdAt).toLocaleString()}</h3>
      <p role="status">{counts.plans} saved {counts.plans===1?'plan':'plans'} ({counts.archived} archived) · {counts.balances} balance {counts.balances===1?'entry':'entries'} · {counts.snapshots} {counts.snapshots===1?'snapshot':'snapshots'} · {counts.years} annual {counts.years===1?'checklist':'checklists'}</p>
      <ul>{preview.library.scenarios.map(plan=><li key={plan.id}>{plan.name}{plan.archived?' (archived)':''}</li>)}</ul>
      <p>Your current plans stay here. You’ll find the new copies in Manage plans. We’ll label duplicate names “restored” and keep your current base plan if you have one.</p>
      <label className="backup-check"><input type="checkbox" checked={prefs} disabled={busy} onChange={e=>setPrefs(e.target.checked)}/>
        Use the display, report and reminder preferences from the backup</label>
      <p className="backup-warning">Restoring will reload the planner. {dirty?'You have changes or a preview open. Save anything you want to keep before continuing.':'Any unsaved work will be lost.'} Close other planner tabs first.</p>
      <label className="backup-check"><input type="checkbox" checked={confirmed} disabled={busy}
        onChange={e=>setConfirmed(e.target.checked)}/>I’m ready to add these plans and reload</label>
      <button className="primary-action" onClick={restore} disabled={!confirmed || busy}>Restore and reload</button>
    </section>}
  </>;
}

export function BackupCenter({onClose,dirty,saving,initialRestore=false,onImport}) {
  const dialog = useRef(null);
  const [restore,setRestore] = useState(initialRestore);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const disabled = busy || saving;
  useEffect(()=>{
    const el = dialog.current;
    el.showModal();
    return ()=>el.close();
  },[]);
  function close() {
    if (busy) return;
    dialog.current.close();
    onClose();
  }
  const clearError = ()=>setError('');
  async function run(action,fix) {
    setError('');
    setBusy(true);
    try { await action(); }
    catch (err) {
      const message = err instanceof DOMException ? 'The planner couldn’t access this file or browser storage. Check permissions and try again.' : err.message;
      setError(<>{message} {fix}</>);
    } finally { setBusy(false); }
  }
  return createPortal(<dialog ref={dialog} className="backup-center print:hidden" aria-labelledby="backup-heading"
    onCancel={event=>{event.preventDefault();close();}}>
    <div className="backup-heading">
      <h2 id="backup-heading">Back up or restore everything</h2>
        <button className="inverse-action" onClick={close} disabled={busy}>Close</button>
    </div>
    <div className="backup-content">
      <div className="control-switch backup-options">
        {['Make a backup','Restore from a file'].map((label,i)=><button key={label} aria-pressed={restore===!!i}
          onClick={()=>{setRestore(!!i);setError('');}} disabled={disabled}>{label}</button>)}
      </div>
      {restore ? <RestoreBackup busy={disabled} run={run} dirty={dirty} clearError={clearError} onImport={()=>{close();onImport();}}/> : <>
        {dirty && <p className="backup-warning">This copy won’t include unsaved changes, temporary checklists or forecast previews. To include edits, save your plan first. <button type="button" className="underline" disabled={disabled} onClick={close}>Return to your plan</button></p>}
        <DownloadBackup busy={disabled} run={run} clearError={clearError}/>
      </>}
      {disabled && <p role="status">{saving ? 'Waiting for your plan to finish saving…' : 'Preparing your backup…'}</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  </dialog>,document.body);
}
