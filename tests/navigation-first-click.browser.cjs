// Run after building. Use the sample in a fresh browser with all requests local.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage } = require('./menu-helpers.cjs');

// Allow the reading position or field blur to update while the pointer
// is down, as during a physical click. Don't let automation retry a miss.
async function pressOnce(page,button,rightInset) {
  const box=await button.boundingBox();
  await page.mouse.move(box.x+box.width-(rightInset ?? box.width/2),box.y+box.height/2);
  await page.mouse.down();
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await page.mouse.up();
}

async function run() {
  const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({viewport:{width:1536,height:780},reducedMotion:'reduce'});
    page.setDefaultTimeout(8000);
    await page.route('http://localhost/**', route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    await openPlannerPage(page,'Spending','Edit my plan');
    await page.evaluate(()=>document.fonts.ready);
    const summary=page.locator('[data-settings-title="Everyday costs in retirement"] > summary');
    const recent=page.getByRole('button',{name:'Recent pages'});
    await summary.click();
    await summary.click();
    await recent.locator('span').filter({hasText:'Everyday costs in retirement'}).waitFor();
    // Moving focus from a closed row onto the chevron can remove the label.
    await pressOnce(page,recent,14);
    assert.equal(await recent.getAttribute('aria-expanded'),'true','Recent pages must open on the first click');
    await page.locator('.return-list').getByRole('button',{name:'Back to Summary'}).click();
    await page.locator('#planner-sidebar [aria-label="Summary"][aria-current="page"]').waitFor();

    // Clearing the amount commits a zero on blur. A newly visible Revert
    // button can wrap the header just as the person presses Plan actions.
    await page.setViewportSize({width:1200,height:680});
    await openPlannerPage(page,'Income','Edit my plan');
    await page.locator('[data-settings-title="Income"] > .section-row').click();
    const benefit=page.getByRole('spinbutton',{name:/Yearly Social Security at full retirement age/});
    assert.equal(await benefit.inputValue(),'24000');
    await benefit.fill('');
    const actions=page.locator('#plan-actions-trigger');
    await pressOnce(page,actions);
    assert.equal(await actions.getAttribute('aria-expanded'),'true','Plan actions must open on the first click');
    await page.locator('.scenario-menu[open] > div').waitFor();
    assert.match(await page.locator('#settings-export-textarea').inputValue(),
      /Yearly Social Security at full retirement age: \$0\r?\n/);

    // A direct Save must include the edit that blurs during that same press.
    await page.keyboard.press('Escape');
    await benefit.fill('24000');
    await benefit.press('Tab');
    await page.locator('.revert-changes').waitFor({state:'hidden'});
    await benefit.fill('');
    await pressOnce(page,page.locator('#save-current-plan'));
    const dialog=page.getByRole('dialog',{name:'Save a new plan'});
    await dialog.getByRole('textbox').fill('First click review');
    await dialog.getByRole('button',{name:'Save plan'}).click();
    await dialog.waitFor({state:'hidden'});
    const { STORE_KEY }=await import('../src/ui/scenarioStore.js');
    const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).scenarios[0],STORE_KEY);
    assert.equal(saved.name,'First click review');
    assert.equal(saved.inputs.ssIncome,0);
  } finally {
    await browser.close();
  }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
