// Run against dist using isolated browser storage and fictional inputs.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {openPlannerPage,openSection} = require('./menu-helpers.cjs');
const ages = {currentAge:45,retirementAge:60,planThroughAge:95};
const phone = {width:375,height:812};
const laptop = {width:1536,height:780};
const button = (root,name) => root.getByRole('button',{name,exact:typeof name==='string'});
const editCategories = async page => {
  await openSection(page,'Everyday costs in retirement');
  await button(page.locator('.rb-editor'),'Edit categories').press('Enter');
};
const done = page => button(page.getByRole('dialog'),'Done').press('Enter');

async function test() {
  const {startPlan} = await import('../src/ui/startPlan.js');
  const {STORE_KEY} = await import('../src/ui/scenarioStore.js');
  const {readingKey} = await import('../src/ui/readingPreferences.js');
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors=[];
  async function open(inputs,viewport=laptop,reading=null,view='beginner') {
    const page=await browser.newPage({viewport,reducedMotion:'reduce'});
    page.setDefaultTimeout(9000);
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.addInitScript(({inputs,key,reading,readingKey,view})=>{
      if (inputs && !localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({version:1,activeScenarioId:'test',
        scenarios:[{id:'test',name:'Original',inputs}]}));
      localStorage.setItem('retirement-planner-view-v1',view);
      if (reading) localStorage.setItem(readingKey,JSON.stringify(reading));
    },{inputs,key:STORE_KEY,reading,readingKey,view});
    await page.goto('http://localhost/');
    return page;
  }
  const stored=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),STORE_KEY);
  const capture=async(page,name)=>{
    if (process.env.REVIEW_DIR) await page.screenshot({path:process.env.REVIEW_DIR+'/'+name+'.png'});
  };
  try {
    const blank=await open();
    for(const [key,value] of Object.entries(ages)) await blank.locator('[name="primary'+key+'"]').fill(String(value));
    await blank.getByText(/Continue to Basics/).press('Enter');
    const setup=blank.locator('.plan-setup');
    await button(blank,/Mark Basics reviewed and continue/).waitFor();
    await capture(blank,'setup');
    await button(blank,/Skip review for now/).press('Enter');
    await button(blank,/Mark Accounts/).waitFor();
    assert.match(await setup.innerText(),/0 of 6 pages reviewed/);
    await blank.locator('.return-back').press('Enter');
    await button(blank,/Mark Basics reviewed and continue/).press('Enter');
    await button(blank,/Mark Accounts/).waitFor();
    assert.match(await setup.innerText(),/1 of 6 pages reviewed/);
    await openPlannerPage(blank,'Spending','Edit my plan');
    await editCategories(blank);
    const editor=blank.locator('.rb-editor');
    const essential=editor.locator('[data-budget-field=essential][data-budget-index="0"]');
    await editor.getByLabel('Category 1',{exact:true}).selectOption('Groceries');
    await essential.fill('850');
    await done(blank);
    await blank.locator('#save-current-plan').click();
    const dialog=blank.getByRole('dialog');
    await dialog.getByText(/leaves out your budget draft.*Apply budget in Spending, then save again/).waitFor();
    await button(dialog,'Save plan').press('Enter');
    const status=blank.locator('.save-state');
    const reviewDraft=button(status,'Review budget draft');
    await status.filter({hasText:'Plan saved'}).waitFor();
    assert.match(await status.innerText(),/Choose Apply budget, then Save changes/);
    assert.equal(await essential.inputValue(),'850');
    assert.equal((await stored(blank)).scenarios[0].inputs.baseExpenses,0);
    await capture(blank,'budget');
    await openPlannerPage(blank,'Summary');
    await reviewDraft.click();
    await editor.locator('.rb-actions .rb-primary:focus').waitFor();
    assert.equal(await essential.inputValue(),'850');
    assert.equal((await stored(blank)).scenarios[0].inputs.baseExpenses,0);
    await blank.keyboard.press('Enter');
    assert.equal((await stored(blank)).scenarios[0].inputs.baseExpenses,0,'Apply alone must not save the plan');
    assert.match(await status.innerText(),/Unsaved changes/);
    await openPlannerPage(blank,'Summary');
    const changes=blank.locator('.pv-update');
    assert.match(await changes.innerText(),/Groceries: \$850 a month; \$10,200 a year/);
    assert.doesNotMatch(await changes.innerText(),/and \d+ more/);
    await button(changes,'Open Quick edits').click();
    const review=blank.locator('.changes-panel .baseline-controls');
    assert.match(await review.innerText(),/Groceries: \$850 a month/);
    assert.doesNotMatch(await review.innerText(),/Items: 0|Entry unit|Not entered → Not entered/);
    await button(blank.locator('.changes-panel'),'Close').click();
    await openPlannerPage(blank,'Spending','Edit my plan');
    await blank.locator('#save-current-plan').click();
    await blank.getByText('All changes saved',{exact:true}).waitFor();
    await openSection(blank,'Healthcare in retirement');
    const premium=blank.getByLabel('Yearly healthcare costs before Medicare');
    await premium.fill('12000');
    await premium.press('Tab');
    await editCategories(blank);
    await essential.fill('1000');
    await done(blank);
    await blank.locator('#save-current-plan').click();
    await dialog.getByText(/leaves out your budget draft.*Apply budget in Spending, then choose Save changes/).waitFor();
    await button(dialog,'Cancel').press('Enter');
    assert.equal(await essential.inputValue(),'1000');
    await blank.locator('#save-current-plan').click();
    await button(dialog,'Save applied changes').press('Enter');
    await reviewDraft.waitFor();
    assert.match(await status.innerText(),/Choose Apply budget, then Save changes/);
    assert.equal((await stored(blank)).scenarios[0].inputs.baseExpenses,10200);
    await editCategories(blank);
    await essential.fill('-1');
    await done(blank);
    await openPlannerPage(blank,'Summary');
    await button(status,'Fix budget draft').click();
    await editor.locator('[aria-invalid=true]:focus').waitFor();
    assert.ok(await essential.evaluate(node=>node===document.activeElement));
    await essential.fill('1000');
    await reviewDraft.waitFor();
    await done(blank);
    await button(editor,'Change spending by age').click();
    await button(editor,'+ Add phase').click();
    const percent=editor.locator('.rb-phase [data-budget-field=percent]').first();
    await percent.fill('501');
    await done(blank);
    await button(status,'Fix budget draft').click();
    await editor.locator('.rb-phase [data-budget-field=percent]:focus').waitFor();
    await percent.fill('100');
    await reviewDraft.waitFor();
    await blank.reload();
    await openPlannerPage(blank,'Spending','Edit my plan');
    await editCategories(blank);
    assert.equal(await essential.inputValue(),'850');
    await blank.close();

    // A protected plan asks for a copy. Keep the original untouched.
    const protectedPlan=await open({...startPlan(ages),baseExpenses:36000,balanceCash:1200000});
    await protectedPlan.locator('#planner-sidebar').waitFor();
    await protectedPlan.evaluate(key=>{
      const data=JSON.parse(localStorage.getItem(key));
      data.scenarios[0].isBase=true;
      localStorage.setItem(key,JSON.stringify(data));
    },STORE_KEY);
    await protectedPlan.reload();
    await openPlannerPage(protectedPlan,'Spending','Edit my plan');
    await editCategories(protectedPlan);
    const protectedEditor=protectedPlan.locator('.rb-editor');
    await protectedEditor.getByLabel('Category 1',{exact:true}).selectOption('Groceries');
    await protectedEditor.locator('[data-budget-field=essential][data-budget-index="0"]').fill('2000');
    await done(protectedPlan);
    const protectedStatus=protectedPlan.locator('.save-state');
    assert.match(await protectedStatus.innerText(),/Choose Apply budget, then Save a copy/);
    await button(protectedStatus,'Review budget draft').click();
    await protectedEditor.locator('.rb-primary:focus').waitFor();
    await protectedPlan.keyboard.press('Enter');
    await protectedPlan.locator('#save-current-plan').click();
    const copyDialog=protectedPlan.getByRole('dialog',{name:'Save a new plan'});
    await copyDialog.getByLabel('Plan name').fill('Smaller budget');
    await button(copyDialog,'Save plan').click();
    await copyDialog.waitFor({state:'hidden'});
    assert.deepEqual((await stored(protectedPlan)).scenarios.map(p=>p.inputs.baseExpenses),[36000,24000]);
    await protectedPlan.close();

    for(const keepOpen of [false,true]) {
      const inputs=keepOpen ? startPlan(ages,{...ages,currentAge:43}) : startPlan(ages);
      const shared=plan=>keepOpen ? plan.couple.shared : plan;
      Object.assign(shared(inputs),{baseExpenses:30000,balanceCash:2000000,inflation:0.03});
      const page=await open(inputs);
      await openPlannerPage(page,'Compare forecasts','What if?');
      await page.getByRole('radio',{name:'Custom'}).check();
      const rate=page.locator('.forecast-fields input[aria-label="General inflation"]');
      await rate.fill('105');
      await page.locator('#save-current-plan').click();
      await page.getByText(/Finish entering a valid rate or home value before saving/).waitFor();
      assert.equal((await stored(page)).scenarios.length,1);
      if (!keepOpen) {
        await rate.fill('5.2');
        await page.reload();
        await openPlannerPage(page,'Compare forecasts','What if?');
        assert.equal(await rate.inputValue(),'5.2');
        await openPlannerPage(page,'Basics','Edit my plan');
        await openSection(page,'Growth and inflation');
        const later=page.getByLabel('How fast prices rise each year (inflation)',{exact:true});
        await later.fill('4');
        await later.press('Tab');
        await page.keyboard.press('Control+k');
        const search=page.locator('.planner-search').getByRole('combobox');
        await search.fill('inflation');
        await page.locator('.search-best').getByText('Custom preview 4%. Current plan 3%',{exact:true}).waitFor();
        await search.press('Escape');
        await openPlannerPage(page,'Compare forecasts','What if?');
        assert.equal(await rate.inputValue(),'4');
      }
      await rate.fill('6.8');
      const save=keepOpen ? button(page,/Save forecast as a new plan/) : page.locator('#save-current-plan');
      await save.click();
      const modal=page.getByRole('dialog');
      await modal.getByText('6.8%',{exact:true}).waitFor();
      await modal.getByLabel('Plan name').fill('Inflation review');
      await capture(page,keepOpen?'forecast-stay':'forecast');
      await button(modal,'Cancel').press('Enter');
      assert.equal(await rate.inputValue(),'6.8');
      assert.equal((await stored(page)).scenarios.length,1);
      await save.click();
      await modal.getByLabel('Plan name').fill('Inflation review');
      await button(modal,'Apply rates and save copy').press('Enter');
      await modal.waitFor({state:'hidden'});
      const {activeScenarioId,scenarios}=await stored(page);
      assert.equal(scenarios.length,2);
      assert.equal(shared(scenarios[0].inputs).inflation,0.03);
      assert.ok(Math.abs(shared(scenarios[1].inputs).inflation-0.068)<1e-12);
      assert.equal(activeScenarioId,scenarios[keepOpen?0:1].id);
      if (keepOpen) {
        assert.equal(scenarios[1].inputs.couple.spouse.currentAge,43);
        await page.locator('#header-forecast').selectOption('expected');
        await page.locator('#scenario-picker').selectOption(scenarios[1].id);
        const discard=button(page.getByRole('dialog'),'Continue');
        await discard.click();
      }
      await page.locator('#scenario-picker').getByText('Inflation review',{exact:true}).waitFor({state:'attached'});
      await page.waitForFunction(id=>document.querySelector('#scenario-picker')?.value===id,scenarios[1].id);
      await page.reload();
      await openPlannerPage(page,'Compare forecasts','What if?');
      await page.locator('.forecast-fields dd').getByText('6.8%',{exact:true}).first().waitFor();
      await page.close();
    }

    const zero=await open(startPlan(ages),phone,{size:'extra',space:true,contrast:true});
    const action=button(zero,/Enter spending or confirm/);
    await action.waitFor();
    const box=await action.boundingBox();
    assert.ok(box.y+box.height<phone.height-60,JSON.stringify(box));
    await capture(zero,'phone-missing');
    await action.press('Enter');
    await button(zero,'Confirm $0 a year').press('Enter');
    await button(zero,'Undo $0 confirmation').waitFor();
    assert.equal(await zero.locator('.rb-issue:visible').count(),0);
    await zero.locator('#save-current-plan').click();
    await zero.getByText('All changes saved',{exact:true}).waitFor();
    assert.equal((await stored(zero)).scenarios[0].inputs.retirementSpendingZeroConfirmed,true);
    await zero.reload();
    await zero.locator('.phone-answer').getByText(/costs are set to/).waitFor();
    await zero.close();

    for (const [view,reading] of [['beginner',null],['advanced',null],['beginner',{size:'extra',space:true,contrast:true}]]) {
      const page=await open({...startPlan(ages),baseExpenses:30000,balanceCash:2000000},phone,reading,view);
      const answer=page.locator('.phone-answer h3');
      await answer.waitFor();
      await page.evaluate(()=>document.fonts.ready);
      const box=await answer.boundingBox();
      assert.ok(box.y>=0 && box.y+box.height<phone.height-60,JSON.stringify(box));
      assert.match(await answer.innerText(),/cover expenses through age 95/);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await capture(page,reading?'phone-large':'phone-'+view);
      const guide=button(page,/Show Summary guide/);
      await guide.press('Enter');
      await page.locator('#page-guide-heading').waitFor();
      await button(page,/Hide Summary guide/).press('Enter');
      assert.ok(await guide.evaluate(el=>document.activeElement===el));
      await page.setViewportSize(laptop);
      assert.equal(await page.locator('.phone-answer:visible').count(),0);
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}
test().catch(error=>{console.error(error);process.exitCode=1;});
