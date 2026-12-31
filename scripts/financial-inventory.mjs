// A discovery aid. An arithmetic site is not a verified financial formula.
import { parse } from 'espree';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const read = path => readFileSync(path,'utf8');
const git = (...args) => execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024}).trim();
const files = dir => readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
  const path=dir+'/'+entry.name;
  return entry.isDirectory()?files(path):/\.[cm]?jsx?$/.test(path)?[path]:[];
});
const sources=files('src').sort();
const counts=new Map();
const sites=[];
const named = node => node?.name ?? node?.key?.name ?? node?.id?.name;
function scan(path,source) {
  const root=parse(source,{ecmaVersion:'latest',sourceType:'module',ecmaFeatures:{jsx:true},loc:true});
  const groups=new Map();
  function visit(node,context,parent){
    if(!node?.type) return;
    if(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(node.type)){
      const name=named(node) || named(parent);
      if(name) context=name;
    }
    if(context==='runSelfTests')return;
    if(context==='module' && node.type==='VariableDeclarator')context=named(node)||context;
    if(['+','-','/','*','**','%','+=','-=','*=','/='].includes(node.operator)
        || (node.type==='CallExpression' && (node.callee.object?.name==='Math'
            || ['toFixed','toPrecision'].includes(node.callee.property?.name)))){
      if(!groups.has(context))groups.set(context,new Set());
      groups.get(context).add(node.loc.start.line);
    }
    for(const [key,child] of Object.entries(node)) {
      if(key==='loc') continue;
      if(Array.isArray(child)) for(const item of child) visit(item,context,node);
      else if(child?.type) visit(child,context,node);
    }
  }
  visit(root,'module');
  return groups;
}
for(const path of sources) {
  const groups=scan(path,read(path));
  counts.set(path,groups.size);
  for(const [name,lines] of groups)sites.push('| '+path+' | '+name+' | '+[...lines].join(', ')+' |');
}
const message=sources.length+' source files scanned, '+[...counts.values()].filter(Boolean).length+
  ' with candidate arithmetic in '+sites.length+' named contexts.';
const report=['# Arithmetic inventory','',message,'',
  'Use with the calculation register. Line numbers refer to the checkout used for this run. Includes string concatenation, indexing and visual layout. Pure lookups, branches, indirect calls and imported data need manual review. Inline engine self-tests are excluded. These are leads, not coverage counts.',
  '','| Source | Enclosing function or declaration | Lines |','| --- | --- | --- |',...sites,'',
  '## Files with no matches','',...[...counts].filter(([,n])=>!n).map(([p])=>'- '+p),''].join('\n');
console.log(message);
const check=process.argv.includes('--check');
const output=check?process.argv[3]:process.argv[2];
if(output)writeFileSync(output,report);
else console.log(report);
function lastPush() {
  try { return git('merge-base','origin/main','HEAD'); }
  catch { throw Error('No pushed version to compare with. Run git fetch origin main, then rerun the audit.'); }
}
if(check) {
  const failures=[];
  // GitHub names the version to compare with. On a computer, use the last push.
  const base=process.env.AUDIT_BASE || lastPush();
  // A code review must still catch rule changes outside these paths, such as
  // changed tables, omitted values or non-arithmetic UI selection logic.
  if(!/^0+$/.test(base)){
    if(!/^[a-f0-9]{40}$/.test(base))throw Error('Invalid audit comparison revision');
    // Include edits and new files that are not committed yet.
    const added=git('ls-files','--others','--exclude-standard').split('\n');
    const changed=[...git('diff','--name-only',base).split('\n'),...added];
    const candidates=changed.filter(path=>{
      if(!/^src\/.*\.[cm]?jsx?$/.test(path))return false;
      if(path.startsWith('src/finance/'))return true;
      const patch=added.includes(path) ? read(path).replace(/^/gm,'+') : git('diff','--unified=0',base,'--',path);
      return patch.split('\n').some(line=>/^[+-](?![+-])/.test(line) &&
        /Math\.|\.toFixed\(|\s[+*/-]\s|\d\s*[*+/]|[*+/]\s*\d|\b(?:tax|balance|spending|grossWithdrawal|unmetCashFlow)\b/.test(line));
    });
    if(candidates.length){
      console.log('Review calculation changes in',candidates.join(', '));
      if(!changed.some(p=>/^docs\/audit\/.+\.md$/.test(p)))failures.push('Update the financial calculation register.');
      if(!changed.some(p=>/^tests\/.+\.(test\.mjs|browser\.cjs)$/.test(p)))failures.push('Add executable checks for changed calculations.');
    }
  }
  const register=read(join('docs','audit','register.md'));
  const due=register.match(/^Next source review by (\d{4}-\d\d-\d\d)$/m)?.[1];
  if(!due || !Number.isFinite(Date.parse(due)) || Date.now()>=Date.parse(due)+86400000)
    failures.push('Source review due or missing. Recheck official publications and document results.');
  for(const file of ['tax','health-accounts','risk','household']){
    if(!register.includes('('+file+'.md)') || !read('docs/audit/'+file+'.md').trim())
      failures.push('Missing register section '+file);
  }
  for(const [,path] of register.matchAll(/\]\(\.\.\/\.\.\/(tests\/[^)]+)\)/g)){
    if(!read(path).trim())failures.push('Registered suite is empty: '+path);
  }
  if(failures.length)throw Error(failures.join(' '));
}
