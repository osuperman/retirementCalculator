// Exercise the compact review preview, keyboard return and field links in the built app.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage } = require('./menu-helpers.cjs');

async function run() {
  const { startPlan } = await import('../src/ui/startPlan.js');
  const { STORE_KEY } = await import('../src/ui/scenarioStore.js');
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors = [];
  const inputs = {
    ...startPlan({currentAge:52,retirementAge:52,planThroughAge:90}),
    projectionStartYear:2027,baseExpenses:15000,healthcarePre65:18000,healthcarePost65:10000,
    balance401k:1000000,currentEmployerPlan:false,balanceRoth:200000,rothFirstContributionYear:null,balanceHsa:3500,
  };
  const saved = page => page.evaluate(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs,STORE_KEY);
  const field = (page,key) => page.locator('[data-review-field="'+key+'"] input:focus');
  async function open(plan) {
    const page = await browser.newPage({viewport:{width:1536,height:780},reducedMotion:'reduce'});
    page.setDefaultTimeout(10000);
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('http://localhost/**',route=>{
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.addInitScript(([key,plan])=>{
      if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({
        version:1,activeScenarioId:'review',scenarios:[{id:'review',name:'Review',inputs:plan}],
      }));
    },[STORE_KEY,plan]);
    await page.goto('http://localhost/');
    await openPlannerPage(page,'Spending','Edit my plan');
    return page;
  }
  async function showList(page,count) {
    const preview = page.locator('.panel-review-link:visible');
    await preview.filter({hasText:count+(count===1?' item':' items')+' to review'}).press('Enter');
    const panel = page.locator('.plan-review:visible');
    await panel.locator('.review-close:focus').waitFor();
    assert.equal(await preview.count(),0);
    assert.equal(await panel.locator('h2').innerText(),'Things to check ('+count+')');
    assert.equal(await panel.locator('.review-item').count(),count);
    assert.deepEqual(await panel.locator('ol.review-list > li .review-number').allInnerTexts(),
      Array.from({length:count},(_,index)=>String(index+1)));
    assert.doesNotMatch(await panel.innerText(),/Choose one to check|Open Things to check|\+ \d+ more/);
    return panel;
  }

  try {
    const page = await open(inputs);
    const original = await saved(page);
    const preview = page.locator('.panel-review-link:visible');
    const topics = ['Workplace retirement plan','First Roth IRA contribution year','HSA payments'];
    assert.ok(await page.locator('.plan-review').isHidden());
    const text = await preview.innerText();
    assert.match(text,/3 items to review/);
    assert.ok(text.includes(topics[0]) && text.includes(topics[1]));
    assert.match(text,/and 1 more/);
    assert.doesNotMatch(text,/HSA payments|Check your work plan|Open Things to check/);
    const panel = await showList(page,3);
    assert.deepEqual(await panel.locator('.review-item h3').allInnerTexts(),topics);
    assert.equal(await panel.getByText('Optional',{exact:true}).count(),3);
    assert.match(await panel.innerText(),/previous employer/i);
    assert.match(await panel.innerText(),/first year of your plan/i);
    await page.keyboard.press('Escape');
    await page.locator('.panel-review-link:focus').waitFor();
    assert.equal(await panel.count(),0);

    await page.setViewportSize({width:390,height:844});
    await showList(page,3);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.ok(await panel.locator('.review-number').evaluateAll(numbers=>
      numbers.every(n=>n.getBoundingClientRect().right<=n.nextElementSibling.getBoundingClientRect().left)));
    await panel.locator('.review-close').click();
    await page.locator('.panel-review-link:focus').waitFor();
    await page.setViewportSize({width:1536,height:780});
    await showList(page,3);
    await panel.getByRole('button',{name:'Enter first Roth IRA year'}).press('Enter');
    const roth = field(page,'rothFirstContributionYear');
    await roth.waitFor();
    assert.equal(await panel.count(),0);
    assert.deepEqual(await saved(page),original);
    await roth.fill('2005');
    await preview.filter({hasText:'2 items to review'}).waitFor();
    assert.doesNotMatch(await preview.innerText(),/Roth|more/);
    // The removed issue must not pass focus to the next issue at the same index.
    await page.getByRole('button',{name:/Back to Things to check/}).click();
    await panel.locator('.review-close:focus').waitFor();
    assert.deepEqual(await panel.locator('.review-number').allInnerTexts(),['1','2']);
    assert.deepEqual(await panel.locator('h3').allInnerTexts(),[topics[0],topics[2]]);
    await page.keyboard.press('Escape');
    await showList(page,2);
    await panel.getByRole('button',{name:'Review 401(k) employer'}).press('Enter');
    const employer = field(page,'currentEmployerPlan');
    assert.equal(await employer.isChecked(),false);
    await employer.press('Space');
    await preview.filter({hasText:'1 item to review'}).waitFor();
    assert.match(await preview.innerText(),/HSA payments/);
    assert.doesNotMatch(await preview.innerText(),/employer|Workplace|more/);
    await showList(page,1);
    await panel.getByRole('button',{name:'Review HSA payments'}).click();
    await field(page,'hsaQualifiedExpenses').fill('500');
    await preview.waitFor({state:'hidden'});
    assert.equal(await panel.count(),0);
    await page.locator('#save-current-plan').click();
    await page.locator('.save-state[data-dirty=false]').waitFor();
    await page.reload();
    await openPlannerPage(page,'Spending','Edit my plan');
    assert.equal(await preview.count(),0);
    assert.equal(await panel.count(),0);
    const corrected = await saved(page);
    assert.equal(corrected.rothFirstContributionYear,2005);
    assert.equal(corrected.currentEmployerPlan,true);
    assert.equal(corrected.hsaQualifiedExpenses,500);
    await page.close();

    // A recorded change can still need a correction when no new payments are scheduled.
    const blocked = await open({...corrected,useSepp:false,seppModificationYear:2028,seppRecaptureTax:0,seppRecaptureInterest:null});
    assert.match(await blocked.locator('.panel-review-link:visible').innerText(),/Must fix/);
    const list = await showList(blocked,1);
    assert.match(await list.innerText(),/Must fix/);
    assert.equal(await list.getByRole('button',{name:'Enter penalty tax'}).count(),0);
    await list.getByRole('button',{name:'Enter interest owed'}).press('Enter');
    const interest = field(blocked,'seppRecaptureInterest');
    await interest.waitFor();
    assert.equal(await blocked.locator('[data-review-field=useSepp] input').isChecked(),false);
    await interest.fill('0');
    await blocked.locator('.panel-review-link').waitFor({state:'hidden'});
    await blocked.locator('#save-current-plan').click();
    await blocked.locator('.save-state[data-dirty=false]').waitFor();
    const completed = await saved(blocked);
    assert.equal(completed.seppRecaptureInterest,0);
    assert.equal(completed.seppRecaptureTax,0);
    assert.equal(completed.useSepp,false);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
