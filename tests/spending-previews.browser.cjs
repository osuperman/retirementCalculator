// Run against a local production build. Only fictional plans in a fresh context.
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const { openPlannerPage, openFold, openSection }=require('./menu-helpers.cjs');
const button=(scope,name)=>scope.getByRole('button',{name,exact:true});
const built=process.env.SPENDING_BUILD || 'dist';
const shot=async (target,name)=>{
  if (process.env.SPENDING_SHOTS) await target.screenshot({path:process.env.SPENDING_SHOTS+'/'+name+'.png'});
};

async function run() {
  const { zero,couple }=await import('./fixtures.mjs');
  const { STORE_KEY }=await import('../src/ui/scenarioStore.js');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page=await browser.newPage({viewport:{width:1536,height:780},reducedMotion:'reduce'});
    page.setDefaultTimeout(10000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:built+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    const alex={...zero,currentAge:60,retirementAge:65,planThroughAge:95,balanceCash:40000,balanceTaxable:140000,
      balance401k:490000,balanceRoth:80000,baseExpenses:51000,preReturn:.06,postReturn:.05,cashReturn:.025,
      inflation:.025,healthcarePre65:12000,healthcarePost65:6000,ssIncome:27000,ssAge:67,
      salaryIncome:95000,salaryConfirmed:true,workingExpenses:50000,contrib401k:10000};
    const jo={mode:'couple',couple:couple({planThroughAge:76,balanceRoth:40000},
      {currentAge:62,retirementAge:62,planThroughAge:78,balanceRoth:60000},
      {baseExpenses:12000,balanceCash:200000,expenseAmount:4000,expenseYear:2029,expenseMonth:5})};
    const saved={version:1,activeScenarioId:'alex',scenarios:[{id:'alex',name:'Alex',inputs:alex},{id:'jo',name:'Jo and Kit',inputs:jo}]};
    await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[STORE_KEY,saved]);
    const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),STORE_KEY);
    await page.reload();
    await openFold(page,'.spending-fold');
    const panel=page.locator('.spending-fold .everyday-comparison:visible');
    await panel.getByText('$4,916.67',{exact:true}).waitFor({timeout:30000});
    assert.match(await panel.innerText(),/\$4,250\s+\$51,000/);
    await shot(panel,'spending-comparison');
    const previous=await read();
    const launch=button(panel,'Preview extra travel');
    await launch.press('Enter');
    const dialog=page.locator('.planner-tool[open]');
    const amount=dialog.getByRole('spinbutton');
    const preview=button(dialog,'Preview effect');
    const result=dialog.locator('.event-answer');
    await amount.fill('-500');
    await preview.click();
    assert.equal(await result.count(),0);
    assert.ok(await amount.evaluate(input=>document.activeElement===input));
    await amount.fill('500');
    await preview.click();
    assert.match(await result.innerText(),/\$689,696/);
    assert.match(await dialog.innerText(),/2041 \(age 75\)/);
    await shot(dialog,'spending-travel');
    await amount.fill('300');
    assert.equal(await result.count(),0);
    await page.keyboard.press('Escape');
    assert.deepEqual(await read(),previous);
    assert.ok(await launch.evaluate(el=>el===document.activeElement));

    await openPlannerPage(page,'Financial timeline','Timeline & results');
    await page.locator('.tl-row').filter({hasText:'2031'}).locator('.tl-plate').click();
    const eventButton=page.locator('.tl-add .event-launch button');
    await eventButton.click();
    const type=dialog.getByLabel('What would you like to try?');
    await type.selectOption('property');
    await button(dialog,'Enter property details').click();
    const property=page.locator('dialog.pd-dialog[open]');
    assert.equal(await property.getByLabel(/Purchase year/).inputValue(),'2031');
    await property.getByLabel('Name').fill('Cabin');
    await property.getByLabel(/Purchase year/).fill('2032');
    await property.getByLabel(/Purchase price/).fill('200000');
    await property.getByLabel(/Annual ownership costs/).fill('5000');
    await button(property,'Preview effect').click();
    await result.waitFor();
    assert.match(await result.innerText(),/2057 \(age 91\)/);
    await shot(dialog,'spending-cabin');
    await button(dialog,'Save a copy').click();
    const copy=page.getByRole('dialog',{name:'Save a new plan'});
    await copy.getByLabel('Plan name').fill('Cabin test');
    await button(copy,'Save plan').click();
    await copy.waitFor({state:'hidden'});
    const store=await read();
    assert.equal(store.activeScenarioId,'alex');
    assert.deepEqual(store.scenarios[0].inputs,previous.scenarios[0].inputs);
    const cabin=store.scenarios.find(item=>item.name==='Cabin test');
    assert.equal(cabin.inputs.propertyDebt.properties[0].value,200000);
    await page.locator('#scenario-picker').selectOption(cabin.id);
    await openPlannerPage(page,'Financial timeline','Timeline & results');
    await page.locator('.tl-list').getByText('Buy Cabin').waitFor();
    await page.locator('#scenario-picker').selectOption('jo');
    await openPlannerPage(page,'Financial timeline','Timeline & results');
    await eventButton.click();
    await type.selectOption('gift');
    await dialog.getByRole('combobox',{name:'Year',exact:true}).selectOption('2030');
    await amount.fill('8000');
    await preview.click();
    assert.equal(await result.count(),0);
    await dialog.getByRole('checkbox').check();
    await preview.click();
    assert.match(await result.innerText(),/2030 \(ages 64 \/ 66\)/);
    await button(dialog,'Cancel').click();
    assert.equal((await read()).scenarios.find(p=>p.id==='jo').inputs.couple.shared.expenseAmount,4000);

    await openPlannerPage(page,'Spending','Edit my plan');
    const details=await openSection(page,'Everyday costs in retirement');
    const testRow=button(details,'Test a different budget');
    await testRow.click();
    await button(details,'Preview extra travel').click();
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>{document.documentElement.dataset.reading='extra';});
    await amount.fill('100');
    await preview.click();
    await result.waitFor();
    await shot(page,'spending-phone');
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await button(dialog,'Apply to current plan').click();
    await details.getByText('Extra travel applied to your current plan.').waitFor();
    await page.keyboard.press('Escape');
    assert.ok(await testRow.evaluate(el=>el===document.activeElement),'Closing the test returns to its row');
    await details.locator('.budget-answer').getByText('$13,200 a year',{exact:true}).waitFor();
    assert.equal((await read()).scenarios.find(p=>p.id==='jo').inputs.couple.shared.baseExpenses,12000);
    await page.setViewportSize({width:1536,height:780});
    await button(page.locator('.plan-save'),'Save changes').click();
    await page.locator('.save-state').filter({hasText:'All changes saved'}).waitFor();
    await page.reload();
    const updated=(await read()).scenarios.find(p=>p.id==='jo').inputs.couple;
    assert.equal(updated.shared.baseExpenses,13200);
    assert.equal(updated.shared.expenseAmount,4000);
    assert.equal(updated.shared.lifestyleBudget.items.at(-1).to,69);
    assert.equal(updated.primary.balanceRoth,40000);
    assert.equal(updated.spouse.balanceRoth,60000);
    await openPlannerPage(page,'When to cut spending','What if?');
    await page.locator('.sg-view + .everyday-comparison').getByText('$1,100',{exact:true}).waitFor();

    // SP04: a second purchase must not remount the property editor and lose its draft.
    await openPlannerPage(page,'Spending','Edit my plan');
    const properties=await openSection(page,'Additional properties');
    await button(properties,'+ Add property').click();
    await property.getByLabel('Name').fill('First draft');
    await property.getByLabel(/Current property value/).fill('100000');
    await button(property,'Preview effect').click();
    await button(properties,'Edit First draft').waitFor();
    await openPlannerPage(page,'Financial timeline','Timeline & results');
    await eventButton.click();
    await type.selectOption('property');
    await button(dialog,'Enter property details').click();
    await property.getByLabel('Name').fill('Separate purchase');
    await property.getByLabel(/Purchase price/).fill('32000');
    await button(property,'Preview effect').click();
    await result.waitFor();
    assert.equal(await button(dialog,'Apply to current plan').count(),0,
      'Applying the timeline purchase would discard the unapplied property in Spending');
    assert.match(await result.innerText(),/property draft/i);
    await button(dialog,'Save a copy').click();
    assert.match(await copy.innerText(),/property draft stays in Spending/);
    await copy.getByLabel('Plan name').fill('Separate purchase test');
    await button(copy,'Save plan').click();
    await copy.waitFor({state:'hidden'});
    const latest=await read();
    assert.equal(latest.activeScenarioId,'jo');
    assert.equal(latest.scenarios.find(p=>p.id==='jo').inputs.couple.shared.propertyDebt,undefined);
    assert.deepEqual(latest.scenarios.find(p=>p.name==='Separate purchase test').inputs.couple.shared.propertyDebt.properties.map(p=>p.name),['Separate purchase']);
    await eventButton.click();
    await type.selectOption('property');
    await button(dialog,'Enter property details').click();
    await property.getByLabel('Name').fill('New purchase');
    await property.getByLabel(/Purchase price/).fill('45000');
    await button(property,'Preview effect').click();
    await button(dialog,'Review property draft').click();
    await button(properties,'Edit First draft').waitFor();
    await button(properties,'Discard preview').click();
    await openPlannerPage(page,'Financial timeline','Timeline & results');
    await eventButton.click();
    await type.selectOption('property');
    await button(dialog,'Enter property details').click();
    await property.getByLabel('Name').fill('Second preview');
    await property.getByLabel(/Purchase price/).fill('30000');
    await button(property,'Preview effect').click();
    await button(dialog,'Apply to current plan').waitFor();
    await button(dialog,'Cancel').click();
    assert.deepEqual(errors,[]);
    console.log('SP01–SP04 passed · budget, preview, validation, cancel, copy, save and reopen');
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
