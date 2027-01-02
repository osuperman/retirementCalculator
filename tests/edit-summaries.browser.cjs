// Run against the local production build with Playwright on NODE_PATH.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {openPlannerPage, openPageSection, openSection} = require('./menu-helpers.cjs');

// The whole row opens the entry, so it must be easy to tap and show all of a long name.
async function checkRow(row) {
  await row.waitFor();
  assert.equal(await row.getAttribute('aria-haspopup'), 'dialog');
  const {width, height} = await row.boundingBox();
  assert.ok(width >= 44 && height >= 44);
  assert.ok(await row.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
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
      const accounts = page.locator('[data-settings-title="Inherited retirement account / BCO"]');
      const total = accounts.locator('.section-heading .section-value');
      assert.match(await total.innerText(), /2 accounts, \$196,000 total/);
      const held = page.locator('.inherit-held');
      const screen = page.locator('dialog[open]');
      const row = accounts.getByRole('button', {name, exact:true});
      const balance = held.getByLabel('Balance in the inherited account');
      const closed = async () => {
        await screen.waitFor({state:'detached'});
        assert.ok(await row.evaluate(el => el === document.activeElement), 'Closing returns to the row');
      };
      await checkRow(row);
      assert.equal(await screen.count(), 0);
      assert.match(await row.innerText(), /\$125,000/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await row.click();
      assert.equal(await balance.inputValue(), '125000');
      assert.ok(await screen.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'The long name wraps in the heading');
      await screen.getByRole('button', {name:'Close', exact:true}).click();
      await balance.waitFor({state:'hidden'});
      await row.getByText(name, {exact:true}).click();
      await balance.waitFor();
      await page.keyboard.press('Escape');
      await closed();
      await row.press('Enter');
      await balance.waitFor();
      await page.keyboard.press('Escape');
      await closed();
      await row.press('Space');
      await balance.fill('138000');
      assert.match(await total.innerText(), /2 accounts, \$209,000 total/);
      await held.getByRole('button', {name:'Done', exact:true}).press('Enter');
      await closed();
      await checkRow(row);
      assert.match(await row.innerText(), /\$138,000/);
      const save = page.locator('.plan-save');
      await save.getByRole('button', {name:'Save changes', exact:true}).click();
      await save.getByText('All changes saved', {exact:true}).waitFor();
      await page.reload();
      await openHeld();
      await row.press('Enter');
      await balance.waitFor();
      assert.equal(await balance.inputValue(), '138000');
      assert.equal(await held.getByLabel('Beneficiary arrangement',{exact:true}).inputValue(), 'bco');
      await page.keyboard.press('Escape');

      // The account list excludes future deposits, so list positions alone
      // cannot identify the correct entry in the inheritance editor.
      const group = page.locator('[data-account-group="individual-balanceInherited"]');
      for (const [index, selector] of [[0,'.inherit-held'], [1,'[data-inheritance-index="1"]']]) {
        await openPlannerPage(page, 'Accounts & contributions', 'Edit my plan');
        await group.locator('.accounts-toggle').click();
        await group.locator('li button').nth(index).press('Enter');
        await screen.locator(selector+' :focus').waitFor();
        assert.equal(await screen.count(),1);
        await page.keyboard.press('Escape');
      }

      await openPlannerPage(page, 'Basics', 'Edit my plan');
      const start = await openSection(page, 'First year of your projection');
      const yearValue = start.locator('.section-heading .section-value');
      const field = start.getByRole('spinbutton',{name:'Year for your starting account balances'});
      await field.waitFor();
      assert.equal(await yearValue.innerText(), await field.inputValue());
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
      assert.equal(await yearValue.innerText(),String(first+1));
      await field.press('ArrowDown');
      assert.equal(await field.inputValue(),String(first));
      await field.press('Escape');
      await page.locator('[data-section-row="First year of your projection"]:focus').waitFor();

      await openPlannerPage(page, 'Spending', 'Edit my plan');
      await openPageSection(page, 'Debts and loans');
      // The card balance has one field, so it stays open.
      await page.getByRole('heading', {name:'Combined credit card balance'}).waitFor();
      await page.getByLabel('Credit card debt', {exact:true}).waitFor();
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally { await browser.close(); }
}

check().catch(error => {console.error(error); process.exitCode=1;});
