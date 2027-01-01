// Run after npm run build with the existing Playwright installation on NODE_PATH.
const assert = require('node:assert/strict');
const {openFold}=require('./menu-helpers.cjs');
const { chromium } = require('playwright');

// HH01 · Both Summary figures describe the same year-end purchasing power.
async function checkClosingPrices(page,load) {
  const { zero, couple }=await import('./fixtures.mjs');
  const spending={baseExpenses:1000,postReturn:.1,inflation:.1,flexibleSpending:false,
    healthcarePre65Zero:true,healthcarePost65Zero:true};
  const single={...zero,...spending,balanceRoth:101000};
  const joint={mode:'couple',couple:couple({},{balanceRoth:101000,planThroughAge:61},
    {...spending,survivorBaseExpenses:1000})};
  // First close: ($101,000 - $1,000) × 1.10 = $110,000. The surviving spouse
  // has one more year: ($110,000 - $1,100) × 1.10 = $119,790, or $99,000 today.
  const ending=page.locator('.compact-metric').filter({hasText:'(end)'}).locator('strong');
  const explanation=page.locator('.portfolio-explanation p').filter({hasText:'purchasing power'});
  for (const [plan,future,today,price] of [
    [{...single,inflation:0},'$110K','$110K','$1.00'],
    [single,'$110K','$100K','$1.10'],
    [joint,'$120K','$99K','$1.21'],
  ]) {
    await load(plan);
    for (const [name,expected] of [["Today's dollars",today],['Future dollars',future]]) {
      await page.getByRole('button',{name,exact:true}).filter({visible:true}).first().click();
      assert.equal(await ending.innerText(),expected);
      assert.equal(await explanation.locator('strong').innerText(),today+' in today’s purchasing power');
      assert.ok((await explanation.innerText()).includes('$1 today ≈ '+price));
    }
  }
}

async function checkExplanations(page) {
  const { zero }=await import('./fixtures.mjs');
  const { STORE_KEY }=await import('../src/ui/scenarioStore.js');
  const inputs={...zero,projectionStartYear:2027,currentAge:55,retirementAge:55,planThroughAge:90,
    balanceCash:300000,balanceTaxable:150000,balance401k:400000,balanceTradIra:800000,
    ssAge:62,ssIncome:24000,baseExpenses:50000,postReturn:.055,inflation:.03,
    cashReserveFloor:80000,cashStrategy:'preserveReserve',allowReserveAsLastResort:false};
  const load=async plan=>{
    await page.evaluate(([key,inputs])=>localStorage.setItem(key,JSON.stringify({version:1,
      activeScenarioId:'test',scenarios:[{id:'test',name:'Test',inputs}]})),[STORE_KEY,plan]);
    await page.reload();
    for (const fold of ['.funding-fold','.portfolio-explanation']) await openFold(page,fold);
    await page.locator('.dashboard-charts .funding-order').waitFor();
  };
  await page.setViewportSize({width:1440,height:960});
  await load(inputs);
  const funding=page.locator('.dashboard-charts .funding-explanation');
  const items=funding.locator('.funding-order li');
  assert.deepEqual(await items.allTextContents(),['1. Cash','2. Brokerage account','3. Inherited account','4. Pre-tax 401(k) and similar plans','5. Traditional IRA']);
  const fills=()=>items.evaluateAll(steps=>steps.map(step=>getComputedStyle(step).backgroundColor));
  const [first,...rest]=await fills();
  assert.ok(rest.every(fill=>fill!==first && fill===rest[0]));
  assert.ok(await funding.locator('.funding-ledger dl > div').evaluateAll(rows=>rows.every(row=>
    getComputedStyle(row).borderTopWidth===(row.classList.contains('funding-total')?'2px':'1px'))));
  const policy=funding.locator('.funding-policy > section');
  const aligned=locator=>locator.evaluateAll(nodes=>nodes.every(el=>el.offsetTop===nodes[0].offsetTop));
  assert.ok(await aligned(policy));
  const used=await funding.locator('.funding-account').count();
  await funding.getByLabel('Show unused accounts').check();
  assert.ok(await funding.locator('.funding-account').count()>used);
  await funding.getByLabel('Explain year').selectOption('2040');
  assert.doesNotMatch(await items.first().innerText(),/Cash/);
  const figures=page.locator('.portfolio-figure');
  assert.equal(await figures.count(),3);
  assert.ok(await aligned(figures));
  assert.ok(await page.locator('.portfolio-explanation').evaluate(el=>
    ['rgba(0, 0, 0, 0)',getComputedStyle(el.closest('.planner-app')).backgroundColor].includes(getComputedStyle(el).backgroundColor)));
  assert.ok(await page.locator('.portfolio-factors > div').evaluateAll(blocks=>blocks.every(block=>
    getComputedStyle(block).backgroundColor==='rgba(0, 0, 0, 0)' && !parseFloat(getComputedStyle(block).borderTopWidth))));
  await page.setViewportSize({width:390,height:844});
  assert.ok(!(await aligned(policy)) && !(await aligned(figures)));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await load({...inputs,cashStrategy:'proportional'});
  assert.equal(await funding.locator('ul.funding-order').count(),1);
  assert.equal(new Set(await fills()).size,1);
  assert.doesNotMatch(await items.first().innerText(),/^\d+\./);
  await checkClosingPrices(page,load);
}

