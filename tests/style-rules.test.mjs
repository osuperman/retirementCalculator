import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import test from 'node:test';

// Keeps one look across the planner. When one of these fails, use the shared style named in the
// message. design/STYLE_GUIDE.md explains each one. Change the shared file if the look itself changes.
const root = new URL('../src/',import.meta.url);
const files = readdirSync(root,{recursive:true}).map(name=>String(name).replaceAll('\\','/'));
const read = name => readFileSync(new URL(name,root),'utf8');
const styles = files.filter(name=>name.endsWith('.css'));
const code = files.filter(name=>/\.jsx?$/.test(name));

/* Every setting in a style file with the rules around it, outermost first. */
function settings(css) {
  const found = [], rules = [];
  let text = '', line = 1, brackets = 0;
  const source = css.replace(/\/\*[\s\S]*?\*\//g,comment=>comment.replace(/[^\n]/g,' '));
  const save = () => {
    const [,name,value] = text.match(/^\s*([\w-]+)\s*:([\s\S]*)$/) || [];
    if (name) found.push({name,value:value.trim(),line,rules:[...rules]});
    text = '';
  };
  for (const letter of source) {
    if (letter === '\n') line++;
    if (letter === '(') brackets++;
    if (letter === ')') brackets--;
    if (letter === '{') {rules.push(text.trim().replace(/\s+/g,' '));text='';}
    else if (letter === '}') {save();rules.pop();}
    else if (letter === ';' && !brackets) save();
    else text += letter;
  }
  return found;
}
/* What a rule applies to, without the parents and conditions around it: "select" in ".cp-view select:hover". */
function subjects(rule) {
  let plain = rule, before;
  do {before=plain;plain=plain.replace(/:(?:not|has|where|is)\(([^()]*)\)/g,(all,inside)=>all.startsWith(':is')?inside.replaceAll(',',' , '):'');} while (plain!==before);
  return plain.split(',').map(part=>part.trim().split(/[\s>+~]+/).at(-1));
}
const all = styles.flatMap(file=>settings(read(file)).map(item=>({file,...item,at:`${file}:${item.line} ${item.rules.at(-1)} { ${item.name}:${item.value} }`})));
const printed = item => item.file === 'styles/print.css' || item.rules.some(rule=>/^@media[^{]*\bprint\b/.test(rule));
const colorCode = /#[\da-f]{3,8}\b|\b(?:rgb|hsl|hwb|lab|lch|oklab|oklch)a?\(|(?:^|[\s,(])(?:white|black|red|green|blue|gr[ae]y|orange|yellow|purple|brown|pink)(?=[\s,)]|$)/i;
const clean = (items,message) => assert.deepEqual(items,[],message);

test('the reader finds nested settings and the control each rule changes',()=>{
  const [first,second] = settings('.a {\n  & select:not(.b) {color:red}\n  @media print {width:1px}\n}');
  assert.deepEqual([first.name,first.value,first.line,first.rules],['color','red',2,['.a','& select:not(.b)']]);
  assert.deepEqual([second.name,second.rules.at(-1)],['width','@media print']);
  assert.deepEqual(subjects('.a :is(input,select):hover'),['input','select:hover']);
  assert.deepEqual(subjects('.a:has(input) > p'),['p']);
  assert.ok(all.length > 3000,'expected to read every style file');
});

test('color codes appear only in the color list',()=>{
  clean(all.filter(item=>item.file!=='styles/tokens.css' && colorCode.test(item.value)).map(item=>item.at),
    'Add the color to styles/tokens.css and use its name.');
  clean(code.flatMap(file=>read(file).split('\n').flatMap((text,i)=>
    /['"`(:]#[\da-f]{3,8}\b|\brgba?\(|\b(?:bg|text|border|ring|fill|stroke)-(?:gray|slate|zinc|red|rose|amber|orange|yellow|green|emerald|teal|blue|sky|indigo|violet|purple|pink|white|black)\b/i.test(text)
      ? [`${file}:${i+1}`] : [])),'Use a color name from styles/tokens.css.');
});

test('corners use the approved sizes',()=>{
  const allowed = /^(?:0|50%|999px|inherit|var\(--(?:radius-(?:panel|card|notice|mark)|control-corner)\))$/;
  clean(all.filter(item=>/radius$/.test(item.name) && !item.name.startsWith('--') && !['styles/tokens.css','styles/controls.css'].includes(item.file)
    && !item.value.split(/\s+/).every(part=>allowed.test(part))).map(item=>item.at),
  'Use --radius-panel, --radius-card, --radius-notice, --control-corner or --radius-mark.');
  clean(code.flatMap(file=>[...read(file).matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\})/g)].flatMap(([,plain,built])=>
    (plain ?? built).split(/\s+/).filter(name=>/^(?:\w+:)*rounded(?!-(?:sm|md|lg|xl|full)$)/.test(name)).map(name=>file+' '+name))),
  'Use rounded-sm, rounded-md or rounded-lg. They follow the shared sizes.');
});

