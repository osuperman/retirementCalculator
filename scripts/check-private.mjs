// Git runs this before every commit and push. It stops private plan details from reaching this public repository.
// The private list stays outside the project, one item per line. Join items with " + " to block them only together.
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join,resolve} from 'node:path';

const LIST=join(homedir(),'.retirement-planner-private.txt');
const PICTURE=/\.(png|jpe?g|webp|gif|bmp|heic|pdf|zip|xlsx?|docx)$/i;
const INPUT=/\b\w*(?:balance|amount|income|expenses|salary|proceeds|premium|magi|taxableSs|floor|spending|desired|essential|annual|contrib|conversion|pension|value|price|cost|rent|payment|debt|cash)\w*["']?\s*:\s*["']?(\d{5,}(?:\.\d+)?)/gi;

function pattern(item) {
  if (!/^[\d.]+$/.test(item)) return new RegExp('\\b'+item.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i');
  const [whole,cents]=item.split('.');
  return new RegExp('(?<!\\d)'+whole.replace(/\B(?=(\d{3})+$)/g,',?')+(cents?'\\.'+cents:'')+'(?!\\d|,\\d{3})');
}

// Returns each problem in a git diff or log. Only added lines and commit messages count.
export function findPrivate(diff,list,picturesChecked=false) {
  const added=new Map([['commit message','']]),problems=[];
  let path='commit message';
  for (const line of diff.split('\n')) {
    const file=line.match(/^\+\+\+ "?b\/(.*?)"?\t?\r?$/)?.[1] ?? line.match(/^Binary files .* and "?b\/(.*?)"? differ/)?.[1];
    if (/^commit [0-9a-f]{40}/.test(line)) path='commit message';
    else if (file) {
      path=file;
      if (!added.has(path)) added.set(path,'');
      if (PICTURE.test(path) && !picturesChecked) problems.push(path+': look at this file. Commit it only if it shows a made-up plan.');
    } else if (line.startsWith('+') || (path==='commit message' && line.startsWith('    '))) {
      const text=line.slice(1);
      if (/data:(image|application\/pdf)[^,]*;base64,/.test(text) && !picturesChecked) problems.push(path+': look at the picture inside this file. Commit it only if it shows a made-up plan.');
      added.set(path,added.get(path)+text.replace(/data:[^"')\s]+/g,'')+'\n');
    }
  }
  const items=list.split(/\r?\n/).map(l=>l.trim()).filter(l=>l && !l.startsWith('#')).map(l=>[l,l.split(' + ').map(pattern)]);
  for (const [name,text] of added) {
    for (const [line,parts] of items) if (parts.every(p=>p.test(text))) problems.push(name+': "'+line+'" is on the private list.');
    if (name==='package-lock.json') continue;
    for (const line of text.split('\n')) {
      if (/made-up|published/i.test(line)) continue;
      for (const [entry,amount] of line.matchAll(INPUT)) if (amount%1000) problems.push(name+': "'+entry+'" looks like a real amount.');
    }
  }
  return [...new Set(problems)];
}

function pushed() {
  return readFileSync(0,'utf8').split('\n').map(l=>l.split(' ')[1]).filter(sha=>sha && !/^0+$/.test(sha))
    .map(sha=>git('log','-p','--unified=0','--no-color','--no-ext-diff','--no-renames',sha,'--not','--remotes')).join('\n');
}
function git(...args) { return execFileSync('git',args,{encoding:'utf8',maxBuffer:1024*1024*1024}); }

if (process.argv[1] && resolve(process.argv[1])===import.meta.filename) {
  if (!existsSync(LIST)) {
    console.error('Stopped. The private list is missing: '+LIST+'\nRestore it from a backup. On a computer that never holds a real plan, create an empty file with that name.');
    process.exit(1);
  }
  const diff=process.argv.includes('--push') ? pushed() : git('diff','--cached','--unified=0','--no-color','--no-ext-diff','--no-renames');
  const problems=findPrivate(diff,readFileSync(LIST,'utf8'),process.env.PICTURES_CHECKED==='1');
  if (problems.length) {
    console.error(['Stopped. This repository is public, and these may be private details:','',...problems.map(p=>'  '+p),'',
      'Replace real figures, names and dates with made-up ones. Use whole thousands for amounts.',
      'If an exact amount is made up, or is a published limit, say so in a comment on its line.',
      'After looking at every picture, set PICTURES_CHECKED=1 and try again.',
      'Don’t skip this check with --no-verify.'].join('\n'));
    process.exit(1);
  }
}
