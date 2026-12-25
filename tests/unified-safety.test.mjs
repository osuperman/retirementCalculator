import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_INPUTS, buildAppliedInputChanges, normalizeInputs, parseSettingsText, simulate, updatePerson } from '../src/finance/engine.js';
import { inputError } from '../src/finance/inputValidation.js';
import { chatProfile } from '../src/finance/chatFields.js';
import { previewMode } from '../src/ui/householdSetup.js';
import { BACKUP_KEY, STORE_KEY, openStore, writeStore } from '../src/ui/scenarioStore.js';
import { chatBody, readLimited, reserveChat } from '../server/chatPolicy.mjs';
import { onRequestPost } from '../functions/api/chat.js';

const example=()=>normalizeInputs(DEFAULT_INPUTS);
function localCopy() {
  const data=new Map();
  return {data,getItem:key=>data.get(key) ?? null,setItem:(key,value)=>data.set(key,value)};
}
const saved=name=>({version:1,scenarios:[{id:'a',name,inputs:example()}],activeScenarioId:'a'});

test('versioned store retains a restorable copy and rejects conflicting edits before any write',async()=>{
  const storage=localCopy(), initial=await openStore(storage);
  const first=await writeStore(storage,initial,saved('First'));
  await assert.rejects(writeStore(storage,initial,saved('Conflict')),/another tab/);
  await writeStore(storage,first,saved('Second'));
  assert.equal(JSON.parse(storage.getItem(BACKUP_KEY)).scenarios[0].name,'First');
  storage.setItem(STORE_KEY,'partial write');
  const broken=await openStore(storage);
  assert.ok(broken.damaged && broken.recoverable);
  await assert.rejects(writeStore(storage,broken,saved('Lost')),/recovery/);
  assert.equal(storage.getItem(STORE_KEY),'partial write');
  await writeStore(storage,broken,null,true);
  assert.ok([...storage.data.values()].includes('partial write'));
  assert.equal((await openStore(storage)).store.scenarios[0].name,'First');
});

test('legacy values survive migration and storage failures leave the original intact',async()=>{
  const storage=localCopy();
  const legacy=JSON.stringify({currentAge:50,baseExpenses:47000});
  storage.setItem('retirement-planner-inputs',legacy);
  const migrated=await openStore(storage);
  assert.equal(migrated.store.scenarios[0].inputs.baseExpenses,47000);
  assert.equal(migrated.store.activeScenarioId,null);
  const first=await writeStore(storage,migrated,saved('First'));
  assert.equal(storage.getItem('retirement-planner-inputs'),legacy);
  storage.setItem=()=>{throw Error('Quota exceeded');};
  await assert.rejects(writeStore(storage,first,saved('Second')),/Quota/);
  assert.equal(storage.getItem(STORE_KEY),first.raw);
});

test('invalid amounts, age ranges and dates block simulation and round trips consistently',()=>{
  for (const patch of [{rmdStartAge:71},{currentAge:0},{retirementAge:99},{baseExpenses:-1},
    {postReturn:5.5},{pensionSurvivorFraction:3},{taxableOrdinaryYield:2},{deathMonth:13},
    {ssAge:61},{retirementMonth:0},{portfolioVolatility:2},{acaCoverageMonths:15},
    {rothSchedule:{amounts:{60:-5}}}]) {
    const p={...example(),...patch};
    assert.ok(inputError(p),JSON.stringify(patch));
    assert.equal(simulate(p).yearlyData.length,0);
    assert.equal(parseSettingsText('Scenario data v2: '+JSON.stringify(p)).applied.length,0);
  }
  assert.equal(parseSettingsText('Current Age: 9999').applied.length,0);
  assert.equal(parseSettingsText('Retirement Age: 55.5').applied.length,0);
});

test('age and year changes rederive RMD ages across UI, import and chat except for manual overrides',()=>{
  const plan={...example(),projectionStartYear:2026};
  assert.equal(updatePerson(plan,{currentAge:73}).rmdStartAge,73);
  assert.equal(parseSettingsText('Current Age: 73',plan).updates.rmdStartAge,73);
  assert.equal(buildAppliedInputChanges(plan,[{field:'currentAge',value:73}]).updates.rmdStartAge,73);
  const manual=updatePerson(plan,{rmdStartAge:72});
  assert.equal(updatePerson(manual,{projectionStartYear:2028}).rmdStartAge,72);
  assert.equal(updatePerson(manual,{rmdStartAge:null}).rmdStartAge,75);
  assert.equal(updatePerson(plan,{salaryIncome:0}).salaryConfirmed,true);
  assert.equal(updatePerson(plan,{salaryIncome:null}).salaryConfirmed,false);
});