test('screen text uses the approved sizes',()=>{
  const allowed = ['14px','15px','16px','18px','20px','22px','24px','28px','32px'];
  clean(all.filter(item=>/^font(-size)?$/.test(item.name) && !printed(item)
    && (item.value.replace(/\b[\w-]+\(.*?\)/g,'').match(/\b[\d.]+px/g) || []).some(size=>!allowed.includes(size))).map(item=>item.at),
  'Choose one of '+allowed.join(', ')+'.');
});

test('pages place shared controls and boxes without restyling them',()=>{
  const shared = ['styles/tokens.css','styles/base.css','styles/controls.css','styles/notices.css','styles/reading.css'];
  const look = /^(?:color|background(?:-color)?|border(?:-color|-style|-width|-radius)?|font(?:-family|-size|-weight)?|opacity|text-decoration.*)$/;
  const control = /^(?:&?(?:input|select|textarea)\b|[^:]*\.(?:primary-action|secondary-action|text-action|destructive-action|notice|control-switch|control-tabs|year-stepper)\b)/;
  // These boxes have their own frame around the field, or stop phones from zooming in while someone types.
  const exceptions = ['.search-entry input','.ra-currency input','input:read-write'];
  clean(all.filter(item=>!shared.includes(item.file) && !printed(item) && look.test(item.name)
    && !(item.name==='opacity' && item.value==='0') // an unseen menu laid over its own label
    && !exceptions.some(name=>item.rules.at(-1).includes(name))
    && subjects(item.rules.at(-1)).some(name=>control.test(name) && !name.includes('::'))).map(item=>item.at),
  'Delete the setting. styles/controls.css and styles/notices.css set the look of buttons, fields, switches and notices.');
  clean(code.flatMap(file=>[...read(file).matchAll(/<button\b[^>]*?className="([^"]*)"/g)]
    .filter(([,names])=>/(?:^|\s)(?:underline|font-\w+|bg-[\w-]+|border(?:-[\w-]+)?|text-(?:xs|sm|base|lg|ink[\w-]*|interactive))(?=\s|$)/.test(names)).map(([,names])=>file+' '+names)),
  'Use primary-action, secondary-action or text-action on the button.');
});

