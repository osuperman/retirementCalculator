const {chromium}=require('playwright');
const {openPlannerPage,openSection}=require('./menu-helpers.cjs');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const page=await browser.newPage();
    page.setDefaultTimeout(4500);
    page.on('pageerror',e=>console.log(e.message));
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    await openPlannerPage(page,'Spending','Edit my plan');
    const debts=await openSection(page,'Debts and loans');
    await page.getByText('+ Add loan or card').click();
    const dialog=page.locator('dialog[open]');
    const type=dialog.getByLabel('Debt type');
    assert.equal(await dialog.getByRole('spinbutton').count(),0);
    await type.selectOption('Student loan');
    await dialog.getByLabel('Repayment method').selectOption('income');
    await dialog.getByLabel(/Annual income for repayment/).fill('52000');
    await type.selectOption('Alimony');
    assert.equal(await dialog.getByRole('spinbutton').count(),3);
    await dialog.getByLabel(/Monthly alimony payment/).fill('800');
    await type.selectOption('Buy now, pay later');
    assert.equal(await dialog.getByRole('spinbutton').count(),3);
    await dialog.getByLabel(/Remaining purchase amount/).fill('1200');
    await type.selectOption('Car lease');
    await dialog.getByLabel(/Buyout or replacement/).fill('3000');
    await type.selectOption('Car loan');
    assert.equal(await dialog.getByLabel(/Actual monthly payment/).inputValue(),'');
    await dialog.getByLabel('Name',{exact:true}).fill('Car example');
    await dialog.getByLabel(/Current balance/).fill('12000');
    await dialog.getByLabel(/Months remaining/).fill('24');
    await dialog.getByLabel(/Extra principal/).fill('100');
    await dialog.getByText(/Last payment or discharge.*month 20/).waitFor();
    await page.setViewportSize({width:375,height:800});
    const check=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await check();
    await dialog.getByText('Preview effect').press('Enter');
    // The payoff screen opens from a row that shows the choice in use.
    const payoff=debts.getByRole('button',{name:'Compare payoff options'});
    const setting=()=>payoff.locator('.section-value').innerText();
    assert.match(await setting(),/^Scheduled payments/);
    await payoff.click();
    const extra=dialog.getByLabel('Extra each month ($)');
    assert.equal(await extra.inputValue(),'');
    await extra.fill('50');
    await check();
    await page.keyboard.press('Escape');
    assert.ok(await payoff.evaluate(el=>el===document.activeElement));
    await payoff.click();
    assert.equal(await extra.inputValue(),'50');
    // Preview returns to the section, where the draft and its buttons show what changed.
    await dialog.getByRole('button',{name:'Preview Highest rate first'}).click();
    await dialog.waitFor({state:'hidden'});
    await debts.locator('.pd-preview:focus').getByText('This is a preview.').waitFor();
    assert.match(await setting(),/^\$50 a month extra\s+Highest rate first$/);
    await payoff.click();
    await dialog.getByRole('button',{name:'Preview Scheduled payments'}).click();
    assert.match(await setting(),/^Scheduled payments/);
    await check();
    // The buttons stay in reach at the end of a long section.
    await debts.locator('.section-steps').scrollIntoViewIfNeeded();
    const apply=debts.getByText('Apply changes');
    const {y}=await apply.boundingBox();
    assert.ok(y>0 && y<700,'Apply changes at '+y);
    await apply.click();
    await page.setViewportSize({width:1280,height:900});
    await openPlannerPage(page,'Spending','Edit my plan');
    assert.equal(await page.locator('dialog.workspace-dialog[open]').count(),0);
    const rent=page.locator('[data-cost-field=monthlyRent] input');
    await openSection(page,'Home, mortgage and rent');
    await rent.fill('1500');
    await rent.press('Tab');
    await page.getByText(/Rent is separate/).waitFor().catch(async e=>{
      console.log(await rent.inputValue(),(await page.locator('.cost-sections').innerText()).slice(0,1200));throw e;
    });
    await page.setViewportSize({width:375,height:800});
    await check();
    await page.setViewportSize({width:1280,height:900});
    await openSection(page,'Debts and loans');
    assert.equal(await page.locator('dialog.workspace-dialog[open]').count(),0);
    await page.getByText('Car example',{exact:true}).first().waitFor();
    // Each amount beside the loan graph keeps a full row, with its name on one line.
    await debts.locator('[data-jump=property-years] > summary').click();
    const amounts=page.locator('.pd-panel .option-chart:visible .option-amounts').first();
    await amounts.waitFor();
    const lines=await amounts.evaluate(list=>[...list.querySelectorAll('.option-value')].map(row=>{
      const name=row.querySelector('dt').getBoundingClientRect();
      return {full:row.offsetWidth>=list.clientWidth-1,short:name.height<30};
    }));
    assert.ok(lines.length>1);
    assert.ok(lines.every(line=>line.full && line.short),JSON.stringify(lines));
    // Search opens the payoff screen. Closing it doesn't stop a test.
    await page.locator('body').press('Control+k');
    await page.getByRole('combobox',{name:'Search the planner'}).fill('Compare payoff options');
    await page.getByRole('option',{name:/Compare payoff options/}).first().click();
    await page.getByText('Test options in 500 matching markets').click();
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    assert.ok(await payoff.evaluate(el=>el===document.activeElement));
    await payoff.click();
    await dialog.getByText('Tests that covered expenses without spending cuts').waitFor({timeout:90000});
    await page.keyboard.press('Escape');
    await page.getByText('+ Add loan or card').click();
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    console.log('Debt and rent checks passed');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
