// Run against the local production build in isolated browser storage.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage, openSection } = require('./menu-helpers.cjs');

async function check() {
  const { startPlan } = await import('../src/ui/startPlan.js');
  const { STORE_KEY } = await import('../src/ui/scenarioStore.js');
  const ages = {currentAge:45,retirementAge:60,planThroughAge:95};
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors = [];
  try {
    async function open(inputs) {
      const page = await browser.newPage({viewport:{width:1536,height:780},reducedMotion:'reduce'});
      page.on('pageerror',error=>errors.push(error.message));
      page.setDefaultTimeout(15000);
      await page.route('http://localhost/**', route=>{
        const path = new URL(route.request().url()).pathname;
        return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
      });
      if (inputs) await page.addInitScript(([key,inputs])=>{
        localStorage.setItem(key,JSON.stringify({version:1,activeScenarioId:'test',
          scenarios:[{id:'test',name:'Test spending',inputs}]}));
      },[STORE_KEY,inputs]);
      await page.goto('http://localhost/');
      return page;
    }
    const blank = await open();
    for (const [key,value] of Object.entries(ages))
      await blank.locator('[name="primary'+key+'"]').fill(String(value));
    await blank.getByText(/Continue to Basics/).click();
    const comparison='Retirement age & spending';
    const markets='Simulate different markets';
    const setbacks='Market crash & other setbacks';
    const review=blank.locator('.preview-note:visible').getByRole('button',{name:/Review everyday costs/});
    for (const title of [comparison,markets,setbacks]) {
      await openPlannerPage(blank,title,'What if?');
      await review.waitFor();
      assert.equal(await blank.locator('.scenario-grid:visible,.risk-analysis:visible,.stress-lab:visible').count(),0);
    }
    await review.press('Enter');
    await blank.getByRole('button',{name:'Confirm $0 a year',exact:true}).click();
    await openPlannerPage(blank,comparison,'What if?');
    await blank.locator('.scenario-grid').waitFor();
    assert.equal(await blank.locator('.scenario-grid thead th').count(),2);
    await openPlannerPage(blank,markets,'What if?');
    await blank.getByRole('button',{name:'Run 500 market tests'}).click();
    await blank.locator('.risk-summary:visible').waitFor();
    assert.doesNotMatch(await blank.locator('.risk-results:visible').first().innerText(),/ran out before/);
    await openPlannerPage(blank,'Summary');
    const rate=blank.locator('.compact-metric:visible').filter({hasText:'First-year withdrawal rate'});
    assert.equal(await rate.locator('strong').innerText(),'Unavailable');
    await rate.locator('summary').press('Enter');
    await rate.getByRole('button',{name:/Show the numbers/}).press('Enter');
    assert.equal(await blank.locator('dialog.explain-numbers .explain-result strong').innerText(),'Unavailable');
    await blank.close();

    const partial=await open({...startPlan(ages),balanceCash:2000000,healthcarePre65:12000,healthcarePost65:6000});
    const dialog=partial.locator('dialog.planner-tool[open]');
    async function questions() {
      await partial.locator('#planner-help-trigger').press('Enter');
      await partial.getByRole('button',{name:'Retirement questions',exact:true}).press('Enter');
    }
    async function checkMissingCosts(name) {
      await dialog.getByRole('button',{name}).press('Enter');
      assert.match(await dialog.locator('.question-test').innerText(),/Everyday retirement costs are missing/);
      assert.equal(await dialog.locator('form.question-test').count(),0);
    }
    await questions();
    await checkMissingCosts(/Can I give money to my family now/);
    await dialog.getByRole('button',{name:/All questions/}).press('Enter');
    await checkMissingCosts(/What if I live to 100/);
    await dialog.getByRole('button',{name:/Review everyday costs/}).press('Enter');
    const editor=partial.locator('.rb-editor:visible');
    const field=name=>editor.getByLabel(name,{exact:true});
    const categories=editor.getByRole('button',{name:'Edit categories',exact:true});
    const done=()=>editor.locator('dialog[open]').getByRole('button',{name:'Done',exact:true}).click();
    await categories.press('Enter');
    await field('Category 1').selectOption('Groceries');
    await editor.locator('[data-budget-field=essential][data-budget-index="0"]').fill('850');
    await field('When, Groceries, category 1').selectOption('Starting at an age');
    await field('From age 1').fill('96');
    assert.match(await editor.locator('.rb-age-warning').innerText(),/Groceries.*96.*95/);
    await editor.getByRole('button',{name:'Edit ages'}).press('Enter');
    assert.ok(await field('From age 1').evaluate(el=>el===document.activeElement));
    assert.match(await editor.locator('.rb-coverage').innerText(),/No everyday costs/);
    await done();
    assert.match(await categories.innerText(),/Check ages/);
    const compare=editor.getByRole('button',{name:'Compare 500 markets'});
    assert.equal(await compare.count(),0);
    await categories.click();
    await field('From age 1').fill('60');
    await done();
    await compare.waitFor();
    assert.equal(await editor.locator('.rb-age-warning').count(),0);
    await editor.getByRole('button',{name:'Apply budget',exact:true}).click();
    await questions();
    await dialog.getByRole('button',{name:/What if I live to 100/}).press('Enter');
    await dialog.getByRole('button',{name:'Compare through age 100'}).press('Enter');
    await dialog.locator('form.question-test [role=status]').waitFor();
    await partial.close();

    const inputs={...startPlan(ages),baseExpenses:30000,balanceCash:2000000};
    const page=await open(inputs);
    await openPlannerPage(page,setbacks,'What if?');
    const stress=page.locator('.stress-lab:visible');
    await stress.getByRole('tab',{name:'Test a range',exact:true}).click();
    const select=stress.getByLabel('What should vary?');
    await select.selectOption('benefits');
    const form=stress.locator('form.stress-extra');
    const from=form.getByLabel('From',{exact:true});
    await from.fill('5');
    await form.getByLabel('First year').fill('2035');
    const run=form.getByRole('button',{name:'Test range',exact:true});
    await run.press('Enter');
    const result=stress.locator('.stress-results');
    await result.getByRole('status').filter({hasText:'No Social Security payments to reduce'}).waitFor();
    assert.doesNotMatch(await result.innerText(),/Largest setback|covered every bill/);
    await result.getByRole('button',{name:/Review income/}).press('Enter');
    await openSection(page,'Social Security');
    await page.getByRole('spinbutton',{name:/Yearly Social Security at full retirement age/}).first().fill('24000');
    await page.keyboard.press('Tab');
    await page.goBack();
    await select.waitFor();
    assert.equal(await select.inputValue(),'benefits');
    assert.equal(await from.inputValue(),'5');
    assert.equal(await result.count(),0);
    await run.press('Enter');
    await result.getByRole('status').filter({hasText:/Largest setback/}).waitFor();
    assert.match(await result.innerText(),/cuts starting in 2035/);
    const end=result.locator('tbody td:nth-child(5)');
    assert.notEqual(await end.first().innerText(),await end.last().innerText());
    await page.setViewportSize({width:375,height:812});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}

check().catch(error=>{console.error(error);process.exitCode=1;});
