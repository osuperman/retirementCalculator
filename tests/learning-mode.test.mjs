import test from 'node:test';
import assert from 'node:assert/strict';
import { coreMenu, extraMenu, focusTopic, isExtra, readView, rememberView } from '../src/ui/learningMode.js';
import { PAGE_TITLES, spendingSections } from '../src/ui/navigation.js';
import { withHelp } from '../src/ui/helpSearch.js';
import { searchCatalog } from '../src/ui/searchCatalog.js';
import { indexDestinations, searchDestinations } from '../src/ui/plannerSearch.js';
import { topics } from '../src/ui/explainNumbers.js';

test('Beginner includes every page exactly once and keeps setup and the annual checklist visible',()=>{
  const ids=menu=>menu.flatMap(([,entries])=>entries.map(([tab])=>tab));
  const core=ids(coreMenu);
  const extras=ids(extraMenu);
  assert.deepEqual([...core,...extras].sort(),Object.keys(PAGE_TITLES).filter(tab=>!spendingSections[tab]).sort());
  assert.ok(core.every(tab=>!isExtra(tab)));
  assert.ok(extras.every(isExtra));
  for(const tab of ['settings','accounts','plan','annual']) assert.ok(core.includes(tab));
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
  assert.equal(withHelp([],'beginner view')[0].tool,'guide');
  assert.deepEqual(withHelp([],''),[]);
});
