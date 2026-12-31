// Run against the local build. No saved plans or external services are used.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {openPlannerPage} = require('./menu-helpers.cjs');

async function check() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:{width:1536,height:780},reducedMotion:'reduce',hasTouch:true});
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(8000);
    await page.route('http://localhost/**',route=>{
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    const summary = page.locator('.projection-view');
    const link = summary.getByRole('button',{name:'Open Portfolio over time'});
    const chart = page.locator('.portfolio-chart');
    const plot = chart.getByRole('slider',{name:'Portfolio over time'});
    const picker = chart.getByLabel('Portfolio over time year',{exact:true});
    const detail = summary.getByLabel('Portfolio detail year',{exact:true});
    const exported = page.locator('#settings-export-textarea');
    await link.waitFor();
    const touchPickers=page.locator('#header-forecast,#scenario-picker,.pv-trip:visible .pv-years select');
    assert.equal(await touchPickers.count(),3);
    assert.ok(await touchPickers.evaluateAll(fields=>fields.every(field=>field.offsetHeight>=44)),
      'Desktop-size touch screens retain large forecast, plan and year pickers');
    const original = await exported.inputValue();
    const year = Number(await detail.inputValue());
    assert.equal(await chart.count(),0);
    await summary.locator('.year-plot').first().press('ArrowRight');
    await link.press('Enter');
    await page.locator('.workspace-heading h2:focus').waitFor();
    assert.equal(await page.locator('.workspace-heading h2').innerText(),'Portfolio over time');
    assert.equal(await summary.count(),0);
    assert.equal(await page.locator('.year-plot:visible').count(),1);
    const verify = async value=>{
      await plot.locator('.pv-year-line').waitFor();
      assert.equal(await plot.getAttribute('aria-valuenow'),String(value));
      assert.equal(await picker.inputValue(),String(value));
      assert.match(await chart.locator('.pv-year-caption').innerText(),new RegExp(value));
      const lines=await chart.locator('.road-year,.pv-year-line').evaluateAll(nodes=>nodes.map(node=>{const box=node.getBoundingClientRect();return box.x+box.width/2;}));
      assert.equal(lines.length,2);
      assert.ok(Math.abs(lines[0]-lines[1])<1,'One line marks the chosen year on the road and the chart');
    };
    await verify(year+1);
    await plot.press('ArrowRight');
    await verify(year+2);
    const balances = chart.locator('.selected-accounts dl').first();
    const future = await balances.innerText();
    // The amounts beside the chart add up to its headline.
    const dollars=text=>[...text.matchAll(/\$([\d,]+)/g)].reduce((sum,[,value])=>sum+Number(value.replaceAll(',','')),0);
    assert.ok(Math.abs(dollars(future)-dollars(await chart.locator('.pv-value').innerText()))<=5,'The accounts must add up to the portfolio value');
    // The answer, the road and the whole chart fit a laptop screen.
    await page.setViewportSize({width:1430,height:732});
    await page.evaluate(()=>scrollTo(0,0));
    assert.ok(await plot.evaluate(node=>node.getBoundingClientRect().bottom<=innerHeight),'The whole chart must fit a 1430 by 732 screen');
    await page.setViewportSize({width:1536,height:780});
    await page.locator('.workspace-heading .dollar-switch').getByText("Today's dollars").click();
    assert.notEqual(await balances.innerText(),future);
    await verify(year+2);
    await page.locator('.return-back:visible').click();
    assert.equal(await detail.inputValue(),String(year+1));
    await page.locator('.return-forward:visible').click();
    await verify(year+2);
    await page.locator('.workspace-heading .dollar-switch').getByText('Future dollars').click();
    assert.equal(await balances.innerText(),future);
    const forecast = page.getByRole('combobox',{name:'Economic forecast'});
    await forecast.selectOption('conservative');
    await verify(year+2);
    assert.notEqual(await balances.innerText(),future);
    assert.equal(await chart.locator('.recharts-line').count(),2);
    assert.match(await chart.locator('.selected-accounts').innerText(),/Before your changes/);
    await forecast.selectOption('expected');
    assert.equal(await balances.innerText(),future);
    assert.equal(await chart.locator('.recharts-line').count(),1);
    await picker.selectOption(String(year));
    await verify(year);
    await openPlannerPage(page,'Summary');
    assert.equal(await detail.inputValue(),String(year));

    // Capture the print frame itself. Waiting for a resize after emulating
    // print media can hide an empty graph in a real PDF.
    await page.evaluate(()=>window.addEventListener('afterprint',()=>{
      window.printedGraphs = document.querySelectorAll('.portfolio-chart .recharts-surface .recharts-area-curve').length;
    },{once:true}));
    await page.pdf();
    assert.ok(await page.evaluate(()=>window.printedGraphs>0),'Missing account chart in print');
    await chart.waitFor({state:'detached'});
    await openPlannerPage(page,'Portfolio over time','Timeline & results');
    await verify(year);
    await plot.press('Home');
    await verify(Number(await plot.getAttribute('aria-valuemin')));
    await plot.press('End');
    await verify(Number(await plot.getAttribute('aria-valuemax')));
    await plot.scrollIntoViewIfNeeded();
    const {width,height} = await plot.boundingBox();
    await plot.click({position:{x:width*.5,y:height*.5}});
    assert.notEqual(await picker.inputValue(),await plot.getAttribute('aria-valuemax'));
    assert.equal(await exported.inputValue(),original);

    const {couple} = await import('./fixtures.mjs');
    const {STORE_KEY} = await import('../src/ui/scenarioStore.js');
    const {readingKey} = await import('../src/ui/readingPreferences.js');
    const inputs = {mode:'couple',couple:couple({balanceRoth:45000,planThroughAge:80},
      {balanceRoth:56000,planThroughAge:80},{baseExpenses:1000,healthcarePre65Zero:true,healthcarePost65Zero:true})};
    await page.evaluate(([store,key,inputs])=>{
      localStorage.setItem(store,JSON.stringify({version:1,activeScenarioId:'pair',scenarios:[{id:'pair',name:'Two',inputs}]}));
      localStorage.setItem(key,JSON.stringify({size:'extra',space:true}));
    },[STORE_KEY,readingKey,inputs]);
    await page.setViewportSize({width:390,height:844});
    await page.reload();
    await link.tap();
    await plot.waitFor();
    await chart.locator('.chart-explainer summary').tap();
    assert.match(await chart.locator('.chart-explainer').innerText(),/each person/);
    for (const width of [390,320]) {
      await page.setViewportSize({width,height:844});
      await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth+1);
      await chart.getByRole('button',{name:'Next year for Portfolio over time year'}).tap();
      await verify(width===390 ? 2027 : 2028);
    }
    assert.deepEqual(errors,[]);
    console.log('Portfolio navigation, year selection, history, dollar modes, printing, export and mobile couple checks passed.');
  } finally { await browser.close(); }
}
check().catch(error=>{ console.error(error); process.exitCode=1; });
