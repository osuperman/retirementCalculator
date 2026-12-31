import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const script = resolve('scripts/financial-inventory.mjs');
const missingRegister = /Update the financial calculation register\./;
const missingTests = /Add executable checks for changed calculations\./;

// A throwaway project whose first commit stands for the last push.
function project(t, pushed = true) {
  const dir = mkdtempSync(join(tmpdir(),'audit-rule-'));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const git = (...args) => execFileSync('git',['-c','user.name=Test','-c','user.email=test@example.com',
    '-c','commit.gpgsign=false','-c','core.autocrlf=false',...args],{cwd:dir,encoding:'utf8'}).trim();
  const write = (path,text) => {
    mkdirSync(dirname(join(dir,path)),{recursive:true});
    writeFileSync(join(dir,path),text);
  };
  const commit = () => { git('add','-A'); git('commit','-qm','change'); return git('rev-parse','HEAD'); };
  const audit = base => {
    const env = {...process.env,AUDIT_BASE:base};
    if (base===undefined) delete env.AUDIT_BASE;
    const run = spawnSync(process.execPath,[script,'--check',join(dir,'.git','inventory.md')],{cwd:dir,encoding:'utf8',env});
    return {passed:run.status===0,log:run.stdout+run.stderr};
  };
  const sections = ['tax','health-accounts','risk','household'];
  write('docs/audit/register.md','Next source review by 2999-01-01\n'+sections.map(name=>'['+name+']('+name+'.md)').join('\n')+'\n');
  for (const name of sections) write('docs/audit/'+name+'.md','Example\n');
  write('src/finance/rule.js','export const rate = 1;\n');
  write('src/ui/Label.js','export const label = "Save";\n');
  git('init','-q');
  const first = commit();
  if (pushed) git('update-ref','refs/remotes/origin/main',first);
  return {write,commit,audit,first};
}

test('A local audit applies the register rule before and after a commit', t => {
  const {write,commit,audit} = project(t);
  assert.ok(audit().passed,'nothing changed since the last push');

  write('src/finance/rule.js','export const rate = 2;\n');
  for (const stage of ['uncommitted','committed']) {
    if (stage==='committed') commit();
    const {passed,log} = audit();
    assert.ok(!passed,stage);
    assert.match(log,missingRegister,stage);
    assert.match(log,missingTests,stage);
  }

  write('docs/audit/tax.md','Example with the new rate\n');
  const documented = audit();
  assert.doesNotMatch(documented.log,missingRegister);
  assert.match(documented.log,missingTests);
  write('tests/rule.test.mjs','// New file, not added to git yet\n');
  assert.ok(audit().passed,'documentation and a new test are enough before a commit');
  commit();
  assert.ok(audit().passed,'and after it');
});

test('A new source file with arithmetic needs a register entry, and a wording change does not', t => {
  const {write,audit} = project(t);
  write('src/ui/Label.js','export const label = "Save plan";\n');
  assert.ok(audit().passed);
  write('src/ui/Total.js','export const total = (a,b) => a + b;\n');
  assert.match(audit().log,missingRegister);
});

test('GitHub can still name the version to compare, and a missing one stops the audit', t => {
  const {write,commit,audit,first} = project(t);
  write('src/finance/rule.js','export const rate = 2;\n');
  const second = commit();
  assert.match(audit(first).log,missingRegister);
  assert.ok(audit(second).passed);
  assert.ok(audit('0'.repeat(40)).passed,'a new branch has no earlier version');

  const local = project(t,false).audit();
  assert.ok(!local.passed);
  assert.match(local.log,/git fetch origin main/);
});
