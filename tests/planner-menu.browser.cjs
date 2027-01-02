// Run after npm run build with Playwright on NODE_PATH. All requests stay local.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage, openPageSection, openSection } = require('./menu-helpers.cjs');

async function check(viewport) {
  const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH });
  try {
    const p = await browser.newPage({ viewport });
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
    const local = p.getByRole('navigation',{name:'On this page'});
    const parts = local.getByRole('button',{name:'On this page'});
    const activePage = sidebar.locator('[aria-current=page]');
    const scroll = selector => p.locator(selector).first().evaluate(node => {
      const header = parseFloat(document.querySelector('.planner-app').style.getPropertyValue('--workspace-header-height'));
      window.scrollBy(0,node.getBoundingClientRect().top-header-28);
    });
    const expectLocation = async name => {
      const [page, section] = name.split(' · ');
      await p.waitForFunction(label => document.querySelector('.return-current span')?.textContent===label, section);
      assert.equal(await activePage.getAttribute('aria-label'), page);
      assert.ok(await activePage.getAttribute('aria-describedby'));
    };
    const position = () => p.evaluate(()=>window.scrollY);
    const heading = title => p.locator('[data-settings-title="'+title+'"] .section-heading > h3');
    await button('Summary').waitFor();
    const back=p.locator('.planner-header .return-back');
    const forward=p.locator('.planner-header .return-forward');
    const recent=p.locator('.planner-header .return-current');
    assert.equal(await back.count(),1,'The header reserves space for Back');
    assert.ok(await back.isDisabled() && await forward.isDisabled());
    const searchX=(await p.locator('.planner-header .search-launch').boundingBox()).x;
    const resize = p.getByRole('separator',{name:'Resize sidebar'});
    const collapse = p.getByRole('button',{name:'Collapse sidebar'});
    for (const control of [resize,collapse]) {
      const {width,height} = await control.boundingBox();
      assert.ok(width>=24 && height>=24);
    }
    const width = Number(await resize.getAttribute('aria-valuenow'));
    await resize.press('ArrowRight');
    assert.equal(await resize.getAttribute('aria-valuenow'),String(width+10));
    await resize.press('ArrowLeft');
    await collapse.press('Space');
    assert.ok(await sidebar.isHidden());
    await p.getByRole('button',{name:'Expand sidebar'}).press('Space');
    assert.deepEqual(await sidebar.locator('.workspace-nav-title').allTextContents(),
      ['Edit my plan','Timeline & results','What if?','Tax & healthcare projections','Saved plans']);
    assert.equal(await sidebar.locator('.workspace-nav-title[aria-expanded=true]').count(),0);
    assert.deepEqual(await sidebar.locator('.planner-destination:visible').evaluateAll(nodes=>nodes.map(node=>node.ariaLabel)),
      ['Summary','Quick edits','Things to check 5','Estate & beneficiaries','Reports']);
    assert.equal(await sidebar.locator('.planner-destination').count(),29);
    assert.equal(await sidebar.locator('.workspace-nav-pages .workspace-nav-pages').count(),0);
    assert.ok(await button('Reports').isVisible());
    await button('Edit my plan').press('Enter');
    await button('Spending').waitFor();
    await button('Spending').press('Escape');
    assert.equal(await button('Edit my plan').getAttribute('aria-expanded'),'false');
    assert.ok(await button('Edit my plan').evaluate(el=>el===document.activeElement));
    await button('Summary').click();
    const history = await p.evaluate(()=>window.history.length);
    const exportText = await p.locator('#settings-export-textarea').inputValue();
    const more = p.locator('.scenario-menu');
    await more.locator('summary').click();
    await more.locator('div').waitFor();
    await p.keyboard.press('Tab');
    await p.keyboard.press('Escape');
    await more.locator('summary:focus').waitFor();
    await more.locator('summary').click();
    if (viewport.height===800) {
      // The compact Summary heading is a focus target for Skip, not a visible pointer target.
      await p.locator('.outlook-story h3').click();
      await more.locator('div').waitFor({state:'hidden'});
      await p.locator('.skip-planner').press('Enter');
    } else await p.locator('.overview-heading h2').first().click();
    await more.locator('div').waitFor({state:'hidden'});
    await scroll('.pv-flow');
    await expectLocation('Summary · Annual cash flow');
    assert.equal(await p.locator('.return-current span').innerText(),'Annual cash flow');
    await p.evaluate(()=>window.scrollTo(0, document.body.scrollHeight));
    await expectLocation('Summary · Export this plan');
    await scroll('.outlook-metrics');
    await expectLocation('Summary · Key figures');
    assert.equal(await p.evaluate(()=>window.history.length),history);
    assert.ok(await p.locator('.overview-heading h2:focus').count());

    // The local section list leaves the global menu intact.
    await parts.click();
    assert.equal(await local.locator('li button:visible').count(),14);
    assert.equal(await local.getByRole('button',{name:'Portfolio over time',exact:true}).count(),0);
    assert.equal(await local.locator('[aria-current=location]').count(),1);
    assert.ok(await local.locator('[aria-current=location]').getAttribute('aria-describedby'));
    await local.locator('[aria-current=location]').press('Escape');
    assert.ok(await parts.evaluate(el=>el===document.activeElement));
    await scroll('.pv-flow');
    await p.locator('.return-current span').filter({hasText:'Annual cash flow'}).waitFor();
    assert.equal(await parts.getAttribute('aria-expanded'),'false');
    // Pressing anywhere else closes the list, on every size.
    await parts.click();
    await p.locator('.overview-heading h2').click();
    assert.equal(await parts.getAttribute('aria-expanded'),'false');
    await openPageSection(p,'Annual cash flow');
    await expectLocation('Summary · Annual cash flow');
    // The closed sections share the last screen, so choosing one from the list names it.
    await openPageSection(p,'Explore the details');
    await expectLocation('Summary · Explore the details');
    await button('Expand groups').click();
    assert.equal(await sidebar.locator('.planner-destination:visible').count(),29);
    await button('Collapse groups').click();
    assert.equal(await sidebar.locator('.workspace-nav-title[aria-expanded=true]').count(),0);
    await button('Expand groups').click();

    await button('Roth conversions').click();
    const settings = p.getByRole('button',{name:/Open Roth conversion settings/}).first();
    await settings.waitFor();
    await scroll('.rx-assumptions');
    await expectLocation('Roth conversions · Assumptions');
    const prior = await position();
    await settings.click();
    await expectLocation('Tax, Roth & HSA settings · Roth conversion settings');
    // Back in the page heading can take focus away from the editor on any layout.
    await back.click();
    await expectLocation('Roth conversions · Assumptions');
    assert.ok(Math.abs(await position()-prior)<2);
    assert.ok(await settings.evaluate(el=>el===document.activeElement));
    assert.match(await forward.getAttribute('aria-label'),/Forward to Roth conversion settings/);
    await forward.press('Enter');
    await expectLocation('Tax, Roth & HSA settings · Roth conversion settings');
    await heading('Roth conversion settings').and(p.locator(':focus')).waitFor();
    await p.goBack();
    await expectLocation('Roth conversions · Assumptions');
    await p.goForward();
    await expectLocation('Tax, Roth & HSA settings · Roth conversion settings');
    assert.equal((await p.locator('.planner-header .search-launch').boundingBox()).x,searchX);
    await button('Spending').click();
    await expectLocation('Spending · Everyday costs and healthcare before retirement');
    await openSection(p,'Everyday costs in retirement');
    await expectLocation('Spending · Everyday costs in retirement');
    // One section shows at a time, so scrolling leaves its name alone.
    await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
    await expectLocation('Spending · Everyday costs in retirement');
    await openPageSection(p,'Your budget month by month');
    await expectLocation('Spending · Your budget month by month');
    const january=p.locator('[data-budget-month="1"]');
    await january.click();
    const year=await p.getByLabel('Budget year',{exact:true}).inputValue();
    const origin=await position();
    await button('Income').click();
    assert.equal(await back.getAttribute('aria-label'),'Back to Monthly budget, January '+year);
    await back.hover();
    await back.locator('.return-hint').waitFor();
    await back.press('Enter');
    await p.locator('[data-budget-month="1"][aria-expanded=true]:focus').waitFor();
    assert.equal(await p.getByLabel('Budget year',{exact:true}).inputValue(),year);
    assert.ok(Math.abs(await position()-origin)<2);
    await button('Collapse groups').click();
    await button('Summary').click();

    for (const [width,height] of [[375,812],[320,680],[683,384]]) {
      await p.setViewportSize({width,height});
      await toggle.waitFor();
      await scroll('.pv-flow');
      await expectLocation('Summary · Annual cash flow');
      assert.equal(await toggle.locator('span').last().innerText(),'Summary');
      const before = await position();
      await toggle.press('Enter');
      const dialog = sidebar.getByRole('dialog',{name:'Planner menu'});
      await dialog.waitFor();
      assert.ok(await button('Estate & beneficiaries').isVisible());
      const close = button('Close menu');
      assert.ok(await close.evaluate(el=>el===document.activeElement));
      await p.keyboard.press('Shift+Tab');
      assert.ok(await button('Reports').evaluate(el=>el===document.activeElement));
      await p.keyboard.press('Tab');
      assert.ok(await close.evaluate(el=>el===document.activeElement));
      await button('What if?').press('Space');
      assert.ok(await button('Market crash & other setbacks').isVisible());
      // The arrow is wider than its space for a moment while it turns. A canceled turn is over too.
      await p.evaluate(()=>Promise.allSettled(document.getAnimations().map(turn=>turn.finished)));
      assert.ok(await dialog.locator('button:visible').evaluateAll(controls=>controls.every(el=>
        el.offsetHeight>=44 && el.offsetWidth>=44 && el.scrollWidth<=el.clientWidth+1)));
      await button('What if?').press('Space');
      await p.keyboard.press('Escape');
      await dialog.waitFor({state:'hidden'});
      assert.equal(await toggle.getAttribute('aria-expanded'),'false');
      assert.ok(await toggle.evaluate(el=>el===document.activeElement));
      assert.ok(Math.abs(await position()-before)<2);
      await openPlannerPage(p,'Portfolio over time','Timeline & results');
      await p.locator('.portfolio-chart:visible').waitFor();
      assert.equal(await toggle.locator('span').last().innerText(),'Portfolio over time');
      assert.equal(await toggle.getAttribute('aria-expanded'),'false');
      await openPageSection(p,'Where does the money go?');
      await expectLocation('Portfolio over time · Where does the money go?');
      assert.ok(await p.locator('.portfolio-chart .chart-explainer:focus').evaluate(el=>
        el.getBoundingClientRect().top>=document.querySelector('.planner-menu-toggle').getBoundingClientRect().bottom));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
      await openPlannerPage(p,'Summary');
      await openPageSection(p,'Portfolio breakdown');
      await expectLocation('Summary · Portfolio breakdown');
      await p.locator('.pv-breakdown[open] > summary:focus').waitFor();
    }
    await p.setViewportSize({width:375,height:812});
    await toggle.press('Enter');
    await button('Estate & beneficiaries').press('Enter');
    await p.locator('.estate-view').waitFor();
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    assert.equal(await toggle.locator('span').last().innerText(),'Estate & beneficiaries');
    await p.locator('.return-back').click();
    await toggle.filter({hasText:'Summary'}).waitFor();
    // On a phone Quick edits would cover the form, so opening a setup page closes it.
    await openPlannerPage(p,'Quick edits');
    await p.locator('.changes-panel').waitFor();
    await openPlannerPage(p,'Spending','Edit my plan');
    await p.locator('.changes-panel').waitFor({state:'hidden'});
    await toggle.filter({hasText:'Spending'}).waitFor();
    await openPageSection(p,'Everyday costs in retirement');
    await heading('Everyday costs in retirement').and(p.locator(':focus')).waitFor();
    assert.equal(await toggle.locator('span').last().innerText(),'Spending');
    await openPlannerPage(p,'Projected healthcare costs','Tax & healthcare projections');
    await p.getByRole('button',{name:'Edit healthcare costs and Medicare start date'}).click();
    await heading('Healthcare in retirement').and(p.locator(':focus')).waitFor();
    // A green tint marks the title, then clears.
    const marked=count=>p.waitForFunction(n=>document.querySelector('[data-settings-title="Healthcare in retirement"] h3').getAnimations().length===n,count);
    await marked(1);
    await marked(0);
    await openPlannerPage(p,'Tax, Roth & HSA settings','Edit my plan');
    const costs=(await openSection(p,'HSA eligibility')).getByRole('button',{name:'Enter healthcare costs'});
    await costs.click();
    await p.locator('[data-review-field=healthcarePre65] input:focus').waitFor();
    assert.equal(await back.getAttribute('aria-label'),'Back to HSA eligibility');
    await recent.click();
    await p.locator('.return-list').getByRole('button',{name:'Back to HSA eligibility',exact:true}).click();
    // Back returns to the link the person chose, with the section still open.
    await costs.and(p.locator(':focus')).waitFor();
    assert.match(await forward.getAttribute('aria-label'),/Forward to Healthcare/);
    await recent.press('Enter');
    await p.keyboard.press('Escape');
    assert.ok(await recent.evaluate(el=>el===document.activeElement));
    assert.equal(await recent.getAttribute('aria-expanded'),'false');
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await openPlannerPage(p,'Summary');
    await p.evaluate(()=>window.scrollTo(0,0));
    await more.locator('summary').click();
    await more.getByRole('button',{ name:'Export this plan' }).click();
    await expectLocation('Summary · Export this plan');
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
    assert.ok(panel.width>=680 && panel.height > 160 && panel.y >= 0 && panel.y + panel.height <= 384);
    await button('Expand groups').click();
    assert.ok(await sidebar.locator('.planner-menu-pages').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await p.setViewportSize({width:1366,height:800});
    await toggle.waitFor({state:'hidden'});
    await button('Summary').waitFor();
    assert.equal(await p.locator('dialog[open]').count(),0);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
check({width:1366,height:800}).then(()=>check({width:1440,height:1100}))
  .catch(error=>{ console.error(error); process.exitCode=1; });
