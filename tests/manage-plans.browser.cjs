// Run after npm run build with Playwright on NODE_PATH. Use an isolated sample plan.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage } = require('./menu-helpers.cjs');

async function check() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:{width:1366,height:850}});
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(7000);
    await page.route('http://localhost/**',route=>{
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    const actions = page.locator('#plan-actions-trigger');
    const library = page.locator('.scenario-library');
    const button = (scope,name)=>scope.getByRole('button',{name,exact:true});
    const row = name=>library.locator('li').filter({has:page.getByText(name,{exact:true})});
    const active = page.locator('#scenario-picker option:checked');
    const saveAs = async name=>{
      const dialog = page.getByRole('dialog',{name:'Save a new plan'});
      await dialog.getByLabel('Plan name').fill(name);
      await button(dialog,'Save plan').click();
      await dialog.waitFor({state:'hidden'});
    };

    await actions.press('Enter');
    await button(page.locator('.scenario-menu'),'Manage plans').press('Enter');
    await page.locator('.overview-heading h2:focus').filter({hasText:'Manage plans'}).waitFor();
    assert.equal(await actions.getAttribute('aria-expanded'),'false');
    assert.equal(await library.locator('li').count(),0);
    await library.getByRole('button',{name:/Save current plan as a copy/}).click();
    await saveAs('Original');
    const original = row('Original');
    await button(original,'Edit current plan').press('Enter');
    await page.locator('.settings-heading').waitFor();
    await openPlannerPage(page,'Manage plans','Saved plans');
    await button(original,'Duplicate saved plan').click();
    await saveAs('Trial');
    assert.equal(await active.textContent(),'Original');

    const trial = row('Trial');
    await trial.getByRole('button',{name:/Edit name & notes/}).click();
    await trial.getByLabel('Plan name',{exact:true}).fill('Retire later');
    await trial.getByLabel('Notes',{exact:true}).fill('Try age 67');
    await button(trial,'Save details').click();
    const copy = row('Retire later');
    await copy.getByText('Try age 67').waitFor();
    await button(copy,'Set as base').click();
    await copy.getByText('Protected base').waitFor();
    assert.equal(await button(copy,'Archive').count(),0);
    await button(copy,'Release base').click();
    await button(page.getByRole('dialog',{name:'Confirm change'}),'Continue').click();
    await button(copy,'Archive').click();
    await library.locator('summary').filter({hasText:'Archived plans'}).click();
    await button(copy,'Restore').click();
    await button(copy,'Open & edit').waitFor();
    assert.equal(await active.textContent(),'Original');
    await button(copy,'Open & edit').press('Enter');
    await page.locator('.settings-heading').waitFor();
    assert.equal(await active.textContent(),'Retire later');
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
