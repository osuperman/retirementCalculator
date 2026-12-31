import test from 'node:test';
import assert from 'node:assert/strict';
import { focusTopic, readView, rememberView } from '../src/ui/learningMode.js';
import { PAGE_TITLES, PLANNER_MENU, SETTINGS_PAGES, spendingSections } from '../src/ui/navigation.js';
import { withHelp } from '../src/ui/helpSearch.js';
import { searchCatalog } from '../src/ui/searchCatalog.js';
import { indexDestinations, searchDestinations } from '../src/ui/plannerSearch.js';
import { topics } from '../src/ui/explainNumbers.js';

test('Guided and compact share one two-level menu covering all pages and setup forms',()=>{
  assert.deepEqual(PLANNER_MENU.map(([title])=>title),[
    'Summary','Quick edits','Things to check','Edit my plan','Timeline & results','Estate & beneficiaries','What if?','Tax & healthcare projections','Saved plans','Reports',
  ]);
  const items = PLANNER_MENU.flatMap(([,entries])=>entries);
  assert.equal(items.length,29);
  const edit = PLANNER_MENU.find(([title])=>title==='Edit my plan')[1];
  const healthcare = edit[edit.findIndex(item=>item.page==='spending')+1];
  assert.equal(healthcare.label,'Enter healthcare costs');
  assert.equal(healthcare.section,'Healthcare in retirement');
  assert.match(healthcare.hint,/Medicare start date/);
  const projections = PLANNER_MENU.find(([title])=>title==='Tax & healthcare projections')[1];
  assert.deepEqual(projections.map(item=>item.tab),['taxReport','healthReport','roth']);
  assert.equal(new Set(items.map(item=>item.label)).size,items.length);
  assert.deepEqual(items.filter(item=>item.page).map(item=>item.page),SETTINGS_PAGES.map(([id])=>id));
  assert.deepEqual([...new Set(items.map(item=>item.tab))].sort(),[
    ...Object.keys(PAGE_TITLES).filter(tab=>!spendingSections[tab]), 'changes', 'history',
  ].sort());
  assert.equal(items.find(item=>item.page==='savings').tab,'accounts');
  for(const item of items) assert.match(item.hint,/\?$/);
});

test('The view is stored independently from plan values and survives blocked storage',()=>{
  const entries=new Map([['retirement-planner-store-v1','untouched']]);
  const storage={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)};
  assert.equal(readView(storage),null);
  for(const mode of ['beginner','advanced']) {
    assert.equal(rememberView(mode,storage),true);
    assert.equal(readView(storage),mode);
    assert.equal(entries.size,2);
    assert.equal(entries.get('retirement-planner-store-v1'),'untouched');
  }
  assert.equal(readView({getItem:()=> 'bad value'}),null);
  assert.equal(readView({getItem:()=>{ throw Error(); }}),null);
  assert.equal(rememberView('advanced',{setItem:()=>{ throw Error(); }}),false);
});

test('Contextual explanations match the selected year tab and settings page',()=>{
  assert.equal(focusTopic('years',null,'taxes'),'tax');
  assert.equal(focusTopic('years',null,'accounts'),'savings');
  assert.equal(focusTopic('settings','income'),'social');
  assert.equal(focusTopic('settings','spending'),'cash');
  assert.ok(Object.hasOwn(topics,focusTopic('annual')));
  assert.equal(focusTopic('roth'),undefined); // The dialog chooses the page default.
});

test('Definitions and help are searchable without displacing existing planner destinations',()=>{
  const index=indexDestinations(searchCatalog());
  for (const q of ['Roth','Social Security','RMD','401(k)','IRMAA']) {
    const pages=searchDestinations(index,q).results;
    assert.ok(pages.length);
    const combined=withHelp(pages,q);
    assert.deepEqual(combined.slice(0,pages.length),pages);
    assert.ok(combined.some(hit=>hit.tool==='glossary' && hit.term),q);
  }
  for(const [q,term] of [['What is IRMAA?','IRMAA'],['define RMD','RMD'],['What does MAGI mean?','MAGI'],['What is a 401(k)?','401(k)']]){
    assert.equal(withHelp([{id:'existing'}],q)[0].term,term);
  }
  assert.equal(withHelp([],'Glossary').length,1);
  assert.equal(withHelp([],'Explain my numbers')[0].tool,'numbers');
  assert.equal(withHelp([],'beginner view')[0].tool,'help');
  assert.deepEqual(withHelp([],''),[]);
});
