// The January window moves the first year, the ages and the balances together.
// Fictional plans only. Set DIST to test a build in another folder.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage } = require('./menu-helpers.cjs');

const dist = process.env.DIST || 'dist';

async function check() {
  const {zero,couple} = await import('./fixtures.mjs');
  const {STORE_KEY} = await import('../src/ui/scenarioStore.js');
  const plan = {...zero,projectionStartYear:2026,currentAge:50,retirementAge:60,planThroughAge:90,balanceCash:20000,balanceTaxable:200000,
    balance401k:300000,balanceRoth:50000,baseExpenses:50000,workingExpenses:50000,salaryIncome:100000,salaryConfirmed:true,ssIncome:30000,
    preReturn:.05,postReturn:.05,mortgageBalance:200000,mortgageApr:.06,mortgageMonths:360};
  const own = {...plan,balanceCash:0,balanceTaxable:0,mortgageBalance:0,mortgageMonths:0};
  const pair = {...plan,mode:'couple',couple:couple({...own,name:'Ana'},{...own,name:'Ben',currentAge:47,retirementAge:62},plan)};
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors = [];
  async function open(inputs,viewport,year=2027) {
    const phone = viewport.width<700;
    const page = await browser.newPage({viewport,isMobile:phone,hasTouch:phone,reducedMotion:'reduce'});
    page.setDefaultTimeout(15000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.setFixedTime(new Date(year,5,15));
    await page.route('**/*',r=>{
      const url = new URL(r.request().url());
      return url.host==='localhost' ? r.fulfill({path:dist+(url.pathname==='/'?'/index.html':url.pathname)}) : r.abort();
    });
    await page.goto('http://localhost/');
    await page.evaluate(([key,inputs])=>localStorage.setItem(key,JSON.stringify(
      {version:1,activeScenarioId:'a',scenarios:[{id:'a',name:'Example',notes:'',inputs}]})),[STORE_KEY,inputs]);
    await page.reload();
    await page.locator('.overview-heading').waitFor();
    const window = page.getByRole('dialog',{name:'Update your plan for 2027'});
    const press = (name,root=page)=>root.getByRole('button',{name,exact:true}).click();
    return {page,window,press,
      start:async()=>{
        if (phone) await page.getByRole('button',{name:/^Review \d+ items?/}).first().click();
        else await page.locator('#planner-sidebar').getByRole('button',{name:/^Things to check/}).click();
        await press('Update my plan for 2027');
        await window.waitFor();
      },
      amounts:window.locator('.yu-balances input'),
      result:window.getByRole('region',{name:'Your plan after the update'}),
      store:()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),STORE_KEY)};
  }
  const fill = async (fields,values) => {for (const [i,value] of values.entries()) await fields.nth(i).fill(value);};

  async function single() {
    const {page,window,press,start,amounts,result,store} = await open(plan,{width:1430,height:732});
    const before = JSON.stringify(await store());
    await start();
    assert.equal(await window.getByLabel('Age you turn in 2027').inputValue(),'51');
    assert.equal(await amounts.count(),4);
    // Cancel changes nothing and returns to the link that opened the window.
    await amounts.first().fill('25000');
    await press('Cancel',window);
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Update my plan for 2027');
    assert.equal(JSON.stringify(await store()),before);
    assert.equal(await page.getByText('Unsaved changes').count(),0);
    // A mistake leads to its field, says what to enter and keeps the other entries.
    await press('Update my plan for 2027');
    await fill(amounts,['25,000','21o000']);
    await press('Update my plan',window);
    assert.equal(await amounts.nth(1).evaluate(node=>node===document.activeElement),true);
    await window.getByText('Enter $0 or more with up to two decimal places.').waitFor();
    assert.equal(await window.getByText('Enter a balance, including 0 for an empty account.').count(),2);
    assert.equal(await amounts.first().inputValue(),'25,000');
    await fill(amounts,['25,000','210000','330000','55000']);
    await window.getByLabel('Age you turn in 2027').fill('');
    await press('Update my plan',window);
    assert.equal(await window.getByLabel('Age you turn in 2027').evaluate(node=>node===document.activeElement),true);
    await window.getByLabel('Age you turn in 2027').fill('51');
    // The result appears before anything is applied.
    await result.getByText(/^Your money /).waitFor();
    assert.match(await result.innerText(),/Your plan expected \$[\d,]+ by January 2027\. You have \$[\d,]+ (more|less)\./);
    assert.match(await window.locator('.yu-total').innerText(),/\$570,000[\s\S]*\$620,000/);
    assert.match(await window.locator('.yu-moved').innerText(),/Home mortgage\s+\$197,544 owed, 348 payments left/);
    assert.equal(JSON.stringify(await store()),before);
    await press('Update my plan',window);
    await window.waitFor({state:'detached'});
    assert.match(await page.evaluate(()=>document.activeElement.textContent),/Your plan now starts in 2027\. Save it/);
    assert.equal(await page.getByRole('button',{name:'Update my plan for 2027',exact:true}).count(),0);
    assert.equal(JSON.stringify(await store()),before,'Updating alone must not save the plan');
    await press('Save changes');
    await page.getByText('All changes saved').first().waitFor();
    const saved = (await store()).scenarios[0].inputs;
    assert.deepEqual([saved.projectionStartYear,saved.currentAge,saved.retirementAge,saved.balanceCash,saved.balance401k,saved.mortgageMonths,saved.mortgageBalance],
      [2027,51,60,25000,330000,348,197543.98]);
    await page.reload();
    await page.locator('.overview-heading').waitFor();
    assert.equal(await page.getByRole('button',{name:'Update my plan for 2027',exact:true}).count(),0);
    await page.close();
  }

  async function copy() {
    const {page,window,press,start,amounts,store} = await open(plan,{width:1536,height:780});
    await start();
    await fill(amounts,['25000','210000','330000','55000']);
    await press('Save a copy',window);
    const name = page.getByRole('dialog').getByRole('textbox').first();
    await name.waitFor();
    assert.equal(await name.inputValue(),'Plan for 2027');
    await name.press('Enter');
    await page.getByText(/^Copy saved\./).waitFor();
    const {scenarios,activeScenarioId} = await store();
    assert.deepEqual(scenarios.map(item=>[item.name,item.inputs.projectionStartYear,item.inputs.currentAge]),[['Example',2026,50],['Plan for 2027',2027,51]]);
    assert.equal(activeScenarioId,'a');
    await page.close();
  }

  async function together() {
    const {page,window,press,start,amounts,store} = await open(pair,{width:390,height:844});
    await start();
    assert.equal(await window.getByLabel('Age Ana turns in 2027').inputValue(),'51');
    assert.equal(await window.getByLabel('Age Ben turns in 2027').inputValue(),'48');
    assert.equal(await amounts.count(),6);
    assert.ok(await window.evaluate(node=>node.scrollWidth<=node.clientWidth),'The window must not scroll sideways on a phone');
    await fill(amounts,['21000','205000','310000','52000','305000','51000']);
    await press('Update my plan',window);
    await window.waitFor({state:'detached'});
    await page.getByRole('button',{name:/^Save/}).first().click();
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs.couple.shared.projectionStartYear===2027,STORE_KEY);
    const {primary,spouse,shared} = (await store()).scenarios[0].inputs.couple;
    assert.deepEqual([primary.currentAge,primary.balance401k,primary.balanceRoth],[51,310000,52000]);
    assert.deepEqual([spouse.currentAge,spouse.balance401k,spouse.balanceRoth],[48,305000,51000]);
    assert.deepEqual([shared.balanceCash,shared.balanceTaxable,shared.mortgageMonths],[21000,205000,348]);
    await page.close();
  }

  async function notDue() {
    const {page} = await open({...plan,projectionStartYear:2027},{width:1430,height:732});
    assert.equal(await page.getByRole('button',{name:'Update my plan for 2027',exact:true}).count(),0);
    await page.keyboard.press('Control+k');
    const search = page.locator('.planner-search').getByRole('combobox');
    await search.fill('new year');
    await page.getByRole('option',{name:/Update your plan for the new year/}).first().click();
    await page.getByRole('dialog',{name:'Yearly update'}).getByText(/already starts in 2027/).waitFor();
    await page.keyboard.press('Escape');
    await page.close();
  }

  try {
    await Promise.all([single(),copy(),together(),notDue()]);
    assert.deepEqual(errors,[]);
    console.log('January update: cancel, mistakes, apply, save, copy, couple and phone passed.');
  } finally { await browser.close(); }
}
check().catch(error=>{console.error(error);process.exit(1);});
