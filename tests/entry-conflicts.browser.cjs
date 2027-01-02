const {chromium}=require('playwright');
const {openPlannerPage,openSection}=require('./menu-helpers.cjs');
const assert=require('node:assert/strict');

(async()=>{
  const {startPlan}=await import('../src/ui/startPlan.js');
  const {setBudget}=await import('../src/finance/lifestyle.js');
  const {STORE_KEY}=await import('../src/ui/scenarioStore.js');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors=[];
  async function open(inputs) {
    const page=await browser.newPage({viewport:{width:1440,height:940}});
    page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
    page.setDefaultTimeout(5000);
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    if (inputs) await page.addInitScript(([key,inputs])=>{
      if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({version:1,activeScenarioId:'test',
        scenarios:[{id:'test',name:'Test',inputs}]}));
    },[STORE_KEY,inputs]);
    await page.goto('http://localhost/');
    if (!inputs) await page.getByText(/Explore the sample plan/).first().click();
    return page;
  }
  const width=async(page,w)=>{
    await page.setViewportSize({width:w,height:880});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1 &&
      [...document.querySelectorAll('dialog[open]')].every(el=>el.scrollWidth<=el.clientWidth+1)),'page overflow at '+w);
  };
  // Measure the editable box, so the sign stays clear even when the value
  // fills the field or the browser shows its number controls.
  async function checkUnits(fields,sign,count) {
    assert.equal(await fields.count(),count);
    const gaps=await fields.evaluateAll((inputs,sign)=>inputs.map(input=>{
      const symbol=[...input.parentElement.children].find(el=>el.textContent.trim()===sign);
      const box=input.getBoundingClientRect(), unit=symbol.getBoundingClientRect();
      const style=getComputedStyle(input);
      return {
        inside:unit.width>0 && unit.left>=box.left && unit.right<=box.right,
        clearance:sign==='$' ? box.left+parseFloat(style.paddingLeft)-unit.right
          : unit.left-(box.right-parseFloat(style.paddingRight))
      };
    }),sign);
    for (const {inside,clearance} of gaps) {
      assert.ok(inside,sign+' outside the input');
      assert.ok(clearance>=4,sign+' too close to the editable area ('+clearance+'px)');
    }
  }
  try {
    const page=await open();
    await openPlannerPage(page,'Spending','Edit my plan');
    assert.equal(await page.locator('#planner-sidebar button[aria-label="Retirement budget"]').count(),0);
    await openSection(page,'Everyday costs in retirement');
    assert.equal(await page.locator('.rb-editor').count(),1);
    assert.match(await page.locator('.rb-source').innerText(),/Sample plan/);
    assert.equal(await page.locator('.budget-answer .budget-annual').innerText(),'$60,000 a year');
    const editor=page.locator('.rb-editor');
    const field=name=>editor.getByLabel(name,{exact:true});
    const essential=editor.locator('[data-budget-field=essential][data-budget-index="0"]');
    const extras=editor.locator('[data-budget-field=extra][data-budget-index="0"]');
    const apply=editor.getByRole('button',{name:'Apply budget'});
    const heading=page.locator('[data-settings-title="Everyday costs in retirement"] .section-heading');
    const row=page.locator('[data-section-row="Everyday costs in retirement"]');
    const openCategories=()=>editor.getByRole('button',{name:'Edit categories',exact:true}).press('Enter');
    const done=()=>page.locator('dialog[open]').getByRole('button',{name:'Done',exact:true}).press('Enter');
    const wouldWarn=()=>page.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})));
    assert.equal(await wouldWarn(),false);
    assert.equal(await essential.inputValue(),'');
    assert.ok(await apply.isDisabled());
    await openCategories();
    const options=await field('Category 1').locator('option').allTextContents();
    assert.ok(!options.some(n=>/rent|mortgage|health|tax|loan|everyday spending/i.test(n)));
    await field('Category 1').selectOption('Groceries');
    await essential.fill('400');
    await extras.fill('100');
    await editor.getByText('$500/mo',{exact:true}).waitFor();
    assert.match(await editor.locator('.rb-feedback').innerText(),/Draft: \$500 a month\. \$4,500 less/);
    assert.equal(await wouldWarn(),true);
    await done();
    for (const shown of [heading,row]) {
      assert.match(await shown.innerText(),/Changes not applied/);
      assert.match(await shown.innerText(),/\$60,000 a year/);
    }
    await openPlannerPage(page,'Income','Edit my plan');
    await openPlannerPage(page,'Spending','Edit my plan');
    assert.match(await row.innerText(),/Changes not applied/);
    await openSection(page,'Everyday costs in retirement');
    await openCategories();
    assert.equal(await essential.inputValue(),'400');
    // Choosing ages starts from the plan, so the monthly amount doesn't move.
    await field('When, Groceries, category 1').selectOption('Between two ages');
    await editor.getByText('$500/mo',{exact:true}).waitFor();
    await field('When, Groceries, category 1').selectOption('Every year');
    await editor.getByText('+ Add category').press('Enter');
    assert.ok(await field('Category 2').evaluate(el=>el===document.activeElement));
    assert.ok(await field('Category 2').locator('option',{hasText:'Groceries'}).evaluate(el=>el.disabled));
    const when=field('When, Groceries, category 1');
    const chosen=()=>when.locator('option:checked').innerText();
    assert.equal(await chosen(),'Every year');
    assert.equal(await editor.locator('.rb-ages').count(),0);
    await when.selectOption('Between two ages');
    assert.ok(Number(await field('From age 1').inputValue())>0);
    assert.ok(Number(await field('Through age 1').inputValue())>65);
    // Clearing an age keeps its field until focus leaves, then the menu matches the budget.
    await field('From age 1').fill('');
    assert.equal(await chosen(),'Between two ages');
    await field('Through age 1').focus();
    assert.ok(await field('From age 1').isVisible());
    await essential.focus();
    assert.equal(await chosen(),'Until an age');
    assert.equal(await field('From age 1').count(),0);
    await when.selectOption('Every year');
    assert.equal(await editor.locator('.rb-ages').count(),0);
    await when.selectOption('Until an age');
    await field('Through age 1').fill('65');
    await field('Category 2').selectOption('Groceries');
    // The overlapping category must reveal its age fields automatically.
    assert.ok(await field('From age 2').isVisible());
    await field('From age 2').fill('65');
    await editor.locator('[data-budget-field=essential][data-budget-index="1"]').fill('350');
    await editor.getByRole('alert').filter({hasText:/appears twice/}).waitFor();
    assert.match(await editor.locator('.rb-actions').innerText(),/appears twice/);
    assert.equal(await field('From age 2').getAttribute('aria-describedby'),await editor.getByRole('alert').getAttribute('id'));
    assert.ok(await apply.isDisabled());
    assert.ok(await editor.getByRole('button',{name:'Save as new plan'}).isDisabled());
    assert.equal(await editor.locator('.rb-coverage').count(),0);
    await field('From age 2').fill('66');
    assert.ok(await apply.isEnabled());
    const units=editor.getByRole('group',{name:'Enter amounts'});
    assert.equal(await units.getByRole('button',{name:'Per month'}).getAttribute('aria-pressed'),'true');
    const perYear=units.getByRole('button',{name:'Per year'});
    await perYear.click();
    assert.equal(await perYear.getAttribute('aria-pressed'),'true');
    assert.equal(await essential.inputValue(),'4800');
    assert.equal(await extras.inputValue(),'1200');
    await essential.fill('');
    assert.ok(await apply.isDisabled());
    await essential.fill('4800');
    const widths=async()=>{
      for (const w of [320,375,720]) await width(page,w);
      await page.evaluate(()=>{document.body.style.zoom='2';});
      await width(page,1280);
      await page.evaluate(()=>{document.body.style.zoom='';});
      await width(page,1440);
    };
    await widths();
    await done();
    await widths();
    await apply.press('Enter');
    await editor.locator('.rb-actions :focus').filter({hasText:/Budget applied. Choose Save plan to keep it/}).waitFor();
    assert.equal(await wouldWarn(),false);
    for (const shown of [heading,row]) assert.doesNotMatch(await shown.innerText(),/Changes not applied/);
    assert.ok(await apply.isDisabled());
    assert.ok(await editor.getByRole('button',{name:'Save as new plan'}).isEnabled());
    await page.locator('.plan-save').getByText('Save plan').click();
    await page.locator('dialog[open] .primary-action').click();
    await page.waitForFunction(key=>!!localStorage.getItem(key),STORE_KEY);
    const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs,STORE_KEY);
    assert.equal(saved.lifestyleBudget.items.length,2);
    assert.equal(saved.lifestyleBudget.items[0].desired,500);
    await openSection(page,'Debts and loans');
    await page.getByLabel('Credit card debt',{exact:true}).fill('3500');
    await page.keyboard.press('Tab');
    for (const w of [1440,390]) {
      await width(page,w);
      await checkUnits(page.getByLabel('Credit card debt',{exact:true}),'$',1);
      await checkUnits(page.getByLabel('Credit card interest rate',{exact:true}),'%',1);
    }
    await width(page,1440);
    await page.getByText('+ Add loan or card').click();
    assert.ok(await page.locator('dialog[open] option',{hasText:'Credit card'}).evaluate(el=>el.disabled));
    await page.keyboard.press('Escape');
    await openSection(page,'Additional properties');
    await page.locator('.pd-panel [data-jump=properties]:visible').waitFor();
    assert.equal(await page.locator('.pd-panel:visible [data-jump=debts]').count(),0);
    await page.close();

    const person={currentAge:51,retirementAge:62,planThroughAge:85};
    const joint=startPlan(person,{...person,currentAge:49});
    const couple=await open(joint);
    await openPlannerPage(couple,'Spending','Edit my plan');
    await openSection(couple,'Everyday costs and healthcare before retirement');
    const worker=couple.getByLabel('Add an expense before retirement');
    await worker.selectOption('Healthcare while working');
    await couple.getByLabel('Healthcare while working ($ per year)').fill('2500');
    assert.equal(await worker.locator('option',{hasText:'Healthcare while working'}).count(),0);
    await openSection(couple,'Healthcare in retirement');
    assert.equal(await couple.getByLabel('Yearly healthcare costs before Medicare').count(),2);
    assert.equal(await couple.getByLabel('Yearly healthcare costs with Medicare').count(),2);
    const costs=couple.getByLabel('Yearly healthcare costs before Medicare');
    await costs.first().fill('12000');
    await costs.first().press('Tab');
    assert.equal(await costs.first().inputValue(),'12000');
    await checkUnits(costs,'$',2);
    for (const [field,count] of [['acaAnnualPremium',1],['acaBenchmarkPremium',1],['hsaQualifiedExpenses',2],['hsaQualifiedPremiums',2]]) {
      const entries=couple.locator('[data-review-field="'+field+'"] input');
      assert.equal(await entries.count(),count);
      assert.ok(await entries.evaluateAll(els=>els.every(el=>el.closest('[data-settings-page="spending"]'))));
    }
    await openSection(couple,'Surviving spouse');
    await couple.getByLabel('Add a survivor expense').selectOption('Groceries');
    await couple.locator('[data-review-field=survivorBaseExpenses] input').fill('6000');
    await openSection(couple,'Healthcare in retirement');
    await width(couple,375);
    await checkUnits(costs,'$',2);
    await width(couple,1440);
    assert.equal(await couple.locator('[data-review-field=survivorBaseExpenses] input').inputValue(),'6000');
    await openSection(couple,'Everyday costs in retirement');
    assert.match(await couple.locator('[data-settings-title="Everyday costs in retirement"] .section-heading').innerText(),/Not entered/);
    assert.equal(await couple.locator('.rb-source').count(),0);
    await couple.locator('.rb-editor').waitFor();
    await couple.close();

    const single={...startPlan(person),baseExpenses:58000};
    const stored=await open(single);
    await openPlannerPage(stored,'Spending','Edit my plan');
    const savedBudget=stored.locator('[data-settings-title="Everyday costs in retirement"]');
    const savedRow=stored.locator('[data-section-row="Everyday costs in retirement"]');
    assert.ok(await savedBudget.isHidden());
    assert.match(await savedRow.innerText(),/\$58,000 a year/);
    await stored.keyboard.press('Control+k');
    const find=stored.getByRole('combobox',{name:'Search the planner'});
    await find.fill('Retirement budget');
    await find.press('Enter');
    await stored.locator('.rb-source').waitFor();
    assert.match(await stored.locator('.rb-source').innerText(),/One annual amount/);
    assert.equal(await savedBudget.locator('.budget-answer .budget-annual').innerText(),'$58,000 a year');
    await stored.getByText('Remove annual amount',{exact:true}).click();
    await stored.locator('dialog[open]').getByText('Remove amount',{exact:true}).click();
    await stored.locator('.rb-source').waitFor({state:'detached'});
    for (const shown of [savedBudget.locator('.section-heading'),savedRow]) assert.match(await shown.innerText(),/Not entered/);
    await stored.keyboard.press('Control+k');
    await find.fill('Yearly price of your health plan');
    await find.press('Enter');
    await stored.locator('.spending-editor [data-review-field="acaAnnualPremium"] input:focus').waitFor();
    await stored.keyboard.press('Control+k');
    await find.fill('Monthly rent in the first rental year');
    await find.press('Enter');
    await stored.locator('.spending-editor [data-cost-field="monthlyRent"] input:focus').waitFor();
    await stored.close();

    const entry={label:'Travel',essential:200,desired:300};
    const conflict=await open(setBudget(joint,{enabled:true,level:'desired',simpleAnnual:0,items:[entry,entry],phases:[]}));
    await conflict.locator('.save-error').getByText(/Review everyday costs in Spending/).click();
    await conflict.locator('dialog[open] [aria-invalid=true]:focus').waitFor();
    await conflict.getByLabel('Remove category 2').click();
    await conflict.locator('dialog[open]').getByRole('button',{name:'Done',exact:true}).click();
    await conflict.getByRole('button',{name:'Apply budget'}).click();
    await conflict.locator('.save-error').waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
    console.log('Spending, age ranges, cards, household budgets and saved-plan correction passed.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
