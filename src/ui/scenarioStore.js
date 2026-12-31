import { storedInputError } from '../finance/inputValidation.js';

export const STORE_KEY = 'retirement-planner-store-v1';
export const BACKUP_KEY = STORE_KEY + '-backup';
const LEGACY_KEY = 'retirement-planner-inputs';

export function makeScenarioId() {
  return `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function checkInputs(inputs) {
  if (storedInputError(inputs) || Object.keys(inputs).length===0) throw Error('This saved plan has details that can’t be read.');
}

// Pass a list to open the readable plans and collect the names of the others.
export function readStore(raw,skipped) {
  const store=JSON.parse(raw);
  if (store?.version !== 1 || !Array.isArray(store.scenarios)) throw Error('The saved plans file can’t be read.');
  const ids=new Set();
  const scenarios=store.scenarios.filter(item=>{
    try {
      if (!item || typeof item.name!=='string' || typeof item.id!=='string' || ids.has(item.id)) throw Error('A saved plan can’t be read.');
      checkInputs(item.inputs);
      ids.add(item.id);
      return true;
    } catch (error) {
      if (!skipped) throw error;
      skipped.push(typeof item?.name==='string' && item.name || 'Unnamed plan');
      return false;
    }
  });
  if (skipped?.length) {
    if (!scenarios.length) throw Error('No saved plan can be read.');
    return {...store,scenarios,activeScenarioId:ids.has(store.activeScenarioId) ? store.activeScenarioId : null};
  }
  if (store.activeScenarioId!=null && !ids.has(store.activeScenarioId)) throw Error('The plan you had open can’t be found.');
  return store;
}

export function browserStorage() {
  // Use a single backend for a session. A failed write must never fall through
  // to a different copy of the same scenario.
  if (!window.storage) return window.localStorage;
  return {
    async getItem(key) {
      try { return (await window.storage.get(key))?.value ?? null; }
      catch (error) { if (/not found|does not exist/i.test(error.message)) return null; throw error; }
    },
    setItem: (key,value) => window.storage.set(key,value),
  };
}

export async function openStore(storage) {
  const raw=await storage.getItem(STORE_KEY);
  const backup=await storage.getItem(BACKUP_KEY);
  let recoverable=false;
  if (backup!=null) {
    try { readStore(backup); recoverable=true; } catch { /* Keep the bad copy untouched. */ }
  }
  let store={version:1,scenarios:[],activeScenarioId:null};
  let damaged=false;
  const skipped=[];
  try {
    if (raw!=null) store=readStore(raw,skipped);
    else {
      const old=await storage.getItem(LEGACY_KEY);
      if (old!=null) {
        const inputs=JSON.parse(old);
        checkInputs(inputs);
        const id=makeScenarioId();
        store={version:1,scenarios:[{id,name:'My saved values',inputs,savedAt:Date.now()}],activeScenarioId:null};
      }
    }
  } catch { damaged=true; }
  return {raw,store,backup,recoverable,damaged,skipped};
}

export async function writeStore(storage, session, next, restore=false) {
  if (!session || (session.damaged && !restore)) throw Error('Saved data needs recovery. Existing data was left untouched.');
  const write=async()=>{
    const raw=await storage.getItem(STORE_KEY);
    if (raw!==session.raw || (restore && await storage.getItem(BACKUP_KEY)!==session.backup)) {
      throw Error('Saved plans changed in another tab. Export your edits before reloading.');
    }
    const target=restore ? session.backup : JSON.stringify(next);
    readStore(target);
    // Keep the original file whenever part of it couldn't be read.
    const unread=session.damaged || session.skipped?.length>0;
    if (raw!=null) {
      if (unread) await storage.setItem(STORE_KEY+'-damaged-'+Date.now(),raw);
      if (!session.damaged) await storage.setItem(BACKUP_KEY,unread ? JSON.stringify(session.store) : raw);
    } else if (!session.recoverable) {
      await storage.setItem(BACKUP_KEY,target);
    }
    await storage.setItem(STORE_KEY,target);
    return {raw:target,store:readStore(target),damaged:false,
      backup:session.damaged ? session.backup : (unread ? JSON.stringify(session.store) : raw) ?? session.backup ?? target,
      recoverable:true};
  };
  return globalThis.navigator?.locks?.request ? navigator.locks.request(STORE_KEY,write) : write();
}
