import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeInputs, DEFAULT_INPUTS, simulatePlan } from '../src/finance/engine.js';
import { STORE_KEY, BACKUP_KEY, openStore } from '../src/ui/scenarioStore.js';
import { scenarioSnapshot } from '../src/ui/scenarioLibrary.js';
import { readTracking, writeTracking, trackingKey, removePlanTracking } from '../src/ui/trackingStore.js';
import { captureSnapshot } from '../src/ui/trackingModel.js';
import { setupKey } from '../src/ui/planSetup.js';
import { captureBackup, validateBackup, backupCounts, restoreWorkspace, reminderDue, REMINDER_KEY } from '../src/ui/workspaceBackup.js';
import { encodeBackup, readEnvelope, unlockBackup } from '../src/ui/backupFile.js';

function memory() {
  const map = new Map();
  return {
    map, getItem:key=>map.get(key)??null, setItem:(key,value)=>map.set(key,value), removeItem:key=>map.delete(key),
  };
}

const inputs = normalizeInputs(DEFAULT_INPUTS);
const results = simulatePlan(inputs);
const scenario = {...scenarioSnapshot('Annual plan',inputs),isBase:true,notes:'A private note'};
const archived = {...scenarioSnapshot('Older plan',inputs),archived:true};
const coverage = (id,mode) => 'retirement-coverage-v1:'+JSON.stringify([id,mode]);
const current = {version:1,scenarios:[scenario,archived],activeScenarioId:scenario.id};
function example() {
  const local = memory();
  local.setItem(STORE_KEY,JSON.stringify(current));
  local.setItem('unrelated-data','do not include this');
  local.setItem('retirement-planner-view-v1','advanced');
  local.setItem('retirement-reading-v1',JSON.stringify({size:'large',space:true,contrast:true,simple:false}));
  local.setItem('retirement-report-sections-v1',JSON.stringify(['taxes','assets']));
  local.setItem(REMINDER_KEY,JSON.stringify({enabled:true,confirmedAt:Date.now()}));
  for (const mode of ['single','couple']) {
    const scope = {scenarioId:scenario.id,mode};
    local.setItem(setupKey(scope.scenarioId,mode),JSON.stringify(['basics','budget']));
    local.setItem(coverage(scope.scenarioId,mode),JSON.stringify({income:'confirmed',healthcare:'estimate',budget:'na'}));
    const data = readTracking(scope,local);
    const group = {
      balances:[{amount:12300,date:'2026-01-25',note:mode+' private balance note'}],
      actions:{2026:{done:['custom-first'],custom:[{id:'custom-first',title:'Check premiums',month:7}],note:'Expense review'}},
      snapshots:mode==='single'?[captureSnapshot(inputs,results,'Annual review','First year')]:[],
    };
    writeTracking(scope,data,group,local);
  }
  return local;
}

test('complete backup preserves saved inputs, metadata, journals, report choices, accessibility and review progress',async()=>{
  const source = example();
  const text = await encodeBackup(await captureBackup(source));
  assert(!text.includes('do not include this'));
  const {value,locked} = readEnvelope(text);
  assert.equal(locked,false);
  assert.deepEqual(backupCounts(value),{plans:2,archived:1,years:2,balances:2,snapshots:1});
  const target = memory();
  const restored = await restoreWorkspace(value,target);
  const {store} = await openStore(target);
  assert.notEqual(store.activeScenarioId,scenario.id);
  assert.equal(store.activeScenarioId,restored[0].id);
  assert.deepEqual(store.scenarios,current.scenarios.map((p,i)=>({...p,id:restored[i].id})));
  assert.equal(target.getItem(trackingKey(store.activeScenarioId)),source.getItem(trackingKey(scenario.id)));
  for (const mode of ['single','couple']) {
    assert.equal(target.getItem(setupKey(store.activeScenarioId,mode)),source.getItem(setupKey(scenario.id,mode)));
    assert.equal(target.getItem(coverage(store.activeScenarioId,mode)),source.getItem(coverage(scenario.id,mode)));
  }
  assert.deepEqual((await captureBackup(target)).preferences,value.preferences);
  assert.deepEqual(simulatePlan(store.scenarios[0].inputs).yearlyData,results.yearlyData);
});

test('restoring into an existing library keeps local history, resolves name and base conflicts, and can skip preferences',async()=>{
  const target = example();
  const original = target.getItem(trackingKey(scenario.id));
  const data = await captureBackup(target);
  data.preferences.view = 'beginner';
  const added = await restoreWorkspace(data,target,target,false);
  assert.equal(target.getItem('retirement-planner-view-v1'),'advanced');
  assert.equal(target.getItem(trackingKey(scenario.id)),original);
  assert.equal(target.getItem(trackingKey(added[0].id)),original);
  assert.equal(added[0].name,'Annual plan (restored)');
  assert(!added[0].isBase);
  const session = await openStore(target);
  assert.equal(session.store.scenarios.length,4);
  assert.equal(session.store.scenarios.filter(p=>p.isBase).length,1);
  assert.deepEqual(JSON.parse(session.backup),current);
});

test('protected files hide private data and require a matching password and intact encrypted contents',async()=>{
  const data = await captureBackup(example());
  const password = 'a long test passphrase';
  await assert.rejects(encodeBackup(data,'short'),/12 characters/);
  const text = await encodeBackup(data,password);
  assert(!text.includes('private note'));
  assert(!text.includes('Annual plan'));
  assert(!text.includes(password));
  const {value,locked} = readEnvelope(text);
  assert(locked);
  const second = readEnvelope(await encodeBackup(data,password)).value;
  assert.notEqual(value.salt,second.salt);
  assert.notEqual(value.iv,second.iv);
  assert.deepEqual(await unlockBackup(value,password),data);
  await assert.rejects(unlockBackup(value,'different password'),/password/);
  await assert.rejects(unlockBackup({...value,encrypted:value.encrypted.slice(4)},password),/another copy/);
});

