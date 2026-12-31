// Run against the local production build with the built-in sample and a fictional couple.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage, openPageSection } = require('./menu-helpers.cjs');

async function checkFindChanges(page, frame, resize) {
  const panel = page.locator('.dc-panel');
  const controls = panel.locator('.dc-controls');
  const results = panel.locator('.dc-results');
  const preview = results.locator('.dc-highlight');
  const table = results.getByRole('region',{name:'Compare outcomes'});
  const chart = results.locator('.dc-path');
  const submit = controls.getByRole('button',{name:'Find changes'});
  const priorities = 'Your priorities', optimize = 'Find the smallest changes', ideas = 'Scenario ideas';
  const tab = name=>panel.locator('.page-tabs').getByRole('tab',{name,exact:true});
  const search = async()=>{ await submit.press('Enter'); await table.waitFor(); await frame(); };
  const focused = async control=>assert.ok(await control.evaluate(el=>el===document.activeElement &&
    el.matches(':focus-visible') && getComputedStyle(el).outlineStyle!=='none'));

  await resize(1789,909);
  await openPlannerPage(page,'Find changes to try','What if?');
  await panel.locator('.dc-priority').waitFor();
  const originalHead = await panel.locator('.dc-head').boundingBox();
  for (const name of [optimize,ideas,priorities]) {
    await openPageSection(page,name);
    assert.equal(await tab(name).getAttribute('aria-selected'),'true');
  }
  assert.equal((await panel.locator('.dc-head').boundingBox()).height,originalHead.height);
  assert.equal(await panel.locator('.dc-head + section').evaluate(el=>getComputedStyle(el).marginTop),'8px');

  // A hidden page may remember the last manual choice. A fresh search must still open its own tab.
  for (const name of [priorities,ideas,optimize,optimize]) {
    await tab(ideas).press('Enter');
    await openPlannerPage(page,'Summary');
    await page.keyboard.press('Control+k');
    const dialog = page.locator('.planner-search');
    await dialog.getByRole('combobox').fill(name);
    await dialog.getByRole('option').filter({hasText:'Find changes to try'}).getByText(name,{exact:true}).click();
    await panel.waitFor();
    assert.equal(await tab(name).getAttribute('aria-selected'),'true');
  }

  const empty = panel.locator('.dc-empty');
  await empty.waitFor();
  // Give the worker enough combinations for a keyboard cancellation.
  const limits = controls.locator('.dc-limits input');
  for (const field of await limits.all()) await field.fill(await field.getAttribute('max'));
  await submit.press('Enter');
  const cancel = controls.getByRole('button',{name:'Cancel'});
  await cancel.waitFor();
  assert.ok(await empty.isHidden());
  await page.keyboard.press('Tab');
  await focused(cancel);
  await page.keyboard.press('Space');
  await empty.waitFor();
  for (const field of await limits.all()) await field.fill('0');
  await search();
  await results.getByText(/Try allowing a larger change/).waitFor();
  assert.equal(await table.getByRole('button').count(),0);
  await controls.locator('[name=delay]').fill('2');
  assert.ok(await results.isHidden());
  await controls.locator('[name=claim]').fill('2');
  await search();

  for (const name of [optimize,ideas]) {
    if (name===ideas) await tab(ideas).press('Enter');
    await preview.waitFor();
    assert.ok((await panel.locator('.dc-head').boundingBox()).height<originalHead.height);
    const rows = ()=>table.locator('tr').evaluateAll(items=>items.map(el=>el.getBoundingClientRect().top+scrollY));
    const before = await rows();
    assert.ok(before.slice(1).every((top,i)=>Math.abs(top-before[i]-45)<1));
    const options = await table.getByRole('button').all();
    assert.ok(options.length>1);
    for (const keyboard of [false,true]) {
      for (const choice of options) {
        if (keyboard) { await choice.press('Enter'); await focused(choice); }
        else await choice.click();
        assert.equal(await choice.getAttribute('aria-pressed'),'true');
        assert.equal(await preview.locator('h3').textContent(),await choice.textContent());
        assert.match(await preview.getByRole('status').innerText(),/Preview only/);
        assert.deepEqual(await rows(),before);
      }
    }
    assert.ok(await preview.evaluate(el=>el.getBoundingClientRect().top>0 && el.getBoundingClientRect().bottom<innerHeight));
    const figures = await table.innerText();
    assert.match(figures,/Today’s dollars/);
    for (const basis of ["Today's dollars",'Future dollars']) {
      await page.locator('.dollar-switch:visible').getByText(basis).click();
      assert.ok((await chart.locator('.option-chart-head').innerText()).toLowerCase().includes(basis.toLowerCase().replace("'",'’')));
      assert.equal(await table.innerText(),figures);
    }
    // 894 × 454 approximates a laptop at 200% zoom.
    for (const [width,height] of [[1536,780],[1280,720],[1440,1100],[1024,768],[375,812],[894,454],[1789,909]]) {
      await resize(width,height);
      const grid = await table.boundingBox();
      assert.ok((await preview.boundingBox()).y < grid.y && grid.y < (await chart.boundingBox()).y);
      if (width>=1536) assert.ok(await table.evaluate(el=>el.scrollWidth<=el.clientWidth));
      if (name===optimize) assert.equal((await controls.boundingBox()).x < grid.x-100,width>=1536);
    }
  }

  await page.locator('#planner-help-trigger').press('Enter');
  await page.getByRole('button',{name:'Reading preferences'}).press('Enter');
  await page.getByRole('button',{name:'Extra large'}).click();
  await page.getByRole('checkbox',{name:/Give controls more room/}).check();
  await page.getByRole('checkbox',{name:/Increase contrast/}).check();
  await page.keyboard.press('Escape');
  await resize(375,812);
  assert.ok(await preview.isVisible());
  await page.emulateMedia({media:'print'});
  assert.ok(await chart.isVisible() && await table.isVisible());
  await page.emulateMedia({media:'screen'});

  const { startPlan } = await import('../src/ui/startPlan.js');
  const { setBudget } = await import('../src/finance/lifestyle.js');
  const { readingKey } = await import('../src/ui/readingPreferences.js');
  const { STORE_KEY } = await import('../src/ui/scenarioStore.js');
  const ages = {currentAge:48,retirementAge:60,planThroughAge:95};
  const inputs = startPlan(ages,{...ages,currentAge:50,retirementAge:64});
  Object.assign(inputs.couple.primary,{name:'Taylor',ssIncome:21000,ssAge:65,salaryIncome:76000});
  Object.assign(inputs.couple.spouse,{name:'Robin',ssIncome:17500,ssAge:67});
  inputs.couple.shared = setBudget({...inputs.couple.shared,balanceCash:2200000},{enabled:true,level:'desired',
    simpleAnnual:72000,items:[{label:'Groceries',essential:3200,desired:5600,from:null,to:null}],phases:[]});
  await page.evaluate(([key,readingKey,inputs])=>{
    localStorage.removeItem(readingKey);
    localStorage.setItem(key,JSON.stringify({version:1,activeScenarioId:'test',
      scenarios:[{id:'test',name:'Taylor and Robin plan for retirement together',inputs}]}));
  },[STORE_KEY,readingKey,inputs]);
  await page.reload();
  await resize(1536,780);
  await openPlannerPage(page,'Find changes to try','What if?');
  await tab(optimize).press('Enter');
  await search();
  assert.match(await results.innerText(),/already meets your goal/);
  const owner = controls.getByLabel('Whose dates can move?');
  await owner.press('ArrowDown');
  await focused(owner);
  await empty.waitFor();
  await search();
  assert.match(await results.innerText(),/Dates apply to Robin/);
  await table.getByRole('button',{name:'Claim at 68',exact:true}).press('Enter');
  const store = ()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),STORE_KEY);
  const original = await store();
  const apply = preview.getByRole('button',{name:'Apply to current plan'});
  await apply.press('Enter');
  await page.getByRole('dialog',{name:'Confirm change'}).getByRole('button',{name:'Cancel'}).press('Enter');
  await focused(apply);
  assert.deepEqual(await store(),original);
  await preview.getByRole('button',{name:'Save as new plan'}).click();
  const save = page.getByRole('dialog',{name:'Save a new plan'});
  await save.getByLabel('Plan name').fill('Alternate dates');
  await save.getByRole('button',{name:'Save plan'}).click();
  await save.waitFor({state:'hidden'});
  const saved = await store();
  assert.equal(saved.activeScenarioId,'test');
  assert.equal(saved.scenarios[1].name,'Alternate dates');
  assert.deepEqual(saved.scenarios.map(plan=>plan.inputs.couple.spouse.ssAge),[67,68]);
  await openPlannerPage(page,'Quick edits','Edit my plan');
  const age = page.locator('.changes-panel input[type=number]').first();
  await age.press('ArrowUp');
  await age.press('Tab');
  await page.locator('.save-state[data-dirty=true]').waitFor();
  await tab(optimize).press('Enter');
  assert.ok(await empty.isHidden());
  await page.locator('.sidebar-collapse').click();
  await page.locator('.changes-heading button').click();
  await empty.waitFor();
  await search();
  await page.evaluate(()=>window.scrollTo(0,document.querySelector('.dc-controls').getBoundingClientRect().top+scrollY));
  await frame();
  const header = page.locator('.planner-header');
  assert.ok((await controls.boundingBox()).y>=(await header.boundingBox()).height);
  // History now sits by the page title. Force an extra line even when this
  // plan name and save controls all fit in the shorter white header.
  const wrap=await page.addStyleTag({content:'.planner-header .plan-selectors {flex-basis:100% !important}'});
  await frame();
  const wrapped=await header.boundingBox();
  assert.ok(wrapped.height>70 && (await controls.boundingBox()).y>=wrapped.height);
  await wrap.evaluate(el=>el.remove());
}

