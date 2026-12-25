// Run against the production build with Playwright on NODE_PATH after npm run build.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

async function check() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const p = await browser.newPage();
    await p.route('http://localhost/**', route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await p.goto('http://localhost/');
    await p.getByText(/Explore the sample plan/).first().click();
    await p.locator('#planner-sidebar').getByRole('button',{name:/Year by year/i}).first().click();
    const panel = p.locator('.year-list');
    const rows = panel.locator('[data-year]');
    const current = panel.locator('[aria-current]');
    const previous = p.locator('.year-tools button').first();
    const next = p.locator('.year-tools button').last();
    assert.equal(await panel.locator('[aria-expanded=true]').count(),0);
    await panel.locator('.phase-toggle').first().click();
    await current.waitFor();
    assert.equal(await panel.locator('[aria-expanded=true]').count(),1);
    const future = await current.innerText();
    const balance = p.locator('.year-balance dd').first();
    const amount = await balance.innerText();
    await p.locator('.dollar-switch:visible button').last().click();
    assert.notEqual(await current.innerText(),future);
    assert.notEqual(await balance.innerText(),amount);
    await p.locator('.dollar-switch:visible button').first().click();
    assert.equal(await current.innerText(),future);
    await rows.first().click();
    assert.ok(await previous.isDisabled());
    await current.press('ArrowDown');
    assert.equal(await current.getAttribute('data-year'),await rows.nth(1).getAttribute('data-year'));
    await current.press('ArrowUp');
    assert.ok(await previous.isDisabled());
    await rows.last().click();
    await next.click();
    assert.match(await current.innerText(),/Turn 65/);
    await panel.getByText('Key years').click();
    await panel.getByText('Required withdrawals').click();
    await rows.last().click();
    assert.ok(await next.isDisabled());
    assert.match(await current.innerText(),/Plan ends/);
    await previous.click();
    assert.equal(await current.count(),1);
    for (const width of [390,320]) {
      await p.setViewportSize({width,height:800});
      const picker=p.locator('.year-change');
      assert.ok(await panel.isHidden());
      await picker.click();
      const year = await rows.first().getAttribute('data-year');
      await rows.first().click();
      assert.ok(await panel.isHidden());
      assert.ok((await picker.innerText()).includes(year));
      assert.ok(await picker.evaluate(el=>el===document.activeElement));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await p.locator('.year-change').click();
    await panel.getByText('See all years').click();
    await p.locator('.year-detail-table').waitFor();
  } finally {
    await browser.close();
  }
}
check();
