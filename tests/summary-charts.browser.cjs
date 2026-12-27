// Run after npm run build with the existing Playwright installation on NODE_PATH.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function check() {
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'});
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
    await funding.waitFor();
    const initial=Number(await funding.inputValue());
    const original=await page.locator('#settings-export-textarea').inputValue();
    const verify=async year=>{
      assert.deepEqual(await pickers.evaluateAll(nodes=>nodes.map(node=>Number(node.value))),[year,year,year]);
      assert.deepEqual(await plots.evaluateAll(nodes=>nodes.map(node=>Number(node.ariaValueNow))),[year,year,year]);
      if(year>=initial) {
        assert.equal(await funding.inputValue(),String(year));
        const markers=page.locator('.year-plot .selected-year-line line');
        await markers.nth(2).waitFor({state:'attached'});
        assert.deepEqual(await markers.evaluateAll(nodes=>nodes.map(line=>
          line.getBoundingClientRect().height>20 && getComputedStyle(line).stroke!=='none'
        )),[true,true,true]);
      } else {
        await page.locator('.annual-flow-chart .funding-unavailable').waitFor();
        assert.equal(await funding.count(),0);
      }
    };
    await verify(initial);
    for(let n=0;n<3;n++) {
      await plots.nth(n).press('ArrowRight');
      await verify(initial+n+1);
    }
    await page.getByLabel('Portfolio through year').selectOption(String(initial));
    await verify(initial);
    await funding.selectOption(String(initial+2));
    await verify(initial+2);
    await page.getByText('Reset to full plan',{exact:true}).click();
    await plots.nth(0).press('Home');
    await verify(Number(await pickers.first().inputValue()));
    await plots.nth(1).press('End');
    await verify(Number(await pickers.first().inputValue()));
    for(let i=0;i<3;i++) {
      const plot=plots.nth(i);
      const previous=await pickers.first().inputValue();
      await plot.scrollIntoViewIfNeeded();
      const {width,height}=await plot.boundingBox();
      await plot.click({position:{x:width*(0.6+i*.1),y:height*.55}});
      const chosen=await pickers.first().inputValue();
      assert.notEqual(chosen,previous);
      await verify(Number(chosen));
    }
    await page.locator('.dashboard-overview .dollar-switch button').last().click();
    await verify(Number(await funding.inputValue()));
    await page.locator('.pv-selector').getByText('Table',{exact:true}).click();
    await page.locator('.pv-table .pv-chosen').waitFor();
    await page.locator('.pv-selector').getByText('Expand',{exact:true}).click();
    await page.locator('.pv-large .pv-table').waitFor();
    await page.locator('.pv-selector').getByText('Chart',{exact:true}).click();
    for (const width of [1440,1024,768,390,320]) {
      await page.setViewportSize({width,height:900});
      await page.waitForFunction(()=>document.documentElement.scrollWidth<=innerWidth+1);
      await verify(Number(await funding.inputValue()));
    }
    assert.equal(await page.locator('#settings-export-textarea').inputValue(),original);
    assert.deepEqual(errors,[]);
    console.log('Summary selection, graph clicks, year controls, range, dollar mode, table, expansion and export passed.');
  } finally {await browser.close();}
}
check().catch(error=>{console.error(error);process.exitCode=1;});
