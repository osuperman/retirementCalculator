// Run after npm run build. Use a fresh profile and only fictional accounts.
const assert = require('node:assert/strict');
const {chromium}=require('playwright');
const {openPlannerPage}=require('./menu-helpers.cjs');

async function check() {
  const {zero}=await import('./fixtures.mjs');
  const {STORE_KEY}=await import('../src/ui/scenarioStore.js');
  const {readingKey}=await import('../src/ui/readingPreferences.js');
  const inputs={...zero,retirementAge:65,planThroughAge:95,balanceCash:40000,balanceTaxable:140000,
    balance401k:490000,balanceRoth:80000,baseExpenses:51000,preReturn:.06,postReturn:.05,cashReturn:.025,
    inflation:.025,healthcarePre65:12000,healthcarePost65:6000,ssIncome:27000,ssAge:67,salaryIncome:95000,
    salaryConfirmed:true,workingExpenses:50000,contrib401k:10000,rmdOverride:true};
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const viewport={width:1536,height:780};
    const page=await browser.newPage({viewport,reducedMotion:'reduce'});
    page.setDefaultTimeout(10000);
    // The plan starts in 2026. In a later year it also gets a reminder to update.
    await page.clock.setFixedTime(new Date(2026,5,15));
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      return url.host==='localhost' ? route.fulfill({path:'dist'+(url.pathname==='/'?'/index.html':url.pathname)}) : route.abort();
    });
    await page.goto('http://localhost/');
    await page.evaluate(([key,inputs])=>localStorage.setItem(key,JSON.stringify({version:1,activeScenarioId:'a',
      scenarios:[{id:'a',name:'Alex at 65',inputs}]})),[STORE_KEY,inputs]);
    await page.reload();
    const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).scenarios,STORE_KEY);
    const before=await saved();
    const button=name=>page.getByRole('button',{name,exact:typeof name==='string'});
    assert.match(await page.locator('.outlook-description').innerText(),/2031.*5\.7%.*3\.5%/);
    await page.setViewportSize({width:390,height:844});
    const phone=page.locator('.phone-answer');
    const review=phone.getByRole('button',{name:/^Review 1 item\b.*Required withdrawal age/});
    const loss=phone.getByRole('button',{name:'Try a first-year market loss',exact:true});
    const fits=async(...actions)=>{
      await phone.waitFor();
      await page.evaluate(()=>document.fonts.ready);
      for (const action of actions) {
        const box=await action.boundingBox();
        assert.ok(box.y>=0 && box.y+box.height<784,JSON.stringify(box));
      }
    };
    await fits(review,loss);
    // The shared page controls come first, so at the largest text the answer and its first action fit.
    await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({size:'extra',space:true,contrast:true})),readingKey);
    await page.reload();
    await fits(phone.getByRole('heading').first(),loss);
    assert.match(await phone.innerText(),/High early withdrawal/);
    assert.equal(await page.locator('.outlook-story:visible').count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await review.press('Enter');
    const panel=page.getByRole('region',{name:'1 item to review',exact:true});
    await panel.getByRole('heading',{name:'Required withdrawal age',exact:true}).waitFor();
    await panel.getByRole('button',{name:/^Review withdrawal start age\b/}).waitFor();
    await page.evaluate(key=>localStorage.removeItem(key),readingKey);
    await page.setViewportSize(viewport);
    await page.reload();
    await button('Try a first-year market loss').press('Enter');
    await page.getByRole('heading',{name:'Market crash & other setbacks',exact:true}).waitFor();
    const launch=page.locator('.search-launch');
    const input=page.getByRole('combobox',{name:'Search the planner'});
    const ask=async()=>{
      await launch.focus();
      await page.keyboard.press('Control+k');
      await input.fill('Can I afford to retire earlier?');
      assert.match(await page.locator('.planner-search').getByRole('option').first().innerText(),/Compare retirement ages/);
    };
    await ask();
    await input.press('Escape');
    await page.waitForFunction(()=>document.activeElement.matches('.search-launch'));
    await ask();
    await input.press('ArrowDown');
    await input.press('Enter');
    await page.locator('.question-answer').waitFor();
    await page.keyboard.press('Escape');
    await ask();
    await input.press('Enter');
    await page.getByRole('heading',{name:'Compare strategies',exact:true}).waitFor();
    assert.equal(await page.locator('.question-answer').count(),0);
    await openPlannerPage(page,'Simulate different markets','What if?');
    await button('Run 500 market tests').click();
    const trade=page.locator('.risk-cuts .spending-cut-results');
    await trade.waitFor({timeout:90000});
    const figures=await trade.innerText();
    assert.match(figures,/70\.4%\s*352 of 500/);
    assert.match(figures,/73\.6%\s*368 of 500/);
    assert.match(figures,/388 of 500 completed tests reduced spending/);
    assert.match(figures,/4\.2 years.*\$41,414/);
    // SR07: each bar is as long as the count beside it says, 352 and 368 of 500.
    // The green part fills the bar from top to bottom.
    assert.ok(await trade.locator('.tests-road').evaluateAll(bars=>bars.every(bar=>bar.firstElementChild.offsetHeight===bar.clientHeight)));
    const covered=await trade.locator('.tests-road').evaluateAll(bars=>bars.map(bar=>bar.firstElementChild.getBoundingClientRect().width-bar.clientWidth*(bar===bars[0]?352:368)/500));
    assert.equal(covered.length,2);
    assert.ok(covered.every(gap=>Math.abs(gap)<=1),String(covered));
    await page.locator('.risk-chart select:visible').selectOption('2032');
    await button(/Preview the spending rule for 2032/).click();
    assert.equal(await page.locator('.sg-results .pv-years select:visible').inputValue(),'2032');
    assert.deepEqual(await saved(),before);
    assert.deepEqual(errors,[]);
    console.log('Summary warnings, phone alerts, direct actions, guide, matched cut costs and year preview passed.');
  } finally { await browser.close(); }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
