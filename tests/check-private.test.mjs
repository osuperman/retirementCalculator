import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {findPrivate} from '../scripts/check-private.mjs';

const added=(path,...lines)=>['diff --git a/'+path+' b/'+path,'--- a/'+path,'+++ b/'+path,'@@ -0,0 +1 @@',...lines.map(l=>'+'+l)].join('\n');
const list='# made-up items\n73519\n1200.45\nAunt Example\n45000 + Lakeside\n';

test('listed amounts and names are blocked in every form, including commit messages',()=>{
  for (const text of ['x=73519','$73,519 a year','[i+52,73519]','aunt example','$1,200.45'])
    assert.equal(findPrivate(added('docs/a.md',text),list).length,1,text);
  for (const text of ['173519','735190','[273,519]','73,519,000','Aunts Example','$1,200.50'])
    assert.deepEqual(findPrivate(added('docs/a.md',text),list),[],text);
  assert.equal(findPrivate('commit '+'a'.repeat(40)+'\n\n    Use 73,519\n',list).length,1);
});

test('joined items are blocked only together in one file',()=>{
  assert.deepEqual(findPrivate(added('tests/a.mjs','x=45000')+'\n'+added('tests/b.mjs','Lakeside'),list),[]);
  assert.equal(findPrivate(added('tests/a.mjs','x=45000','Lakeside'),list).length,1);
});

test('exact plan amounts need a note and removed lines never count',()=>{
  const diff=line=>findPrivate(added('tests/a.mjs',line),'');
  for (const line of ['baseExpenses:61234','"balanceCash": 41200.07','{magi:98765}','amount:57500']) assert.equal(diff(line).length,1,line); // made-up
  for (const line of ['baseExpenses:61000','year:2029','amount:950','baseExpenses:61234 // made-up','limit:{amount:24500} // published'])
    assert.deepEqual(diff(line),[],line);
  assert.deepEqual(findPrivate(added('tests/a.mjs').replace('@@ -0,0 +1 @@','@@ -1 +0,0 @@\n-baseExpenses:61234 73519'),list),[]); // made-up
});

test('new pictures wait until someone has looked at them',()=>{
  const binary='diff --git a/x.png b/x.png\nBinary files /dev/null and b/design/x.png differ\n';
  const page=added('design/page.html','<img src="data:'+'image/webp;base64,AAAA73519">');
  for (const diff of [binary,page]) {
    assert.equal(findPrivate(diff,list).length,1);
    assert.deepEqual(findPrivate(diff,list,true),[]);
  }
  assert.deepEqual(findPrivate('diff --git a/x.png b/x.png\nBinary files a/x.png and /dev/null differ\n',list),[]);
});

test('Git runs the check before commits and pushes',()=>{
  const hook=name=>execFileSync('git',['ls-files','-s','.githooks/'+name],{encoding:'utf8'});
  for (const name of ['pre-commit','pre-push']) assert.match(hook(name),/^100755 /);
});
