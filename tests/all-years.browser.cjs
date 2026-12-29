// After npm run build, run with Playwright on NODE_PATH.
const { chromium } = require('playwright');
const { openPlannerPage, openPageSection } = require('./menu-helpers.cjs');
const assert = require('node:assert/strict');

async function checkAllYears() {
  const {zero, couple} = await import('./fixtures.mjs');
  const {normalizeInputs, simulatePlan, fmtMoney} = await import('../src/finance/engine.js');
  const {STORE_KEY} = await import('../src/ui/scenarioStore.js');
  const {readingKey} = await import('../src/ui/readingPreferences.js');
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors = [];
  async function open(inputs, reading = {}) {
    const page = await browser.newPage({viewport:{width:1440,height:930}});
    page.setDefaultTimeout(6000);
    page.on('pageerror', error => errors.push(error.message));
    const data = {version:1,activeScenarioId:'test',scenarios:[{id:'test',name:'Example',inputs}]};
    await page.addInitScript(([key,data,pref,reading]) => {
      localStorage.setItem(key, JSON.stringify(data));
      localStorage.setItem(pref, JSON.stringify(reading));
    }, [STORE_KEY,data,readingKey,reading]);
    await page.route('http://localhost/**', route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await openPlannerPage(page,'Year by year','Timeline & results');
    await openPageSection(page,'All years · Full detail');
    await page.locator('.year-table-scroll').waitFor();
    return page;
  }
  async function checkWidth(page, width) {
    await page.setViewportSize({width,height:860});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1));
    assert.ok(await page.locator('.year-table-scroll').evaluate(el => el.scrollWidth <= el.clientWidth+1), 'Grouped sources at '+width);
  }
  try {
    const plan = normalizeInputs({...zero, currentAge:52,retirementAge:52,planThroughAge:83,
      balanceCash:300000,balance401k:60000,balanceTradIra:250000,baseExpenses:60000,
      conversionBridge:50000,inheritanceAmount:275000,inheritanceYear:2028,includeInheritance:true,
      inflation:.025,ssIncome:25000,ssAge:67});
    const page = await open(plan);
    const saved = await page.evaluate(key=>localStorage.getItem(key),STORE_KEY);
    const rows = page.locator('.projection [data-year-row]');
    const projected = simulatePlan(plan).yearlyData;
    assert.deepEqual(await rows.locator('.projection-value .projection-money').allTextContents(),
      projected.map(row=>fmtMoney(row.total)));
    assert.equal(await rows.first().locator('[data-source=fromCash] dd').innerText(),fmtMoney(projected[0].fromCash));
    assert.match(await rows.first().locator('.projection-transfer').innerText(),/From pre-tax workplace plans/);
    assert.match(await rows.nth(1).locator('.projection-transfer').innerText(),/pre-tax workplace plans \+ Traditional IRA/);
    assert.match(await rows.nth(2).locator('.projection-transfer').innerText(),/From Traditional IRA/);
    assert.match(await page.locator('.projection-events .cash-deposit').innerText(),/2028.*275,000/);
    assert.match(await page.locator('.projection-gap').last().innerText(),/still needed/);
    const year = rows.nth(2).getByRole('button',{name:/Inspect year/});
    await year.focus();
    await year.press('Tab');
    await page.locator('.year-composition:focus').waitFor();
    await page.locator('.composition-tooltip').waitFor();
    assert.match(await page.locator('.composition-tooltip').innerText(),/2028.*Age 54/);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.composition-tooltip').count(),0);
    await year.press('Enter');
    await page.locator('.year-inspector h2:focus').waitFor();
    assert.match(await page.locator('.year-inspector h2').innerText(),/2028/);
    await page.locator('.return-back').click();
    await page.locator('.projection .year-identity button:focus').waitFor();
    await page.locator('.dollar-switch:visible button').last().click();
    assert.match(await page.locator('.projection-events .cash-deposit').innerText(),/today/);
    await page.locator('.year-view-switch button').first().click();
    await page.locator('.compact-year-table').waitFor();
    await page.emulateMedia({media:'print'});
    assert.equal(await page.locator('.projection [data-year-row]:visible').count(), projected.length);
    assert.ok(await page.locator('.year-view-switch').isHidden());
    await page.emulateMedia({media:'screen'});
    await page.locator('.year-view-switch button').last().click();
    for (const width of [1440,1280,980,390,320]) await checkWidth(page,width);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),STORE_KEY),saved);

    const household = normalizeInputs({mode:'couple',couple:couple(
      {name:'Leslie',planThroughAge:85,balanceTradIra:250000,conversionMid:26000},
      {name:'Alex',currentAge:58,retirementAge:61,planThroughAge:83,salaryIncome:72000},
      {baseExpenses:50000,balanceCash:300000,planThroughAge:85})});
    const two = await open(household,{size:'extra',contrast:true,space:true});
    const region = two.locator('.year-table-scroll');
    assert.match(await region.locator('tbody .year-identity').first().innerText(),/Ages 60 \/ 58/);
    await two.getByLabel('Show figures by person').check();
    assert.match(await region.locator('.projection-owners').first().innerText(),/Leslie.*IRA .* Roth/);
    const separate = two.getByLabel('Show each source in its own column');
    for (const width of [1440,320]) {
      await checkWidth(two,width);
      await separate.check();
      assert.ok(await region.evaluate(el => {
        el.scrollLeft=el.scrollWidth;
        const pinned=el.querySelector('tbody .year-identity').getBoundingClientRect();
        const details=el.querySelector('.projection-owners td > div').getBoundingClientRect();
        return el.scrollLeft>0 && Math.abs(pinned.left-el.getBoundingClientRect().left)<2 &&
          pinned.width<el.clientWidth/2 && details.width>el.clientWidth*.7;
      }));
      await separate.uncheck();
    }
    await two.setViewportSize({width:1440,height:900});
    await two.evaluate(()=>{document.documentElement.style.zoom='200%';});
    await checkWidth(two,1440);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
checkAllYears();
