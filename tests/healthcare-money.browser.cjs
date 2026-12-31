// Run against the production build with a private, synthetic saved plan.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {openPlannerPage,openPageSection}=require('./menu-helpers.cjs');

async function check() {
  const {startPlan}=await import('../src/ui/startPlan.js');
  const {STORE_KEY}=await import('../src/ui/scenarioStore.js');
  const inputs=startPlan({currentAge:62,retirementAge:62,planThroughAge:93});
  Object.assign(inputs,{balanceCash:95000,balance401k:620000,balanceTradIra:310000,balanceTaxable:123000,
    baseExpenses:52000,healthcarePre65:12200,healthcarePost65:6350,conversionMid:15500,ssIncome:31000,
    ssAge:67,pensionStartAge:62,pensionIncome:28000,medicareStartMonth:7});
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const width of [1440,375]) {
      const page=await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce'});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(10000);
      await page.route('http://localhost/**',route=>{
        const path=new URL(route.request().url()).pathname;
        return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
      });
      await page.addInitScript(([key,inputs])=>localStorage.setItem(key,JSON.stringify({
        version:1,activeScenarioId:'demo',scenarios:[{id:'demo',name:'Example',inputs}],
      })),[STORE_KEY,inputs]);
      await page.goto('http://localhost/');
      await page.locator('.outlook-main,.phone-answer').waitFor();
      const plan=page.locator('#settings-export-textarea');
      const initial=await plan.inputValue();
      assert.equal(await page.locator('.outlook-metrics [data-money="transfer"]').count(),1);
      await openPlannerPage(page,'Year by year','Timeline & results');
      const year=page.locator('.year-detail');
      await year.locator('.year-figures:visible').waitFor();
      assert.deepEqual(await year.locator('.year-figures dd').evaluateAll(list=>list.map(el=>el.dataset.money)),
        ['in','transfer','out','out']);
      assert.equal(await year.locator('.year-balance [data-money]').count(),0);
      const roth=year.locator('[data-event="transfer"] b');
      assert.equal(await roth.getAttribute('data-money'),'transfer');
      await year.locator('.money-key summary').press('Enter');
      await year.locator('.money-key[open] p').waitFor();
      for(const contrast of [false,true]) {
        await page.evaluate(on=>document.documentElement.toggleAttribute('data-contrast',on),contrast);
        const colors=await year.locator('.year-figures dd').evaluateAll(list=>list.map(el=>getComputedStyle(el).color));
        assert.equal(new Set(colors).size,3);
        assert.equal(colors[2],colors[3]);
        assert.equal(colors[1],await roth.evaluate(el=>getComputedStyle(el).color));
      }
      await page.evaluate(()=>document.documentElement.removeAttribute('data-contrast'));
      await openPlannerPage(page,'Enter healthcare costs','Edit my plan');
      const form=page.locator('.retirement-healthcare[open]');
      await form.locator(':scope > summary:focus').waitFor();
      const summary=form.locator(':scope > summary');
      const labelledText=attribute=>summary.evaluate((el,attr)=>el.getAttribute(attr).split(/\s+/)
        .map(id=>document.getElementById(id).textContent.trim()).join(' '),attribute);
      assert.equal(await summary.getAttribute('aria-label') || await labelledText('aria-labelledby'),'Healthcare before and after Medicare starts');
      assert.match(await labelledText('aria-describedby'),/\$12,200.*\$6,350/);
      await form.getByText(/we count 6 months before Medicare and 6 months with Medicare/).waitFor();
      const pre=form.getByLabel('Yearly healthcare costs before Medicare');
      const post=form.getByLabel('Yearly healthcare costs with Medicare');
      assert.equal(await pre.inputValue(),'12200');
      assert.equal(await post.inputValue(),'6350');
      const a=await pre.boundingBox(),b=await post.boundingBox();
      assert.ok(width===375 ? b.y>a.y+a.height : b.x>a.x+a.width);
      if (width===375) assert.ok(a.height>=44 && b.height>=44);
      else assert.deepEqual([a.height,b.height],[36,36],'Standard desktop healthcare fields');
      assert.equal(await page.locator('input[data-money]').count(),0);
      assert.equal(await plan.inputValue(),initial);
      await pre.fill('12500');
      assert.match(await summary.innerText(),/\$12,500/);
      assert.ok(await pre.evaluate(el=>el===document.activeElement));
      await pre.press('Tab');
      assert.equal(await post.inputValue(),'6350');
      await post.fill('6500');
      await post.press('Tab');
      await openPlannerPage(page,'Spending','Edit my plan');
      await page.locator('.settings-heading .healthcare-shortcut').press('Enter');
      await form.locator(':scope > summary:focus').waitFor();
      await form.locator(':scope > summary').press('Enter');
      await openPageSection(page,'Healthcare before and after Medicare starts');
      await form.locator(':scope > summary:focus').waitFor();
      assert.equal(await pre.inputValue(),'12500');
      assert.equal(await post.inputValue(),'6500');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally { await browser.close(); }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
