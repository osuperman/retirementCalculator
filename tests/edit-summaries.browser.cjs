// Run against the local production build with Playwright on NODE_PATH.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {openPlannerPage, openPageSection} = require('./menu-helpers.cjs');

async function checkAction(summary, label) {
  const action = summary.locator('.edit-action');
  await action.waitFor();
  assert.equal((await action.innerText()).trim(), label);
  const {width, height} = await action.boundingBox();
  const phone = action.page().viewportSize().width <= 760;
  assert.ok(width >= 44);
  if (phone) assert.ok(height >= 44);
  else assert.equal(height, 36);
  assert.ok(await summary.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
}

async function check() {
  const {startPlan} = await import('../src/ui/startPlan.js');
  const {STORE_KEY} = await import('../src/ui/scenarioStore.js');
  const {newInheritance} = await import('../src/finance/inheritances.js');
  const name = 'NorthwoodsCommunityEducationRetirementFund 403(b) beneficiary account';
  const inputs = {
    ...startPlan({currentAge:61, retirementAge:64, planThroughAge:90}),
    baseExpenses:36000, balanceCash:55000, creditCardDebt:1200,
    inheritedContractLabel:name, inheritedPlanType:'403bTsa', inheritedContinuation:'bco',
    balanceInherited:125000,
    inheritances:[
      {...newInheritance('cash'),date:'2031-01-01',amount:8000},
      {...newInheritance('retirement'),name:'Second inherited IRA',amount:71000,
        birth:'1950-01-01',death:'2024-03-01',date:'2024-07-01'},
    ],
  };
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const width of [1440, 320]) {
      const page = await browser.newPage({viewport:{width, height:840}, reducedMotion:'reduce'});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.setDefaultTimeout(9000);
      await page.route('http://localhost/**', route => {
        const path = new URL(route.request().url()).pathname;
        return route.fulfill({path:'dist'+(path==='/' ? '/index.html' : path)});
      });
      await page.addInitScript(([key, inputs]) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
          version:1, activeScenarioId:'test', scenarios:[{id:'test', name:'Example', inputs}],
        }));
      }, [STORE_KEY, inputs]);
      await page.goto('http://localhost/');
      const openHeld = async () => {
        await openPlannerPage(page, 'Inheritances & other changes', 'Edit my plan');
        await openPageSection(page, 'Inherited retirement account / BCO');
      };
      await openHeld();
      const accountRow = page.locator('[data-settings-title="Inherited retirement account / BCO"] > [data-section-toggle]');
      assert.match(await accountRow.innerText(), /2 accounts, \$196,000 total/);
      assert.equal(await accountRow.locator('.edit-action').count(), 0);
      const held = page.locator('.inherit-held');
      const row = held.locator(':scope > summary');
      const balance = held.getByLabel('Balance in the inherited account');
      await checkAction(row, 'Edit');
      assert.match(await row.innerText(), /\$125,000/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await row.locator('.edit-action').click();
      await checkAction(row, 'Close');
      assert.equal(await balance.inputValue(), '125000');
      await row.locator('.edit-action').click();
      await balance.waitFor({state:'hidden'});
      await row.getByText(name, {exact:true}).click();
      await balance.waitFor();
      await row.press('Space');
      await checkAction(row, 'Edit');
      await row.press('Enter');
      await checkAction(row, 'Close');
      await balance.fill('138000');
      assert.match(await accountRow.innerText(), /2 accounts, \$209,000 total/);
      await held.getByRole('button', {name:'Done', exact:true}).press('Enter');
      await held.locator(':scope > summary:focus').waitFor();
      await checkAction(row, 'Edit');
      assert.match(await row.innerText(), /\$138,000/);
      const save = page.locator('.plan-save');
      await save.getByRole('button', {name:'Save changes', exact:true}).click();
      await save.getByText('All changes saved', {exact:true}).waitFor();
      await page.reload();
      await openHeld();
      await checkAction(row, 'Edit');
      await row.press('Enter');
      assert.equal(await balance.inputValue(), '138000');
      assert.equal(await held.getByLabel('Beneficiary arrangement',{exact:true}).inputValue(), 'bco');

      // The account list excludes future deposits, so list positions alone
      // cannot identify the correct entry in the inheritance editor.
      const group = page.locator('[data-account-group="individual-balanceInherited"]');
      for (const [index, selector] of [[0,'.inherit-held'], [1,'[data-inheritance-index="1"]']]) {
        await openPlannerPage(page, 'Accounts & contributions', 'Edit my plan');
        await group.locator('.accounts-toggle').click();
        await group.locator('li button').nth(index).press('Enter');
        await page.locator(selector+'[open] > summary:focus').waitFor();
        assert.equal(await page.locator('.inherit-entry[open]').count(),1);
      }

      await openPlannerPage(page, 'Basics', 'Edit my plan');
      const start = page.locator('[data-settings-title="First year of your projection"]');
      const yearRow = start.locator(':scope > summary.section-row');
      assert.equal(await yearRow.locator('.edit-action').count(), 0);
      await yearRow.press('Enter');
      const field = start.getByRole('spinbutton',{name:'Year for your starting account balances'});
      await field.waitFor();
      assert.equal(await yearRow.locator('.section-value').innerText(), await field.inputValue());
      assert.match(await start.locator('.notice').innerText(),/January 1.*retirement age/);
      await page.mouse.move(0,0);
      assert.ok(await field.evaluate(el=>parseFloat(getComputedStyle(el).borderTopWidth)>=1));
      // Capture just the right edge so focus, caret and year text cannot affect the comparison.
      await field.scrollIntoViewIfNeeded();
      const box = await field.boundingBox();
      const arrows = () => page.screenshot({clip:{x:box.x+box.width-34,y:box.y+4,width:30,height:box.height-8}});
      const idle = await arrows();
      await field.hover({position:{x:6,y:10}});
      assert.ok(idle.equals(await arrows()),'Year arrows stay visible without hovering');
      const first = Number(await field.inputValue());
      await field.press('ArrowUp');
      assert.equal(await yearRow.locator('.section-value').innerText(),String(first+1));
      await field.press('ArrowDown');
      assert.equal(await field.inputValue(),String(first));
      await yearRow.press('Space');
      await field.waitFor({state:'hidden'});

      await openPlannerPage(page, 'Spending', 'Edit my plan');
      await openPageSection(page, 'Debts and loans');
      const summary = page.locator('summary.edit-summary').filter({hasText:'Combined credit card balance'});
      await checkAction(summary, 'Edit');
      await summary.locator('.edit-action').click();
      await checkAction(summary, 'Close');
      await summary.press('Enter');
      await checkAction(summary, 'Edit');
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally { await browser.close(); }
}

check().catch(error => {console.error(error); process.exitCode=1;});
