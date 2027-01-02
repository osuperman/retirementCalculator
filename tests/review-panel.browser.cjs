// Exercise the review link, keyboard return and field links in the built app.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage, openPageSection } = require('./menu-helpers.cjs');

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
  // The status line under every title says how many items to review. Its tooltip names them.
  const reviewLink = (page,count) => page.locator('.workspace-status').getByRole('button',
    {name:count ? 'Review '+count+(count===1?' item':' items') : /^Review \d/,exact:true});
  async function showList(page,count) {
    // On a phone the open section has the screen to itself, so go back to its list first.
    const back = page.locator('.section-back:visible');
    if (await back.count()) await back.click();
    await reviewLink(page,count).press('Enter');
    const panel = page.locator('.plan-review:visible');
    await page.locator('.workspace-heading h2:focus').filter({hasText:'Things to check'}).waitFor();
    assert.equal(await reviewLink(page).count(),0);
    assert.equal(await panel.locator('h2').innerText(),count===1 ? '1 item to review' : count+' items to review');
    assert.equal(await panel.locator('.review-item').count(),count);
    assert.deepEqual(await panel.locator('ol.review-list > li .review-number').allInnerTexts(),
      Array.from({length:count},(_,index)=>String(index+1)));
    assert.doesNotMatch(await panel.innerText(),/Choose one to check|Open Things to check|\+ \d+ more/);
    return panel;
  }

  try {
    const page = await open(inputs);
    const original = await saved(page);
    const topics = ['Workplace retirement plan','First Roth IRA contribution year','HSA payments'];
    assert.ok(await page.locator('.plan-review').isHidden());
    const text = await reviewLink(page,3).getAttribute('title');
    assert.ok(text.includes(topics[0]) && text.includes(topics[1]));
    assert.match(text,/and 1 more/);
    assert.doesNotMatch(text,/HSA payments|Check your work plan|Open Things to check/);
    const panel = await showList(page,3);
    assert.deepEqual(await panel.locator('.review-item h3').allInnerTexts(),topics);
    assert.equal(await panel.getByText('Optional',{exact:true}).count(),3);
    assert.match(await panel.innerText(),/previous employer/i);
    assert.match(await panel.innerText(),/first year of your plan/i);
    await page.keyboard.press('Escape');
    await reviewLink(page,3).and(page.locator(':focus')).waitFor();
    assert.equal(await panel.count(),0);

    await page.setViewportSize({width:390,height:844});
    await showList(page,3);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.ok(await panel.locator('.review-number').evaluateAll(numbers=>
      numbers.every(n=>n.getBoundingClientRect().right<=n.nextElementSibling.getBoundingClientRect().left)));
    await panel.locator('.review-close').click();
    await reviewLink(page,3).and(page.locator(':focus')).waitFor();
    await page.setViewportSize({width:1536,height:780});
    await showList(page,3);
    await panel.getByRole('button',{name:'Enter first Roth IRA year'}).press('Enter');
    const roth = field(page,'rothFirstContributionYear');
    await roth.waitFor();
    assert.equal(await panel.count(),0);
    assert.deepEqual(await saved(page),original);
    await roth.fill('2005');
    await reviewLink(page,2).waitFor();
    assert.doesNotMatch(await reviewLink(page,2).getAttribute('title'),/Roth|more/);
    // The removed issue must not pass focus to the next issue at the same index.
    await page.getByRole('button',{name:/Back to Things to check/}).click();
    await page.locator('.workspace-heading h2:focus').filter({hasText:'Things to check'}).waitFor();
    assert.deepEqual(await panel.locator('.review-number').allInnerTexts(),['1','2']);
    assert.deepEqual(await panel.locator('h3').allInnerTexts(),[topics[0],topics[2]]);
    await page.keyboard.press('Escape');
    await showList(page,2);
    await panel.getByRole('button',{name:'Review 401(k) employer'}).press('Enter');
    const employer = field(page,'currentEmployerPlan');
    assert.equal(await employer.isChecked(),false);
    await employer.press('Space');
    await reviewLink(page,1).waitFor();
    assert.match(await reviewLink(page,1).getAttribute('title'),/HSA payments/);
    assert.doesNotMatch(await reviewLink(page,1).getAttribute('title'),/employer|Workplace|more/);
    await showList(page,1);
    await panel.getByRole('button',{name:'Review HSA payments'}).click();
    await field(page,'useHsaPayments').waitFor();
    await page.locator('[data-review-field=hsaQualifiedExpenses] input').fill('500');
    await reviewLink(page).waitFor({state:'detached'});
    assert.equal(await panel.count(),0);
    await page.locator('#save-current-plan').click();
    await page.locator('.save-state[data-dirty=false]').waitFor();
    await page.reload();
    await openPlannerPage(page,'Spending','Edit my plan');
    await page.locator('.workspace-status:visible').waitFor();
    assert.equal(await reviewLink(page).count(),0);
    assert.equal(await panel.count(),0);
    const corrected = await saved(page);
    assert.equal(corrected.rothFirstContributionYear,2005);
    assert.equal(corrected.currentEmployerPlan,true);
    assert.equal(corrected.hsaQualifiedExpenses,500);
    await page.close();

    // An assumption that is already right can be confirmed. Changing the entry asks again.
    const facts = {currentAge:56,retirementAge:56,balance401k:300000,currentEmployerPlan:false,ssIncome:24000,ssAge:62,
      partTimeIncome:40000,partTimeYears:8,rmdStartAge:73,rmdOverride:true};
    const boxes = [
      ['Review 401(k) employer','currentEmployerPlan','pastPlanPenaltyChecked'],
      ['Review pay by month','evenPayChecked','evenPayChecked'],
      ['Review withdrawal start age',null,'rmdAgeChecked'],
    ];
    const onScreen = async (page,locator) => {
      const {y,height} = await locator.boundingBox();
      assert.ok(y>54 && y+height<await page.evaluate(()=>innerHeight),'the box that clears the alert is on screen');
    };
    const right = await open({...startPlan({currentAge:56,retirementAge:56,planThroughAge:90}),
      projectionStartYear:2027,baseExpenses:15000,...facts});
    for (const [index,[action,focused,box]] of boxes.entries()) {
      const items = await showList(right,3-index);
      await items.getByRole('button',{name:action}).press('Enter');
      if (focused) await field(right,focused).waitFor();
      const choice = right.locator('[data-review-field="'+box+'"] input:visible');
      await choice.waitFor();
      await onScreen(right,choice);
      assert.equal(await choice.isChecked(),false);
      await choice.press('Space');
      await reviewLink(right,3-index).waitFor({state:'detached'});
      assert.ok(await choice.isChecked() && await choice.evaluate(el=>el===document.activeElement),box+' keeps focus');
      await choice.press('Space');
      await reviewLink(right,3-index).waitFor();
      assert.ok(!await choice.isChecked() && await choice.evaluate(el=>el===document.activeElement),box+' can be undone in place');
      await choice.press('Space');
      await reviewLink(right,3-index).waitFor({state:'detached'});
    }
    await right.locator('.workspace-status:visible').waitFor();
    assert.equal(await reviewLink(right).count(),0);
    await right.locator('#save-current-plan').click();
    await right.locator('.save-state[data-dirty=false]').waitFor();
    await right.reload();
    await openPlannerPage(right,'Tax, Roth & HSA settings','Edit my plan');
    const kept = await saved(right);
    for (const [,,box] of boxes) assert.equal(kept[box],true,box);
    await right.locator('.workspace-status:visible').waitFor();
    assert.equal(await reviewLink(right).count(),0);
    await openPageSection(right,'Advanced tax settings');
    await right.getByLabel('Age required withdrawals start (RMD)',{exact:true}).fill('74');
    await reviewLink(right,1).waitFor();
    assert.match(await reviewLink(right,1).getAttribute('title'),/Required withdrawal age/);
    assert.equal(await right.locator('[data-review-field=rmdAgeChecked] input').isChecked(),false);
    await right.close();

    const pair = startPlan({currentAge:56,retirementAge:56,planThroughAge:90},{currentAge:56,retirementAge:56,planThroughAge:90});
    Object.assign(pair.couple.shared,{projectionStartYear:2027,baseExpenses:15000});
    Object.assign(pair.couple.primary,facts,{name:'Pat'});
    Object.assign(pair.couple.spouse,facts,{name:'Lee'});
    const both = await open(pair);
    await both.setViewportSize({width:375,height:812});
    const listed = await showList(both,6);
    await listed.getByRole('button',{name:/Review pay by month.*Lee/}).click();
    const lee = both.locator('[data-review-owner=spouse] [data-review-field=evenPayChecked] input');
    await both.locator('[data-review-owner=spouse] [data-review-field=evenPayChecked] input:focus').waitFor();
    await onScreen(both,lee);
    await lee.click();
    await showList(both,5);
    assert.ok(await both.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await both.getByRole('button',{name:/Review withdrawal start age.*Lee/}).click();
    const age = both.locator('[data-search-owner=spouse] [data-review-field=rmdAgeChecked] input');
    await onScreen(both,age);
    await age.click();
    await showList(both,4);
    assert.equal(await both.getByRole('button',{name:/Review withdrawal start age.*Pat/}).count(),1);
    await both.close();

    // A recorded change can still need a correction when no new payments are scheduled.
    const blocked = await open({...corrected,useSepp:false,seppModificationYear:2028,seppRecaptureTax:0,seppRecaptureInterest:null});
    const list = await showList(blocked,1);
    const flagged = blocked.locator('.section-list .section-row[aria-current] .section-check');
    assert.match(await list.innerText(),/Must fix/);
    assert.equal(await list.getByRole('button',{name:'Enter penalty tax'}).count(),0);
    await list.getByRole('button',{name:'Enter interest owed'}).press('Enter');
    const interest = field(blocked,'seppRecaptureInterest');
    await interest.waitFor();
    assert.equal(await flagged.innerText(),'Must fix');
    assert.equal(await blocked.locator('[data-review-field=useSepp] input').isChecked(),false);
    await interest.fill('0');
    await reviewLink(blocked).waitFor({state:'detached'});
    assert.equal(await flagged.count(),0);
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
