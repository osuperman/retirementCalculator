// Run against the production build. Hold each click across the focus/blur
// render so a moving target can't pass by receiving an instantaneous click.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage } = require('./menu-helpers.cjs');

const click = control => control.click({delay:90});
const expanded = control => control.evaluate(el =>
  el.tagName==='SUMMARY' ? el.parentElement.open : el.getAttribute('aria-expanded')==='true');
const openSection = '.settings-editor .list-section:visible';

// Each row opens its section beside the list and replaces the one before it.
async function checkSections(page, rows, name) {
  const controls = await rows.all();
  assert.ok(controls.length, name+' needs a section to check');
  assert.equal(await rows.first().getAttribute('aria-current'),'true',name+' starts with its first section');
  for (const control of [...controls.slice(1),controls[0]]) {
    const title = await control.getAttribute('data-section-row');
    await click(control);
    assert.equal(await control.getAttribute('aria-current'),'true',name+' / '+title+' opens on the first click');
    assert.equal(await page.locator('.settings-editor .section-row[aria-current]:visible').count(),1);
    assert.deepEqual(await page.locator(openSection).evaluateAll(sections=>sections.map(el=>el.dataset.settingsTitle)),[title]);
    const folds = page.locator(openSection+' .fold > summary:visible');
    if (await folds.count()) await checkRows(folds,name+' / '+title);
  }
  return controls.length;
}

async function checkRows(rows, name) {
  const controls = await rows.all();
  assert.ok(controls.length, name+' needs a section to check');
  for (const control of controls) {
    const label = name+' / '+(await control.innerText()).split('\n')[0];
    assert.equal(await expanded(control),false,label+' starts closed');
    await click(control);
    assert.equal(await expanded(control),true,label+' opens on the first click');
    await click(control);
    assert.equal(await expanded(control),false,label+' closes on the first click');
  }
  return controls.length;
}

async function run() {
  const { zero } = await import('./fixtures.mjs');
  const { STORE_KEY } = await import('../src/ui/scenarioStore.js');
  const { SETTINGS_PAGES } = await import('../src/ui/navigation.js');
  const inputs = {...zero,currentAge:52,retirementAge:60,planThroughAge:90,baseExpenses:60000,
    balanceCash:1200000,ssIncome:36000,ssAge:67,preReturn:.05,postReturn:.04,
    healthcarePre65:4000,healthcarePost65:5000};
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror',e => errors.push(e.message));
    await page.route('http://localhost/**',route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.addInitScript(([key,inputs])=>localStorage.setItem(key,JSON.stringify({
      version:1,activeScenarioId:'review',scenarios:[{id:'review',name:'Review',inputs}],
    })),[STORE_KEY,inputs]);
    await page.goto('http://localhost/');
    const visit = name => openPlannerPage(page,name,'Edit my plan');
    const rows = page.locator('.settings-editor .section-list .section-row:visible');
    const accounts = 'Accounts & contributions';
    const exported = page.locator('#settings-export-textarea');
    const initial = await exported.inputValue();
    let count = 0;
    for (const [id,name] of SETTINGS_PAGES) {
      await visit(id==='savings' ? accounts : name);
      if (id==='savings') {
        count += await checkRows(page.locator('.accounts-view .accounts-toggle'),name);
        await click(page.locator('.page-views')
          .getByRole('button',{name:'Edit balances & contributions'}));
      }
      count += await checkSections(page,rows,name);
    }
    await visit('Quick edits');
    const quick = page.locator('.changes-panel');
    await click(quick.getByRole('button',{name:/Edit retirement costs/}));
    await page.locator('section[data-settings-title="Everyday costs in retirement"]').waitFor();
    if (await quick.isVisible()) await click(quick.getByRole('button',{name:'Close',exact:true}));
    await quick.waitFor({state:'hidden'});
    assert.equal(await exported.inputValue(),initial);
    console.log(count+' settings and account rows opened in one click. Quick edits passed.');

    // Leaving a field can add a warning, remove an estimate or insert fields.
    // Each intended target must still receive the first click.
    await visit('Income');
    await click(rows.filter({hasText:'Social Security'}));
    const age = page.locator('label[data-search-key=ssAge] + div input');
    await age.fill('7');
    const pension = rows.filter({hasText:'Pension'});
    await click(pension);
    assert.equal(await pension.getAttribute('aria-current'),'true','Pension opens when leaving an incomplete age');
    assert.equal(await age.inputValue(),'67');
    await visit(accounts);
    await click(page.locator('[data-account-group="individual-balanceCash"]').getByRole('button',{name:/Edit balance/}));
    const cash = page.locator('[data-balance="individual-balanceCash"]');
    const amount = cash.locator('input');
    await cash.locator('input:focus').waitFor();
    await amount.fill('1250000');
    await cash.locator('.edit-result').waitFor();
    await click(cash.getByRole('button',{name:/List accounts by name/}));
    const name = cash.getByRole('button',{name:'Name one account'});
    assert.ok(await name.isVisible(),'List accounts by name opens when leaving an edited balance');
    await click(name);
    await cash.locator('[data-new-name]').fill('Spending');
    const brokerage = page.locator('[data-balance="individual-balanceTaxable"]');
    await click(brokerage.getByRole('button',{name:/List accounts by name/}));
    await brokerage.locator('[data-new-name]:focus').waitFor();
    await click(brokerage.getByRole('button',{name:'Cancel'}));
    const nickname = cash.locator('[data-account-index="0"] input').first();
    await nickname.fill('Emergency');
    await click(page.locator('#save-current-plan'));
    await page.locator('.save-state').filter({hasText:'All changes saved'}).waitFor();
    const saved = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs,STORE_KEY);
    assert.equal(saved.accountList.balanceCash[0].name,'Emergency');
    assert.equal(saved.balanceCash,1250000);
    assert.deepEqual(errors,[]);
    console.log('First click after age validation, balance edits, naming an account and saving passed.');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode=1; });
