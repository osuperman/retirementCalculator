import test from 'node:test';
import assert from 'node:assert/strict';
import { readChecks, savingDraft, setupKey, steps } from '../src/ui/planSetup.js';
import { SETTINGS_PAGES, PAGE_TITLES } from '../src/ui/navigation.js';

test('the guide uses current settings pages and the separate budget page', () => {
  assert.deepEqual(steps.map(({ id }) => id), [...SETTINGS_PAGES.map(([id]) => id), 'budget']);
  assert.equal(steps.at(-1).label, PAGE_TITLES.budget);
});

test('review counts ignore duplicates, unknown sections and invalid lists', () => {
  assert.deepEqual(readChecks('["income","unknown","income","basics"]'), ['basics', 'income']);
  assert.deepEqual(readChecks(null), []);
  assert.deepEqual(readChecks('{"income":true}'), []);
});

test('saved checklist keys isolate plans and households, drafts have no storage key', () => {
  assert.equal(setupKey(null, 'single'), null);
  assert.notEqual(setupKey('a', 'single'), setupKey('a', 'couple'));
  assert.notEqual(setupKey('a', 'single'), setupKey('b', 'single'));
});

test('only the first save of the current reviewed draft transfers progress', () => {
  const draft = { scenarioId: null, savedIds: ['existing'], mode: 'single', draftKey: 2 };
  assert.equal(savingDraft(draft, 'new', 'single', 2), true);
  assert.equal(savingDraft(draft, 'existing', 'single', 2), false);
  assert.equal(savingDraft(draft, 'new', 'couple', 2), false);
  assert.equal(savingDraft(draft, 'new', 'single', 3), false);
  assert.equal(savingDraft({ ...draft, scenarioId: 'existing' }, 'new', 'single', 2), false);
  assert.equal(savingDraft(null, 'existing', 'single', 2), false);
});
