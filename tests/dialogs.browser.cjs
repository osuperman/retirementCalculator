// Every pop-up window looks and closes the same way. Run after npm run build.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage, openPageSection } = require('./menu-helpers.cjs');

const button = (root,name)=>root.getByRole('button',typeof name==='string' ? {name,exact:true} : {name});
const plan = async (page,name)=>{ await page.locator('#plan-actions-trigger').click(); await button(page.locator('.scenario-menu'),name).click(); };
const help = async (page,name)=>{ await page.locator('#planner-help-trigger').click(); await button(page.locator('.help-options'),name).click(); };
const debts = async page=>{
  await openPlannerPage(page,'Spending','Edit my plan');
  const section = page.locator('summary:visible,button:visible').filter({hasText:/^Debts and loans/}).first();
  await section.click();
};
const detailed = async page=>{
  await openPlannerPage(page,'Simulate different markets','What if?');
  await button(page,'More detailed tests').click();
};

// form: ends with Cancel. outside: a click outside may close it. back: where the keyboard returns.
const windows = [
  {title:'Import a plan', open:page=>plan(page,'Import a plan'), form:true, back:'#plan-actions-trigger'},
  {title:'Save a new plan', open:page=>plan(page,/^Save a copy/), form:true, back:'#plan-actions-trigger'},
  {title:'Back up or restore everything', open:page=>plan(page,'Back up or restore everything'), back:'#plan-actions-trigger'},
  {title:'Financial glossary', open:page=>help(page,/^Glossary/), outside:true, back:'#planner-help-trigger'},
  {title:'Explain my numbers', open:page=>help(page,'Explain my numbers'), back:'#planner-help-trigger'},
  {title:'Reading preferences', open:page=>help(page,'Reading preferences'), back:'#planner-help-trigger'},
  {title:'Retirement questions', open:page=>help(page,'Retirement questions'), back:'#planner-help-trigger'},
  {title:'More detailed tests', open:page=>detailed(page), back:'[data-jump=detailed-tests] > .section-row'},
];

async function check(size) {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:size,hasTouch:size.width<700,isMobile:size.width<700,reducedMotion:'reduce'});
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('http://localhost/**',route=>{
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    await page.locator('#planner-sidebar').waitFor();
    const looks = {};
    for (const item of windows) {
      const dialog = page.locator('dialog[open]').filter({has:page.getByRole('heading',{level:2,name:item.title})});
      const closed = async how=>{
        await dialog.waitFor({state:'detached'});
        assert.ok(await page.locator(item.back).evaluate(el=>el===document.activeElement),item.title+' loses the keyboard after '+how);
      };
      await item.open(page);
      await dialog.waitFor();
      looks[item.title] = await dialog.evaluate(el=>{
        const head = el.querySelector('.dialog-heading'), title = head.querySelector('h2'), css = getComputedStyle(head);
        const close = head.querySelector('button');
        return {background:css.backgroundColor, title:getComputedStyle(title).fontSize+getComputedStyle(title).color,
          corner:getComputedStyle(el).borderRadius, close:close && close.textContent+getComputedStyle(close).borderColor,
          fits:el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().bottom<=innerHeight+1};
      });
      assert.ok(looks[item.title].fits,item.title+' fits the window');
      assert.equal(await button(dialog,'Close').count(),item.form?0:1,item.title);
      await page.keyboard.press('Escape');
      await closed('Escape');
      await item.open(page);
      await button(dialog,item.form?'Cancel':'Close').click();
      await closed('its button');
      await item.open(page);
      await page.mouse.click(3,3);
      if (item.outside) await closed('a click outside');
      else {
        assert.ok(await dialog.isVisible(),item.title+' closed on a click outside');
        await page.keyboard.press('Escape');
        await dialog.waitFor({state:'detached'});
      }
    }
    for (const key of ['background','title','corner']) assert.equal(new Set(Object.values(looks).map(look=>look[key])).size,1,key);
    assert.equal(new Set(Object.values(looks).map(look=>look.close).filter(Boolean)).size,1,'Close buttons');

    // A stray click must never erase what someone pasted.
    await plan(page,'Import a plan');
    const settings = page.getByLabel('Settings to import');
    assert.ok(await settings.evaluate(el=>el===document.activeElement));
    await settings.fill('Current age: 58');
    await page.mouse.click(3,3);
    assert.equal(await settings.inputValue(),'Current age: 58');
    await button(page.locator('dialog[open]'),'Cancel').click();

    await debts(page);
    const add = button(page,'+ Add loan or card');
    await add.click();
    const debt = page.locator('dialog[open]').filter({has:page.getByRole('heading',{level:2,name:'Add a debt or payment'})});
    await debt.waitFor();
    await page.keyboard.press('Escape');
    await debt.waitFor({state:'detached'});
    assert.ok(await add.evaluate(el=>el===document.activeElement));

    // A link opens the window at its settings, a mistake in a closed section can be reached,
    // and Back closes the window without locking the planner or losing the entry.
    await openPlannerPage(page,'Simulate different markets','What if?');
    await openPageSection(page,'Adjust market assumptions');
    const tests = page.locator('dialog.risk-dialog'), swing = tests.locator('[name=bondVol]');
    await tests.locator('summary:focus').filter({hasText:'Adjust market assumptions'}).waitFor();
    await tests.getByLabel('Use the growth and market swings in my plan').uncheck();
    await swing.fill('200');
    await tests.locator('[data-jump=market-settings] > summary').click();
    await swing.waitFor({state:'hidden'});
    await button(tests,'Run the detailed tests').click();
    await tests.locator('[name=bondVol]:focus').waitFor();
    await page.goBack();
    await tests.waitFor({state:'detached'});
    await detailed(page);
    assert.equal(await swing.inputValue(),'200');
    await page.keyboard.press('Escape');

    assert.deepEqual(errors,[]);
    console.log(size.width+'px: '+windows.length+' windows open, close and return the keyboard the same way');
  } finally { await browser.close(); }
}

Promise.all([check({width:1536,height:780}),check({width:390,height:844})]).catch(error=>{console.error(error);process.exitCode=1;});
