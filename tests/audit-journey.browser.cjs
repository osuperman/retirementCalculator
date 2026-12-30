// Run after npm run build. Uses only fictional inputs and isolated Chromium storage.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {openPlannerPage,openPageSection} = require('./menu-helpers.cjs');

// Spend first, increase spending 5% annually, then earn 1% on the remaining cash.
// Keep the unrounded balances $109,080, $97,444.80, $85,056.948 between years.
// There is no other income and cash interest stays below the standard deduction.
const expected = [
  ['2026','60','$12,000','$109,080'],
  ['2027','61','$12,600','$97,445'],
  ['2028','62','$13,230','$85,057'],
];
const button = (scope,name)=>scope.getByRole('button',{name,exact:true});

async function checkResults(page) {
  await openPlannerPage(page,'Summary');
  const panel = page.locator('.pv-panel:visible');
  await panel.getByText(/Annual figures in future dollars/).waitFor();
  for (const [year,age,spending,balance] of expected) {
    await panel.getByLabel('Portfolio detail year',{exact:true}).selectOption(year);
    await button(panel,'Review '+year+', age '+age).waitFor();
    assert.equal(await panel.locator('.pv-value').innerText(),balance,year+' summary');
    for (const [label,amount] of [
      ['Account withdrawals',spending],['Living expenses',spending],['Taxes','$0'],['Amount still needed','$0'],
    ]) {
      const field = panel.locator('dl > div:visible').filter({has:page.getByText(label,{exact:true})});
      assert.equal(await field.locator('dd').innerText(),amount,year+' '+label);
    }
  }
  await openPlannerPage(page,'Year by year','Timeline & results');
  await openPageSection(page,'All years · Full detail');
  const rows = page.locator('.projection [data-year-row]');
  await rows.first().waitFor();
  assert.equal(await rows.count(),expected.length);
  for (const [index,[year,age,spending,balance]] of expected.entries()) {
    const row = rows.nth(index);
    await button(row,'Inspect year '+year+' · Age '+age).waitFor();
    const amount = column=>row.locator(column+' .projection-money').getAttribute('title');
    assert.equal(await amount('.projection-value'),balance,year+' table');
    assert.equal(await amount('[data-label="Spending"]'),spending,year+' spending');
    assert.equal(await amount('[data-source="fromCash"]'),spending,year+' cash withdrawal');
    assert.match(await row.locator('.year-composition').getAttribute('aria-label'),new RegExp(year));
    assert.ok((await row.locator('.year-composition').getAttribute('aria-label')).endsWith(balance));
  }
}

async function check() {
  const {zero} = await import('./fixtures.mjs');
  const {STORE_KEY} = await import('../src/ui/scenarioStore.js');
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors = [];
  async function freshPage() {
    const page = await browser.newPage({viewport:{width:1536,height:780},reducedMotion:'reduce'});
    page.setDefaultTimeout(10000);
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('http://localhost/**',route=>{
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    return page;
  }
  try {
    const page = await freshPage();
    const inputs = {...zero,projectionStartYear:2026,currentAge:60,retirementAge:60,planThroughAge:62,
      balanceCash:120000,baseExpenses:12000,inflation:.05,cashReturn:.01,
      healthcarePre65Zero:true,healthcarePost65Zero:true,flexibleSpending:false};
    const initial = {version:1,activeScenarioId:'original',scenarios:[{id:'original',name:'Original',inputs}]};
    await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[STORE_KEY,initial]);
    await page.reload();
    await checkResults(page);
    const menu = page.locator('.scenario-menu');
    await page.locator('#plan-actions-trigger').click();
    await button(menu,'Save a copy').click();
    const save = page.getByRole('dialog',{name:'Save a new plan'});
    await save.getByLabel('Plan name').fill('Cash only');
    await button(save,'Save plan').click();
    await save.waitFor({state:'hidden'});
    await page.reload();
    await page.locator('#planner-sidebar').waitFor();
    assert.equal(await page.locator('#scenario-picker option:checked').textContent(),'Cash only');
    const saved = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),STORE_KEY);
    assert.equal(saved.scenarios.length,2);
    assert.notEqual(saved.activeScenarioId,'original');
    for (const plan of saved.scenarios) {
      for (const field of ['balanceCash','baseExpenses','cashReturn','inflation','projectionStartYear','planThroughAge']) {
        assert.equal(plan.inputs[field],inputs[field],plan.name+' '+field);
      }
    }
    await checkResults(page);
    await page.locator('#plan-actions-trigger').click();
    await button(menu,'Export this plan').click();
    await page.locator('#settings-export summary').click();
    const text = await page.locator('#settings-export-textarea').inputValue();
    const [readable,payload] = text.split('Scenario data v2:');
    assert.ok(payload?.trim());
    for (const line of ['Cash and savings accounts: $120,000','Interest on cash and savings accounts: 1.00%',
      'Inflation: 5.00%', 'Yearly everyday spending in retirement: $12,000']) {
      assert.ok(readable.includes(line),line);
    }
    await page.close();
    const imported = await freshPage();
    await imported.getByRole('button',{name:/Import a plan/}).click();
    await imported.getByLabel('Planner text or JSON file').setInputFiles({
      name:'cash.txt',mimeType:'text/plain',buffer:Buffer.from(text),
    });
    await button(imported,'Load Settings').click();
    await imported.getByText(/Loaded the whole plan/).waitFor();
    await button(imported,'Done').click();
    await checkResults(imported);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
