// Run after npm run build with Playwright on NODE_PATH. All requests stay local.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function check() {
  const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH });
  try {
    const p = await browser.newPage({ viewport:{ width:1366, height:800 } });
    const errors = [];
    p.on('pageerror', error => errors.push(error.message));
    p.setDefaultTimeout(6000);
    await p.route('http://localhost/**', route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({ path:'dist'+(path==='/'?'/index.html':path) });
    });
    await p.goto('http://localhost/');
    await p.getByText(/Explore the sample plan/).first().click();
    const sidebar = p.locator('#planner-sidebar');
    const button = name => sidebar.getByRole('button',{ name, exact:true });
    const toggle = sidebar.locator('.planner-menu-toggle');
    const current = sidebar.locator('[aria-current=location]');
    const scroll = selector => p.locator(selector).first().evaluate(node => {
      const header = parseFloat(document.querySelector('.planner-app').style.getPropertyValue('--workspace-header-height'));
      window.scrollBy(0,node.getBoundingClientRect().top-header-28);
    });
    const expectLocation = async name => {
      await p.waitForFunction(label => {
        const nodes = document.querySelectorAll('#planner-sidebar [aria-current=location]');
        if (nodes.length !== 1 || nodes[0].ariaLabel !== label) return false;
        const {x,y,width,height} = nodes[0].getBoundingClientRect();
        return nodes[0].contains(document.elementFromPoint(x+width/2,y+height/2));
      },name);
      assert.ok(await current.getAttribute('aria-describedby'));
    };
    const position = () => p.evaluate(()=>window.scrollY);
    await button('Show the parts of Summary').waitFor();
    const history = await p.evaluate(()=>window.history.length);
    const exportText = await p.locator('#settings-export-textarea').inputValue();
    const more = p.locator('.scenario-menu');
    await more.locator('summary').click();
    await more.locator('div').waitFor();
    await p.keyboard.press('Tab');
    await p.keyboard.press('Escape');
    await more.locator('summary:focus').waitFor();
    await more.locator('summary').click();
    await p.locator('.overview-heading h2').first().click();
    await more.locator('div').waitFor({state:'hidden'});
    await scroll('.annual-flow-chart');
    await expectLocation('Summary · Annual cash flow');
    assert.equal(await p.locator('.return-current span').innerText(),'Annual cash flow');
    await p.evaluate(()=>window.scrollTo(0, document.body.scrollHeight));
    await expectLocation('Summary · Export this plan');
    await scroll('.outlook-metrics');
    await expectLocation('Summary · Key figures');
    assert.equal(await p.evaluate(()=>window.history.length),history);
    assert.ok(await p.locator('.overview-heading h2:focus').count());

    // Escape leaves focus at the disclosure, and explicit folding survives scroll.
    await current.press('Escape');
    assert.ok(await button('Show the parts of Summary').evaluate(el=>el===document.activeElement));
    await scroll('.annual-flow-chart');
    await p.locator('.return-current span').filter({hasText:'Annual cash flow'}).waitFor();
    assert.ok(await button('Show the parts of Summary').isVisible());
    await button('Show the parts of Summary').click();
    await button('Summary · Annual cash flow').click();
    await expectLocation('Summary · Annual cash flow');
    await scroll('.dashboard-charts .explore-details');
    await expectLocation('Summary · Explore the details');
    await button('Collapse groups').click();
    assert.equal(await sidebar.locator('.workspace-nav-title[aria-expanded=true]').count(),0);
    await button('Expand groups').click();

    await button('Roth explorer').click();
    const settings = p.getByRole('button',{name:/Open Roth settings/}).first();
    await settings.waitFor();
    await scroll('.rx-guide > details');
    await expectLocation('Roth explorer · Quick guide');
    const prior = await position();
    await settings.click();
    await expectLocation('Taxes and health · Moving money to a Roth IRA');
    await p.locator('.return-back').click();
    await expectLocation('Roth explorer · Quick guide');
    assert.ok(Math.abs(await position()-prior)<2);
    assert.ok(await settings.evaluate(el=>el===document.activeElement));
    await p.goForward();
    await expectLocation('Taxes and health · Moving money to a Roth IRA');
    await button('Spending').click();
    await scroll('[data-settings-title="Your home"]');
    await expectLocation('Spending · Your home');
    await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
    await expectLocation('Spending · Your budget month by month');
    await button('Summary').click();

    for (const [width,height] of [[390,844],[320,680],[683,384]]) {
      await p.setViewportSize({width,height});
      await scroll('.annual-flow-chart');
      await toggle.filter({hasText:'Annual cash flow'}).waitFor();
      const before = await position();
      await toggle.press('Enter');
      await expectLocation('Summary · Annual cash flow');
      await p.keyboard.press('Escape');
      assert.equal(await toggle.getAttribute('aria-expanded'),'false');
      assert.ok(await toggle.evaluate(el=>el===document.activeElement));
      assert.ok(Math.abs(await position()-before)<2);
      await toggle.click();
      await button('Summary · Portfolio over time').click();
      await toggle.filter({hasText:'Portfolio over time'}).waitFor();
      assert.equal(await toggle.getAttribute('aria-expanded'),'false');
      assert.ok(await p.locator('.dashboard-charts > div:first-child').evaluate(el=>
        el.getBoundingClientRect().top>=document.querySelector('.planner-menu-toggle').getBoundingClientRect().bottom));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
      await toggle.click();
      await button('Summary · Portfolio breakdown').click();
      await toggle.filter({hasText:'Portfolio breakdown'}).waitFor();
      await p.locator('.pv-breakdown[open] > summary:focus').waitFor();
    }
    await p.setViewportSize({width:390,height:844});
    await p.evaluate(()=>window.scrollTo(0,0));
    await more.locator('summary').click();
    await more.getByRole('button',{ name:'Export this plan' }).click();
    await toggle.filter({hasText:'Export this plan'}).waitFor();
    const exportButton = p.locator('#settings-export button[aria-expanded=true]:focus');
    await exportButton.waitFor();
    assert.ok(await exportButton.evaluate(el=>el.getBoundingClientRect().top >= document.querySelector('.planner-menu-toggle').getBoundingClientRect().bottom));
    assert.equal(await p.locator('#settings-export-textarea').inputValue(),exportText);
    await p.setViewportSize({width:683,height:384});
    await p.evaluate(()=>{
      document.documentElement.dataset.reading='extra';
      document.documentElement.dataset.space='true';
      document.documentElement.dataset.contrast='true';
      window.scrollTo(0,0);
    });
    await toggle.click();
    const panel = await sidebar.locator('.planner-menu-pages').boundingBox();
    assert.ok(panel.height > 160 && panel.y >= 0 && panel.y + panel.height <= 384);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
check().catch(error=>{ console.error(error); process.exitCode=1; });
