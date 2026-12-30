// Run after npm run build with Playwright on NODE_PATH. Use isolated local plans only.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {openPlannerPage} = require('./menu-helpers.cjs');

async function checkChart(chart, events, selected) {
  const plot = chart.locator('.year-plot');
  await plot.scrollIntoViewIfNeeded();
  await plot.locator('.chart-milestone').nth(events.length-1).waitFor();
  await plot.locator('.selected-year-line line').waitFor({state:'attached'});
  const data = await chart.evaluate(root => {
    const plot = root.querySelector('.year-plot');
    const labels = root.querySelector('.pv-marks') || root.querySelector('.plot-milestones');
    const selection = plot.querySelector('.selected-year-line line').getBoundingClientRect();
    function icon(node, bounds) {
      const box = node.getBoundingClientRect();
      const frame = bounds.getBoundingClientRect();
      return {
        type:node.dataset.milestone,
        glyph:[...node.querySelectorAll('path,circle')].map(shape=>[
          shape.getAttribute('d'),getComputedStyle(shape).fill,getComputedStyle(shape).stroke,
        ]),
        visible:node instanceof SVGElement && box.width>0 && box.height>0 &&
          node.checkVisibility({opacityProperty:true,visibilityProperty:true}) &&
          box.left>=frame.left-1 && box.right<=frame.right+1 &&
          box.top>=frame.top-1 && box.bottom<=frame.bottom+1,
        box:box.toJSON(),
      };
    }
    return {
      name:plot.ariaLabel,year:Number(plot.ariaValueNow),line:selection.toJSON(),
      markers:[...plot.querySelectorAll('.chart-milestone')].map(marker=>({
        year:Number(marker.dataset.year),
        ...icon(marker.querySelector('.milestone-icon'),plot),
      })),
      labels:[...labels.querySelectorAll('button .milestone-icon')].map(node=>({
        text:node.closest('button').textContent,
        ...icon(node,node.closest('button')),
      })),
    };
  });
  const {name,markers,labels,line} = data;
  assert.equal(data.year,selected,name);
  assert.ok(line.height>20,name+' needs a visible year cursor');
  const dates = items => items.map(item=>item.type+'@'+item.year).sort();
  assert.deepEqual(dates(markers),dates(events),name);
  for (const [index,marker] of markers.entries()) {
    const {year,type,box} = marker;
    const description = name+' · '+type+' · '+year;
    const label = labels.find(item=>item.type===type && item.text.includes(String(year)));
    assert.ok(marker.visible && marker.glyph.length,description+' plot icon is missing or clipped');
    assert.ok(label?.visible,description+' label icon is missing or clipped');
    assert.deepEqual(marker.glyph,label.glyph,description+' has mismatched symbols');
    if (year===selected) assert.ok(Math.abs(box.x+box.width/2-line.x)<2,description+' is off the selected year');
    for (const other of markers.slice(0,index)) {
      const b = other.box;
      assert.ok(box.right<=b.left+0.5 || b.right<=box.left+0.5 ||
        box.bottom<=b.top+0.5 || b.bottom<=box.top+0.5,description+' overlaps '+other.type);
    }
  }
  for (const [type,word] of Object.entries({retirement:/Retirement/,social:/Social Security/,
    shortfall:/shortfall/i,inheritance:/Inheritance/,sale:/Home sale/})) {
    if (!events.some(event=>event.type===type)) continue;
    assert.match(labels.find(label=>label.type===type)?.text || '',word,name);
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
      const flow = page.locator('.annual-flow-chart');
      for (const width of [1440,375]) {
        await page.setViewportSize({width,height:900});
        await savings.locator('.pv-marks').getByRole('button',{name:/Retirement/}).click();
        await checkChart(savings,events,2029);
        await savings.getByRole('button',{name:'View portfolio by account'}).click();
        await checkChart(accounts,events,2029);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        await openPlannerPage(page,'Summary');
        await checkChart(flow,events.filter(event=>event.year>=2029),2029);
        await flow.locator('.year-plot').press('ArrowRight');
        assert.deepEqual(await page.locator('.year-plot:visible').evaluateAll(plots=>plots.map(p=>p.ariaValueNow)),
          ['2030','2030']);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      }
      await savings.getByLabel('Portfolio through year').selectOption('2030');
      await checkChart(savings,events.filter(event=>event.year<=2030),2030);
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally { await browser.close(); }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
