import test from 'node:test';
import assert from 'node:assert/strict';
import { changeScenario, scenarioSnapshot, visiblePlans } from '../src/ui/scenarioLibrary.js';
import { openStore, writeStore, STORE_KEY } from '../src/ui/scenarioStore.js';
import { normalizeInputs, DEFAULT_INPUTS, DEFAULT_COUPLE_INPUTS, simulatePlan } from '../src/finance/engine.js';
import { inputError } from '../src/finance/inputValidation.js';

const original = normalizeInputs(DEFAULT_INPUTS);
const a = scenarioSnapshot('First',original);
const b = scenarioSnapshot('Second',original);

test('copies never share account data with the source, even for nested spouse balances', () => {
  const copy = scenarioSnapshot('  Test  ',a.inputs);
  copy.inputs.couple.spouse.balance401k = 999;
  assert.equal(copy.name,'Test');
  assert.notEqual(copy.id,a.id);
  assert.deepEqual(a.inputs,original);
});

test('only one base, protected from archiving, comes first in comparisons', () => {
  const marked = changeScenario([a,b],b.id,'base');
  assert.equal(visiblePlans(marked)[0].id,b.id);
  assert.throws(()=>changeScenario(marked,b.id,'archive'));
  const switched = changeScenario(marked,a.id,'base');
  assert.deepEqual(switched.map(p=>p.isBase),[true,false]);
  assert.ok(!changeScenario(switched,a.id,'base').some(p=>p.isBase));
  assert.equal(a.isBase,undefined);
});

test('v1 store retains metadata through reload and restores the original numbers from archive',async()=>{
  const originalStore = {version:1,scenarios:[a,b],activeScenarioId:a.id};
  const data = new Map([[STORE_KEY,JSON.stringify(originalStore)]]);
  const storage = {getItem:k=>data.get(k)??null, setItem:(k,v)=>data.set(k,v)};
  const session = await openStore(storage);
  const edited = changeScenario(session.store.scenarios,b.id,'details',{name:'Later',notes:'Work another year'});
  const archived = changeScenario(edited,b.id,'archive');
  await writeStore(storage,session,{...originalStore,scenarios:archived});
  const {store} = await openStore(storage);
  assert.deepEqual(visiblePlans(store.scenarios),[a]);
  const restored = changeScenario(store.scenarios,b.id,'archive');
  assert.equal(restored[1].notes,'Work another year');
  assert.equal(restored[1].name,'Later');
  assert.deepEqual(restored[1].inputs,b.inputs);
  assert.throws(()=>changeScenario(restored,b.id,'details',{name:' ',notes:''}));
});

for (const mode of ['single','couple']) {
  test(mode+' Social Security follows default indexing until an override is supplied',()=>{
    const plan = normalizeInputs({...DEFAULT_INPUTS,mode,couple:DEFAULT_COUPLE_INPUTS});
    const rates = mode === 'single' ? plan : plan.couple.shared;
    const project = () => simulatePlan(plan).yearlyData.slice(-3).map(row=>row.ss);
    const indexed = project();
    assert.ok(indexed[2]>indexed[0]);
    rates.ssCola = 0;
    const fixed = project();
    assert.ok(fixed[0]>0);
    assert.equal(fixed[0],fixed[2]);
    rates.ssCola = null;
    assert.deepEqual(project(),indexed);
    rates.ssCola = -.1;
    assert.ok(inputError(plan));
    rates.ssCola = .02;
    rates.retirementShockRate = -1.01;
    assert.ok(inputError(plan));
    rates.retirementShockRate = -.4;
    assert.ok(!inputError(plan));
  });
}
