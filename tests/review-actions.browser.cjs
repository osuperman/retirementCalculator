// Exercise real section disclosures, field focus, and saved data in the built app.
const assert = require('node:assert/strict');
const {chromium}=require('playwright');
const {openPlannerPage,openSection}=require('./menu-helpers.cjs');

async function run() {
  const {startPlan}=await import('../src/ui/startPlan.js');
  const {STORE_KEY}=await import('../src/ui/scenarioStore.js');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors=[];
  const ages={currentAge:55,retirementAge:55,planThroughAge:90};
  const shared={projectionStartYear:2027,baseExpenses:64000,balanceCash:950000};
  const medical={healthcarePre65:18000,healthcarePost65:10000,balanceHsa:10000};
  const open=async(inputs,width=1536)=>{
    const page=await browser.newPage({viewport:{width,height:780},reducedMotion:'reduce'});
    page.setDefaultTimeout(8000);
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.addInitScript(([key,inputs])=>{
      if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({
        version:1,activeScenarioId:'test',scenarios:[{id:'test',name:'Review',inputs}],
      }));
    },[STORE_KEY,inputs]);
    await page.goto('http://localhost/');
    return page;
  };
  const edit=(page,name)=>openPlannerPage(page,name,'Edit my plan');
  const saved=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).scenarios[0].inputs,STORE_KEY);
  // The yearly costs and the dates, HSA and Marketplace details are two sections.
  const costs='Healthcare in retirement',details='Medicare start, HSA and Marketplace help';
  const row=(page,title)=>page.locator('[data-section-row="'+title+'"]');
  const health=page=>page.locator('[data-settings-title="'+details+'"]');
  const field=(page,key)=>page.locator('[data-review-field="'+key+'"] input:focus');
  const actions=page=>health(page).locator('.section-issues');
  try {
    const page=await open({...startPlan(ages),...shared,...medical});
    await edit(page,'Spending');
    const header=row(page,details);
    const original=await saved(page);
    assert.match(await header.innerText(),/To check/);
    assert.doesNotMatch(await header.innerText(),/1 to check/);
    assert.doesNotMatch(await row(page,costs).innerText(),/To check|Must fix/);
    assert.ok(await actions(page).isHidden());
    await header.press('Enter');
    assert.match(await actions(page).innerText(),/tax-free/);
    const jump=actions(page).getByRole('button',{name:/HSA payments/});
    await jump.press('Enter');
    await field(page,'useHsaPayments').waitFor();
    const bills=page.locator('[data-review-field=hsaQualifiedExpenses] input');
    for (const control of [field(page,'useHsaPayments'),bills]) {
      const {y}=await control.boundingBox();
      assert.ok(y>54 && y<740,'both the choice and the amount are on screen');
    }
    assert.deepEqual(await saved(page),original);
    await bills.fill('1200');
    await actions(page).waitFor({state:'detached'});
    assert.ok(await bills.isVisible());
    assert.doesNotMatch(await header.innerText(),/To check/);
    const yearly=(await openSection(page,costs)).locator('.section-heading .section-value');
    assert.match(await yearly.innerText(),/18,000.*before Medicare/);
    assert.match(await yearly.innerText(),/10,000.*with Medicare/);
    await page.locator('#save-current-plan').click();
    await page.locator('.save-state[data-dirty=false]').waitFor();
    await page.reload();
    await edit(page,'Spending');
    assert.equal((await saved(page)).hsaQualifiedExpenses,1200);
    assert.doesNotMatch(await header.innerText(),/To check/);
    await page.close();

    // Someone who won't use their HSA can say so. The alert clears and their amounts survive.
    const off=await open({...startPlan(ages),...shared,...medical});
    await edit(off,'Spending');
    await openSection(off,details);
    await actions(off).getByRole('button',{name:/HSA payments/}).press('Enter');
    await field(off,'useHsaPayments').waitFor();
    const choice=off.getByRole('checkbox',{name:'Pay some healthcare costs from an HSA'});
    const amount=off.locator('[data-review-field=hsaQualifiedExpenses] input');
    const premiums=off.locator('[data-review-field=hsaQualifiedPremiums] input');
    const hsaRow=health(off).locator('summary').filter({hasText:'health savings account'});
    assert.ok(await choice.isChecked());
    assert.equal(await health(off).locator('[data-needs-review]').count(),2);
    await choice.press('Space');
    await actions(off).waitFor({state:'detached'});
    assert.equal(await amount.count(),0);
    assert.equal(await health(off).locator('[data-needs-review]').count(),0);
    assert.ok(await choice.evaluate(el=>el===document.activeElement));
    assert.match(await hsaRow.innerText(),/\bOff\b/);
    assert.match(await health(off).getByRole('status').filter({hasText:'HSA payments are off'}).innerText(),/taxe?s?.*income/);
    await choice.press('Space');
    await actions(off).waitFor();
    await amount.fill('1200');
    await premiums.fill('-5');
    await off.locator('#plan-validation').waitFor();
    await choice.press('Space');
    await off.locator('#plan-validation').waitFor({state:'hidden'});
    await off.keyboard.press('Control+k');
    await off.getByRole('combobox',{name:'Search the planner'}).fill('HSA payments');
    const found=off.locator('[role=option]').filter({hasText:'Turn HSA payments on or off'});
    assert.match(await found.innerText(),/Off/);
    await found.click();
    await off.locator('[data-review-field=useHsaPayments] input:focus').waitFor();
    await choice.press('Space');
    assert.equal(await amount.inputValue(),'1200');
    await off.locator('#plan-validation').waitFor();
    await off.locator('#save-current-plan').click();
    await field(off,'hsaQualifiedPremiums').waitFor();
    await premiums.fill('');
    await premiums.press('Tab');
    await choice.press('Space');
    await off.locator('#save-current-plan').click();
    await off.locator('.save-state[data-dirty=false]').waitFor();
    await off.reload();
    const kept=await saved(off);
    assert.deepEqual([kept.useHsaPayments,kept.hsaQualifiedExpenses],[false,1200]);
    await edit(off,'Spending');
    assert.doesNotMatch(await row(off,details).innerText(),/To check/);
    await off.close();

    const pair=startPlan(ages,ages);
    Object.assign(pair.couple.shared,shared,{useAcaSubsidyEstimate:true,acaEligible:true,acaAnnualPremium:8500,acaBenchmarkPremium:0});
    Object.assign(pair.couple.primary,{name:'Pat',healthcarePre65:11000,healthcarePost65:7600});
    Object.assign(pair.couple.spouse,medical,{name:'Lee'});
    const phone=await open(pair,375);
    await edit(phone,'Enter healthcare costs');
    await phone.locator('.section-back:visible').click();
    assert.match(await row(phone,details).innerText(),/Must fix/);
    await openSection(phone,details);
    const issues=actions(phone);
    await issues.waitFor();
    assert.match(await issues.innerText(),/benchmark premium/i);
    assert.equal(await issues.locator('li').count(),2);
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.equal(await phone.getByRole('checkbox',{name:'Pay some healthcare costs from an HSA',includeHidden:true}).count(),2);
    await issues.getByRole('button',{name:/HSA payments.*Lee/}).click();
    await phone.locator('[data-review-owner=spouse] [data-review-field=useHsaPayments] input:focus').waitFor();
    await phone.locator('[data-review-owner=spouse] [data-review-field=hsaQualifiedExpenses] input').fill('800');
    await issues.getByRole('button',{name:/benchmark premium/i}).click();
    await field(phone,'acaBenchmarkPremium').fill('9000');
    await issues.waitFor({state:'detached'});
    await phone.locator('#save-current-plan').click();
    await phone.locator('.save-state[data-dirty=false]').waitFor();
    await phone.reload();
    await edit(phone,'Tax, Roth & HSA settings');
    const before=(await saved(phone)).couple;
    assert.equal(before.spouse.hsaQualifiedExpenses,800);
    assert.equal(before.primary.hsaQualifiedExpenses,0);
    assert.equal(before.shared.acaBenchmarkPremium,9000);
    const spouse=await openSection(phone,'Lee: Social Security details');
    await spouse.locator('[data-review-field=ssBirthMonth] input').fill('14');
    await phone.locator('#plan-validation').waitFor();
    assert.match(await phone.locator('#plan-validation').innerText(),/Lee.*1 to 12.*Birth month/);
    await edit(phone,'Spending');
    await phone.locator('#save-current-plan').click();
    const month=spouse.locator('[data-review-field=ssBirthMonth] input:focus');
    await month.fill('7');
    await phone.locator('#plan-validation').waitFor({state:'hidden'});
    await phone.locator('#save-current-plan').click();
    await phone.locator('.save-state[data-dirty=false]').waitFor();
    await phone.reload();
    await edit(phone,'Spending');
    const after=(await saved(phone)).couple;
    assert.equal(after.spouse.ssBirthMonth,7);
    assert.equal(after.primary.ssBirthMonth,before.primary.ssBirthMonth);
    assert.equal(after.spouse.hsaQualifiedExpenses,800);
    assert.equal(await issues.count(),0);
    await phone.close();
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
