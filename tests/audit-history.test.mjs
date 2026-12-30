import test from 'node:test';
import assert from 'node:assert/strict';
import {zero,couple} from './fixtures.mjs';
import {normalizeInputs,parseSettingsText,simulatePlan} from '../src/finance/engine.js';
import {applyAccountList,typesFor} from '../src/finance/accountList.js';
import {openStore,readStore,STORE_KEY} from '../src/ui/scenarioStore.js';
import {captureBackup,restoreWorkspace,validateBackup} from '../src/ui/workspaceBackup.js';
import {encodeBackup,readEnvelope,unlockBackup} from '../src/ui/backupFile.js';
import {readTracking,writeTracking,saveDraftTracking} from '../src/ui/trackingStore.js';
import {captureSnapshot,comparisonRows} from '../src/ui/trackingModel.js';
import {baselineSeries} from '../src/ui/planComparison.js';
import {retirementReport,reportCsv,layouts} from '../src/ui/retirementReport.js';

const cash={...zero,balanceCash:100000,baseExpenses:10000,inflation:.10,planThroughAge:62};
const joint=normalizeInputs({mode:'couple',couple:couple({planThroughAge:62},{planThroughAge:62},cash)});
const library={version:1,activeScenarioId:'one',scenarios:[
  {id:'other',name:'Other',inputs:{...zero,balanceCash:5555}},
  {id:'one',name:'One',inputs:cash},{id:'two',name:'Two',inputs:joint}]};
const storage=()=>{
  const map=new Map();
  return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
};
function verify(input){
  const results=simulatePlan(input);
  assert.equal(results.summary.calculationValid,true);
  assert.equal(results.summary.currentTotal,100000);
  assert.deepEqual(results.yearlyData.map(r=>[r.year,r.spending,r.total]),
    [[2026,10000,90000],[2027,11000,79000],[2028,12100,66900]]);
  return results;
}

test('H01 Legacy settings, unversioned values, v1 library, JSON and v2 scenario retain the ledger',async()=>{
  const old={...cash};
  delete old.workingBudgetVersion;
  const local=storage();
  local.setItem('retirement-planner-inputs',JSON.stringify(old));
  const opened=await openStore(local);
  const migrated=normalizeInputs(opened.store.scenarios[0].inputs);
  assert.equal(migrated.workingBudgetVersion,1);
  verify(migrated);
  const updates=parseSettingsText('Cash / HYSA: $100,000\nBase expenses: $10,000\nInflation: 10%',zero).updates;
  verify({...zero,planThroughAge:62,...updates});
  for(const input of [cash,joint]){
    for(const text of [JSON.stringify(input),'Scenario data v2: '+JSON.stringify(input),
      JSON.stringify({...library,activeScenarioId:input===cash?'one':'two'})]){
      const parsed=parseSettingsText(text);
      assert.equal(parsed.completeScenario,true);
      assert.equal(parsed.isCouple,input===joint);
      verify(parsed.updates);
    }
  }
  assert.throws(()=>readStore(JSON.stringify({...library,version:99})));
  assert.throws(()=>readStore(JSON.stringify({...library,activeScenarioId:'absent'})));
  assert.ok(!parseSettingsText('Scenario data v2: {').completeScenario);
});

test('H02 All named account combinations preserve distinct dollars and ownership on import',()=>{
  const personal=['balance401k','balanceRoth401k','balanceTradIra','balanceRoth','balanceHsa'];
  const shared=['balanceCash','balanceTaxable'];
  const columns={individual:[...shared,...personal,'balanceInherited'],primary:personal,spouse:personal,shared};
  for(const [owner,fields] of Object.entries(columns))
    assert.deepEqual(typesFor(owner).map(t=>t.field),fields,owner);
  for(const both of [false,true]){
    const owners=both?['primary','spouse','shared']:['individual'];
    const entries=owners.flatMap(owner=>columns[owner].map(field=>[owner,field]));
    // Every subset has a unique opening value. A bit corresponds to one
    // separately titled account. The legacy inherited field permits one row.
    for(let mask=0;mask<2**entries.length;mask++){
      let input=both?{mode:'couple',couple:couple()}:{...zero};
      for(const [i,[owner,field]] of entries.entries()) if(mask&(1<<i)){
        input=applyAccountList(input,owner,field,field==='balanceInherited'
          ? [{name:'Original',amount:2**i*100,institution:'Bank'}] : [
          {name:'A',amount:2**i*100-.25,institution:'Bank'},{name:'B',amount:.25,institution:'Bank'}]);
      }
      const parsed=parseSettingsText('Scenario data v2: '+JSON.stringify(input));
      assert.equal(parsed.completeScenario,true,JSON.stringify(parsed.skipped)+' mask '+mask);
      for(const [i,[owner,field]] of entries.entries()){
        const person=both?parsed.updates.couple[owner]:parsed.updates;
        const amount=(mask&(1<<i))*100;
        assert.equal(person[field]??0,amount,owner+' '+field);
        if(amount) assert.deepEqual(person.accountList[field].map(r=>r.amount),
          field==='balanceInherited'?[amount]:[amount-.25,.25]);
      }
      const result=simulatePlan(parsed.updates);
      assert.equal(result.summary.calculationValid,true,JSON.stringify(result.summary.blockers));
      assert.equal(result.summary.currentTotal,100*mask,'opening mask '+mask);
    }
  }
});

