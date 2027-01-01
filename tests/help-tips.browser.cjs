// Run after npm run build with Playwright on NODE_PATH. Uses the sample plan only.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {openPlannerPage} = require('./menu-helpers.cjs');

const open = page => page.locator('.help-bubble:visible');
const box = locator => locator.evaluate(node=>node.getBoundingClientRect().toJSON());

async function start(browser, options) {
  const page = await browser.newPage({reducedMotion:'reduce',...options});
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(8000);
  await page.route('http://localhost/**',route=>{
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
  });
  await page.goto('http://localhost/');
  await page.getByText(/Explore the sample plan/).first().click();
  await page.evaluate(()=>document.fonts.ready);
  await openPlannerPage(page,'Tax, Roth & HSA settings','Edit my plan');
  const field = page.getByLabel('Year you first put money in a Roth IRA',{exact:true}).filter({visible:true}).first();
  if (!await field.count()) await page.getByText('Tax and account details').filter({visible:true}).first().click();
  await field.scrollIntoViewIfNeeded();
  const icon = page.getByRole('button',{name:'About Year you first put money in a Roth IRA',exact:true}).filter({visible:true}).first();
  return {page,errors,field,icon};
}

async function mouse(browser) {
  const {page,errors,field,icon} = await start(browser,{viewport:{width:1430,height:732}});
  const before = await field.inputValue();
  assert.equal(await open(page).count(),0,'Nothing is open until someone asks');
  assert.equal((await icon.getAttribute('aria-describedby')).length>0,true);

  // Pointing opens it, and the words stay while the pointer crosses onto them.
  await icon.hover();
  await open(page).waitFor();
  assert.match(await open(page).innerText(),/Roth IRA/);
  const at = await box(open(page)), mark = await box(icon);
  assert.ok(at.left>=0 && at.right<=1430 && at.top>=0 && at.bottom<=732,'The words fit the window');
  assert.ok(at.bottom<=mark.top || at.top>=mark.bottom,'The words never cover their icon');
  await page.mouse.move(at.left+at.width/2,at.top+at.height/2,{steps:12});
  await page.waitForTimeout(400);
  assert.equal(await open(page).count(),1);
  await page.mouse.move(700,720);
  await open(page).waitFor({state:'hidden'});

  // A click keeps it open until Escape, a second click or a click elsewhere.
  await icon.click();
  await page.mouse.move(700,720);
  await page.waitForTimeout(400);
  assert.equal(await open(page).count(),1);
  assert.equal(await icon.getAttribute('aria-expanded'),'true');
  await icon.click();
  await open(page).waitFor({state:'hidden'});
  await icon.click();
  await page.keyboard.press('Escape');
  await open(page).waitFor({state:'hidden'});
  assert.ok(await icon.evaluate(node=>node===document.activeElement),'Escape leaves the keyboard on the icon');

  // The next icon replaces the last one.
  const next = page.locator('.help-mark:visible').nth(1);
  await icon.click();
  await next.click();
  assert.equal(await open(page).count(),1);
  await page.locator('h1:visible').first().click();
  await open(page).waitFor({state:'hidden'});
  assert.equal(await field.inputValue(),before,'Opening help never changes an entry');

  // The label still names its field, and pressing a checkbox’s icon leaves it alone.
  await page.locator('label:visible',{hasText:/^Year you first put money in a Roth IRA$/}).first().click();
  assert.ok(await field.evaluate(node=>node===document.activeElement));
  const row = page.locator('.help-field:has(input[type=checkbox]):visible').first();
  const checked = await row.locator('input').isChecked();
  await row.locator('.help-mark').click();
  assert.equal(await row.locator('input').isChecked(),checked);
  assert.deepEqual(errors,[]);
  await page.close();
}

async function keyboard(browser) {
  const {page,errors,field,icon} = await start(browser,{viewport:{width:1430,height:732}});
  await field.focus();
  await page.keyboard.press('Shift+Tab');
  assert.ok(await icon.evaluate(node=>node===document.activeElement),'The icon comes just before its field');
  await open(page).waitFor();
  assert.equal(await icon.evaluate(node=>document.getElementById(node.getAttribute('aria-describedby')).textContent===document.querySelector('.help-bubble:not([hidden])').textContent),true);
  await page.keyboard.press('Tab');
  await open(page).waitFor({state:'hidden'});

  // Larger text and more space: the words still fit and stay readable.
  await page.evaluate(()=>{document.documentElement.dataset.reading='extra';document.documentElement.dataset.space='true';});
  await page.setViewportSize({width:320,height:600});
  await icon.scrollIntoViewIfNeeded();
  await icon.focus();
  await open(page).waitFor();
  const at = await box(open(page));
  assert.ok(at.left>=0 && at.right<=320,'The words fit a narrow window with larger text');
  assert.ok(await open(page).evaluate(node=>parseFloat(getComputedStyle(node).fontSize))>14);
  assert.deepEqual(errors,[]);
  await page.close();
}

async function phone(browser) {
  const {page,errors,icon} = await start(browser,{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await icon.tap();
  await open(page).waitFor();
  const at = await box(open(page)), mark = await box(icon);
  assert.ok(at.left>=0 && at.right<=390 && at.top>=0,'The words fit a phone');
  assert.ok(mark.width>=24 && mark.height>=24,'The icon is large enough to tap');
  await icon.tap();
  await open(page).waitFor({state:'hidden'});
  await icon.tap();
  await page.locator('.overview-heading h2').tap();
  await open(page).waitFor({state:'hidden'});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.emulateMedia({media:'print'});
  assert.equal(await page.locator('.help-mark:visible').count(),0,'Icons stay off paper');
  assert.deepEqual(errors,[]);
  await page.close();
}

async function check() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    await Promise.all([mouse(browser),keyboard(browser),phone(browser)]);
  } finally {
    await browser.close();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
