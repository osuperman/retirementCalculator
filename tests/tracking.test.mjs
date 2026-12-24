import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_INPUTS, normalizeInputs, simulatePlan } from '../src/finance/engine.js';
import { zero, couple } from './fixtures.mjs';
import {
  annualTasks, newCustomTask, taskList, newYear, saveBalance, projectionFigures,
  captureSnapshot, comparisonRows, reportTasks,
} from '../src/ui/trackingModel.js';
import { localDate, readTracking, writeTracking, saveDraftTracking, removePlanTracking } from '../src/ui/trackingStore.js';

function memory() {
  const store=new Map();
  return {
    getItem:key=>store.get(key) ?? null,
    setItem:(key,value)=>store.set(key,value),
    removeItem:key=>store.delete(key),
    store,
  };
}

const scope={mode:'single',scenarioId:'example'};
const inputs=normalizeInputs(DEFAULT_INPUTS);
const results=simulatePlan(inputs);
const year=results.yearlyData[0].year;

test('Checklist follows the projection year and does not double count Roth workplace contributions',()=>{
  const row={year,phase:'accumulation',contribution401kApplied:6000,contributionRoth401kApplied:1000,contributionMatchApplied:2000};
  const projection={...results,yearlyData:[row]};
  const tasks=annualTasks(inputs,projection,year);
  assert.match(tasks.find(t=>t.id==='saving').detail,/8,000/);
  assert.equal(tasks.some(t=>t.id==='conversion'),false);
  assert.deepEqual(annualTasks(inputs,projection,year+1),[]);
  const joint=normalizeInputs({mode:'couple',couple:couple()});
  row.ownerDetails={primary:{...row},spouse:{contribution401kApplied:9000}};
  assert.match(annualTasks(joint,projection,year).find(t=>t.id==='saving').detail,/17,000/);
});

test('A funding gap and a projected conversion produce distinct, actionable reminders in opening prices',()=>{
  const plan=normalizeInputs({...zero,planThroughAge:61,inflation:.1,baseExpenses:10000});
  const projection=simulatePlan(plan);
  projection.yearlyData[1].conversion=1100;
  const tasks=annualTasks(plan,projection,2027,true);
  assert.equal(tasks[0].id,'shortfall');
  assert.match(tasks[0].detail,/10,000/);
  assert.equal(tasks[0].target.tab,'decisions');
  assert.match(tasks.find(t=>t.id==='conversion').detail,/1,000/);
  projection.summary.calculationValid=false;
  assert.deepEqual(annualTasks(plan,projection,2027).map(t=>t.id),['review']);
});

test('Personal actions retain their month and completion without exposing the private year note in reports',()=>{
  const storage=memory();
  const task=newCustomTask('Check insurance',3);
  const record={...newYear(),done:[task.id],custom:[task],note:'Do not print this'};
  const starting=readTracking(scope,storage);
  writeTracking(scope,starting,{...starting.group,actions:{[year]:record}},storage);
  const report=reportTasks({inputs,results,scenarioId:scope.scenarioId,year},storage);
  assert.equal(report.find(t=>t.id===task.id).done,true);
  assert.equal(report.at(-1).detail,'Planned for March');
  assert.doesNotMatch(JSON.stringify(report),/Do not print/);
  assert.equal(reportTasks({inputs,results,scenarioId:scope.scenarioId,year:year+1},storage).some(t=>t.id===task.id),false);
  assert.equal(taskList([],record)[0].title,task.title);
  assert.throws(()=>newCustomTask('  '));
  assert.throws(()=>newCustomTask('Review',13));
});

test('Snapshot freezes inputs and annual values, survives serialization, and can reproduce its original cash flows',()=>{
  const plan=normalizeInputs({...DEFAULT_INPUTS,baseExpenses:72000});
  const projection=simulatePlan(plan);
  const snap=captureSnapshot(plan,projection,'First version','Retirement review');
  const final=projection.yearlyData.at(-1).total;
  plan.baseExpenses=1;
  projection.yearlyData.at(-1).total=45;
  assert.equal(snap.inputs.baseExpenses,72000);
  assert.equal(snap.years.at(-1).total,final);
  const copy=JSON.parse(JSON.stringify(snap));
  assert.deepEqual(projectionFigures(simulatePlan(copy.inputs)).years,snap.years);
  assert.equal(projectionFigures({summary:{calculationValid:false}}),null);
  assert.throws(()=>captureSnapshot(plan,{summary:{calculationValid:false}},'Test'));
  assert.throws(()=>captureSnapshot(plan,results,' '));
});

