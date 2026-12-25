import { BACKUP_KEY, makeScenarioId, openStore, readStore, STORE_KEY, writeStore } from './scenarioStore.js';
import { readTracking, trackingKey } from './trackingStore.js';
import { setupKey, steps } from './planSetup.js';
import { coverageKey, coverageKeys } from './planCoverage.js';
import { readingKey } from './readingPreferences.js';
import { reportSections } from './retirementReport.js';

export const REMINDER_KEY = 'retirement-backup-reminder-v1';
const preferences = {
  view:'retirement-planner-view-v1', report:'retirement-report-sections-v1',
  reading:readingKey, reminder:REMINDER_KEY,
};
const modes = ['single','couple'];
const object = x => !!x && typeof x === 'object' && !Array.isArray(x);
const text = (x,n) => typeof x === 'string' && x.length <= n;
const unique = items => new Set(items).size === items.length;

export function reminderDue(settings, now = Date.now()) {
  return settings?.enabled === true && (!settings.confirmedAt || now - settings.confirmedAt >= 30*86400000);
}

function validPreferences(p) {
  if (!object(p) || Object.keys(p).some(k => !Object.hasOwn(preferences,k))) return false;
  return (p.view === null || ['beginner','advanced'].includes(p.view)) &&
    (p.report === null || (Array.isArray(p.report) && p.report.length > 0 && unique(p.report) &&
      p.report.every(k => typeof k === 'string' && Object.hasOwn(reportSections,k)))) &&
    (p.reading === null || (object(p.reading) && ['standard','large','extra'].includes(p.reading.size) &&
      ['simple','contrast','space'].every(k => typeof p.reading[k] === 'boolean'))) &&
    (p.reminder === null || (object(p.reminder) && typeof p.reminder.enabled === 'boolean' &&
      (p.reminder.confirmedAt === null || (Number.isSafeInteger(p.reminder.confirmedAt) &&
        Number.isFinite(new Date(p.reminder.confirmedAt).getTime())))));
}

function validHistory(record, plan) {
  if (!object(record) || record.id !== plan.id) return false;
  if (record.journal !== null) {
    if (!object(record.journal)) return false;
    // The existing journal reader validates both household modes, including snapshots.
    const journal = readTracking({scenarioId:plan.id, mode:'single'}, {getItem:()=>JSON.stringify(record.journal)});
    if (journal.error) return false;
  }
  return modes.every(mode => {
    const checks = record[mode]?.checks;
    const coverage = record[mode]?.coverage;
    return (checks === null || (Array.isArray(checks) && unique(checks) && checks.every(id => id==='budget' || steps.some(s => s.id === id)))) &&
      (coverage === null || (object(coverage) && Object.entries(coverage).every(([key,value]) =>
        coverageKeys.includes(key) && ['na','confirmed','estimate'].includes(value))));
  });
}

// Only planner records are allowed. Neither device-specific keys nor unrelated
// localStorage entries, access tokens or other browser data come from the file.
function safeTree(x,depth = 0) {
  if (depth > 48) return false;
  if (typeof x === 'number') return Number.isFinite(x);
  if (x && typeof x === 'object') return Object.keys(x).every(key =>
    !['__proto__','prototype','constructor'].includes(key) && safeTree(x[key], depth+1));
  return true;
}

export function validateBackup(data) {
  if (!object(data) || data.format !== 'retirement-planner-backup' || data.version !== 1 ||
      !Number.isSafeInteger(data.createdAt) || !Number.isFinite(new Date(data.createdAt).getTime()) ||
      !safeTree(data)) throw Error('This is not a complete backup the planner can read.');
  let library;
  try { library = readStore(JSON.stringify(data.library)); }
  catch { throw Error('A plan in this backup is incomplete or has invalid entries. Try another backup.'); }
  const items = library.scenarios;
  if (!items.length || items.filter(p=>p.isBase).length > 1 ||
      !items.every(p => p.id && p.name.trim() && !(p.isBase && p.archived) &&
        (!p.archived || p.id !== library.activeScenarioId) &&
        (p.notes == null || text(p.notes,2000)) &&
        ['archived','isBase'].every(k => p[k] == null || typeof p[k] === 'boolean') &&
        (p.savedAt == null || Number.isFinite(new Date(p.savedAt).getTime()))))
    throw Error('Check the saved plan names, dates and base plan in the original planner.');
  if (!Array.isArray(data.history) || data.history.length !== items.length ||
      !items.every((p,i)=>validHistory(data.history[i],p)))
    throw Error('A plan’s checklist or history is missing or damaged. Try another backup.');
  if (!validPreferences(data.preferences))
    throw Error('The saved display or report choices couldn’t be read. Try another backup.');
  return data;
}

function readValue(local,key) {
  const raw = local.getItem(key);
  if (raw === null) return null;
  try { return JSON.parse(raw); }
  catch { throw Error('The planner couldn’t read one of your saved journals or preferences. No backup was created.'); }
}

