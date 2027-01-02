// Check the built planner using only fictitious plans in isolated browser contexts.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage } = require('./menu-helpers.cjs');

async function run() {
  const { startPlan } = await import('../src/ui/startPlan.js');
  const { STORE_KEY } = await import('../src/ui/scenarioStore.js');
  const ages = {currentAge:45, retirementAge:60, planThroughAge:95};
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const couple of [false,true]) {
      const inputs = startPlan(ages,couple ? ages : undefined);
      const owner = couple ? 'spouse' : 'individual';
      const plan = couple ? inputs.couple.shared : inputs;
      const person = couple ? inputs.couple.spouse : inputs;
      Object.assign(plan,{projectionStartYear:2026,baseExpenses:50000,balanceCash:2000000});
      if (couple) Object.assign(inputs.couple.primary,{name:'Sam',healthcarePre65:10000,healthcarePost65:5800});
      Object.assign(person,{healthcarePre65:12000,medicareStartMonth:7});
      if (couple) person.name='Lee';
      const viewport = couple ? {width:375,height:812} : {width:1536,height:780};
      const page = await browser.newPage({viewport,reducedMotion:'reduce'});
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('http://localhost/**',route=>{
        const path = new URL(route.request().url()).pathname;
        return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
      });
      await page.addInitScript(([key,inputs])=>{
        if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({
          version:1,activeScenarioId:'test',scenarios:[{id:'test',name:'Example',inputs}],
        }));
      },[STORE_KEY,inputs]);
      await page.goto('http://localhost/');
      const coverage=page.locator('.coverage-review');
      const openCoverage=()=>page.locator('.coverage-toggle').press('Enter');
      const check=coverage.locator('li').filter({hasText:'Healthcare before and after Medicare starts'});
      const gap=couple ? /Lee.*Costs with Medicare from July 2046/ : /Costs with Medicare from July 2046/;
      const area=page.locator('.retirement-healthcare [data-review-owner='+owner+']');
      const field=area.locator('[data-review-field=healthcarePost65] input');
      const focused=area.locator('[data-review-field=healthcarePost65] input:focus');
      await openCoverage();
      assert.match(await check.innerText(),/Partly entered/);
      await check.getByRole('button',{name:gap}).press('Enter');
      await focused.waitFor();
      assert.equal(await field.inputValue(),'');
      assert.equal(await area.locator('[data-review-field=healthcarePre65] input').inputValue(),'12000');

      const report=()=>openPlannerPage(page,'Projected healthcare costs','Tax & healthcare projections');
      await report();
      const warning=page.locator('.cost-missing');
      await page.getByRole('tab',{name:'Before and after Medicare',exact:true}).click();
      assert.match(await warning.innerText(),/blank amount as \$0/);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await warning.getByRole('button',{name:gap}).click();
      await focused.waitFor();
      await field.fill('0');
      await field.press('Tab');
      assert.equal(await field.inputValue(),'0');
      assert.match(await page.locator('[data-settings-title="Healthcare in retirement"] .section-heading').innerText(),/\$0( a year)? with Medicare/);
      await page.locator('.plan-save').getByRole('button',{name:'Save changes',exact:true}).click();
      await page.waitForFunction(([key,pair])=>{
        const stored=JSON.parse(localStorage.getItem(key)).scenarios[0].inputs;
        return (pair?stored.couple.spouse:stored).healthcarePost65Zero;
      },[STORE_KEY,couple]);
      await page.reload();
      await openCoverage();
      assert.equal(await check.locator('strong').innerText(),'Entered');
      await page.keyboard.press('Escape');
      await page.locator('.coverage-toggle:focus').waitFor();
      await report();
      await page.locator('.cost-metrics:visible').waitFor();
      assert.equal(await warning.count(),0);
      await openPlannerPage(page,'Enter healthcare costs','Edit my plan');
      assert.equal(await field.inputValue(),'0');
      await field.fill('');
      await field.press('Tab');
      await report();
      await warning.getByRole('button',{name:gap}).waitFor();
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally { await browser.close(); }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