test('a bad file or journal never causes a partial restore',async()=>{
  assert.throws(()=>readEnvelope('not a json file'),/couldn’t be read/);
  assert.throws(()=>readEnvelope(JSON.stringify(current)),/individual plan/);
  const local = example();
  const before = new Map(local.map);
  for (const change of [
    b=>b.library.scenarios[0].inputs.currentAge=-5,
    b=>b.library.scenarios[0].id=b.library.scenarios[1].id,
    b=>b.library.activeScenarioId='missing',
    b=>b.history[0].id='other',
    b=>b.history.pop(),
    b=>b.history[0].journal.single.actions[2026].custom[0].month=20,
    b=>b.history[0].journal.couple.balances[0].amount='abc',
    b=>b.history[0].journal.single.snapshots[0].inputs.currentAge=300,
    b=>b.history[0].single.checks.push('unknown'),
    b=>b.history[0].single.coverage.other='na',
    b=>b.preferences.reading.size='huge',
    b=>b.preferences.view='other',
    b=>b.preferences.report=['unknown'],
    b=>b.preferences.extra=true,
    b=>b.library.scenarios[0].inputs.extra=JSON.parse('{"__proto__":{}}'),
    b=>b.createdAt=1e24,
    b=>b.version=100,
  ]) {
    const invalid = await captureBackup(local);
    change(invalid);
    assert.throws(()=>validateBackup(invalid));
    await assert.rejects(restoreWorkspace(invalid,local));
    assert.deepEqual(local.map,before);
  }
});

test('storage failures roll back journals, preferences and the previous one-save recovery copy',async()=>{
  const data = await captureBackup(example());
  for (const key of ['retirement-reading-v1',BACKUP_KEY,STORE_KEY]) {
    const target = example();
    target.setItem('retirement-planner-view-v1','beginner');
    target.removeItem('retirement-reading-v1');
    target.setItem(BACKUP_KEY,JSON.stringify({...current,activeScenarioId:null}));
    const before = new Map(target.map);
    const write = target.setItem;
    target.setItem = (name,value)=>{
      if (name===key) throw new DOMException('Storage full','QuotaExceededError');
      write(name,value);
    };
    await assert.rejects(restoreWorkspace(data,target),/enough room/);
    assert.deepEqual(target.map,before);
  }
});

test('if another tab changes the library during restore, its save survives and new journals are rolled back',async()=>{
  const local = example();
  const data = await captureBackup(local);
  data.preferences.view = 'beginner';
  const concurrent = JSON.stringify({...current,activeScenarioId:null});
  const expected = new Map(local.map).set(STORE_KEY,concurrent);
  const write = local.setItem;
  local.setItem = (key,value)=>{
    write(key,value);
    if (key.startsWith('retirement-planner-tracking-v1:')) write(STORE_KEY,concurrent);
  };
  await assert.rejects(restoreWorkspace(data,local),/another tab/);
  assert.deepEqual(local.map,expected);
});

test('unreadable local history and partial or empty saves are never exported as complete', async()=>{
  await assert.rejects(captureBackup(memory()),/Save your first plan/);
  const local = example();
  local.setItem(trackingKey(scenario.id),'{}');
  await assert.rejects(captureBackup(local),/history/);
  local.setItem(STORE_KEY,'invalid');
  await assert.rejects(captureBackup(local),/attention/);
  await assert.rejects(restoreWorkspace(await captureBackup(example()),local),/damaged/);
  assert.equal(local.getItem(STORE_KEY),'invalid');
});

test('the optional backup reminder uses the last confirmed copy, not the download request',()=>{
  const now = Date.now();
  const day = 86400000;
  assert(!reminderDue(null));
  assert(!reminderDue({enabled:false}));
  assert(reminderDue({enabled:true,confirmedAt:null},now));
  assert(!reminderDue({enabled:true,confirmedAt:now-29*day},now));
  assert(reminderDue({enabled:true,confirmedAt:now-30*day},now));
});

test('deleting a plan removes both households’ checklists, coverage choices and journals only for that plan',()=>{
  const local = example();
  const other = archived.id;
  local.setItem(setupKey(other,'single'),'["basics"]');
  local.setItem(coverage(other,'couple'),'{"taxes":"estimate"}');
  assert.equal(removePlanTracking(scenario.id,local),null);
  assert.equal(local.getItem(trackingKey(scenario.id)),null);
  for (const mode of ['single','couple']) {
    assert.equal(local.getItem(setupKey(scenario.id,mode)),null);
    assert.equal(local.getItem(coverage(scenario.id,mode)),null);
  }
  assert.equal(local.getItem(setupKey(other,'single')),'["basics"]');
  assert.equal(local.getItem(coverage(other,'couple')),'{"taxes":"estimate"}');
  assert.equal(local.getItem('retirement-planner-view-v1'),'advanced');
});

test('a failed cleanup reports the problem and still tries to remove other plan records',()=>{
  const local = example();
  const remove = local.removeItem;
  local.removeItem = key => {
    if (key===setupKey(scenario.id,'single')) throw Error('No access');
    remove(key);
  };
  assert.match(removePlanTracking(scenario.id,local),/still be in this browser/);
  assert.equal(local.getItem(coverage(scenario.id,'single')),null);
  assert.equal(local.getItem(setupKey(scenario.id,'couple')),null);
  assert.equal(local.getItem(coverage(scenario.id,'couple')),null);
});