async function check() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1789,height:909}, reducedMotion:'reduce'});
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('http://localhost/**', route=>{
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    const open = name=>openPlannerPage(page,name,'What if?');
    const frame = ()=>page.evaluate(async()=>{
      await document.fonts.ready;
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    });
    const visible = selector=>page.locator(selector+':visible').first();
    const box = selector=>visible(selector).boundingBox();
    const resize = async(width,height)=>{
      await page.setViewportSize({width,height});
      await frame();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    };

    await open('Retirement age & spending');
    await frame();
    const item = page.locator('.workspace-nav-pages [aria-current=page]');
    assert.ok(await item.evaluate(el=>getComputedStyle(el).fontWeight===
      getComputedStyle(el.closest('.workspace-nav-pages').querySelector('button:not([aria-current])')).fontWeight));
    const positions = ()=>page.locator('.scenario-grid tbody tr:not(.scenario-desktop)')
      .evaluateAll(rows=>rows.map(el=>el.getBoundingClientRect().top+scrollY));
    const before = await positions();
    const cells = page.locator('.scenario-cell:not(.is-current)');
    const previews = page.locator('.scenario-focus:visible');
    assert.equal(await previews.count(),1);
    assert.equal(await previews.getByRole('button',{name:'Close comparison'}).count(),0);
    await cells.first().click();
    await cells.nth(1).press('Enter');
    assert.deepEqual(await positions(),before);
    assert.equal(await cells.nth(1).getAttribute('aria-pressed'),'true');
    assert.equal(await previews.count(),1);
    await previews.getByRole('button',{name:'Close comparison'}).press('Enter');
    assert.ok(await cells.nth(1).evaluate(el=>el===document.activeElement));

    await resize(1280,720);
    await cells.first().press('Space');
    assert.equal(await previews.count(),1);
    assert.ok(await page.locator('.scenario-desktop .scenario-focus').isVisible());
    await resize(375,812);
    assert.equal(await previews.count(),1);
    assert.ok(await page.locator('.scenario-mobile .scenario-focus').isVisible());

    await resize(1536,780);
    await open('Market crash & other setbacks');
    await visible('.stress-empty').waitFor();
    const run = visible('.stress-setbacks form .primary-action');
    await run.click();
    await visible('.stress-first').waitFor();
    assert.equal(await page.locator('.stress-select:visible').count(),0);
    assert.ok((await box('.stress-results')).x>(await box('.stress-setbacks form')).x);
    assert.ok((await box('.stress-impact .option-chart')).y<(await box('.stress-numbers')).y);
    // The answer is on the road, and the current plan is the solid green line.
    const setback = visible('.stress-impact .option-chart');
    await setback.locator('.age-road').waitFor();
    assert.match(await setback.locator('.option-chart-head').innerText(),/The bar of ages shows/);
    const look = await setback.evaluate(root=>{
      const probe = document.createElement('i');
      const color = name=>{probe.style.color=`var(${name})`;return getComputedStyle(probe).color;};
      root.append(probe);
      const looks = selector=>[...root.querySelectorAll(selector)].map(path=>({stroke:getComputedStyle(path).stroke,dash:path.getAttribute('stroke-dasharray')}));
      // The current plan is drawn last, on top.
      const lines = looks('.account-graph .recharts-line-curve').reverse();
      const samples = looks('.option-value svg path');
      const result = {lines,samples,green:color('--chart-savings'),purple:color('--chart-comparison'),
        dashedGrid:root.querySelectorAll('.recharts-cartesian-grid line[stroke-dasharray]').length};
      probe.remove();
      return result;
    });
    assert.equal(look.lines.length,2);
    assert.deepEqual(look.lines[0],{stroke:look.green,dash:null});
    assert.deepEqual(look.samples,look.lines,'The list shows each line as it is drawn');
    assert.equal(look.lines[1].stroke,look.purple);
    assert.ok(look.lines[1].dash);
    assert.equal(look.dashedGrid,0);
    // Pointing at the graph lists each plan once, never the pale fill behind it.
    await setback.locator('.account-graph').scrollIntoViewIfNeeded();
    const graph = await setback.locator('.account-graph').boundingBox();
    await page.mouse.move(graph.x+graph.width/2,graph.y+graph.height/2,{steps:4});
    await setback.locator('.chart-tooltip').waitFor({timeout:5000});
    const named = await setback.locator('.chart-tooltip-row > span').allInnerTexts();
    const listed = await setback.locator('.option-value dt').allInnerTexts();
    assert.deepEqual(named.sort(),listed.sort());
    await page.locator('.stress-pick input:enabled:not(:checked)').first().check();
    await run.click();
    await visible('.stress-select select').selectOption({index:0});
    await visible('.stress-select button').waitFor();

    const findYears = async()=>{
      await page.keyboard.press('Control+k');
      const search = page.locator('.planner-search');
      await search.getByRole('combobox').fill('Retirement years');
      const option = search.getByRole('option').filter({hasText:'Retirement years'}).filter({hasText:'When to cut spending'});
      const more = search.locator('h3 button[aria-expanded=false],.search-more');
      while (!await option.count() && await more.count()) await more.first().click();
      return option;
    };
    await (await findYears()).click();
    await page.locator('.sg-years:focus').waitFor();
    // The rule runs along the top and its result fills the width below.
    const rule = await box('.sg-rule'), result = await box('.sg-results');
    assert.ok(Math.abs(result.x-rule.x)<=1 && result.y>=rule.y+rule.height);
    const edit = visible('.sg-rule input');
    await edit.press('ArrowUp');
    await visible('.sg-note').waitFor();
    await frame();
    const nav = page.getByRole('navigation',{name:'On this page'});
    const toggle = nav.getByRole('button',{name:'On this page',exact:true});
    await toggle.click();
    assert.equal(await nav.getByRole('button',{name:'Results',exact:true}).count(),0);
    await toggle.press('Escape');
    await open('Compare strategies');
    assert.equal(await (await findYears()).count(),0);
    await page.keyboard.press('Escape');
    await open('When to cut spending');
    await visible('.sg-note').waitFor();
    await visible('.sg-rule .primary-action').click();
    await visible('.sg-results').waitFor();
    await frame();
    await openPageSection(page,'Results');
    await page.locator('.sg-results:focus').waitFor();

    await open('Compare strategies');
    await visible('.planning-study form button').click();
    const picker = visible('.planning-preview select');
    await picker.selectOption({index:1});
    const label = await picker.locator('option:checked').textContent();
    assert.equal(await visible('.planning-selected th').textContent(),label+' (selected for comparison)');
    assert.ok((await box('.planning-deltas')).x>(await box('.planning-preview label')).x);

    await open('Simulate different markets');
    await page.getByRole('button',{name:'Run 500 market tests',exact:true}).click();
    await visible('.risk-summary[aria-live=polite]').waitFor({timeout:90000});
    await frame();
    // The answer first, then the chart, then the three amounts.
    const chartTop = (await box('.risk-chart')).y;
    assert.ok((await box('.risk-summary')).y<chartTop && (await box('.risk-results')).y>chartTop);
    await page.getByText('How much would each change help?',{exact:true}).waitFor({timeout:120000});
    assert.equal((await box('.risk-chart')).y,chartTop);
    assert.ok((await box('.risk-assumptions')).y>chartTop);
    assert.equal(await visible('.risk-methodology').getAttribute('open'),null);
    await resize(1440,1100);
    await checkFindChanges(page, frame, resize);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