export async function captureBackup(local, storage = local) {
  const session = await openStore(storage);
  if (session.damaged) throw Error('The saved plans need attention. Recover your previous save before making a new backup.');
  if (!session.store.scenarios.length) throw Error('Save your first plan before downloading a complete backup.');
  const history = session.store.scenarios.map(({id}) => {
    const record = {id,journal:readValue(local,trackingKey(id))};
    for (const mode of modes) record[mode] = {
      checks:readValue(local,setupKey(id,mode)), coverage:readValue(local,coverageKey(id,mode)),
    };
    return record;
  });
  const prefs = Object.fromEntries(Object.entries(preferences).map(([name,key]) =>
    [name, name === 'view' ? local.getItem(key) : readValue(local,key)]));
  const data = validateBackup({
    format:'retirement-planner-backup',version:1,createdAt:Date.now(),
    library:session.store, history, preferences:prefs,
  });
  if (session.raw !== await storage.getItem(STORE_KEY))
    throw Error('A plan changed in another tab. Try downloading again.');
  return data;
}

export function backupCounts(data) {
  const counts = {plans:data.library.scenarios.length,archived:data.library.scenarios.filter(p=>p.archived).length,
    years:0,balances:0,snapshots:0};
  for (const {journal} of data.history) if (journal) for (const mode of modes) {
    counts.years += Object.keys(journal[mode].actions).length;
    counts.balances += journal[mode].balances.length;
    counts.snapshots += journal[mode].snapshots.length;
  }
  return counts;
}

function availableName(name,used) {
  if (!used.has(name)) return name;
  for (let i=1;;i++) {
    const suffix = i===1 ? ' (restored)' : ' (restored '+i+')';
    const next = name.slice(0,100-suffix.length)+suffix;
    if (!used.has(next)) return next;
  }
}

// The library is committed last. Every plan gets a new ID, so an interrupted
// restore cannot overwrite another plan's journal, even on a repeat import.
export async function restoreWorkspace(data, local, storage = local, applyPreferences = true) {
  validateBackup(data);
  const session = await openStore(storage);
  if (session.damaged)
    throw Error('This browser has a damaged save. Recover the previous save first, or open the backup in a fresh browser profile.');
  const existing = session.store.scenarios;
  const keepBase = existing.some(p=>p.isBase);
  const names = new Set(existing.map(p=>p.name));
  const ids = new Set(existing.map(p=>p.id));
  const writes = new Map();
  const addRecord = (key,value) => {
    if (local.getItem(key) !== null) throw Error('A saved record changed. Try opening the backup again.');
    if (value !== null) writes.set(key,JSON.stringify(value));
  };
  let activeScenarioId = null;
  const added = data.library.scenarios.map((plan,i) => {
    const id = makeScenarioId();
    if (ids.has(id)) throw Error('Please try restoring again. The planner couldn’t assign a new plan ID.');
    ids.add(id);
    if (plan.id === data.library.activeScenarioId) activeScenarioId = id;
    const name = availableName(plan.name,names);
    names.add(name);
    const journal = data.history[i];
    addRecord(trackingKey(id),journal.journal);
    for (const mode of modes) {
      addRecord(setupKey(id,mode),journal[mode].checks);
      addRecord(coverageKey(id,mode),journal[mode].coverage);
    }
    return {...plan,id,name,...(keepBase && plan.isBase ? {isBase:false} : {})};
  });
  if (applyPreferences) for (const [name,key] of Object.entries(preferences)) {
    const value = data.preferences[name];
    if (value !== null) writes.set(key, name === 'view' ? value : JSON.stringify(value));
  }
  const next = {version:1,scenarios:[...existing,...added],activeScenarioId};
  const previous = new Map();
  try {
    for (const [key,value] of writes) {
      const old = local.getItem(key);
      if (old === value) continue;
      local.setItem(key,value);
      previous.set(key,old);
    }
    await writeStore(storage,session,next);
  } catch (error) {
    // Undo only writes still carrying our values. Respect concurrent edits.
    let failed = false;
    for (const [key,old] of [...previous].reverse()) {
      try {
        if (local.getItem(key) !== writes.get(key)) continue;
        if (old === null) local.removeItem(key);
        else local.setItem(key,old);
      } catch { failed = true; }
    }
    // writeStore rotates its one-save safety copy before saving the main key.
    try {
      if (storage === local && local.getItem(STORE_KEY) === session.raw &&
          local.getItem(BACKUP_KEY) === (session.raw ?? JSON.stringify(next))) {
        if (session.backup === null) local.removeItem(BACKUP_KEY);
        else local.setItem(BACKUP_KEY,session.backup);
      }
    } catch { failed = true; }
    if (failed) throw Error('Restore stopped. Some preferences or backup records may have changed. Check your saved plans before trying again.');
    if (error.name === 'QuotaExceededError')
      throw Error('There isn’t enough room in this browser to add the backup. Try a fresh browser profile.');
    throw Error('The planner couldn’t add these plans. Check for changes in another tab and make sure this browser allows local storage.');
  }
  return added;
}
