// Run after building the standalone planner, with Playwright on NODE_PATH.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage, openPageSection, openSection } = require('./menu-helpers.cjs');

async function checkRows(page) {
  await page.evaluate(() => document.fonts.ready);
  const issues = await page.locator('.section-list .section-row:visible').evaluateAll(rows => {
    const problems = rows.length ? [] : ['No rows'];
    if (document.documentElement.scrollWidth > innerWidth + 1) problems.push('Page overflow');
    // Beside its section the list is a compact menu. On its own it has full-height rows.
    const beside = [...document.querySelectorAll('.list-section')].some(section => section.getClientRects().length);
    const minHeight = document.documentElement.hasAttribute('data-space')
      ? document.querySelector('.planner-app.compact-layout') ? 48 : 64
      : beside ? 44 : 56;
    for (const row of rows) {
      const title = document.getElementById(row.getAttribute('aria-labelledby')).textContent;
      const label = row.querySelector('.section-label');
      const value = row.querySelector('.section-value');
      if (row.getBoundingClientRect().height < minHeight) problems.push(title + ' too short');
      if ([row, label, value].some(el => el && el.scrollWidth > el.clientWidth + 1)) problems.push(title + ' overflow');
      if (!value) continue;
      const a = label.getBoundingClientRect(), b = value.getBoundingClientRect();
      if (a.right > b.left + 1 && a.bottom > b.top + 1) problems.push(title + ' overlap');
      if (beside ? Math.abs(b.right - row.getBoundingClientRect().right) > 13 : a.left !== b.left) problems.push(title + ' alignment');
      if (!row.getAttribute('aria-describedby')?.split(' ').includes(value.id)) problems.push(title + ' missing description');
    }
    return problems;
  });
  assert.deepEqual(issues, []);
}

async function run() {
  const { startPlan } = await import('../src/ui/startPlan.js');
  const { STORE_KEY } = await import('../src/ui/scenarioStore.js');
  const ages = { currentAge: 45, retirementAge: 60, planThroughAge: 95 };
  const inputs = startPlan(ages, { ...ages, currentAge: 55, retirementAge: 67 });
  Object.assign(inputs.couple.primary, {
    name: 'AveryTaylorMorganSullivanWellington', healthcarePre65: 1250000, healthcarePost65: 6400,
  });
  Object.assign(inputs.couple.spouse, { name: 'Lee', healthcarePre65: 7500, healthcarePost65: 8000 });
  Object.assign(inputs.couple.shared, { baseExpenses: 61000, balanceCash: 1050000 });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1536, height: 780 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(8000);
    await page.route('http://localhost/**', route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({ path: 'dist' + (path === '/' ? '/index.html' : path) });
    });
    await page.addInitScript(([key, inputs]) => localStorage.setItem(key, JSON.stringify({
      version: 1, activeScenarioId: 'test', scenarios: [{ id: 'test', name: 'Example', inputs }],
    })), [STORE_KEY, inputs]);
    await page.goto('http://localhost/');
    await openPlannerPage(page, 'Spending', 'Edit my plan');
    const form = page.locator('.spending-editor');
    const saved = page.locator('#settings-export-textarea');
    const initial = await saved.inputValue();
    const list = page.locator('.section-list');
    const working = list.locator('.section-row').first();
    assert.equal(await working.locator('.section-check').innerText(), 'To check');
    assert.match(await form.locator('.list-section:visible .section-issues').innerText(), /what you spend while working/i);
    const health = list.locator('[data-section-row="Healthcare in retirement"]');
    assert.match(await health.innerText(), /\$1,250,000 and \$8,000 a year/);
    // The open section adds when each amount applies. Lee retires with Medicare, so the earlier amount stays out.
    const costs = (await openSection(page, 'Healthcare in retirement')).locator('.section-heading .section-value');
    assert.match(await costs.innerText(), /\$1,250,000 before/);
    for (const shown of [health, costs]) assert.doesNotMatch(await shown.innerText(), /7,500/);
    for (const row of await list.locator('.section-row').all()) {
      const section = page.locator(`[data-settings-title="${await row.getAttribute('data-section-row')}"]`);
      for (const key of ['Space', 'Enter']) {
        await row.press(key);
        await section.locator('.section-heading > h3:focus').waitFor();
        assert.equal(await row.getAttribute('aria-current'), 'true');
        await page.keyboard.press('Escape');
        assert.ok(await row.evaluate(el => el === document.activeElement && getComputedStyle(el).outlineStyle !== 'none'));
      }
    }
    await openPageSection(page, 'Home, mortgage and rent');
    await form.locator('[data-settings-title="Home, mortgage and rent"] .section-heading > h3:focus').waitFor();
    await page.locator('.workspace-status').getByRole('button', { name: /^Review \d+ items?$/ }).press('Enter');
    const action = page.locator('.plan-review').getByRole('button', { name: /Enter what you spend/ });
    await action.press('Enter');
    await form.locator('[data-review-field=workingExpenses] select:focus').waitFor();
    await page.getByRole('button', { name: /Back to Things to check/ }).press('Enter');
    await page.locator('.plan-review .review-actions button:focus').waitFor();
    assert.ok(await action.evaluate(el => el === document.activeElement));
    assert.equal(await page.locator('.save-state').getAttribute('data-dirty'), 'false');
    assert.equal(await saved.inputValue(), initial);
    await openPlannerPage(page, 'Spending', 'Edit my plan');
    for (const roomy of [false, true]) {
      if (roomy) {
        await page.locator('#planner-help-trigger').press('Enter');
        await page.getByRole('button', { name: 'Reading preferences' }).click();
        await page.getByRole('button', { name: 'Extra large', exact: true }).click();
        await page.getByRole('checkbox', { name: /Give controls more room/ }).check();
        await page.getByRole('checkbox', { name: /Increase contrast/ }).check();
        await page.keyboard.press('Escape');
      }
      for (const [width, height] of [[1536,780], [1440,1100], [1024,768], [768,390], [375,812]]) {
        await page.setViewportSize({ width, height });
        await checkRows(page);
      }
    }
    await page.emulateMedia({ media: 'print' });
    assert.ok(await form.isHidden());
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
