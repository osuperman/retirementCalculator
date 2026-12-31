import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { runSelfTests } from '../src/finance/selfTests.js';

test('all existing production diagnostics', () => {
  const result = runSelfTests();
  assert.equal(result.failed, 0, JSON.stringify(result.results.filter(r => !r.passed)));
  assert.equal(result.total, 172);
});

test('production diagnostics pass in a later calendar year', () => {
  const clock = 'const D=Date,t=D.UTC(2036,6,1);globalThis.Date=class extends D{constructor(...a){super(...(a.length?a:[t]))}static now(){return t}};';
  const code = clock+"const {runSelfTests}=await import('./src/finance/selfTests.js');console.log(new Date().getFullYear(),runSelfTests().failed)";
  const run = spawnSync(process.execPath, ['--input-type=module','-e',code], {encoding:'utf8'});
  assert.equal(run.stdout.trim(), '2036 0', run.stderr);
});
