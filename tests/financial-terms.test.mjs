import assert from 'node:assert/strict';
import test from 'node:test';
import { financialTerms, financialCategories, searchFinancialTerms } from '../src/ui/financialTerms.js';
import { PAGE_TITLES, SETTINGS_PAGES, COST_SECTIONS } from '../src/ui/navigation.js';
import { searchCatalog } from '../src/ui/searchCatalog.js';

test('Glossary definitions, examples and related terms form a closed set',()=>{
  const labels=new Set(financialTerms.map(item=>item.term));
  assert.equal(labels.size,financialTerms.length);
  for(const entry of financialTerms) {
    assert.ok(entry.definition && entry.example && entry.aliases.length && entry.related.length,entry.term);
    assert.ok(financialCategories.includes(entry.category));
    assert.equal(searchFinancialTerms(entry.term)[0],entry,entry.term);
    for(const term of entry.related) {
      assert.notEqual(term,entry.term);
      assert.ok(labels.has(term),term);
    }
  }
});

test('Glossary links point to known pages and views in both modes',()=>{
  for(const couple of [false,true]) {
    const catalog=searchCatalog({couple});
    for(const {term,route} of financialTerms) {
      assert.ok(PAGE_TITLES[route.tab],term);
      if (route.tab==='settings') assert.ok(SETTINGS_PAGES.some(([page])=>page===route.page),term);
      if (route.section) assert.ok(route.tab==='settings'
        ? catalog.some(item=>item.page===route.page && item.section===route.section)
        : COST_SECTIONS.includes(route.section),term);
      if (route.view!=null || route.kind || route.mode) {
        assert.ok(catalog.some(item=>Object.entries(route).every(([key,value])=>item[key]===value)),term);
      }
    }
  }
});

test('Glossary matches planner vocabulary, abbreviations, partial names and category filters',()=>{
  for(const [query,expected] of [
    ['RMDs','RMD'],['required minimum distributions','RMD'],['IRA','Traditional IRA'],['401k','401(k)'],
    ['health savings account','HSA'],['Magi','MAGI'],['retirement age','Full retirement age'],
    ['savings account','Cash'],['savings balance','Portfolio'],['from savings','Account withdrawals'],
    ['taxable','Brokerage account'],['taxable brokerage account','Brokerage account'],['brokerage account sales','Brokerage account'],
    ['yearly savings','Contributions'],['after-tax savings','Estimated after-tax portfolio value'],
    ['SS','Social Security'],['conversion roth','Roth conversion'],['Part D','Medicare'],
    ["today's dollars",'Today’s dollars'],['sequence of returns risk','Sequence risk'],
  ]) assert.equal(searchFinancialTerms(query)[0]?.term,expected,query);
  const filtered=searchFinancialTerms('Roth','Accounts and contributions');
  assert.ok(filtered.some(item=>item.term==='Roth IRA'));
  assert.ok(filtered.every(item=>item.category==='Accounts and contributions'));
  assert.deepEqual(searchFinancialTerms('XYZQQZ'),[]);
  assert.equal(searchFinancialTerms('').length,financialTerms.length);
  assert.ok(!searchFinancialTerms('age').some(item=>item.term==='Mortgage'));
});
