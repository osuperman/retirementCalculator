// Run after npm run build with Playwright on NODE_PATH. Use isolated local plans only.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {openPlannerPage} = require('./menu-helpers.cjs');

// Every milestone sits on the road of ages. One line crosses the road and the charts under it.
async function checkRoad(summary, events, selected, charts) {
  await summary.locator('.age-road').scrollIntoViewIfNeeded();
  const data = await summary.evaluate(root => {
    const box = node => node.getBoundingClientRect().toJSON();
    return {
      road:box(root.querySelector('.age-road')),
      plates:[...root.querySelectorAll('.road-plate')].map(node=>({year:Number(node.dataset.year),text:node.textContent,
        box:box(node),named:node.matches('button')})),
      list:[...root.querySelectorAll('.road-names li')].map(node=>node.textContent),
      lines:[...root.querySelectorAll('.road-year,.pv-year-line')].map(box),
      years:[...root.querySelectorAll('.year-plot')].map(node=>Number(node.ariaValueNow)),
    };
  });
  assert.deepEqual(data.years,Array(charts).fill(selected));
  assert.equal(data.lines.length,charts+1);
  for (const line of data.lines) assert.ok(line.height>20 && Math.abs(line.x+line.width/2-data.lines[0].x-data.lines[0].width/2)<1,
    'One line marks the chosen year on the road and every chart');
  for (const {year,label} of events) {
    const plate = data.plates.find(item=>item.year===year);
    assert.ok(plate,'The road needs a plate for '+year);
    const names = plate.named ? plate.text : data.list.find(text=>text.includes(String(year))) || '';
    assert.ok(names.includes(label),names+' should name '+label);
  }
  for (const [index,{year,box}] of data.plates.entries()) {
    assert.ok(box.left>=data.road.left-1 && box.right<=data.road.right+5,year+' plate runs off the road');
    for (const {box:b,year:other} of data.plates.slice(0,index)) {
      assert.ok(box.right<=b.left+.5 || b.right<=box.left+.5 || box.bottom<=b.top+.5 || b.bottom<=box.top+.5,
        year+' plate overlaps '+other);
    }
  }
}

async function check() {
  const {zero} = await import('./fixtures.mjs');
  const {newInheritance} = await import('../src/finance/inheritances.js');
  const {STORE_KEY} = await import('../src/ui/scenarioStore.js');
  const {simulatePlan,normalizeInputs} = await import('../src/finance/engine.js');
  const {timelineEvents} = await import('../src/ui/timelineModel.js');
  const base = {...zero,projectionStartYear:2027,currentAge:60,retirementAge:62,planThroughAge:90,
    ssAge:62,ssIncome:21000,balanceCash:10000,saleYear:2029,netProceeds:50000,baseExpenses:90000};
  const gift = year => ({...newInheritance('cash'),amount:32000,date:year+'-07-25',name:'Estate'});
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    // Five events in one year, then several events just one year apart.
    for (const plan of [
      {...base,inheritances:[gift(2029)]},
      {...base,balance401k:3000000,ssAge:67,saleYear:2045,pensionIncome:12000,pensionStartAge:66,
        partTimeIncome:5000,partTimeYears:2,conversionMid:12000,ssReductionRate:.1,ssReductionYear:2035,
        careYear:2051,careCost:45000,careYears:1,
        moveYear:2048,expenseYear:2030,expenseAmount:12000,inheritances:[gift(2049)]},
    ]) {
      const inputs = normalizeInputs(plan);
      const events = timelineEvents(inputs,simulatePlan(inputs));
      const page = await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
      const errors = [];
      page.on('pageerror',error=>errors.push(error.message));
      page.setDefaultTimeout(6000);
      await page.route('http://localhost/**',route=>{
        const path = new URL(route.request().url()).pathname;
        return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
      });
      await page.addInitScript(([key,inputs])=>localStorage.setItem(key,JSON.stringify({version:1,
        activeScenarioId:'test',scenarios:[{id:'test',name:'Test',inputs}]})),[STORE_KEY,inputs]);
      await page.goto('http://localhost/');
      const savings = page.locator('.projection-view').first();
      const accounts = page.locator('.portfolio-chart');
      const flow = page.locator('.account-split');
      for (const width of [1440,375]) {
        await page.setViewportSize({width,height:900});
        await page.waitForFunction(()=>{
          const road=document.querySelector('.age-road'),last=road?.querySelector('.road-bar').lastElementChild;
          return last && Math.abs(parseFloat(last.style.left)+parseFloat(last.style.width)-road.clientWidth)<1;
        }); // The road fits its names after each change of width.
        const names = savings.locator('.road-names');
        if (await names.count()) {
          if (!await names.evaluate(el=>el.open)) await names.locator('summary').click();
          await names.locator('button').first().waitFor();
        }
        await savings.locator('button.road-plate,.road-names button').filter({hasText:/Retirement(?! plan)/}).first().click();
        await checkRoad(savings,events,2029,2);
        await savings.getByRole('button',{name:'Open Portfolio over time'}).click();
        await accounts.locator('.road-plate').first().waitFor();
        const more = accounts.locator('.road-names summary');
        if (await more.count()) await more.click();
        await checkRoad(accounts,events,2029,1);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        await openPlannerPage(page,'Summary');
        await savings.getByRole('button',{name:'Expand chart'}).click();
        await flow.locator('.year-plot').waitFor();
        await checkRoad(savings,events,2029,3); // The third chart lines up with the road above it.
        await flow.locator('.year-plot').press('ArrowRight');
        assert.deepEqual(await page.locator('.year-plot:visible').evaluateAll(plots=>plots.map(p=>p.ariaValueNow)),
          ['2030','2030','2030']);
        await savings.getByRole('button',{name:'Close chart'}).click();
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally { await browser.close(); }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
