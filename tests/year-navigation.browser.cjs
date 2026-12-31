// Run against the production build with Playwright on NODE_PATH after npm run build.
const { chromium } = require('playwright');
const { openPlannerPage, openPageSection } = require('./menu-helpers.cjs');
const assert = require('node:assert/strict');

async function check() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  async function openPlanner() {
    const p = await browser.newPage();
    p.setDefaultTimeout(6000);
    await p.route('http://localhost/**', route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await p.goto('http://localhost/');
    return p;
  }
  try {
    const p = await openPlanner();
    await p.getByText(/Explore the sample plan/).first().click();
    await openPlannerPage(p,'Year by year','Timeline & results');
    const panel = p.locator('.year-list');
    const rows = panel.locator('[data-year]');
    const current = panel.locator('[aria-current]');
    const previous = p.locator('.year-inspector').getByRole('button',{name:/^Previous year/});
    const next = p.locator('.year-inspector').getByRole('button',{name:/^Next year/});
    const tabs = p.getByRole('tablist',{name:'Year details'});
    const tab = name => tabs.getByRole('tab',{name});
    const summary = tab('Year summary');
    const accounts = tab('Account activity');
    const taxes = tab('Income and taxes');
    const back = p.getByRole('button',{name:'Back to Year summary',exact:true});
    const planBack = p.getByRole('button',{name:'Back to Summary',exact:true});
    const heading = p.locator('.year-inspector h2');
    const checkTab = async name => {
      await tab(name).and(p.locator('[aria-selected=true]:focus')).waitFor({timeout:3000});
      assert.equal(await p.getByRole('tabpanel',{name,exact:true}).count(),1);
      assert.equal(await tabs.locator('[tabindex="0"]').count(),1);
      assert.ok(await tab(name).evaluate(el=>{
        const rect=el.getBoundingClientRect();
        return el===document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
      }),name+' should be in view');
    };
    assert.equal(await panel.locator('[aria-expanded=true]').count(),0);
    await panel.locator('.phase-toggle').first().click();
    await current.waitFor();
    assert.equal(await panel.locator('[aria-expanded=true]').count(),1);
    const future = await current.innerText();
    const balance = p.locator('.year-balance dd').first();
    const amount = await balance.innerText();
    await p.locator('.dollar-switch:visible button').last().click();
    assert.notEqual(await current.innerText(),future);
    assert.notEqual(await balance.innerText(),amount);
    await p.locator('.dollar-switch:visible button').first().click();
    assert.equal(await current.innerText(),future);
    await rows.first().click();
    assert.ok(await previous.isDisabled());
    const firstYear = await heading.innerText();
    const firstAmount = await balance.innerText();
    const history = await p.evaluate(()=>window.history.length);
    await taxes.click();
    await checkTab('Income and taxes');
    assert.ok(await planBack.isVisible());
    assert.ok(await p.locator('.workspace-status').getByRole('button',{name:/Open Summary/}).isVisible());
    assert.ok(await tabs.evaluate(tabs=>tabs.getBoundingClientRect().bottom<=
      document.querySelector('.year-tab-panel:not(.is-closed)').getBoundingClientRect().top));
    await p.getByRole('checkbox',{name:'Show zero values'}).check();
    await back.click();
    await checkTab('Year summary');
    assert.equal(await back.count(),0);
    assert.equal(await heading.innerText(),firstYear);
    assert.equal(await balance.innerText(),firstAmount);
    await summary.press('ArrowRight');
    await checkTab('Account activity');
    await accounts.press('End');
    await checkTab('Income and taxes');
    await taxes.press('Home');
    await checkTab('Year summary');
    await openPageSection(p,'Income and taxes');
    await checkTab('Income and taxes');
    assert.ok(await planBack.isVisible());
    assert.ok(await p.getByRole('checkbox',{name:'Show zero values'}).isChecked());
    assert.equal(await p.evaluate(()=>window.history.length),history);
    await p.emulateMedia({media:'print'});
    assert.ok(await tabs.isHidden());
    assert.equal(await p.locator('.year-tab-panel:visible').count(),3);
    assert.equal(await p.locator('.year-panel-actions:visible').count(),0);
    await p.emulateMedia({media:'screen'});
    await back.click();
    await checkTab('Year summary');
    assert.equal(await current.getAttribute('data-year'),await rows.first().getAttribute('data-year'));
    await current.press('ArrowDown');
    assert.equal(await current.getAttribute('data-year'),await rows.nth(1).getAttribute('data-year'));
    await current.press('ArrowUp');
    assert.ok(await previous.isDisabled());
    await rows.last().click();
    await next.click();
    assert.match(await current.innerText(),/Turn 65/);
    await panel.getByText('Key years').click();
    await panel.getByText('Required withdrawals').click();
    await rows.last().click();
    assert.ok(await next.isDisabled());
    assert.match(await current.innerText(),/Plan ends/);
    await previous.click();
    assert.equal(await current.count(),1);
    // All three pages keep the picker in the same column. The two chart pages also share the road's place.
    const places=[];
    for (const [name,group] of [['Portfolio over time','Timeline & results'],['Summary'],['Year by year','Timeline & results']]) {
      await openPlannerPage(p,name,group);
      await p.locator('.age-road:visible').first().waitFor();
      places.push(await p.locator('.workspace-content').evaluate(el=>['.pv-years','.road-bar'].map(part=>
        Math.round([...el.querySelectorAll(part)].find(node=>node.getClientRects().length).getBoundingClientRect().left))));
    }
    assert.deepEqual(places[1],places[0]);
    assert.equal(places[2][0],places[0][0]);
    for (const width of [390,320]) {
      await p.setViewportSize({width,height:800});
      await accounts.click();
      await checkTab('Account activity');
      const selected = await heading.innerText();
      await back.click();
      await checkTab('Year summary');
      assert.equal(await heading.innerText(),selected);
      const picker=p.locator('.year-change');
      assert.ok(await panel.isHidden());
      await picker.click();
      const year = await rows.first().getAttribute('data-year');
      await rows.first().click();
      assert.ok(await panel.isHidden());
      assert.ok((await heading.innerText()).includes(year));
      assert.ok(await picker.evaluate(el=>el===document.activeElement));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await p.locator('.year-change').click();
    await panel.getByText('See all years').click();
    await p.locator('.year-detail-table').waitFor();

    // The money bars and the accounts bar fit on a laptop's first screen. The road and status sit below.
    const laptop = await openPlanner();
    await laptop.setViewportSize({width:1430,height:732});
    await laptop.getByText(/Explore the sample plan/).first().click();
    await openPlannerPage(laptop,'Year by year','Timeline & results');
    for (const year of ['2041','2043','2050']) {
      await laptop.locator('.year-navigation select').selectOption(year);
      const place = await laptop.evaluate(() => {
        const box = name => [...document.querySelectorAll('.year-inspector '+name)].filter(el=>el.offsetParent).at(-1)?.getBoundingClientRect();
        const last = box('.composition-legend') ?? box('.year-flow-track');
        return {scroll:scrollY,bars:last.bottom,figures:box('.year-figures').bottom,road:box('.age-road').top,
          roadEnd:box('.age-road').bottom,status:box('.workspace-status').top};
      });
      assert.equal(place.scroll,0);
      assert.ok(place.bars<=732,year+' bars end at '+place.bars);
      assert.ok(place.figures<place.road && place.roadEnd<=place.status,JSON.stringify(place));
    }
    // Choosing an age on the road goes back up to that year.
    await laptop.locator('.year-road button.road-plate').first().click();
    await laptop.locator('.year-inspector h2:focus').waitFor();
    assert.equal(await laptop.evaluate(()=>scrollY),0);
    const plate = laptop.locator('.year-road [aria-pressed=true]').first();
    assert.ok((await laptop.locator('.year-inspector h2').innerText()).includes(await plate.getAttribute('data-year')));

    // The local return must work without any prior Year summary in history.
    const fresh = await openPlanner();
    for (const [field,value] of Object.entries({currentAge:51,retirementAge:55,planThroughAge:90})) {
      await fresh.locator('[name=primary'+field+']').fill(String(value));
    }
    await fresh.getByRole('button',{name:/Continue to Basics/}).click();
    await openPlannerPage(fresh,'Year by year','Timeline & results');
    await openPageSection(fresh,'Account activity');
    await fresh.getByRole('tabpanel',{name:'Account activity'}).waitFor();
    const activeYear = fresh.locator('.year-inspector h2');
    const date = await activeYear.innerText();
    await fresh.getByRole('button',{name:'Back to Year summary'}).click();
    await fresh.getByRole('tabpanel',{name:'Year summary'}).waitFor();
    assert.equal(await activeYear.innerText(),date);
    assert.equal(await fresh.locator('.plan-save').getByRole('status').innerText(),'Unsaved plan');
  } finally {
    await browser.close();
  }
}
check();
