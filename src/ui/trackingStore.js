import { storedInputError } from '../finance/inputValidation.js';
import { coverageKey } from './planCoverage.js';
import { setupKey } from './planSetup.js';

// One independent journal per saved scenario, with distinct single/couple
// histories. Drafts live only in this tab and transfer on first save.
const drafts = new Map();
const key = id => 'retirement-planner-tracking-v1:' + id;
export { key as trackingKey };
const empty = () => ({actions:{}, balances:[], snapshots:[]});
const fresh = () => ({version:1, single:empty(), couple:empty()});
const modes = ['single','couple'];
const record = x => x && typeof x==='object' && !Array.isArray(x);
const text = (x,n) => typeof x==='string' && x.length<=n;
const unique = (rows,field) => new Set(rows.map(r=>r[field])).size===rows.length;

export function localDate(date=new Date()) {
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
}

// A statement uses cents throughout. A positive debt balance reduces the
// portfolio, even when the statement's net amount is negative.
export function statementTotal(accounts) {
  let total=0;
  for (const {amount,debt} of accounts) {
    total+=(debt?-1:1)*Math.round(amount*100);
    if (!Number.isSafeInteger(total)) return null;
  }
  return total/100;
}

export function validBalance(row) {
  return record(row) && /^\d{4}-\d\d-\d\d$/.test(row.date) &&
    localDate(new Date(row.date+'T12:00:00'))===row.date &&
    Number.isFinite(row.amount) && Number.isSafeInteger(Math.round(row.amount*100)) &&
    Math.round(row.amount*100)/100===row.amount && text(row.note,400) &&
    (row.separateCards===undefined || typeof row.separateCards==='boolean') &&
    (row.accounts===undefined || (Array.isArray(row.accounts) && row.accounts.length>0 &&
      row.accounts.every(a=>record(a) && typeof a.id==='string' && a.id && typeof a.label==='string' &&
        a.label && typeof a.debt==='boolean' && Number.isFinite(a.amount) && a.amount>=0 &&
        Math.round(a.amount*100)/100===a.amount) && unique(row.accounts,'id') &&
      statementTotal(row.accounts)===row.amount));
}

function validActions(row) {
  return record(row) && text(row.note,2000) && Array.isArray(row.done) &&
    row.done.every(id=>text(id,150)) && Array.isArray(row.custom) &&
    row.custom.every(task=>record(task) && text(task.id,100) && task.id.startsWith('custom-') &&
      text(task.title,160) && task.title.trim() && (task.month==null ||
        (Number.isInteger(task.month) && task.month>=1 && task.month<=12))) && unique(row.custom,'id');
}

function validSnapshot(row,mode) {
  return record(row) && text(row.id,100) && row.id && text(row.title,80) && row.title.trim() &&
    text(row.note,400) && Number.isSafeInteger(row.time) && Number.isFinite(new Date(row.time).getTime()) &&
    Number.isFinite(row.opening) && (row.gap===null || Number.isInteger(row.gap)) &&
    Array.isArray(row.years) && row.years.length>0 &&
    (row.deposits===undefined || (Array.isArray(row.deposits) && row.deposits.every(d=>
      record(d) && Number.isInteger(d.year) && typeof d.date==='string' && typeof d.detail==='string' && Number.isFinite(d.amount)))) &&
    row.years.every((entry,i)=>record(entry) && Number.isInteger(entry.year) &&
      entry.year===row.years[0].year+i && Number.isFinite(entry.total)) &&
    record(row.inputs) && row.inputs.mode===mode && Number.isInteger(row.inputs.currentAge) &&
    (mode!=='couple' || ['primary','spouse','shared'].every(part=>record(row.inputs.couple?.[part]))) &&
    !storedInputError(row.inputs);
}

function parse(raw) {
  if (raw==null) return fresh();
  const data=JSON.parse(raw);
  for (const mode of modes) {
    const group=data?.[mode];
    if (data?.version!==1 || !record(group) || !record(group.actions) ||
      !Object.entries(group.actions).every(([year,row])=>/^\d{4}$/.test(year) && validActions(row)) ||
      !Array.isArray(group.balances) || !group.balances.every(validBalance) || !unique(group.balances,'date') ||
      !Array.isArray(group.snapshots) || !group.snapshots.every(row=>validSnapshot(row,mode)) || !unique(group.snapshots,'id'))
      throw Error('Invalid tracking record.');
  }
  return data;
}

function getRaw({scenarioId,draftKey},storage) {
  return scenarioId==null ? drafts.get(draftKey) ?? null : (storage ?? window.localStorage).getItem(key(scenarioId));
}

export function readTracking(scope,storage) {
  try {
    const raw=getRaw(scope,storage);
    return {raw,group:parse(raw)[scope.mode]};
  } catch {
    return {error:'The history and checklist for this plan could not be read. Existing records were left untouched.',group:empty()};
  }
}

// Write only if this is still the record that was shown when the edit began.
// Any error leaves the old entry intact. Never fall back to another plan.
export function writeTracking(scope,current,group,storage) {
  if (current.error) throw Error(current.error);
  const data=parse(current.raw);
  data[scope.mode]=group;
  const raw=JSON.stringify(data);
  const saved=parse(raw)[scope.mode];
  if (getRaw(scope,storage)!==current.raw) throw Error('Tracking data changed in another view. Reopen this page before saving.');
  if (scope.scenarioId==null) drafts.set(scope.draftKey,raw);
  else (storage ?? window.localStorage).setItem(key(scope.scenarioId),raw);
  return {raw,group:saved};
}

export function saveDraftTracking(draftKey,scenarioId,storage) {
  const raw=drafts.get(draftKey);
  if (raw==null) return null;
  try {
    const target=storage ?? window.localStorage;
    if (target.getItem(key(scenarioId))!=null) throw Error('Existing tracking data.');
    target.setItem(key(scenarioId),raw);
    drafts.delete(draftKey);
    return null;
  } catch {
    return 'Plan saved. The checklist and history could not be transferred to the saved plan. Check browser storage.';
  }
}

export function removePlanTracking(scenarioId,storage) {
  if (scenarioId == null) return null;
  const keys = [key(scenarioId), ...modes.flatMap(mode => [setupKey(scenarioId,mode),coverageKey(scenarioId,mode)])];
  let failed = false;
  for (const entry of keys) {
    try { (storage ?? window.localStorage).removeItem(entry); }
    catch { failed = true; }
  }
  return failed ? 'The plan was deleted, but some setup choices or history could still be in this browser.' : null;
}