test('text, JSON and recovery-file imports use the same validation and retain complete plans',()=>{
  const store=saved('Active');
  for (const value of [store,store.scenarios[0].inputs]) {
    assert.deepEqual(parseSettingsText(JSON.stringify(value,null,2)).updates,example());
  }
  store.scenarios[0].inputs.baseExpenses=-50000;
  assert.equal(parseSettingsText(JSON.stringify(store)).applied.length,0);
  assert.equal(parseSettingsText('{}').applied.length,0);
});

test('first transfer copies shared and personal balances once and restores both plans independently',()=>{
  const input={...example(),balance401k:1234,balanceCash:456,balanceInherited:9000};
  const {next,message}=previewMode(input,'couple');
  assert.match(message,/inherited/);
  assert.equal(next.couple.primary.balance401k,1234);
  assert.equal(next.couple.shared.balanceCash,456);
  assert.equal(next.couple.shared.householdSize,2);
  next.couple.primary.balance401k=5678;
  const single=previewMode(next,'single').next;
  assert.equal(single.balance401k,1234);
  assert.equal(previewMode(single,'couple').next.couple.primary.balance401k,5678);
});

test('chat scopes couple suggestions, validates whole batches and preserves the inactive individual plan',()=>{
  const inputs=normalizeInputs({mode:'couple'});
  const proposed=buildAppliedInputChanges(inputs,[{field:'spouse.retirementAge',value:63},
    {field:'baseExpenses',value:40000},{field:'shared.inflation',value:'2.5%'}]);
  assert.equal(proposed.updates.couple.spouse.retirementAge,63);
  assert.equal(proposed.updates.couple.shared.baseExpenses,40000);
  assert.equal(proposed.updates.couple.shared.inflation,.025);
  assert.equal(proposed.updates.baseExpenses,undefined);
  for (const wrong of [{field:'retirementAge',value:67},{field:'shared.inflation',value:5.5},
    {field:'primary.currentAge',value:9999},{field:'spouse.name',value:'Change'}]) {
    assert.equal(buildAppliedInputChanges(inputs,[{field:'baseExpenses',value:100},wrong]).applied.length,0);
  }
});

test('chat profile excludes private context and rejects oversized or invalid bodies',async()=>{
  const plan=normalizeInputs({mode:'couple',inheritedContractSourceNote:'PRIVATE NOTE'});
  plan.couple.spouse.name='PRIVATE NAME';
  const profile=chatProfile(plan,{summary:{totalTaxesPaid:25,note:'PRIVATE'},yearlyData:[{name:'PRIVATE'}]});
  assert.doesNotMatch(JSON.stringify(profile),/PRIVATE/);
  const valid={question:'When can I retire?',profile};
  assert.equal(chatBody(valid).profile.summary.totalTaxesPaid,25);
  assert.equal(chatBody({...valid,question:'a'.repeat(1501)}),null);
  assert.equal(chatBody({...valid,profile:{...profile,inputs:{name:'Persona'}}}),null);
  await assert.rejects(readLimited(new Blob(['€'.repeat(12000)]).stream()),RangeError);
});

test('private endpoint requires a trusted origin, quota binding and access code before model invocation',async()=>{
  const url='https://example.test/api/chat';
  const request=(origin,code='')=>new Request(url,{method:'POST',headers:{origin,'Content-Type':'application/json',authorization:'Bearer '+code},body:'{}'});
  const env={OPENAI_API_KEY:'mock',CHAT_ACCESS_TOKEN:'test',CHAT_QUOTA:{}};
  assert.equal((await onRequestPost({request:request('https://other.test'),env})).status,403);
  assert.equal((await onRequestPost({request:request('https://example.test'),env:{}})).status,503);
  assert.equal((await onRequestPost({request:request('https://example.test'),env})).status,401);
  assert.equal((await onRequestPost({request:request('https://example.test','test'),env})).status,400);
});

test('quota checks minute and day caps and fails closed when either is spent',async()=>{
  const calls=[];
  const db={prepare:()=>({bind:(bucket,period,limit)=>({first:async()=>{
    calls.push([bucket,period,limit]);
    return bucket==='day'?null:{uses:1};
  }})})};
  assert.equal(await reserveChat(db,120000),false);
  assert.deepEqual(calls,[['minute',2,6],['day',0,100]]);
});