test('a choice that changes what shows below it is a tab',()=>{
  // Settings, form choices and shortcuts to a year. Everything else uses PageTabs.
  const settings = ['App.jsx','ui/ExplainNumbers.jsx','ui/PageHelp.jsx','ui/PlanStart.jsx','ui/ReadingPreferences.jsx','ui/RetirementBudget.jsx','ui/RothAmountEditor.jsx'];
  clean(code.filter(file=>/["' ]control-switch\b/.test(read(file)) && !settings.includes(file)),'Use PageTabs in ui/PageTabs.jsx.');
});

test('windows share one frame and backdrop',()=>{
  // Search, full-size charts and the money panel show content from the page, so they build the window themselves.
  const own = ['ui/Dialog.jsx','ui/MoneyYearPanel.jsx','ui/PlannerSearch.jsx'];
  clean(code.filter(file=>/<dialog\b/.test(read(file)) && !own.includes(file)),'Use the Dialog component in ui/Dialog.jsx.');
  clean(all.filter(item=>item.rules.at(-1).includes('::backdrop') && item.file!=='styles/base.css').map(item=>item.at),'styles/base.css sets the backdrop.');
});

test('charts share one light grid, and gray and red never stand for a plan',()=>{
  const pages=code.filter(file=>/from 'recharts'/.test(read(file)) || /reportView/.test(file));
  clean(pages.filter(file=>/<CartesianGrid[^>]*strokeDasharray/.test(read(file))),'Grid lines are solid and light. Dashes belong to a compared line.');
  clean(pages.filter(file=>/<Line\b[^>]*(?:chart-milestone|--negative)/.test(read(file))),'Use the comparison colors in ui/OptionChart.jsx.');
});

test('every explanation behind a help icon is used, short and plain',async()=>{
  const {fieldHelp}=await import('../src/ui/fieldHelp.js');
  const source=code.filter(file=>!file.endsWith('fieldHelp.js')).map(read).join('\n');
  for (const [key,text] of Object.entries(fieldHelp)) {
    assert.match(source,new RegExp('\\b'+key+'\\b'),key+' has no icon');
    // Early payments and inherited plans need room for their penalty rules.
    assert.ok(text.length<=(['useSepp','recaptureTax','inheritedPlan'].includes(key)?400:240),key+' is too long for an icon: '+text.length);
    assert.match(text,/^[A-Z“$].*[.?]$/s,key+' should be full sentences');
    assert.doesNotMatch(text,/[—·]/,key);
  }
});

// ESLint's no-undef doesn't read component names, and a missing one only fails when its page opens.
test('every component used in a page is imported or defined there',()=>{
  for (const file of code.filter(name=>name.endsWith('.jsx'))) {
    const text=read(file);
    const rest=text.replace(/<\/?[A-Z]\w*/g,' ').replace(/\/\/.*|\/\*[\s\S]*?\*\//g,'');
    const missing=[...new Set([...text.matchAll(/<([A-Z]\w*)/g)].map(match=>match[1]))].filter(name=>!new RegExp('\\b'+name+'\\b').test(rest));
    assert.deepEqual(missing,[],file);
  }
});

test('every chart that takes keyboard focus has a name',()=>{
  clean(code.filter(file=>(read(file).match(/accessibilityLayer\b(?! aria-label=)/g) ?? []).length),
    'Put aria-label right after accessibilityLayer on the chart.');
});

test('account colors stand out from a white page and none is gray', () => {
  const accounts = [...read('styles/tokens.css').matchAll(/--account-([a-z]+): #([0-9A-F]{6});/g)];
  assert.equal(accounts.length,7);
  for (const [,name,hex] of accounts) {
    const channels = hex.match(/../g).map(pair=>parseInt(pair,16));
    const [r,g,b] = channels.map(c=>c/255 <= .04045 ? c/255/12.92 : ((c/255+.055)/1.055)**2.4);
    assert.ok(1.05/(.2126*r+.7152*g+.0722*b+.05) >= 3,name+' needs 3:1 contrast with white');
    assert.ok(Math.max(...channels)-Math.min(...channels) >= 60,name+' reads as gray');
  }
  // A pale mix of deep blue looks gray, so cash areas use their own blue.
  const area = read('styles/tokens.css').match(/--account-cash-area: #([0-9A-F]{6});/)[1].match(/../g).map(pair=>parseInt(pair,16));
  assert.ok(Math.max(...area)-Math.min(...area) >= 60,'cash areas read as gray');
});