async function check(height) {
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page=await browser.newPage({viewport:{width:1440,height},reducedMotion:'reduce'});
    page.setDefaultTimeout(6000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    const plots=page.locator('.year-plot:visible');
    const pickers=page.locator('.workspace-plan .pv-years:visible select');
    const funding=page.locator('.dashboard-charts .funding-year select');
    await openFold(page,'.funding-fold');
    await funding.waitFor();
    const captions = page.locator('.pv-year-caption:visible');
    assert.equal(await captions.count(),1,'One picker sets the year for the road and both charts');
    assert.ok(await captions.evaluateAll(nodes=>nodes.every(node=>
      parseFloat(getComputedStyle(node).borderWidth)>0 && getComputedStyle(node,'::after').content!=='none')));
    const initial=Number(await funding.inputValue());
    const original=await page.locator('#settings-export-textarea').inputValue();
    const verify=async year=>{
      assert.deepEqual(await pickers.evaluateAll(nodes=>nodes.map(node=>Number(node.value))),[year]);
      assert.deepEqual(await plots.evaluateAll(nodes=>nodes.map(node=>Number(node.ariaValueNow))),[year,year]);
      if(year>=initial) {
        assert.equal(await funding.inputValue(),String(year));
        const lines=await page.locator('.pv-trip:not(.year-trip) :is(.road-year,.pv-year-line)').evaluateAll(nodes=>nodes.map(line=>{
          const {x,width,height}=line.getBoundingClientRect();
          return {center:x+width/2,drawn:height>20 && getComputedStyle(line).backgroundColor!=='rgba(0, 0, 0, 0)'};
        }));
        assert.equal(lines.length,3);
        assert.ok(lines.every(line=>line.drawn && Math.abs(line.center-lines[0].center)<1),
          'The chosen year sits at one place on the road and both charts');
      } else {
        await page.locator('.funding-fold .funding-unavailable').waitFor();
        assert.equal(await funding.count(),0);
      }
    };
    await verify(initial);
    for(let n=0;n<2;n++) {
      await plots.nth(n).press('ArrowRight');
      await verify(initial+n+1);
    }
    await funding.selectOption(String(initial+2));
    await verify(initial+2);
    await plots.nth(0).press('Home');
    await verify(Number(await pickers.first().inputValue()));
    await plots.nth(1).press('End');
    await verify(Number(await pickers.first().inputValue()));
    for(let i=0;i<2;i++) {
      const plot=plots.nth(i);
      const previous=await pickers.first().inputValue();
      await plot.scrollIntoViewIfNeeded();
      const {width,height}=await plot.boundingBox();
      await plot.click({position:{x:width*(0.6+i*.1),y:height*.55}});
      const chosen=await pickers.first().inputValue();
      assert.notEqual(chosen,previous);
      await verify(Number(chosen));
    }
    await page.locator('.workspace-heading .dollar-switch button').last().click();
    await verify(Number(await funding.inputValue()));
    await page.locator('.pv-selector').getByText('Table',{exact:true}).click();
    await page.locator('.pv-table .pv-chosen').waitFor();
    await page.locator('.pv-display').getByRole('button',{name:'Expand table',exact:true}).click();
    await page.locator('.pv-large .pv-table').waitFor();
    await page.locator('.pv-selector').getByText('Chart',{exact:true}).click();
    await page.locator('.pv-display').getByRole('button',{name:'Close chart',exact:true}).click();
    assert.equal(await page.locator('.pv-large').count(),0);
    for (const width of [1440,1024,768,390,320]) {
      await page.setViewportSize({width,height:900});
      await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth+1);
      await verify(Number(await funding.inputValue()));
    }
    assert.equal(await page.locator('#settings-export-textarea').inputValue(),original);
    await checkExplanations(page);
    assert.deepEqual(errors,[]);
    console.log('Summary charts, year controls, dollar mode, export, funding order, ruled totals and portfolio explanation passed.');
  } finally {await browser.close();}
}
check(960).then(()=>check(1100)).catch(error=>{console.error(error);process.exitCode=1;});
