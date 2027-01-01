// Quick edits shows what an edit did above the entries, in the dollars chosen for the page.
// Fictional plans only. Set DIST to test a build in another folder.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage } = require('./menu-helpers.cjs');

const dist = process.env.DIST || 'dist';

async function check() {
  const {zero,couple} = await import('./fixtures.mjs');
  const {STORE_KEY} = await import('../src/ui/scenarioStore.js');
  const plan = {...zero,currentAge:52,retirementAge:60,planThroughAge:90,balanceCash:60000,balanceTaxable:400000,
    balance401k:900000,balanceRoth:150000,baseExpenses:70000,preReturn:.065,postReturn:.055,cashReturn:.025,
    inflation:.025,healthcarePre65:12000,healthcarePost65:6000,ssIncome:30000,ssAge:67,salaryIncome:120000,
    salaryConfirmed:true,workingExpenses:60000,contrib401k:20000};
  const person = {...plan,balanceCash:0,balanceTaxable:0};
  const pair = {...plan,mode:'couple',couple:couple(person,{...person,currentAge:50,retirementAge:62},plan)};
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors = [];
  async function open(inputs,viewport,reading) {
    const page = await browser.newPage({viewport,reducedMotion:'reduce'});
    page.setDefaultTimeout(15000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const url = new URL(r.request().url());
      return url.host==='localhost' ? r.fulfill({path:dist+(url.pathname==='/'?'/index.html':url.pathname)}) : r.abort();
    });
    await page.goto('http://localhost/');
    await page.evaluate(([key,inputs])=>localStorage.setItem(key,JSON.stringify(
      {version:1,activeScenarioId:'a',scenarios:[{id:'a',name:'Example',notes:'',inputs}]})),[STORE_KEY,inputs]);
    await page.reload();
    await openPlannerPage(page,'Quick edits');
    if (reading) await page.evaluate(size=>{document.documentElement.dataset.reading=size;},reading);
    const panel = page.locator('.changes-panel');
    const field = name => panel.getByRole('spinbutton',{name});
    const edit = async (name,value) => {await field(name).fill(value);await field(name).press('Tab');};
    return {page,panel,field,edit,result:panel.locator('.changes-result'),review:panel.locator('.baseline-controls'),
      button:(name,root=panel)=>root.getByRole('button',{name,exact:true}),
      saved:()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs,STORE_KEY)};
  }
  // The whole result is inside the visible part of the panel, wherever it is scrolled.
  const inView = async (panel,result) => {
    const [a,b] = [await panel.boundingBox(),await result.boundingBox()];
    assert.ok(b.y>=a.y-1 && b.y+b.height<=a.y+a.height+1,'The result is out of view: '+JSON.stringify([a,b]));
  };
  // Where an entry sits in the panel, ignoring how far the panel is scrolled.
  const place = async (panel,entry) => Math.round((await entry.boundingBox()).y+await panel.evaluate(e=>e.scrollTop));
  const growth = /Growth per year after/;

  async function laptop() {
    const {page,panel,field,edit,result,review,button,saved} = await open(plan,{width:1536,height:780});
    const original = await saved();
    // Before any edit, the box says where the plan stands.
    assert.match(await result.innerText(),/You’d cover all your bills through 2064 \(age 90\)\.\s+\$5\.78M\s+left in 2064, in future dollars\s+Edits apply now/);
    const row = await place(panel,field('Age you retire'));
    await edit(growth,'6.2');
    await result.getByText(/more$/).waitFor();
    assert.equal(await place(panel,field('Age you retire')),row,'The first edit must not move the entries');
    await inView(panel,result);
    await panel.evaluate(e=>{e.scrollTop=e.scrollHeight;});
    await inView(panel,result);
    // The name and Close stay above the result, with no gap for entries to show through.
    const [top,head,box] = [await panel.boundingBox(),await panel.locator('.changes-heading').boundingBox(),await result.boundingBox()];
    assert.ok(Math.abs(head.y-top.y)<=1 && Math.abs(box.y-head.y-head.height)<=1,JSON.stringify([top,head,box]));
    await inView(panel,button('Close'));

    // One answer, in the same dollars as Summary.
    const strip = page.locator('.pv-update');
    for (const basis of ['Future','Today\'s']) {
      await page.getByRole('button',{name:basis+' dollars'}).first().click();
      await strip.getByText(new RegExp('\\('+basis+' dollars\\)','i')).waitFor();
      const [from,to] = (await strip.innerText()).match(/\$\d[\d,]*\d/g);
      const text = await result.innerText();
      // Summary has the exact amounts. The panel rounds the same ones and draws them to scale.
      const [was,is] = [from,to].map(amount=>Number(amount.replace(/\D/g,'')));
      const short = amount => amount<1e6 ? '$'+Math.round(amount/1e3)+'K' : '$'+(amount/1e6).toFixed(2)+'M';
      assert.match(text.replace(/\s+/g,' '),new RegExp('Before \\'+short(was)+' Now \\'+short(is)));
      const [a,b] = await result.locator('dd').evaluateAll(all=>all.map(e=>parseFloat(getComputedStyle(e,'::before').width)));
      assert.ok(Math.abs(a/b-was/is)<.01,'The bars match the amounts: '+[a,b]);
      assert.match(text,basis==='Future' ? /in future dollars/ : /in today’s dollars/);
      assert.equal((await panel.innerText()).split(short(is-was)+' more').length,2,'State the gain once');
    }
    assert.doesNotMatch(await panel.innerText(),/None → None|Difference|First year with a shortfall|starting point/i);

    // One edit has nothing to separate. Two can be tested alone.
    const alone = panel.getByRole('button',{name:/^Test this change alone/});
    assert.equal(await alone.count(),0);
    await edit('Age you retire','62');
    await review.getByText('60 → 62').waitFor();
    assert.equal(await alone.count(),2);
    const ages = review.locator('.change-row').filter({hasText:'Age you retire'});
    const inputs = await field(growth).inputValue();
    await ages.getByRole('button',{name:/^Test this change alone/}).click();
    assert.match(await ages.innerText(),/On its own.*in today’s dollars.*Your plan is unchanged/s);
    assert.equal(await field(growth).inputValue(),inputs);

    // Undo one edit and keep the other. Redo brings it back.
    await ages.getByRole('button',{name:/^Undo/}).press('Enter');
    await review.getByText(/Undid “Age you retire”/).waitFor();
    assert.equal(await field('Age you retire').inputValue(),'60');
    assert.equal(await field(growth).inputValue(),'6.2');
    assert.ok(await panel.evaluate(e=>e.contains(document.activeElement)),'Keep keyboard focus in the panel');
    await button('Redo that change').click();
    assert.equal(await field('Age you retire').inputValue(),'62');
    await button('Undo all edits').press('Enter');
    await result.getByText(/Edits apply now/).waitFor();
    assert.equal(await field('Age you retire').inputValue(),'60');
    assert.equal(await field(growth).inputValue(),'5.5');
    assert.ok(await panel.evaluate(e=>e.contains(document.activeElement)),'Keep keyboard focus in the panel');

    // Against the last save, edits are undone one at a time.
    await edit(growth,'6');
    await panel.getByLabel('Compare with').selectOption('saved');
    assert.match(await result.innerText(),/Last save\s+\$2\.21M\s+Now/);
    assert.equal(await button('Undo all edits').count(),0);
    await review.getByRole('button',{name:/^Undo/}).click();
    assert.equal(await field(growth).inputValue(),'5.5');

    // A linked pair is one edit. An edit that leaves a shortfall says when.
    await edit(/Yearly everyday spending/,'200000');
    assert.ok(await field(/Yearly everyday spending/).evaluate(e=>e.scrollWidth<=e.clientWidth),'Show all six digits');
    await result.getByText(/You’d first fall short in 20\d\d \(age \d\d\)\./).waitFor();
    await inView(panel,result);
    assert.deepEqual(await saved(),original,'Nothing here saves the plan');

    // Shift+Tab never leaves a focused entry behind the result.
    await review.getByRole('button').last().focus();
    for (let i=0;i<16;i++) {
      await page.keyboard.press('Shift+Tab');
      const hidden = await page.evaluate(()=>{
        const e=document.activeElement, r=document.querySelector('.changes-result');
        if (!e.closest('.quick-controls,.baseline-controls')) return '';
        return e.getBoundingClientRect().top<r.getBoundingClientRect().bottom-1 ? e.outerHTML.slice(0,120) : '';
      });
      assert.equal(hidden,'');
    }
    await page.close();
  }

  async function household() {
    const {page,panel,field,edit,result,review} = await open(pair,{width:1430,height:732});
    const row = await place(panel,field('Primary retires at'));
    await edit('Spouse retires at','64');
    await result.getByText(/(more|less)$/).waitFor();
    assert.match(await result.innerText(),/through 2066 \(ages 92 \/ 90\)/);
    assert.equal(await place(panel,field('Primary retires at')),row);
    await inView(panel,result);
    // The longest result, a shortfall that an edit removes, fits the same space.
    await edit(/Yearly everyday spending/,'900000');
    await result.getByText(/You’d first fall short in/).waitFor();
    assert.equal(await place(panel,field('Primary retires at')),row);
    await panel.getByRole('button',{name:'Start comparing from here'}).click();
    assert.ok(await panel.evaluate(e=>e.contains(document.activeElement)),'Keep keyboard focus in the panel');
    await edit(/Yearly everyday spending/,'70000');
    await result.getByText(/Before, you’d fall short at ages \d\d \/ \d\d\./).waitFor();
    assert.equal(await place(panel,field('Primary retires at')),row);
    await panel.getByRole('button',{name:'Start comparing from here'}).click();
    await edit('Spouse retires at','62');
    await edit('Primary retires at','61');
    await review.locator('.change-row').filter({hasText:'Spouse'}).getByRole('button',{name:/^Undo/}).click();
    assert.equal(await field('Spouse retires at').inputValue(),'64');
    assert.equal(await field('Primary retires at').inputValue(),'61');
    await page.close();
  }

  async function phone() {
    const {page,panel,edit,result} = await open(plan,{width:390,height:844});
    await edit(growth,'6.2');
    await result.getByText(/more$/).waitFor();
    await panel.evaluate(e=>{e.scrollTop=e.scrollHeight;});
    await inView(panel,result);
    await inView(panel,panel.getByRole('button',{name:'Close',exact:true}));
    const [a,b] = [await panel.boundingBox(),await result.boundingBox()];
    assert.ok(b.height<=a.height/2,'Leave at least half the panel for the entries');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    // Sideways there is no room to hold the result still.
    await page.setViewportSize({width:740,height:390});
    assert.equal(await result.evaluate(e=>getComputedStyle(e).position),'static');
    await page.close();
  }

  async function largerText() {
    const {page,panel,edit,result} = await open(plan,{width:1536,height:780},'extra');
    await edit(growth,'6.2');
    await result.getByText(/more$/).waitFor();
    await inView(panel,result);
    assert.equal(await panel.evaluate(e=>e.scrollWidth-e.clientWidth),0);
    await page.close();
  }

  try {
    const only = process.argv[2];
    const parts = {laptop,household,phone,largerText};
    for (const [name,run] of Object.entries(parts)) if (!only || only===name) await run();
    assert.deepEqual(errors,[]);
    console.log('Quick edits result, dollars, undo and focus passed'+(only ? ' for '+only : ''));
  } finally {await browser.close();}
}
check().catch(e=>{console.error(e);process.exitCode=1;});