test('History compares only common calendar years with no hidden inflation or timeline offset',()=>{
  const first={years:[{year:2030,total:100},{year:2031,total:125}]};
  const second={years:[{year:2031,total:50},{year:2032,total:75}]};
  assert.deepEqual(comparisonRows(first,second),[{year:2031,before:125,after:50,difference:-75}]);
  assert.deepEqual(comparisonRows(first,{years:[{year:2033,total:1}]}),[]);
});

test('Actual balances allow negative values and edits but reject bad dates, duplicates and missing amounts',()=>{
  const entry={date:'2024-02-29',amount:'12345.67',note:' Prior year '};
  const rows=saveBalance([],entry);
  assert.deepEqual(rows,[{...entry,amount:12345.67,note:'Prior year'}]);
  const later=saveBalance(rows,{...entry,date:'2025-09-30',amount:-3000});
  assert.equal(later[0].amount,-3000);
  assert.equal(saveBalance(later,{...entry,amount:0},entry.date).at(-1).amount,0);
  assert.throws(()=>saveBalance(rows,entry));
  for (const patch of [{date:'2025-02-29'},{date:'2999-01-01'},{amount:''},{amount:'0.001'},{amount:'NaN'}])
    assert.throws(()=>saveBalance([],{...entry,...patch}));
  assert.equal(localDate(new Date(2026,0,3,23,59)),'2026-01-03');
});

test('Draft journal transfers exactly once on first save, isolates household modes and plans, then honors deletion',()=>{
  const storage=memory();
  const draft={draftKey:76,mode:'single',scenarioId:null};
  const current=readTracking(draft,storage);
  const snap=captureSnapshot(inputs,results,'Sample');
  writeTracking(draft,current,{...current.group,snapshots:[snap]},storage);
  assert.equal(storage.store.size,0);
  assert.equal(readTracking({...draft,draftKey:77},storage).group.snapshots.length,0);
  assert.equal(saveDraftTracking(76,scope.scenarioId,storage),null);
  assert.equal(readTracking(draft,storage).group.snapshots.length,0);
  assert.equal(readTracking(scope,storage).group.snapshots[0].title,'Sample');
  assert.equal(readTracking({...scope,scenarioId:'copy'},storage).group.snapshots.length,0);
  const married={...scope,mode:'couple'};
  const other=readTracking(married,storage);
  assert.equal(other.group.snapshots.length,0);
  const joint=normalizeInputs({mode:'couple',couple:couple()});
  const jointSnap=captureSnapshot(joint,simulatePlan(joint),'Household review');
  writeTracking(married,other,{...other.group,actions:{2026:newYear()},snapshots:[jointSnap]},storage);
  assert.equal(readTracking(married,storage).group.snapshots[0].title,'Household review');
  assert.equal(readTracking(scope,storage).group.snapshots[0].title,'Sample');
  assert.equal(removePlanTracking(scope.scenarioId,storage),null);
  assert.equal(storage.store.size,0);
});

test('Malformed data, competing writes, and quota errors leave stored history intact',()=>{
  const storage=memory();
  const start=readTracking(scope,storage);
  const written=writeTracking(scope,start,{...start.group,actions:{2026:newYear()}},storage);
  assert.throws(()=>writeTracking(scope,start,start.group,storage),/another view/);
  assert.throws(()=>writeTracking(scope,written,written.group,{...storage,setItem(){throw Error('No space');}}),/No space/);
  assert.equal(readTracking(scope,storage).raw,written.raw);
  assert.throws(()=>writeTracking(scope,written,{...written.group,snapshots:[{}]},storage));
  const key=[...storage.store.keys()][0];
  storage.setItem(key,'{"bad"');
  const bad=readTracking(scope,storage);
  assert.ok(bad.error);
  assert.throws(()=>writeTracking(scope,bad,bad.group,storage));
  assert.equal(storage.getItem(key),'{"bad"');
});
