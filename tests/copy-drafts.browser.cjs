// Run against dist in isolated storage with the built-in sample plan.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {openPlannerPage,openSection}=require('./menu-helpers.cjs');

async function check() {
  const {STORE_KEY}=await import('../src/ui/scenarioStore.js');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page=await browser.newPage({viewport:{width:1536,height:780},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(10000);
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    const button=(scope,name)=>scope.getByRole('button',{name,exact:true});
    const modal=page.getByRole('dialog',{name:'Save a new plan'});
    const confirm=page.getByRole('dialog',{name:'Confirm change'});
    const store=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),STORE_KEY);
    const save=async name=>{
      await modal.getByLabel('Plan name').fill(name);
      await button(modal,'Save plan').press('Enter');
      await modal.waitFor({state:'hidden'});
    };
    const editor=page.locator('.rb-editor');
    const amount=editor.locator('[data-budget-field=essential][data-budget-index="0"]');
    const activeAnnual=page.locator('.budget-answer .budget-annual');
    const categories=button(editor,'Edit categories');
    const spending=async()=>{
      await openPlannerPage(page,'Spending','Edit my plan');
      await openSection(page,'Everyday costs in retirement');
      await categories.waitFor();
    };
    const forecast=()=>openPlannerPage(page,'Compare forecasts','What if?');
    const rate=page.getByLabel('General inflation',{exact:true});
    const details=modal.locator('.forecast-copy');
    const verifyCopy=async(budget,inflation)=>{
      await details.getByText(budget,{exact:true}).waitFor();
      const row=details.locator('dl > div').filter({hasText:'General inflation'});
      assert.equal(await row.locator('dd').innerText(),inflation);
    };
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    await page.locator('#save-current-plan').click();
    await save('Original');
    const original=await store();
    await spending();
    await categories.click();
    await editor.getByLabel('Category 1',{exact:true}).selectOption('Groceries');
    await amount.fill('850');
    await button(editor,'Done').click();
    assert.match(await categories.innerText(),/Draft/);
    await openPlannerPage(page,'Find changes to try','What if?');
    const panel=page.locator('.dc-panel');
    await panel.getByRole('tab',{name:'Scenario ideas',exact:true}).click();
    await button(panel,'Spend 5% less').click();
    const apply=button(panel,'Apply to current plan');
    await apply.click();
    await confirm.getByText(/budget draft will stay in Spending/).waitFor();
    await button(confirm,'Cancel').press('Enter');
    await apply.press('Enter');
    await button(confirm,'Continue').press('Enter');
    await spending();
    assert.equal(await amount.inputValue(),'850');
    assert.equal(await activeAnnual.innerText(),'$57,000 a year');
    assert.match(await editor.locator('.rb-preview').innerText(),/57,000/);
    await openPlannerPage(page,'Quick edits','Edit my plan');
    await button(page.locator('.changes-panel'),'Undo all edits').click();
    await page.locator('.changes-heading button').click();
    await spending();
    assert.equal(await amount.inputValue(),'850');
    assert.equal(await activeAnnual.innerText(),'$60,000 a year');
    assert.match(await editor.locator('.rb-preview').innerText(),/60,000/);

    await forecast();
    await page.getByRole('radio',{name:'Custom'}).check();
    await rate.fill('6.8');
    await page.locator('#save-current-plan').click();
    await verifyCopy('$60,000 a year','6.8%');
    assert.match(await modal.innerText(),/leaves out your budget draft.*Apply budget in Spending, then save again/);
    assert.match(await modal.innerText(),/new plan will open/);
    await button(modal,'Cancel').click();
    await spending();
    const copy=button(editor,'Save as new plan');
    await copy.click();
    await verifyCopy('$10,200 a year','3%');
    assert.match(await modal.innerText(),/unapplied rates are excluded/);
    assert.match(await modal.innerText(),/current plan stays open/);
    await button(modal,'Cancel').click();
    assert.equal(await amount.inputValue(),'850');
    await copy.press('Enter');
    await save('Budget with existing rates');
    await forecast();
    assert.equal(await rate.inputValue(),'6.8');
    await button(page.locator('.forecast-editor'),'Apply rates').click();
    await spending();
    await copy.click();
    await verifyCopy('$10,200 a year','6.8%');
    await save('Budget with applied rates');
    const after=await store();
    assert.equal(after.activeScenarioId,original.activeScenarioId);
    assert.deepEqual(after.scenarios[0],original.scenarios[0]);
    assert.deepEqual(after.scenarios.slice(1).map(({inputs})=>[inputs.baseExpenses,inputs.inflation]),[[10200,.03],[10200,6.8/100]]);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
