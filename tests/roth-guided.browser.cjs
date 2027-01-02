// Run after npm run build with Playwright on NODE_PATH. The sample stays local.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage } = require('./menu-helpers.cjs');

async function checkSuggestedSchedule(page) {
  const {startPlan} = await import('../src/ui/startPlan.js');
  const {STORE_KEY} = await import('../src/ui/scenarioStore.js');
  const plan = {...startPlan({currentAge:60,retirementAge:60,planThroughAge:88}),
    balanceCash:450000,baseExpenses:50000,balanceTradIra:900000,cashStrategy:'preserveReserve',
    cashReserveFloor:20000,healthcarePre65:15000,pensionIncome:40000,pensionStartAge:60,
    ssAge:67,ssIncome:20000,filingStatus:'single',householdSize:1};
  page.setDefaultTimeout(10000);
  await page.addInitScript(([key,inputs])=>{
    if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({
      version:1,activeScenarioId:'example',scenarios:[{id:'example',name:'Example',inputs,isBase:false}],
    }));
  },[STORE_KEY,plan]);
  await page.goto('http://localhost/');
  await openPlannerPage(page,'Tax, Roth & HSA settings','Edit my plan');
  await page.locator('[data-section-row="Roth conversion settings"]').click();
  await page.getByRole('button',{name:'Compare Roth options'}).click();
  const view = page.locator('.rx-view:visible');
  await view.locator('.rx-choices label:has(:checked) .rx-match').waitFor();
  const name = await view.getByLabel('Schedule to review').inputValue();
  const amounts = await view.locator('.rys-list [data-money="transfer"]').allInnerTexts();
  assert.ok(amounts.length);
  await view.getByRole('button',{name:'See how I’d pay the tax'}).click();
  await view.locator('.rf-review').waitFor();
  await page.locator('.dollar-switch:visible').getByText("Today's dollars").click();
  await view.locator('.rf-review').waitFor();
  await view.getByRole('button',{name:'Apply to current plan'}).click();
  await page.getByRole('dialog',{name:'Confirm change'}).locator('.primary-action').click();
  await view.locator('.rx-outcome').getByText('Save changes').waitFor();
  await page.locator('#save-current-plan').click();
  await page.locator('.plan-save').getByText('All changes saved').waitFor();
  await page.reload();
  const saved = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs,STORE_KEY);
  assert.equal(saved.rothSchedule.name,name);
  await openPlannerPage(page,'Roth conversions','Tax & healthcare projections');
  // The road here is a picture. Nothing on it can be chosen.
  await view.locator('.age-road .road-plate').first().waitFor();
  assert.equal(await view.locator('.age-road :is(button,[aria-pressed])').count(),0);
  await view.getByRole('button',{name:'See my yearly conversions'}).click();
  await view.locator('.rys-list [data-money="transfer"]').first().waitFor();
  assert.deepEqual(await view.locator('.rys-list [data-money="transfer"]').allInnerTexts(),amounts);
  await page.close();
}

