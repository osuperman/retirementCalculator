import test from 'node:test';
import assert from 'node:assert/strict';
import {simulatePlan,fmtMoneyFull} from '../src/finance/engine.js';
import {zero,couple} from './fixtures.mjs';
import {COST_SECTIONS,PLANNER_MENU,PAGE_TITLES,PAGE_HINTS,SETTING_HINTS,SETTINGS_PAGES,TIMELINE_SECTIONS,YEAR_TABS} from '../src/ui/navigation.js';
import {pageLinks} from '../src/ui/pageLinks.js';
import {sectionHint} from '../src/ui/sectionHints.js';
import {searchCatalog} from '../src/ui/searchCatalog.js';
import {yearAnswer} from '../src/ui/yearAnswer.js';
import {yearGroups} from '../src/ui/yearNavigation.js';
import {timelineEvents} from '../src/ui/timelineModel.js';
import {retirementReport,reportCsv} from '../src/ui/retirementReport.js';
import {inheritanceFor} from '../src/ui/inheritance.js';

test('Every page has a purpose and Estate & beneficiaries opens directly alongside Summary and Reports',()=>{
  assert.deepEqual(Object.keys(PAGE_HINTS).sort(),Object.keys(PAGE_TITLES).sort());
  assert.deepEqual(Object.keys(SETTING_HINTS),SETTINGS_PAGES.map(([id])=>id));
  for (const hint of [...Object.values(PAGE_HINTS),...Object.values(SETTING_HINTS)]) assert.match(hint,/\?$/);
  assert.deepEqual(PLANNER_MENU.filter(([,pages])=>pages.length===1).map(([,pages])=>pages[0].tab),['plan','changes','history','estate','reports']);
  assert.deepEqual(PLANNER_MENU.find(([title])=>title==='Timeline & results')[1].map(item=>item.tab),['timeline','portfolio','years','annual']);
  assert.deepEqual(pageLinks.timeline.map(link=>link.label),Object.values(TIMELINE_SECTIONS));
  for(const link of pageLinks.timeline) {
    const result=searchCatalog().find(r=>r.tab==='timeline' && r.anchor===link.anchor);
    assert.equal(result.title,link.label);
    assert.ok(result.description);
  }
  assert.deepEqual(pageLinks.years.filter(link=>link.yearTab).map(link=>link.label),Object.values(YEAR_TABS));
});

test('Portfolio over time has its own page while Summary keeps the first chart and annual cash flow',()=>{
  assert.equal(PAGE_TITLES.portfolio,'Portfolio over time');
  assert.ok(!pageLinks.plan.some(link=>link.label===PAGE_TITLES.portfolio));
  for (const anchor of ['.projection-view','.pv-flow,.account-split']) {
    assert.ok(pageLinks.plan.some(link=>link.anchor===anchor));
  }
  const mounted=searchCatalog({hasAnchor:selector=>selector.startsWith('.portfolio-chart')});
  for (const link of pageLinks.portfolio) {
    assert.ok(mounted.some(item=>item.tab==='portfolio' && item.title===link.label && item.anchor===link.anchor));
    assert.ok(!searchCatalog().some(item=>item.anchor===link.anchor));
  }
});

test('Every submenu has a question, including conditional links and personal settings',()=>{
  function check(page,title) {
    assert.match(sectionHint(page,title),/^.+\?$/,page+' · '+title);
  }
  for (const [page,links] of Object.entries(pageLinks)) {
    for (const {label} of links) check(page,label);
  }
  for (const title of COST_SECTIONS) check('budget',title);
  for (const couple of [false,true]) {
    for (const result of searchCatalog({couple})) {
      if (result.tab==='settings' && result.section) check('settings',result.section.replace(/^Primary:/,'Alex: Jr.:'));
    }
  }
  assert.equal(new Set(pageLinks.years.map(({label})=>sectionHint('years',label))).size,5);
  assert.notEqual(sectionHint('taxReport','Annual breakdown'),sectionHint('healthReport','Annual breakdown'));
});

test('A cash inheritance appears once at the projected value, apart from income and withdrawals',()=>{
  const person={...zero,planThroughAge:64};
  const deposit={inheritanceYear:2028,inheritanceAmount:90000,includeInheritance:true,inflation:0.03};
  for(const inputs of [{...person,...deposit},{mode:'couple',couple:couple(person,person,deposit)}]) {
    const results=simulatePlan(inputs);
    const row=results.yearlyData.find(r=>r.year===2028);
    assert.equal(row.inheritanceReceived,90000);
    const answer=yearAnswer(row,{money:fmtMoneyFull,closingMoney:fmtMoneyFull});
    assert.deepEqual(answer.flow.income,[]);
    assert.deepEqual(answer.flow.withdrawals,[]);
    assert.equal(answer.highlights.filter(item=>item.label==='Inheritance').length,1);
    assert.equal(answer.highlights[0].amount,'$90,000');
    for (const real of [true,false]) {
      const actual=inheritanceFor(inputs,results,real);
      assert.equal(actual.amount,90000/(real?1.03**2:1));
      assert.match(actual.date,/2028.*62/);
      assert.equal(timelineEvents(inputs,results,real).find(e=>e.label==='Inheritance').detail,actual.detail);
      const sections=['outlook','spending','assets','timeline'];
      const report=retirementReport({inputs,results,real},{from:2027,to:2029,sections});
      for (const key of ['outlook','spending','assets']) {
        assert.equal(report.blocks.find(block=>block.key===key).inheritance.detail,actual.detail);
      }
      assert.ok(report.blocks.find(block=>block.key==='timeline').data.some(([,label])=>label.includes(actual.detail)));
      assert.ok(reportCsv(report).includes(actual.detail));
      const earlier=retirementReport({inputs,results,real},{from:2026,to:2027,sections});
      assert.ok(!reportCsv(earlier).includes(actual.detail));
    }
  }
  const excluded={...person,...deposit,includeInheritance:false};
  assert.equal(inheritanceFor(excluded,simulatePlan(excluded)),null);
});

test('Key years keeps home sales and inheritances visible even when a different year is selected',()=>{
  const years=[2026,2027,2028,2029].map(year=>({phase:'Retirement',events:[],year,homeSale:year===2027,inheritance:year===2028}));
  assert.deepEqual(yearGroups(years,2026,true)[0].items.map(item=>item.year),[2026,2027,2028]);
});

test('Simultaneous events identify deposits, costs, shortfalls and transfers separately',()=>{
  const row={phase:'retired',unmetCashFlow:12,earlyPenalty:4,inheritanceReceived:200,conversion:150,
    schedule:{proceeds:500,additional:{rent:40,sale:100,expenses:10}}};
  const {highlights}=yearAnswer(row,{money:fmtMoneyFull,short:true});
  assert.deepEqual(highlights.map(h=>[h.tone,h.amount]),[
    ['gap','$12'],['cost','$4'],['deposit','$200'],['deposit','$500'],['deposit','$100'],
    ['deposit','$40'],['cost','$10'],['transfer','$150'],
  ]);
});
