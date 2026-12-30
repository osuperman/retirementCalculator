import test from 'node:test';
import assert from 'node:assert/strict';
import { PAGE_TITLES, SETTINGS_PAGES } from '../src/ui/navigation.js';
import { pageGuide } from '../src/ui/pageGuides.js';
import { financialTerms } from '../src/ui/financialTerms.js';

const settings=SETTINGS_PAGES.map(([page])=>page);
const destinations=[
  ...Object.keys(PAGE_TITLES).filter(tab=>tab!=='settings').map(tab=>[tab]),
  ...settings.map(page=>['settings',page]),
];

test('Every planner page and information step has its own guide and three usable instructions',()=>{
  const purposes=new Set();
  for (const [tab,page] of destinations) {
    const guide=pageGuide(tab,page);
    assert.ok(guide,page || tab);
    assert.ok(guide.purpose.trim());
    purposes.add(guide.purpose);
    assert.equal(guide.steps.length,3,page || tab);
    assert.equal(new Set(guide.steps).size,3,page || tab);
    for (const step of guide.steps) assert.ok(step.trim(),page || tab);
    assert.ok(guide.terms.length>=2 && guide.terms.length<=3,page || tab);
    assert.equal(new Set(guide.terms).size,guide.terms.length);
    for (const term of guide.terms) assert.ok(term.trim());
  }
  assert.equal(purposes.size,destinations.length);
  assert.equal(pageGuide('settings'),pageGuide('settings','basics'));
  assert.equal(pageGuide('settings','unavailable'),pageGuide('settings','basics'));
  assert.equal(pageGuide('unknown'),undefined);
});

test('Every guide links to a different page or information step using a supported planner route',()=>{
  for (const [tab,page] of destinations) {
    const {label,route}=pageGuide(tab,page).next;
    assert.ok(label.trim());
    assert.ok(Object.hasOwn(PAGE_TITLES,route.tab),route.tab);
    if (route.tab==='settings') assert.ok(settings.includes(route.page),route.page);
    else assert.equal(route.page,undefined);
    assert.notEqual(pageGuide(tab,page),pageGuide(route.tab,route.page));
  }
});

test('Each guide term opens an exact glossary entry',()=>{
  const terms=new Set(financialTerms.map(item=>item.term));
  for (const [tab,page] of destinations) {
    for (const term of pageGuide(tab,page).terms) {
      assert.ok(terms.has(term),[tab,page,term].join(' '));
    }
  }
});

test('Spending guidance distinguishes editing a budget from a spending test',()=>{
  const guide=pageGuide('lifestyle').steps.join(' ');
  for (const label of ['Edit categories','Choose what to include','Change spending by age','Apply budget','Test a different budget'])
    assert.ok(guide.includes(label),label);
  assert.doesNotMatch(guide,/Monthly preview|desired budget/i);
  assert.match(pageGuide('settings','spending').steps.join(' '),/Edit categories/);
});
