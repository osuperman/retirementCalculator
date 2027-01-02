// Use fictional plans in fresh browser contexts against the local production build.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {openPlannerPage}=require('./menu-helpers.cjs');

async function checkChanges(page) {
  await openPlannerPage(page,'Find changes to try','What if?');
  const panel=page.locator('.dc-panel');
  await panel.getByRole('tab',{name:'Find the smallest changes',exact:true}).click();
  const target=panel.getByLabel(/Target ending portfolio value.*today’s dollars/);
  await target.fill('700000');
  await panel.getByRole('button',{name:'Find changes',exact:true}).press('Enter');
  const table=panel.getByRole('region',{name:'Compare outcomes'});
  const row=table.locator('tbody tr').first();
  await row.waitFor();
  assert.match(await panel.innerText(),/dollars tabs change the chart and its annual balances/);
  assert.match(await panel.locator('.dc-highlight').innerText(),/Bills covered.*below target/s);
  assert.equal(await row.locator('td').first().innerText(),'Yes');
  assert.equal(await row.locator('td').nth(2).innerText(),'$0');
  assert.match(await row.locator('td').last().innerText(),/\$549,515 below target/);
  const fixed=await table.innerText();
  const chart=panel.locator('.option-chart-head:visible');
  for (const label of ["Today's dollars",'Future dollars']) {
    await page.locator('.dollar-switch:visible').getByText(label).click();
    assert.equal(await table.innerText(),fixed);
    assert.ok((await chart.innerText()).toLowerCase().includes(label.toLowerCase().replace("'",'’')));
  }
  await target.fill('100000');
  await panel.getByRole('button',{name:'Find changes',exact:true}).press('Enter');
  await row.getByText(/above target/).waitFor();
}

async function checkSnapshots(page,key) {
  await openPlannerPage(page,'Plan history','Saved plans');
  const history=page.locator('.tracking-panel');
  const saved=()=>page.evaluate(key=>localStorage.getItem(key),key);
  const original=await saved();
  const name=history.getByLabel('Snapshot name');
  const remove=history.getByRole('button',{name:'Delete snapshot'});
  const dialog=page.getByRole('dialog',{name:'Confirm change'});
  for (const title of ['First review','Second review']) {
    await name.fill(title);
    await history.getByRole('button',{name:'Capture snapshot'}).press('Enter');
  }
  await remove.press('Enter');
  assert.match(await dialog.innerText(),/Second review.*saved plans and recorded balances will stay/);
  await page.keyboard.press('Escape');
  await history.locator('.track-remove:focus').waitFor();
  for (const left of [1,0]) {
    await remove.press('Enter');
    await dialog.getByRole('button',{name:'Delete snapshot'}).click();
    await history.locator(left?'select:focus':'input[name=title]:focus').waitFor();
    if (left) await history.getByLabel('Snapshot (1)').waitFor();
    else assert.equal(await remove.count(),0);
    assert.equal(await saved(),original);
  }
}

async function check() {
  const {startPlan}=await import('../src/ui/startPlan.js');
  const {STORE_KEY}=await import('../src/ui/scenarioStore.js');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors=[];
  try {
    for (const invested of [false,true]) {
      const inputs={...startPlan({currentAge:60,retirementAge:61,planThroughAge:70}),
        balanceCash:350000,baseExpenses:12000,cashReturn:0,inflation:.03,balanceTradIra:invested?120000:0};
      const page=await browser.newPage({viewport:{width:1536,height:780},reducedMotion:'reduce'});
      page.setDefaultTimeout(10000);
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('http://localhost/**',route=>{
        const path=new URL(route.request().url()).pathname;
        return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
      });
      await page.addInitScript(([key,inputs])=>localStorage.setItem(key,JSON.stringify({
        version:1,activeScenarioId:'test',scenarios:[{id:'test',name:'Example',inputs}],
      })),[STORE_KEY,inputs]);
      await page.goto('http://localhost/');
      if (!invested) {
        await checkChanges(page);
        await checkSnapshots(page,STORE_KEY);
      }
      await openPlannerPage(page,'Estate & beneficiaries');
      const highlight=page.locator('.estate-highlight');
      await highlight.waitFor();
      assert.equal((await highlight.innerText()).includes('no investments remain'),!invested);
      const values=await highlight.locator('dd').allTextContents();
      assert.equal(values[0]===values[1],!invested);
      await openPlannerPage(page,'Roth conversions','Tax & healthcare projections');
      await page.locator('.rx-start').getByRole('button',{name:/Compare Roth options/}).click();
      const result=page.locator('.rx-result-text');
      await result.waitFor();
      assert.equal((await result.innerText()).includes('Every schedule shows $0 moved to Roth'),!invested);
      if (!invested) {
        await result.getByRole('button',{name:'Edit balances & contributions'}).press('Enter');
        await page.locator('[data-settings-title="Cash and brokerage accounts"] [data-balance] input:visible').first().waitFor();
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
