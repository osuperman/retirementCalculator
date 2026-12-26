import test from 'node:test';
import assert from 'node:assert/strict';
import { readingSection } from '../src/ui/pageLocation.js';

const viewport = { start:150, height:800, scroll:300, end:false };
const at = (markers, options) => readingSection(markers, { ...viewport, ...options });

test('Section tracking respects the sticky controls, the top and a short last section', () => {
  const headings = [{ label:'Outlook', top:-80 }, { label:'Figures', top:330 }, { label:'Notes', top:740 }];
  assert.equal(at(headings, { scroll:0 }), null);
  assert.equal(at(headings), 'Outlook');
  assert.equal(at(headings, { start:220 }), 'Figures');
  assert.equal(at(headings, { end:true }), 'Notes');
  assert.equal(at([], { end:true }), null);
});

test('A direct jump wins at the landing point but does not pin the highlight while scrolling', () => {
  const headings = [{ label:'Start', top:-100 }, { label:'Costs', top:150, focused:true }, { label:'Loans', top:220 }];
  assert.equal(at(headings), 'Costs');
  assert.equal(at(headings.map(item=>({ ...item, focused:false }))), 'Costs');
  assert.equal(at(headings, { end:true }), 'Costs');
  assert.equal(at(headings.map(item=>({ ...item, top:item.top+250 }))), 'Start');
  assert.equal(at(headings.map(item=>({ ...item, top:item.top-250 }))), 'Loans');
});

test('A nested section gives its highlight back to the parent when folded or passed', () => {
  const chart = { label:'Chart', top:-160 };
  const detail = { label:'Breakdown', top:170, bottom:550, nested:true };
  assert.equal(at([chart,detail]), 'Breakdown');
  assert.equal(at([chart,{ ...detail, top:40, bottom:85 }]), 'Chart');
});
