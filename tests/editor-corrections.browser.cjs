const {chromium}=require('playwright');
const {openPlannerPage,openSection}=require('./menu-helpers.cjs');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page=await browser.newPage({viewport:{width:1536,height:780}});
    page.setDefaultTimeout(6000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    const setup=name=>openPlannerPage(page,name,'Edit my plan');
    const focused=field=>field.evaluate(el=>el===document.activeElement);
    async function jump(button,field) {
      await button.press('Enter');
      await page.waitForFunction(el=>el===document.activeElement,await field.elementHandle());
      assert.ok(await field.isVisible());
    }

    await openPlannerPage(page,'Estate & beneficiaries');
    const estate=page.locator('.estate-view');
    const goal=estate.getByLabel('Goal for beneficiaries ($)');
    await jump(estate.getByText('Enter a goal',{exact:true}),goal);
    await goal.fill('250000');
    const growth=estate.getByLabel('Annual home growth (%)');
    await growth.fill('101');
    await jump(estate.getByText('Edit home growth'),growth);
    assert.equal(await growth.getAttribute('aria-invalid'),'true');
    await growth.fill('3');
    const add=estate.getByRole('button',{name:/Add beneficiary/});
    await add.click();
    await estate.getByLabel('Beneficiary 1',{exact:true}).fill('Alex');
    await estate.getByLabel('Share (%) 1').fill('75');
    await add.click();
    const other=estate.getByLabel('Beneficiary 2',{exact:true});
    await other.fill('alex');
    await jump(estate.getByText('Edit beneficiary 2'),other);
    await other.fill('Pat');
    const second=estate.getByLabel('Share (%) 2');
    await second.fill('30');
    await jump(estate.getByText('Edit share 2'),second);
    await openPlannerPage(page,'Summary');
    await jump(page.getByRole('button',{name:/Review Estate & beneficiaries/}),second);
    assert.equal(await goal.inputValue(),'250000');
    await second.fill('25');
    assert.equal(await estate.locator('[aria-invalid=true]').count(),0);

    await setup('Accounts & contributions');
    await page.locator('[data-account-group=individual-balanceCash] > button:not(.accounts-toggle)').click();
    const cash=page.locator('[data-balance=individual-balanceCash]');
    const balance=await cash.locator('input').first().inputValue();
    await cash.getByText('List accounts by name').click();
    await cash.getByText('Split this total').click();
    const names=cash.getByLabel('Account name');
    await names.first().fill('Checking');
    await names.last().fill('CHECKING');
    await cash.locator('input[type=number]').first().fill(balance);
    const amount=cash.locator('input[type=number]').last();
    await amount.fill('5000');
    await jump(cash.getByText('Edit account 2'),names.last());
    await names.last().fill('Savings');
    await jump(cash.getByText('Edit balance 2'),amount);
    await amount.fill('0');
    assert.ok(await cash.getByText('Use this list').isEnabled());
    await cash.getByText('Cancel').click();
    assert.equal(await cash.locator('input').first().inputValue(),balance);
    for (const [key,selector] of [
      ['balanceTaxable','[data-brokerage-basis]'],
      ['balanceTradIra','[data-review-field=tradIraBasis]'],
      ['balanceRoth401k','[data-review-field=roth401kBasis]'],
      ['balanceRoth','[data-review-field=rothFirstContributionYear]'],
    ]) {
      await setup('Accounts & contributions');
      const group=page.locator('[data-account-group="individual-'+key+'"]');
      await group.locator('.accounts-toggle').click();
      await jump(group.locator('.accounts-listed p button.text-action'),page.locator(selector+' input').first());
    }

    await setup('Spending');
    await openSection(page,'Debts and loans');
    await page.getByText('+ Add loan or card').click();
    const dialog=page.locator('dialog[open]');
    await dialog.getByLabel('Debt type').selectOption('Student loan');
    await dialog.getByLabel('Name',{exact:true}).fill('Student');
    await dialog.getByLabel(/Current balance/).fill('12000');
    await dialog.getByLabel(/Months remaining/).fill('24');
    await dialog.getByLabel(/Change rate in month/).fill('3');
    await dialog.getByText('Preview effect').click();
    const rate=dialog.getByLabel(/New annual rate/);
    await jump(dialog.getByText('Enter new rate'),rate);
    await rate.fill('5');
    assert.equal(await dialog.getByRole('alert').count(),0);
    await dialog.getByText('Cancel').click();

    await openSection(page,'Everyday costs in retirement');
    const budget=page.locator('.rb-editor');
    const done=()=>dialog.getByText('Done',{exact:true}).click();
    await budget.getByRole('button',{name:'Edit categories',exact:true}).click();
    await budget.getByLabel('Category 1',{exact:true}).selectOption({index:1});
    const cost=budget.locator('[data-budget-field=essential][data-budget-index="0"]');
    await cost.fill('-1');
    assert.match(await budget.locator('.rb-row [role=alert]').innerText(),/Enter \$0 or more in Essential/);
    await done();
    assert.match(await budget.getByRole('button',{name:'Edit categories',exact:true}).innerText(),/Review category 1/);
    await jump(budget.locator('.rb-actions').getByRole('button',{name:'Review category 1',exact:true}),cost);
    await cost.fill('500');
    await done();
    await budget.getByRole('button',{name:'Change spending by age',exact:true}).click();
    await budget.getByText('+ Add phase').click();
    const percent=budget.getByLabel('Spending (%) 1');
    await percent.fill('501');
    await done();
    await jump(budget.locator('.rb-actions').getByRole('button',{name:'Review spending phase',exact:true}),percent);
    await percent.fill('100');
    await done();
    assert.equal(await budget.locator('.rb-actions .rb-issue').count(),0);

    await setup('Inheritances & other changes');
    await openSection(page,'Inheritances');
    await page.getByText('+ Add inheritance',{exact:true}).click();
    const entry=page.locator('.inherit-item').last();
    const receipt=entry.getByLabel('Date you receive it');
    await dialog.locator('input:focus').waitFor();
    await done();
    const inherited=entry.getByLabel('Cash after costs and taxes');
    await jump(entry.getByRole('button',{name:/Enter amount/}),inherited);
    await inherited.fill('12000');
    await inherited.blur();
    await done();
    await page.setViewportSize({width:375,height:812});
    await jump(entry.getByRole('button',{name:/Edit receipt date/}),receipt);
    await receipt.fill('2031-02-01');
    assert.ok(await focused(receipt));
    await dialog.getByText('Included in your plan').waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    console.log('Editor corrections open the right estate, account, loan, budget and inheritance inputs.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
