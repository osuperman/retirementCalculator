// Run against the built planner with fictional plans in isolated contexts.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage } = require('./menu-helpers.cjs');

async function run() {
  const { startPlan } = await import('../src/ui/startPlan.js');
  const { STORE_KEY } = await import('../src/ui/scenarioStore.js');
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors=[];
  async function open(inputs,phone=false) {
    const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1536,height:780},reducedMotion:'reduce'});
    page.setDefaultTimeout(10000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.addInitScript(([key,inputs])=>{
      if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({
        version:1,activeScenarioId:'test',scenarios:[{id:'test',name:'Example',inputs}],
      }));
    },[STORE_KEY,inputs]);
    await page.goto('http://localhost/');
    return page;
  }
  try {
    const ages={currentAge:60,retirementAge:61,planThroughAge:70};
    const budget={balanceCash:350000,baseExpenses:12000,cashReturn:0,inflation:.03};
    const single={...startPlan(ages),...budget,healthcarePost65:1400};
    const page=await open(single);
    const before=await page.evaluate(key=>localStorage.getItem(key),STORE_KEY);
    const heading=page.locator('.outlook-notices:visible summary');
    assert.match(await heading.innerText(),/before Medicare/i);
    for (const [name,group] of [
      ['Projected taxes','Tax & healthcare projections'],
      ['Compare forecasts','What if?'],
      ['Find changes to try','What if?'],
      ['Compare strategies','What if?'],
      ['Market crash & other setbacks','What if?'],
      ['When to cut spending','What if?'],
      ['Reports'],
    ]) {
      await openPlannerPage(page,name,group);
      if (name==='Compare strategies') await page.getByRole('button',{name:'Compare',exact:true}).click();
      if (name==='Market crash & other setbacks') await page.getByRole('button',{name:'Run stress test'}).click();
      if (name!=='Reports') await page.locator('.projection-notices:visible > summary').press('Enter');
      const action=page.locator('.projection-notice:visible').getByRole('button',{name:/before Medicare/i});
      await action.press('Enter');
      await page.locator('[data-review-field=healthcarePre65] input:focus').waitFor();
      assert.equal(await page.evaluate(key=>localStorage.getItem(key),STORE_KEY),before);
    }

    await openPlannerPage(page,'Compare forecasts','What if?');
    await page.getByRole('radio',{name:'Custom',exact:true}).check();
    const editor=page.locator('.forecast-editor:visible');
    const inflation=editor.getByLabel('General inflation',{exact:true});
    await inflation.fill('131');
    await editor.getByLabel('Home value today',{exact:true}).fill('-1');
    assert.match(await editor.innerText(),/−99\.99% to 100%/);
    await editor.getByRole('button',{name:/General inflation/}).press('Enter');
    assert.equal(await inflation.evaluate(node=>node===document.activeElement),true);
    await inflation.fill('4.5');
    await editor.getByRole('button',{name:/Home value today/}).click();
    await editor.locator('[aria-invalid=true]:focus').fill('0');
    await editor.getByRole('button',{name:'Apply rates'}).click();
    assert.equal(await editor.locator('[aria-invalid=true]').count(),0);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),STORE_KEY),before);
    await page.close();

    const couple=startPlan(ages,ages);
    Object.assign(couple.couple.shared,budget);
    Object.assign(couple.couple.primary,{name:'Sam',healthcarePre65:7500,healthcarePost65:3500});
    Object.assign(couple.couple.spouse,{name:'Lee',healthcarePost65:1200});
    const phone=await open(couple,true);
    await openPlannerPage(phone,'Projected taxes','Tax & healthcare projections');
    await phone.locator('.cost-notices > summary').click();
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    const link=phone.locator('.cost-notices').getByRole('button',{name:/before Medicare/i});
    assert.match(await link.innerText(),/Lee/);
    await link.click();
    const field=phone.locator('[data-review-owner=spouse] [data-review-field=healthcarePre65] input:focus');
    await field.fill('0');
    await field.press('Tab');
    await phone.locator('#save-current-plan').click();
    await phone.getByText('All changes saved',{exact:true}).waitFor();
    await phone.reload();
    await openPlannerPage(phone,'Projected taxes','Tax & healthcare projections');
    assert.doesNotMatch(await phone.locator('.cost-report').innerText(),/before Medicare/i);
    const saved=await phone.evaluate(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs.couple,STORE_KEY);
    assert.equal(saved.primary.healthcarePre65,7500);
    assert.equal(saved.spouse.healthcarePre65Zero,true);
    await phone.close();

    const blocked=await open({...single,useSepp:true});
    for (const [name,group] of [
      ['Retirement age & spending','What if?'],
      ['Projected healthcare costs','Tax & healthcare projections'],
      ['Roth conversions','Tax & healthcare projections'],
      ['Financial timeline','Timeline & results'],
      ['Portfolio over time','Timeline & results'],
      ['This year’s checklist','Timeline & results'],
      ['Reports'],
    ]) {
      await openPlannerPage(blocked,name,group);
      const blocker=blocked.locator('.projection-blocker:visible');
      assert.match(await blocker.innerText(),/SEPP|early payments/i);
      await blocker.getByRole('button').first().press('Enter');
      await blocked.locator('[data-review-field=birthDate] input:focus').waitFor();
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
