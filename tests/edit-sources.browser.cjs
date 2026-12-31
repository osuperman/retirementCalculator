// Built app, fictional plans in a new browser context, no external requests.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {openPlannerPage}=require('./menu-helpers.cjs');
const built=process.env.EDIT_BUILD || 'dist';
const action=(root,name)=>root.getByRole('button',{name,exact:typeof name==='string'});

async function test(protectedPlan) {
  const {couple,zero}=await import('./fixtures.mjs');
  const {STORE_KEY}=await import('../src/ui/scenarioStore.js');
  const inputs={mode:'couple',couple:couple(
    {name:'Jill',currentAge:66,retirementAge:66,planThroughAge:83,ssAge:66,ssIncome:14000},
    {name:'Jo',currentAge:64,retirementAge:64,planThroughAge:81,pensionIncome:12000,pensionStartAge:64,ssIncome:19000,ssAge:65,
      balanceTradIra:200000,rothSchedule:{name:'Custom schedule',amounts:{67:10000}}},
    {baseExpenses:60000,balanceCash:900000,preReturn:.04,mortgageBalance:80000,mortgageApr:.04,mortgageMonths:360})};
  const other=structuredClone(inputs);
  other.couple.spouse.retirementAge=68;
  other.couple.shared.baseExpenses=65000;
  const saved={version:1,activeScenarioId:'a',scenarios:[
    {id:'a',name:'Current',inputs,isBase:protectedPlan},{id:'b',name:'Later',inputs:other},
    {id:'zero',name:'No everyday costs',inputs:{...zero,balanceCash:20000,retirementSpendingZeroConfirmed:true}}]};
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page=await browser.newPage({viewport:{width:1536,height:780},reducedMotion:'reduce'});
    page.setDefaultTimeout(8000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:built+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[STORE_KEY,saved]);
    const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),STORE_KEY);
    await page.reload();
    const go=(title,group)=>openPlannerPage(page,title,group);
    const shot=async(target,name)=>{
      if (process.env.EDIT_SHOTS) await target.screenshot({path:process.env.EDIT_SHOTS+'/'+name+'.png'});
    };
    const focus=async(label,value)=>{
      await page.waitForFunction(text=>document.activeElement.labels?.[0]?.textContent.includes(text),label);
      if (value!==undefined) assert.equal(await page.locator(':focus').inputValue(),String(value));
    };
    await go('Estate & beneficiaries');
    const warning=page.locator('.estate-highlight [role=alert]');
    await warning.waitFor();
    assert.equal(await action(warning,'Enter home value').count(),1);
    await action(warning,'Enter home value').press('Enter');
    await focus('Main home value today');
    await page.locator(':focus').fill('235000');
    await warning.waitFor({state:'hidden'});
    await go('Compare forecasts','What if?');
    await shot(page.locator('.forecast-editor:visible'),'forecast-rates');
    await action(page,'Edit current rates').press('Enter');
    await focus('Growth per year before you retire',4);
    await go('Compare forecasts','What if?');
    await action(page,'Edit healthcare inflation').click();
    await focus('How fast health costs rise');
    await go('Year by year','Timeline & results');
    await action(page,/^Next year/).click();
    await page.getByRole('tab',{name:'Income and taxes'}).click();
    await shot(page.locator('.year-groups:visible section').first(),'income');
    await action(page,'Edit pension for Jo').press('Enter');
    await focus('Pension per year',12000);
    await page.goBack();
    await page.locator('.year-inspector h2:visible').filter({hasText:'2027'}).waitFor();
    await action(page,'Edit claiming age for Jill').click();
    await focus('Age you start Social Security',66);
    await go('Projected taxes','Tax & healthcare projections');
    await shot(page.locator('.cost-review:visible'),'conversion');
    await action(page,/Edit yearly Roth conversions for Jo .*2029/).click();
    await focus('2029',10000);
    assert.equal(await page.getByLabel('Whose account?').inputValue(),'spouse');
    await page.locator(':focus').fill('12500');
    await go('Projected taxes','Tax & healthcare projections');
    await action(page,/Edit yearly Roth conversions for Jill/).click();
    await page.locator('.ra-years input:focus').waitFor();
    assert.equal(await page.getByLabel('Whose account?').inputValue(),'primary');
    await page.getByLabel('Whose account?').selectOption('spouse');
    assert.equal(await page.locator('.ra-years').getByRole('textbox',{name:/2029/}).inputValue(),'12,500');
    await go('Retirement age & spending','What if?');
    const form=page.locator('.scenario-custom');
    const amount=form.locator('input');
    const preview=action(form,'Preview amount');
    await shot(page.locator('.scenario-grid-panel'),'examples');
    assert.match(await page.locator('.scenario-grid thead').innerText(),/\$9,000 less \(15%\)/);
    assert.match(await page.locator('.scenario-grid thead').innerText(),/\$15,000 more \(25%\)/);
    await amount.fill('-10');
    await preview.click();
    assert.equal(await amount.getAttribute('aria-invalid'),'true');
    await amount.fill('57250');
    await preview.press('Enter');
    const result=form.locator('.scenario-focus');
    assert.match(await result.innerText(),/\$2,750 less \(4.58%\)/);
    await form.locator('select').first().selectOption('percent');
    assert.equal(await result.count(),0);
    await page.setViewportSize({width:375,height:812});
    await amount.fill('10');
    await preview.click();
    assert.match(await result.innerText(),/\$66,000 a year/);
    assert.match(await result.innerText(),/\$6,000 more \(10%\)/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await shot(form,'mobile-amount');
    await action(result,'Cancel preview').click();
    assert.equal(await result.count(),0);
    assert.equal(await amount.inputValue(),'');
    await page.setViewportSize({width:1536,height:780});
    await go('Compare plans','Saved plans');
    const compare=page.locator('.cp-view');
    await compare.locator('.cp-choices select').nth(1).selectOption('saved:b');
    const diff=compare.locator('.cp-diff');
    await diff.locator('summary').press('Enter');
    await shot(diff,'differences');
    const edit=action(diff,/Open Plan B to edit .*Age you retire in Later/);
    await edit.press('Enter');
    const discard=page.getByRole('dialog',{name:'Confirm change'});
    await discard.waitFor();
    assert.match(await discard.innerText(),/unapplied Roth/);
    await action(discard,'Cancel').click();
    assert.equal((await read()).activeScenarioId,'a');
    await edit.click();
    await action(discard,'Discard draft and continue').click();
    const prompt=page.locator('.workspace-dialog[open]');
    await action(prompt,'Cancel').click();
    assert.equal((await read()).activeScenarioId,'a');
    await edit.click();
    await action(discard,'Discard draft and continue').click();
    await prompt.locator('.save-now').click();
    if (protectedPlan) {
      const save=page.locator('dialog[open]').filter({hasText:'Plan name'});
      await save.getByLabel('Plan name').fill('Updated estate');
      await action(save,'Save plan').click();
    }
    await focus('Age you retire',68);
    const after=await read();
    assert.equal(after.activeScenarioId,'b');
    if (protectedPlan) {
      assert.equal(after.scenarios[0].inputs.couple.shared.estatePlan?.homeValue ?? 0,0);
      assert.equal(after.scenarios.find(p=>p.name==='Updated estate').inputs.couple.shared.estatePlan.homeValue,235000);
    } else assert.equal(after.scenarios[0].inputs.couple.shared.estatePlan.homeValue,235000);
    assert.equal(after.scenarios[1].inputs.couple.shared.baseExpenses,65000);
    assert.equal(after.scenarios[0].inputs.couple.spouse.rothSchedule.amounts[67],10000);
    await go('Compare plans','Saved plans');
    if (!await diff.evaluate(node=>node.open)) await diff.locator('summary').click();
    await action(diff,/Open Plan [AB] to edit .*everyday spending in retirement in Later/).click();
    await page.locator('[data-budget-current]:focus').waitFor();
    await page.locator('#scenario-picker').selectOption('zero');
    await page.waitForFunction(()=>document.querySelector('#scenario-picker').value==='zero');
    await go('Retirement age & spending','What if?');
    await amount.fill('2500');
    await preview.click();
    assert.match(await result.innerText(),/\$2,500 more · No percentage from \$0/);
    assert.match(await result.innerText(),/\$20,000 → \$17,500/);
    assert.equal((await read()).scenarios[2].inputs.baseExpenses,0);
    assert.deepEqual(errors,[]);
    console.log('Edit sources, per-person routes, previews and safe switching passed.',{protectedPlan});
  } finally { await browser.close(); }
}
test(false).then(()=>test(true)).catch(error=>{console.error(error);process.exitCode=1;});
