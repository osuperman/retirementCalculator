// Run after npm run build with Playwright on NODE_PATH. Uses made-up local plans only.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {openPlannerPage} = require('./menu-helpers.cjs');

const near = (a,b) => Math.abs(a-b)<1;
const money = value => '$'+Math.round(value).toLocaleString('en-US');

async function check() {
  const {zero,couple} = await import('./fixtures.mjs');
  const {newInheritance} = await import('../src/finance/inheritances.js');
  const {STORE_KEY} = await import('../src/ui/scenarioStore.js');
  const {readingKey} = await import('../src/ui/readingPreferences.js');
  const {simulatePlan,normalizeInputs} = await import('../src/finance/engine.js');
  const {timelineEvents} = await import('../src/ui/timelineModel.js');
  const gift = (date,name,amount) => ({...newInheritance('cash'),amount,date,name});
  const person = {currentAge:50,retirementAge:62,planThroughAge:92,ssAge:67,ssIncome:28000,balance401k:900000,inflation:.025};
  const plans = {
    // Neighboring years, one ordinary year in between and two deposits in one year.
    many:{...zero,...person,balance401k:2400000,baseExpenses:70000,pensionIncome:12000,pensionStartAge:66,saleYear:2045,netProceeds:250000,
      ssReductionRate:.1,ssReductionYear:2035,expenseYear:2030,expenseAmount:12000,careYear:2060,careCost:45000,careYears:1,moveYear:2048,
      inheritances:[gift('2040-07-25','Estate',80000),gift('2040-09-01','Aunt',5000)]},
    short:{...zero,...person,balance401k:300000,baseExpenses:60000},
    couple:{mode:'couple',couple:couple({currentAge:58,retirementAge:63,planThroughAge:93,ssAge:67,ssIncome:30000,balance401k:900000},
      {currentAge:55,retirementAge:62,planThroughAge:90,ssAge:67,ssIncome:20000,balance401k:600000},{planThroughAge:93,baseExpenses:80000,inflation:.025})},
    unfinished:{...zero,...person},
  };
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  async function start(id,{width=1430,height=732,reading}={}) {
    const inputs = normalizeInputs(plans[id]);
    const page = await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    page.errors = [];
    page.on('pageerror',error=>page.errors.push(error.message));
    page.setDefaultTimeout(9000);
    await page.route('http://localhost/**',route=>{
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.addInitScript(([key,inputs,readingKey,reading])=>{
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key,JSON.stringify({version:1,activeScenarioId:'test',scenarios:[{id:'test',name:'Test',inputs}]}));
      if (reading) localStorage.setItem(readingKey,JSON.stringify(reading));
    },[STORE_KEY,inputs,readingKey,reading]);
    await page.goto('http://localhost/');
    await page.locator('.page-views').waitFor();
    return {page,inputs,results:simulatePlan(inputs)};
  }
  const open = page => page.locator('.page-views').getByRole('button',{name:'Financial timeline',exact:true}).click();
  const list = page => page.locator('.tl-row:not(.tl-head)').evaluateAll(rows=>rows.map(row=>({
    age:row.querySelector('.tl-plate').textContent,tone:row.querySelector('.tl-plate').dataset.tone,year:+row.querySelector('.tl-year').textContent,
    events:[...row.querySelectorAll('.tl-name')].map(node=>node.textContent),details:[...row.querySelectorAll('.cash-deposit,.tl-detail')].map(node=>node.textContent),
    value:row.querySelector('.tl-money')?.textContent,
  })));
  const fits = async page => assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Nothing runs off the side');

  async function everyEvent(id) {
    const {page,inputs,results} = await start(id);
    const summaryRoad = await page.locator('.age-road .road-plate').evaluateAll(nodes=>nodes.map(node=>node.dataset.year+node.dataset.tone));
    await open(page);
    const shared = inputs.mode==='couple'?inputs.couple.shared:inputs;
    const first = results.yearlyData[0].year;
    for (const real of [false,true]) {
      await page.locator('.dollar-switch').getByRole('button',{name:real?/Today/:/Future/}).click();
      const events = timelineEvents(inputs,results,real);
      const rows = await list(page);
      assert.deepEqual(rows.map(row=>row.year),[...new Set(events.map(event=>event.year))].sort(),'One row for each year with an event');
      for (const row of rows) {
        const result = results.yearlyData.find(item=>item.year===row.year);
        assert.deepEqual(row.events,events.filter(event=>event.year===row.year).map(event=>event.label));
        assert.equal(row.age,result.spouseAge==null?String(result.age):result.age+'/'+result.spouseAge);
        assert.equal(row.value,money(result.total/(real?(1+shared.inflation)**(row.year-first+1):1)),row.year+' value');
        assert.equal(row.tone,row.events.includes('First year with a shortfall')?'short':
          row.events.every(name=>/^Plan (begins|ends)$/.test(name))?'end':'event');
      }
      assert.ok((await page.locator('.tl-head').innerText()).includes(real?'today’s dollars':'future dollars'));
    }
    if (id==='many') assert.deepEqual((await list(page)).find(row=>row.year===2040).details.length,1);
    assert.deepEqual(await page.locator('.tl-trip .road-plate').evaluateAll(nodes=>nodes.map(node=>node.dataset.year+node.dataset.tone)),summaryRoad,
      'The timeline and Summary share one road');
    assert.deepEqual(page.errors,[]);
    await page.close();
  }

  async function chooseYears() {
    const {page} = await start('many');
    await open(page);
    await page.evaluate(()=>document.fonts.ready);
    // The road, picker and list all show the chosen year. The row must not move away from the pointer.
    const chosen = async year => {
      assert.equal(await page.getByLabel('Milestone year',{exact:true}).inputValue(),String(year));
      const picked = page.locator('.tl-row[data-selected]');
      if (await picked.count()) {
        assert.equal(await picked.locator('.tl-year').innerText(),String(year));
        assert.equal(await picked.locator('.tl-plate').getAttribute('aria-pressed'),'true');
        assert.equal(await page.locator('.tl-worth strong').innerText(),await picked.locator('.tl-money').innerText());
      }
      assert.ok((await page.locator('.tl-now button').innerText()).startsWith('See '+year));
    };
    // On a phone the names above wrap, so a year with two events needs more room than its neighbors.
    for (const width of [390,1430]) {
      await page.setViewportSize({width,height:732});
      for (const year of [2040,2038,2041,2060,2026,2038]) {
        const row = page.locator('.tl-row').filter({has:page.getByRole('button',{name:new RegExp('^See '+year)})});
        await row.evaluate(node=>node.scrollIntoView({block:'center'}));
        const before = await row.boundingBox();
        await row.locator('.tl-plate').click();
        await chosen(year);
        assert.ok(near((await row.boundingBox()).y,before.y),width+' '+year+' row stays under the pointer');
      }
    }
    await page.evaluate(()=>scrollTo(0,0));
    await page.locator('.tl-trip .road-plate[data-year="2045"]').click();
    await chosen(2045);
    await page.getByRole('button',{name:'Next year for Milestone year'}).click();
    await chosen(2046);
    assert.match(await page.locator('.tl-now').innerText(),/No milestones this year/);
    assert.equal(await page.locator('.tl-row[data-selected]').count(),0,'An ordinary year adds no row');
    // July 25 and September 1 deposits read as dates, with the plan's dollars.
    const deposits = (await list(page)).find(row=>row.year===2040).details.join(' ');
    assert.match(deposits,/^July 25, 2040, Estate, \$80,000 to cash; September 1, 2040, Aunt, \$5,000 to cash \(future dollars\)$/);
    await page.locator('.tl-row').filter({hasText:'Inheritance'}).getByRole('button',{name:/^See 2040/}).click();
    await page.locator('.year-inspector h2').filter({hasText:'2040'}).waitFor();
    assert.deepEqual(page.errors,[]);
    await page.close();
  }

  async function changeYear() {
    const {page} = await start('short');
    await open(page);
    const change = page.getByRole('button',{name:'Change year for Retirement',exact:true});
    const editor = page.locator('.tl-editor');
    await change.press('Enter');
    await editor.getByLabel('New year').fill('2041');
    await editor.getByRole('button',{name:'Cancel'}).press('Enter');
    await editor.waitFor({state:'detached'});
    assert.ok(await change.evaluate(node=>node===document.activeElement),'Cancel returns to the same button');
    assert.equal((await list(page)).find(row=>row.events.includes('Retirement')).year,2038);
    // A year outside the plan is refused and keeps what was typed.
    await change.press('Enter');
    await editor.getByLabel('New year').fill('2099');
    await editor.getByRole('button',{name:'Update plan'}).click();
    assert.equal(await editor.getByLabel('New year').inputValue(),'2099');
    assert.equal((await list(page)).find(row=>row.events.includes('Retirement')).year,2038);
    await editor.getByLabel('New year').fill('2040');
    await editor.getByRole('button',{name:'Update plan'}).click();
    await page.locator('.tl-row').filter({hasText:'2040'}).getByRole('button',{name:'Retirement',exact:true}).waitFor();
    assert.equal((await list(page)).find(row=>row.events.includes('Retirement')).age,'64');
    assert.deepEqual(page.errors,[]);
    await page.close();
  }

  async function sizes() {
    // The last age used to run off a phone at the largest text size.
    await Promise.all([[390,844],[360,740]].flatMap(([width,height])=>['couple','many'].map(async id=>{
      const {page} = await start(id,{width,height,reading:{size:'extra'}});
      assert.equal(await page.locator('html').getAttribute('data-reading'),'extra');
      for (const view of ['Summary','Financial timeline']) {
        if (view!=='Summary') await open(page);
        await page.locator('.road-ages:visible span').last().waitFor();
        const ages = await page.locator('.road-ages:visible span').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().toJSON()));
        for (const [i,box] of ages.entries()) {
          assert.ok(box.left>=0 && box.right<=width,`${view} ${id} ${width}: age ${i} sits at ${box.left} to ${box.right}`);
          assert.ok(!i || box.left>ages[i-1].right,'Ages do not touch');
        }
        await fits(page);
      }
      const label = page.locator('.tl-head > :nth-child(4)');
      assert.ok((await label.boundingBox()).width>40,'The amounts keep their heading on a phone');
      await page.close();
    })));
    const {page} = await start('couple');
    await open(page);
    // One line for each age, and the first milestones in view on a laptop.
    assert.ok(await page.locator('.road-ages:visible span').evaluateAll(nodes=>nodes.every(node=>node.offsetHeight<24)));
    const third = await page.locator('.tl-row').nth(4).boundingBox();
    assert.ok(third.y+third.height<732,'The list starts on the first screen');
    await fits(page);
    await page.emulateMedia({media:'print'});
    assert.ok(await page.locator('.tl-list').isVisible());
    for (const name of ['.tl-trip','.retirement-roadmap','.tl-add','.tl-change']) assert.equal(await page.locator(name+':visible').count(),0,name+' stays off paper');
    await page.close();
  }

  async function unfinished() {
    const {page} = await start('unfinished');
    await open(page);
    await page.locator('.tl-trip .road-bar').waitFor();
    assert.doesNotMatch(await page.locator('.tl-trip').innerText(),/covered/i,'A plan with no budget claims nothing');
    // The old section name still finds the list.
    await page.locator('.search-launch').first().click();
    await page.locator('.planner-search').getByRole('combobox').fill('All events');
    await page.locator('.planner-search [role=option]').filter({hasText:'Milestone years'}).first().click();
    await page.locator('.planner-search').waitFor({state:'hidden'});
    await page.locator('.tl-strip').waitFor();
    await page.getByRole('navigation',{name:'On this page'}).getByRole('button',{name:'On this page',exact:true}).click();
    assert.equal(await page.getByRole('button',{name:'All events',exact:true}).count(),0);
    assert.deepEqual(page.errors,[]);
    await page.close();
  }

  try {
    await Promise.all([...['many','short','couple'].map(everyEvent),chooseYears(),changeYear(),sizes(),unfinished()]);
  } finally { await browser.close(); }
}
check().then(()=>console.log('timeline page ok')).catch(error=>{console.error(error);process.exitCode=1;});
