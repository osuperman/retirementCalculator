// Run against the built app with an isolated browser and fictional plans.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage } = require('./menu-helpers.cjs');

async function check() {
  const { SAMPLE_INPUTS } = await import('../src/finance/engine.js');
  const { STORE_KEY, BACKUP_KEY } = await import('../src/ui/scenarioStore.js');
  const { startPlan } = await import('../src/ui/startPlan.js');
  const { encodeBackup } = await import('../src/ui/backupFile.js');
  const { captureBackup } = await import('../src/ui/workspaceBackup.js');
  const store = JSON.stringify({version:1,activeScenarioId:'a',scenarios:[
    {id:'a',name:'Sample',inputs:SAMPLE_INPUTS,fromSample:true},
    {id:'b',name:'Empty budget',inputs:startPlan({currentAge:47,retirementAge:63,planThroughAge:91})},
  ]});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors=[];
  const button=(scope,name)=>scope.getByRole('button',{name,exact:typeof name==='string'});
  const file=(value)=>({name:'sample.json',mimeType:'application/json',buffer:Buffer.from(value)});
  async function fresh(initial={},width=1536) {
    const p=await browser.newPage({viewport:{width,height:780}});
    p.setDefaultTimeout(7000);
    p.on('pageerror',error=>errors.push(error.message));
    await p.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:(process.env.PLANNER_BUILD || 'dist')+(path==='/'?'/index.html':path)});
    });
    await p.addInitScript(data=>{
      if (!sessionStorage.getItem('seeded')) {
        for (const [key,value] of Object.entries(data)) localStorage.setItem(key,value);
        sessionStorage.setItem('seeded','yes');
      }
    },initial);
    await p.goto('http://localhost/');
    return p;
  }
  try {
    const phone=await fresh({},390);
    await button(phone,/Import a plan/).click();
    const dialog=phone.getByRole('dialog',{name:'Load settings from text'});
    const settings=dialog.getByLabel('Settings to import');
    const load=button(dialog,'Load Settings');
    await settings.fill('Mode: Married Couple\nCurrent age: 48');
    await load.click();
    await button(dialog,'Edit settings text').click();
    assert.ok(await settings.evaluate(el=>el===document.activeElement));
    await settings.fill(Array.from({length:8},(_,i)=>'Unknown: '+i).join('\n'));
    await load.click();
    await button(dialog,/Show more skipped lines/).click();
    await button(dialog,/Edit line 8/).click();
    const selection=()=>settings.evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd));
    assert.equal(await selection(),'Unknown: 7');
    await settings.fill('## Current Balances\nCash / HYSA: xyz\nUnknown: 300');
    await load.click();
    await button(dialog,/Edit line 2/).press('Enter');
    assert.equal(await selection(),'Cash / HYSA: xyz');
    await phone.keyboard.type('Cash / HYSA: 1234');
    await load.click();
    await button(dialog,/Edit line 3/).click();
    assert.equal(await selection(),'Unknown: 300');
    await phone.keyboard.type('Current age: 50');
    await load.click();
    await dialog.getByText(/Loaded 2 settings/).waitFor();
    assert.equal(await dialog.getByRole('alert').count(),0);
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth));
    await button(dialog,'Done').click();
    await phone.locator('.settings-heading').waitFor();
    assert.equal(await phone.evaluate(key=>localStorage.getItem(key),STORE_KEY),null);
    await phone.close();

    const p=await fresh({[STORE_KEY]:store});
    const menu=async name=>{
      await p.locator('#plan-actions-trigger').click();
      await button(p.locator('.scenario-menu'),name).click();
    };
    const state=()=>p.evaluate(key=>localStorage.getItem(key),STORE_KEY);
    const tools=p.locator('.backup-center');
    const importPlan=p.getByRole('dialog',{name:'Load settings from text'});
    await menu('Back up or restore everything');
    await tools.getByLabel('Protect this file with a password').check();
    await tools.getByLabel('New backup password').fill('fictional-password');
    const confirmation=tools.getByLabel('Type it again');
    await confirmation.fill('fictional-mismatch');
    await button(tools,'Download complete backup').click();
    await button(tools,'Re-enter confirmation').press('Enter');
    assert.ok(await confirmation.evaluate(el=>el===document.activeElement));
    await confirmation.fill('fictional-password');
    assert.equal(await tools.getByRole('alert').count(),0);
    await button(tools,'Restore from a file').click();
    await tools.getByLabel('Backup file').setInputFiles(file(store));
    await button(tools,/Import a single plan/).click();
    const local={getItem:key=>key===STORE_KEY ? store : null};
    const backup=await captureBackup(local,local);
    const secret='fictional-password';
    const protectedFile=file(await encodeBackup(backup,secret));
    await importPlan.getByLabel('Planner text or JSON file').setInputFiles(protectedFile);
    await button(importPlan,'Load Settings').click();
    await button(importPlan,/Restore from a file/).click();
    await tools.getByLabel('Backup file').setInputFiles(protectedFile);
    const password=tools.getByLabel('Backup password',{exact:true});
    await password.fill('wrong');
    await button(tools,'Open backup').click();
    await button(tools,'Re-enter backup password').click();
    assert.ok(await password.evaluate(el=>el===document.activeElement));
    await password.fill(secret);
    await button(tools,'Open backup').click();
    await tools.locator('.backup-review').waitFor();
    await button(tools,'Close').click();
    assert.equal(await state(),store);

    await openPlannerPage(p,'Plan history','Saved plans');
    const history=p.locator('.tracking-panel:visible');
    const snapshot=history.getByLabel('Snapshot name');
    await snapshot.fill('Review');
    await button(history,'Capture snapshot').click();
    await snapshot.fill('Review');
    await button(history,'Capture snapshot').click();
    await button(history,'Edit snapshot name').press('Enter');
    assert.ok(await snapshot.evaluate(el=>el===document.activeElement));
    await snapshot.fill('Later review');
    await button(history,'Capture snapshot').click();
    const balance=history.getByLabel('Portfolio value ($)',{exact:true});
    for (const amount of ['25000','26000']) {
      await balance.fill(amount);
      await button(history,'Record balance').click();
    }
    await button(history,'Edit balance date').click();
    assert.ok(await history.getByLabel('Balance date',{exact:true}).evaluate(el=>el===document.activeElement));
    assert.equal(await balance.inputValue(),'26000');
    await openPlannerPage(p,'Compare plans','Saved plans');
    await button(p,/Edit everyday costs in Plan B · Empty budget/).click();
    await p.locator('[data-budget-current]:focus').waitFor();
    assert.equal(JSON.parse(await state()).activeScenarioId,'b');
    await openPlannerPage(p,'Compare plans','Saved plans');
    await p.locator('.cp-view summary').filter({hasText:'Assumptions to review'}).click();
    await button(p.locator('.cp-view'),/first Roth IRA year/).press('Enter');
    await p.locator('[data-review-field="rothFirstContributionYear"] input:focus').waitFor();
    assert.equal(JSON.parse(await state()).activeScenarioId,'a');
    assert.deepEqual(JSON.parse(await state()).scenarios,JSON.parse(store).scenarios);
    await p.close();

    const damaged=await fresh({[STORE_KEY]:'broken',[BACKUP_KEY]:store});
    const recover=button(damaged.locator('.save-error'),/Recover previous save/);
    await recover.click();
    await button(damaged.getByRole('dialog',{name:'Confirm change'}),'Cancel').click();
    assert.equal(await damaged.evaluate(key=>localStorage.getItem(key),STORE_KEY),'broken');
    await recover.click();
    await button(damaged.getByRole('dialog',{name:'Confirm change'}),'Continue').click();
    await damaged.locator('#scenario-picker option:checked').filter({hasText:'Sample'}).waitFor({state:'attached'});
    assert.equal(await damaged.evaluate(key=>localStorage.getItem(key),STORE_KEY),store);
    await damaged.evaluate(key=>window.dispatchEvent(new StorageEvent('storage',{key,newValue:'updated'})),STORE_KEY);
    await button(damaged.locator('.save-error'),/Export this plan/).press('Enter');
    await damaged.locator('#settings-export [aria-expanded=true]:focus').waitFor();
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