test('H03 Draft transfer, historical snapshots, stale edits and plain and protected v1 restore',async()=>{
  const local=storage();
  local.setItem(STORE_KEY,JSON.stringify(library));
  for(const [index,input] of [cash,joint].entries()){
    const draftKey='audit-'+index;
    const scope={mode:input.mode,draftKey};
    const empty=readTracking(scope,local);
    const before=structuredClone(input);
    const snap=captureSnapshot(before,verify(before),'First');
    before.balanceCash=7;
    assert.equal(snap.opening,100000);
    assert.deepEqual(snap.inputs,input);
    // v1 snapshots predating deposits must remain readable.
    delete snap.deposits;
    const saved={...empty.group,snapshots:[snap]};
    writeTracking(scope,empty,saved,local);
    assert.throws(()=>writeTracking(scope,empty,saved,local),/changed/);
    assert.equal(saveDraftTracking(draftKey,index?'two':'one',local),null);
  }
  const backup=await captureBackup(local);
  for(const password of [null,'fictional-only-355']){
    const envelope=readEnvelope(await encodeBackup(backup,password));
    const copy=envelope.locked?await unlockBackup(envelope.value,password):envelope.value;
    const added=await restoreWorkspace(validateBackup(copy),local);
    for(const item of added.slice(1)){
      verify(item.inputs);
      const {group}=readTracking({scenarioId:item.id,mode:item.inputs.mode},local);
      const next={years:[{year:2027,total:77000},{year:2028,total:70000},{year:2029,total:60000}]};
      assert.deepEqual(comparisonRows(group.snapshots[0],next),[
        {year:2027,before:79000,after:77000,difference:-2000},{year:2028,before:66900,after:70000,difference:3100}]);
      assert.deepEqual(comparisonRows(group.snapshots[0],{years:next.years.slice(-1)}),[]);
    }
  }
  const damaged=structuredClone(backup);
  damaged.history[1].journal.single.snapshots[0].years[1].year=2029;
  assert.throws(()=>validateBackup(damaged));
  assert.throws(()=>validateBackup({...backup,version:2}));
  assert.throws(()=>readEnvelope(JSON.stringify({...backup,version:2})));
  assert.equal(readStore(local.getItem(STORE_KEY)).scenarios.length,9);
});

test('H04 Every report layout and date range uses plan-start prices for flows and closing balances',()=>{
  const spending=[10000,11000,12100],balances=[90000,79000,66900];
  for(const inputs of [cash,joint]) for(const real of [true,false]){
    const results=verify(inputs);
    const flows=real?[10000,10000,10000]:spending;
    const end=real?[90000/1.1,79000/1.21,66900/1.331]:balances;
    const baseline=baselineSeries({inputs,results},[...results.yearlyData,{year:2029}],real);
    assert.deepEqual(baseline.map(x=>x==null?null:Math.round(x)),[...end.map(Math.round),null]);
    for(let i=0;i<3;i++) for(let j=i;j<3;j++) for(const sections of Object.values(layouts)){
      const report=retirementReport({inputs,results,real,scenarioId:'one'},
        {from:2026+i,to:2026+j,sections,title:'Example'},storage());
      const csv=reportCsv(report);
      const block=key=>report.blocks.find(b=>b.key===key);
      if(sections.includes('outlook')) assert.equal(block('outlook').data.at(-1)[1],Math.round(end[j]));
      for(const key of ['spending','assets']) if(sections.includes(key)){
        const rows=block(key).data;
        assert.equal(rows.length,j-i+1);
        rows.forEach((row,n)=>{
          const year=i+n;
          assert.equal(row[0],String(2026+year));
          assert.equal(row.at(-1),Math.round(end[year]));
          if(key==='spending') assert.deepEqual(row.slice(1,6),[0,flows[year],flows[year],0,0]);
          assert.ok(csv.includes(String(Math.round(end[year]))));
        });
      }
    }
  }
});
