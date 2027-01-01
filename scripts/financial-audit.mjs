// Run from the repository root with npm run audit:finance.
// Record every failure and keep running independent stages to preserve evidence.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const started = new Date().toISOString();
const out = join('audit-runs.local', started.replace(/[:.]/g,'-'));
mkdirSync(out,{recursive:true});
const git = (...args) => spawnSync('git',args,{encoding:'utf8'}).stdout?.trim() || '';
const state = () => ({revision:git('rev-parse','HEAD'),status:git('status','--short'),
  source:git('diff','HEAD','--','src')});
const before=state();
const results = [];
const summary = {started, node:process.version,revision:before.revision,changes:before.status,results};
console.log('Financial audit',started,'at',before.revision,'→',out);
function stage(name,args,inspect,timeout=20*60*1000,cwd=process.cwd()) {
  console.log('Running',name);
  const run=spawnSync(process.execPath,args,{cwd,encoding:'utf8',timeout,maxBuffer:32*1024*1024});
  const log=[run.stdout,run.stderr,run.error?.message].filter(Boolean).join('\n');
  writeFileSync(join(out,name+'.log'),log);
  const result={name,code:run.status,passed:run.status===0};
  results.push(result);
  if (inspect) inspect(log,result);
  console.log(result.passed?'PASS':'FAIL',name,result.reason||'');
  if(!result.passed && !result.reason) console.error(log.slice(-1700));
  return result.passed;
}
const npm=process.env.npm_execpath;
if(!npm) throw Error('Run with npm run audit:finance');
stage('inventory',['scripts/financial-inventory.mjs','--check',join(out,'inventory.md')]);
stage('tests',['--test','--test-reporter=tap','tests/*.test.mjs'],(log,result)=>{
  // A TODO executes the assertion but does not change Node's exit status.
  // Never accept missing totals, skipped checks or pending findings as a pass.
  const counts={};
  for(const k of ['tests','pass','fail','skipped','todo','cancelled']){
    const match=log.match(new RegExp('^# '+k+' (\\d+)','m'));
    counts[k]=match ? Number(match[1]) : null;
  }
  summary.counts=counts;
  summary.exceptions=log.split(/\r?\n/).filter(line=>/^\s*(?:not ok |ok .*# (?:TODO|SKIP))/.test(line));
  if(!counts.tests || counts.tests!==counts.pass ||
      ['fail','skipped','todo','cancelled'].some(k=>counts[k]!==0)){
    result.passed=false;
    result.reason=JSON.stringify(counts);
    console.error(summary.exceptions.join('\n'));
  }
});
stage('lint',[npm,'run','lint']);
// Keep each build separate from local previews, concurrent runs and Pages.
const built=stage('build',[npm,'run','build','--','--outDir',resolve(out,'dist')]);
stage('reference-replay',['scripts/replay-audit.mjs']);
stage('annuity',['scripts/verify-annuity.mjs']);
const checks=['audit-journey','audit-followup','copy-drafts','decision-feedback','plan-views','all-years','summary-charts','year-costs','manage-plans','estate-export',
  'roth-guided','inheritances','debts-rent','healthcare-money','what-if-readiness','entry-conflicts','account-entry',
  'summary-decisions','decision-review','quick-edits','yearly-update','first-answer','spending-controls','spending-previews','balance-review','control-density'];
if (!built) results.push({name:'browser',passed:false,reason:'Build failed. No stale build was tested.'});
else {
  let canLaunch=false;
  try {
    const {chromium}=require('playwright');
    const probe=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
    await probe.close();
    canLaunch=true;
  } catch(error){
    results.push({name:'browser',passed:false,reason:error.message});
    console.error(error.message);
  }
  if(canLaunch) {
    const list=process.argv.includes('--all-browser')
      ? readdirSync('tests').filter(f=>f.endsWith('.browser.cjs')).sort()
      : checks.map(name=>name+'.browser.cjs');
    for(const file of list) stage(file.replace('.cjs',''),[resolve('tests',file)],null,180000,out);
  }
}
const after=state();
if(before.revision!==after.revision || before.source!==after.source)
  results.push({name:'source changed during audit',passed:false,reason:'Rerun on a stable checkout.'});
summary.finished=new Date().toISOString();
const failures=results.filter(r=>!r.passed);
summary.passed=!failures.length;
writeFileSync(join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');
console.log('Evidence:',out);
if(failures.length){
  console.error('HOLD RELEASE. Review:',failures.map(f=>f.name).join(', '));
  process.exitCode=1;
} else console.log('Automated checks passed. Complete the independent review in docs/audit/README.md.');