async function checkReserve(page) {
  const {zero} = await import('./fixtures.mjs');
  const {STORE_KEY} = await import('../src/ui/scenarioStore.js');
  const plan={...zero,projectionStartYear:2027,currentAge:55,retirementAge:55,planThroughAge:64,
    filingStatus:'single',baseExpenses:60000,balanceCash:240000,balanceTaxable:180000,balance401k:900000,
    cashStrategy:'preserveReserve',cashReserveFloor:50000,inflation:.03,cashReturn:.03,
    balanceInherited:300000,inheritedContractLabel:'Example School',inheritedPlanType:'403bTsa',inheritedDeathYear:2026,
    rothSchedule:{amounts:Object.fromEntries(Array.from({length:8},(_,i)=>[i+55,70000]))}};
  await page.addInitScript(([key,inputs])=>localStorage.setItem(key,JSON.stringify({
    version:1,activeScenarioId:'example',scenarios:[{id:'example',name:'Example',inputs,isBase:false}],
  })),[STORE_KEY,plan]);
  await page.goto('http://localhost/');
  await openPlannerPage(page,'Roth conversions','Tax & healthcare projections');
  const view=page.locator('.rx-view:visible');
  await view.getByRole('button',{name:'See my yearly conversions'}).click();
  await view.getByRole('button',{name:'See how I’d pay the tax'}).click();
  const outlook=view.locator('.rf-outlook');
  await outlook.getByRole('heading',{name:/reaches your reserve in 2029/}).waitFor();
  assert.match(await outlook.innerText(),/3% a year/);
  assert.match(await outlook.innerText(),/brokerage investments/);
  await outlook.getByRole('button',{name:/2029, age 57/}).press('Enter');
  assert.equal(await view.locator('.rf-picker select').inputValue(),'2029');
  assert.match(await view.locator('.rf-reserve').innerText(),/\$53,045/);
  await view.locator('.rf-picker select').selectOption('2032');
  const account='Inherited 403(b), Example School';
  assert.ok((await view.locator('.rf-review [aria-live]').innerText()).includes(account));
  await view.getByText('Funding for all years').click();
  assert.ok((await view.locator('.rf-years').innerText()).includes(account));
  assert.ok(!(await view.locator('.rf-years').innerText()).includes('$0 above target'));
  await page.setViewportSize({width:320,height:680});
  assert.ok(await outlook.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await page.close();
}

async function check() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const errors = [];
    const newPage = async () => {
      const page = await browser.newPage({viewport:{width:1366,height:850}});
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',route=>{
        const url = new URL(route.request().url());
        if (url.origin !== 'http://localhost') return route.abort();
        return route.fulfill({path:'dist'+(url.pathname==='/'?'/index.html':url.pathname)});
      });
      return page;
    };
    await checkSuggestedSchedule(await newPage());
    await checkReserve(await newPage());
    const page = await newPage();
    page.setDefaultTimeout(12000);
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    const sidebar = page.locator('#planner-sidebar');
    const button = (region, name) => region.getByRole('button',{name,exact:true});
    const view = page.locator('.rx-view:visible');
    const schedule = view.locator('.roth-year-schedule');
    const review = view.locator('.rf-review');
    const editor = view.locator('.roth-amount-editor');
    const exported = page.locator('#settings-export-textarea');
    const readPlan = async () => JSON.parse((await exported.inputValue()).split('Scenario data v2: ').at(-1));
    const fit = async stage=>{
      await page.evaluate(()=>document.fonts.ready);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth+1),
        stage+' overflows the page');
      assert.ok(await view.evaluate(element=>element.scrollWidth <= element.clientWidth+1),
        stage+' overflows the Roth panel');
    };
    const checkIcons = async () => {
      const icons = sidebar.locator('.planner-menu-pages .planner-menu-label svg:visible');
      await icons.first().waitFor();
      const menu = sidebar.locator('.planner-menu-pages:visible');
      assert.equal(await icons.count(),await menu.locator(':scope > .workspace-nav-group, :scope > .workspace-nav-row').count());
      assert.ok(await icons.evaluateAll(items=>items.every(icon=>icon.getAttribute('aria-hidden')==='true' &&
        icon.getBoundingClientRect().width >= 16)));
    };
    await button(sidebar,'Summary').waitFor();
    await checkIcons();
    const original = await readPlan();
    const unchanged = async () => assert.deepEqual(await readPlan(),original,'Only confirmed edits may change the plan');

    await openPlannerPage(page,'Tax, Roth & HSA settings','Edit my plan');
    await page.locator('[data-section-row="Roth conversion settings"]').click();
    const shortcut = page.locator('[data-settings-title="Roth conversion settings"]');
    await button(shortcut,'Edit yearly amounts').click();
    const entry = editor.getByLabel('Amount to convert',{exact:true});
    await entry.fill('4567');
    await button(editor,'Increase Amount to convert by $1,000').click();
    assert.equal(await entry.inputValue(),'5,567');
    await button(editor,'Decrease Amount to convert by $1,000').click();
    assert.equal(await entry.inputValue(),'4,567');
    await button(editor,'Not sure how much to try?').click();
    await button(view,'Return to my draft').click();
    assert.equal(await entry.inputValue(),'4,567');
    await unchanged();
    await button(editor,'Back to Roth options').click();
    await view.getByRole('button',{name:/^Compare Roth options/}).first().press('Enter');
    await schedule.getByRole('heading',{name:/How much would move each year/}).waitFor();
    const transfer = schedule.locator('.rys-list [data-money="transfer"]').first();
    const canReview = async () => await transfer.isVisible() &&
      await button(view,'See how I’d pay the tax').isVisible() && await button(view,'See how I’d pay the tax').isEnabled();
    // The ranker may keep the current plan first when the sample falls short.
    if (!await canReview()) {
      const options = view.getByLabel('Schedule to review').first();
      if (!await options.isVisible()) await view.getByText(/See all schedules|Compare all .*options/).first().click();
      await options.waitFor();
      const choices = await options.locator('option:not([disabled])').evaluateAll(list=>list.map(item=>item.value));
      for (const choice of choices) {
        if (/Open plan|Current plan|No conversions/i.test(choice)) continue;
        await options.selectOption(choice);
        if (await canReview()) break;
      }
    }
    await transfer.waitFor();
    await unchanged();
    await button(view,'See how I’d pay the tax').click();
    await review.getByRole('heading',{name:'How you’d pay the tax on Roth conversions'}).waitFor();
    await review.getByText('Funding for all years').click();
    await review.getByRole('region',{name:'Funding in each retirement year'}).waitFor();
    await unchanged();

    await page.setViewportSize({width:375,height:812});
    const toggle = sidebar.locator('.planner-menu-toggle');
    await toggle.click();
    await checkIcons();
    await page.keyboard.press('Escape');
    await sidebar.getByRole('dialog').waitFor({state:'hidden'});
    await fit('Annual funding');
    await button(review,'Back to comparison').click();
    await schedule.waitFor();
    await fit('Schedule comparison');
    await button(view,'Edit yearly amounts').click();
    const field = editor.getByLabel('Amount to convert',{exact:true});
    await button(editor,'Once').click();
    const firstYear = Number(await editor.getByLabel('Year to convert',{exact:true}).inputValue());
    const age = original.currentAge + firstYear - original.projectionStartYear;
    await field.fill('-100');
    await button(editor,'Preview taxes and healthcare').click();
    assert.equal(await field.getAttribute('aria-invalid'),'true');
    await field.fill('$10,000');
    await editor.getByRole('status').getByText(/You’re testing/).waitFor();
    await fit('Simple amount editor');
    await unchanged();
    await button(editor,'Preview taxes and healthcare').click();
    await schedule.waitFor();
    await button(view,'See how I’d pay the tax').click();
    await review.waitFor();
    await page.setViewportSize({width:320,height:680});
    await fit('Custom schedule review');
    await unchanged();

    await button(review,'Save a separate plan').click();
    const save = page.getByRole('dialog',{name:'Save a new plan'});
    await save.getByLabel('Plan name').fill('Roth preview');
    await button(save,'Save plan').click();
    await save.waitFor({state:'hidden'});
    await unchanged();

    const apply = button(review,'Apply to current plan');
    const confirm = page.getByRole('dialog',{name:'Confirm change'});
    await apply.click();
    await confirm.waitFor();
    await unchanged();
    await button(confirm,'Cancel').click();
    await confirm.waitFor({state:'detached'});
    await unchanged();
    await apply.click();
    await confirm.locator('button.primary-action').click();
    await confirm.waitFor({state:'detached'});
    await page.waitForFunction(()=>document.querySelector('#settings-export-textarea')?.value.includes('Applied strategy'));
    const updated = await readPlan();
    assert.equal(updated.rothSchedule.amounts[age],10000);
    assert.deepEqual({...updated,rothSchedule:original.rothSchedule}, {...original,rothSchedule:original.rothSchedule});
    await page.goBack();
    await page.goForward();
    await view.locator('.rx-start').waitFor();
    await button(view,'See my yearly conversions').click();
    await schedule.getByRole('heading',{name:'Compared with no conversions'}).waitFor();
    await button(view,'See how I’d pay the tax').click();
    await review.getByText(/same plan without conversions/).first().waitFor();
    assert.equal(await apply.count(),0);
    await fit('Current schedule review');
    await page.setViewportSize({width:1366,height:850});
    await openPlannerPage(page,'Tax, Roth & HSA settings','Edit my plan');
    await page.locator('[data-section-row="Roth conversion settings"]').click();
    await shortcut.waitFor();
    await page.goBack();
    await review.waitFor();
    assert.deepEqual(await readPlan(),updated);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
check().catch(error=>{ console.error(error); process.exitCode=1; });
