const {chromium}=require('playwright');
const {openPlannerPage}=require('./menu-helpers.cjs');
const assert=require('node:assert/strict');

(async()=>{
  const {STORE_KEY}=await import('../src/ui/scenarioStore.js');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors=[];
  async function open(inputs) {
    const page=await browser.newPage({viewport:{width:1430,height:920}});
    page.setDefaultTimeout(6500);
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    if (inputs) await page.addInitScript(([key,inputs])=>{
      if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({version:1,activeScenarioId:'plan',
        scenarios:[{id:'plan',name:'Saved balances',inputs}]}));
    },[STORE_KEY,inputs]);
    await page.goto('http://localhost/');
    return page;
  }
  async function editBalances(page) {
    await openPlannerPage(page,'Accounts & contributions','Edit my plan');
    await page.getByRole('navigation',{name:'Account views'}).getByRole('button',{name:'Edit balances & contributions'}).click();
  }
  const more=async(page,name)=>{
    await page.locator('.scenario-menu summary').click();
    await page.locator('.scenario-menu').getByText(name,{exact:true}).click();
  };
  async function begin(page,couple=false) {
    if (couple) await page.getByRole('button',{name:'Married couple',exact:true}).click();
    for(const owner of couple?['primary','spouse']:['primary']){
      for(const [key,value] of Object.entries({currentAge:50,retirementAge:52,planThroughAge:90}))
        await page.locator('[name="'+owner+key+'"]').fill(String(value));
    }
    await page.getByText(/Continue to Basics/).click();
    await page.locator('#scenario-picker').waitFor();
    assert.equal(await page.locator('#scenario-picker option:checked').innerText(),'Unsaved plan');
    assert.equal(await page.locator('.plan-save').getByRole('status').innerText(),'Unsaved plan');
    assert.ok(await page.locator('.plan-save').getByRole('button',{name:'Save plan'}).isEnabled());
    await editBalances(page);
  }
  const balances=page=>page.locator('[data-balance] input[type=number]');
  async function checkBlank(page) {
    await balances(page).first().waitFor({state:'attached'});
    assert.ok(await balances(page).count()>=7);
    const filled=await page.locator('.settings-view input[type=number]').evaluateAll(fields=>fields
      .filter(el=>el.closest('[data-balance]') || el.labels?.[0]?.textContent.includes('($)') ||
        el.parentNode.querySelector('span')?.textContent.trim()==='$')
      .filter(el=>el.value!=='').map(el=>[el.labels?.[0]?.textContent,el.value]));
    assert.deepEqual(filled,[]);
    assert.equal(await page.locator('.rb-source').count(),0);
  }
  const cash=page=>page.locator('[data-balance="individual-balanceCash"] input[type=number]');
  const workplace=page=>page.locator('[data-balance="individual-balanceRoth401k"]');
  async function showBalances(page){
    await editBalances(page);
    const toggle=page.locator('[data-settings-title="Account balances"] [data-section-toggle]').first();
    if(await toggle.getAttribute('aria-expanded')==='false') await toggle.click();
  }
  try {
    for(const couple of [false,true]){
      const page=await open();
      await begin(page,couple);
      await checkBlank(page);
      await page.close();
    }
    const page=await open();
    await page.getByText(/Explore the sample plan/).first().click();
    assert.equal(await page.locator('#scenario-picker option:checked').innerText(),'Retire at 60 (sample)');
    await showBalances(page);
    assert.equal(await cash(page).inputValue(),'25000');
    await page.getByText(/This plan started with sample amounts/).waitFor();
    await more(page,'Import a plan');
    await page.getByLabel('Settings to import').fill('## Current Balances\nCash / HYSA: 1234.56');
    await page.getByRole('button',{name:'Load Settings',exact:true}).click();
    await page.getByRole('button',{name:'Done',exact:true}).click();
    assert.equal(await cash(page).inputValue(),'1234.56');
    assert.deepEqual(await balances(page).evaluateAll(fields=>fields.map(el=>el.value).filter(Boolean)),['1234.56']);
    assert.equal(await page.locator('.rb-source').count(),0);
    await cash(page).clear();
    await cash(page).press('Tab');
    await checkBlank(page);
    await page.reload();
    await page.getByText(/Restored unsaved edits/).waitFor();
    await showBalances(page);
    await checkBlank(page);
    await page.locator('.revert-changes').click();
    await page.getByRole('dialog').getByRole('button',{name:'Revert changes'}).click();
    assert.equal(await cash(page).inputValue(),'1234.56');
    await page.close();

    const row={name:'Account 1',institution:'TEST',amount:30000};
    const accountList={balanceRoth401k:[row,{name:'Account 2',institution:'',amount:0}]};
    const saved=await open({currentAge:50,balanceRoth401k:30000,accountList});
    await showBalances(saved);
    const box=workplace(saved);
    assert.equal(await box.locator('input[type=number]').count(),1);
    assert.equal(await box.getByLabel('Balance',{exact:true}).inputValue(),'30000');
    assert.doesNotMatch(await box.innerText(),/30,000|Account 2/);
    await box.getByText('+ Add account').press('Enter');
    assert.equal(await box.locator('input[type=number]').count(),1);
    await box.getByLabel('Account name').last().press('Escape');
    assert.equal(await box.getByLabel('Account name').count(),1);
    await saved.setViewportSize({width:375,height:840});
    assert.ok(await saved.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await saved.setViewportSize({width:1430,height:920});
    await more(saved,'New blank plan');
    await begin(saved);
    await checkBlank(saved);
    assert.equal(await saved.evaluate(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs.balanceRoth401k,STORE_KEY),30000);
    await saved.close();

    const conflict=await open({currentAge:50,balanceRoth401k:40000,accountList});
    await showBalances(conflict);
    await conflict.locator('.plan-save').getByRole('button',{name:'Review balances'}).click();
    await workplace(conflict).locator('.accounts-alert button:focus').waitFor();
    assert.equal(await conflict.locator('.plan-save').getByText('Save changes').count(),0);
    assert.ok(await workplace(conflict).getByLabel('Balance',{exact:true}).isDisabled());
    await workplace(conflict).getByText('Use listed total').click();
    assert.equal(await workplace(conflict).getByLabel('Balance',{exact:true}).inputValue(),'30000');
    assert.ok(await conflict.locator('.plan-save').getByText('Save changes').isEnabled());
    await conflict.close();
    const tools=await open({currentAge:50,workingBudgetVersion:2,baseExpenses:35000,balanceCash:350000});
    await openPlannerPage(tools,'Market crash & other setbacks','What if?');
    for (const label of ['Long-term care','Unexpected expense']) {
      const option=tools.locator('.stress-option').filter({hasText:label}).first();
      await option.getByRole('checkbox').check();
      const money=option.getByLabel(/\(\$\)/);
      assert.equal(await money.inputValue(),'');
      assert.ok(await money.evaluate(el=>el.validity.valueMissing));
    }
    await tools.getByRole('button',{name:'Test a range',exact:true}).click();
    for (const id of ['care','expense']) {
      await tools.getByLabel('What should vary?').selectOption(id);
      const form=tools.locator('form.stress-extra');
      assert.equal(await form.getByLabel('From',{exact:true}).inputValue(),'');
      assert.equal(await form.getByLabel('To',{exact:true}).inputValue(),'');
    }
    await openPlannerPage(tools,'Compare strategies','What if?');
    await tools.getByLabel('What do you want to compare?').selectOption('roth');
    assert.equal(await tools.locator('input[name=cap]').inputValue(),'');
    await tools.close();
    assert.deepEqual(errors,[]);
    console.log('Fresh households, sample, partial import, clear, reload, revert, old rows, mobile, switching plans and conflicting balances passed');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
