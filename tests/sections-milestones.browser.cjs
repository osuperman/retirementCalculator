const {chromium}=require('playwright');
const {openPlannerPage}=require('./menu-helpers.cjs');
const assert=require('node:assert/strict');

async function check() {
  const {normalizeInputs,DEFAULT_INPUTS}=await import('../src/finance/engine.js');
  const {newInheritance}=await import('../src/finance/inheritances.js');
  const {STORE_KEY}=await import('../src/ui/scenarioStore.js');
  const inputs={...normalizeInputs(DEFAULT_INPUTS),projectionStartYear:2028,currentAge:54,retirementAge:55,
    planThroughAge:90,inheritanceAmount:90000,inheritanceYear:2030,includeInheritance:true,
    saleYear:2030,netProceeds:250000,inflation:.025,
    inheritances:[{...newInheritance('cash'),amount:90000,date:'2030-09-15',name:'Estate'}]};
  const store={version:1,activeScenarioId:'test',scenarios:[{id:'test',isBase:false,name:'Test',inputs}]};
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const p=await browser.newPage({viewport:{width:1440,height:900}});
    p.setDefaultTimeout(6000);
    const errors=[];
    p.on('pageerror',error=>{console.error(error);errors.push(error.message);});
    const useBuild=page=>page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await useBuild(p);
    await p.addInitScript(([key,data])=>{
      if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(data));
    },[STORE_KEY,store]);
    await p.goto('http://localhost/');
    await p.locator('.search-launch').first().waitFor();
    async function search(query,title) {
      await p.keyboard.press('Control+k');
      const input=p.getByRole('combobox',{name:'Search the planner'});
      await input.fill(query);
      const first=p.locator('.planner-search [role=option] strong').first();
      assert.equal(await first.innerText(),title);
      await input.press('Enter');
    }
    const summary=p.locator('.projection-view').first();
    const flow=p.locator('.account-split');
    const accounts=p.locator('.portfolio-chart');
    async function* charts() {
      await summary.getByRole('button',{name:'Expand chart'}).click();
      yield flow;
      await summary.getByRole('button',{name:'Close chart'}).click();
      await summary.getByRole('button',{name:'Open Portfolio over time'}).click();
      await accounts.locator('.road-plate').first().waitFor();
      yield accounts;
      await openPlannerPage(p,'Summary');
    }
    const section=p.locator('[data-settings-title="Inheritances"]');
    // Each inheritance is a row. Its details open in a window.
    const entry=section.locator('.inherit-item .section-row');
    const details=p.getByRole('dialog',{name:'Estate',exact:true});
    const include=section.getByRole('checkbox',{name:/Include in calculations.*Estate/});
    const expanded=p.locator('.workspace-content details[open]:visible, .workspace-content button[aria-expanded=true]:visible');
    // An Edit my plan page shows one section at a time, beside its list.
    const shown=()=>p.locator('.list-section:visible').evaluateAll(sections=>sections.map(el=>el.dataset.settingsTitle));
    const heading=title=>p.locator('[data-settings-title="'+title+'"] .section-heading > h3:focus');
    const working='Everyday costs and healthcare before retirement';
    assert.equal(await expanded.count(),0);
    for (const width of [1440,640,375]) {
      await p.setViewportSize({width,height:900});
      await p.waitForFunction(()=>{
        const road=document.querySelector('.age-road'),last=road?.querySelector('.road-bar').lastElementChild;
        return last && Math.abs(parseFloat(last.style.left)+parseFloat(last.style.width)-road.clientWidth)<1;
      }); // The road fits its names after each change of width.
      // The road names both events for the year. The notices under the charts give the amounts.
      const plate=summary.locator('button.road-plate,.road-names button').filter({hasText:'2030'});
      assert.match(await plate.innerText(),/Inheritance.*Home sale|Home sale.*Inheritance/s);
      assert.match(await summary.locator('.sale-notice').innerText(),/Home sale, 2030, age 56/);
      assert.match(await summary.locator('.inheritance-notice').innerText(),/Inheritance, 2030, age 56/);
      for await (const chart of charts()) {
        await chart.scrollIntoViewIfNeeded();
        const sale=chart.locator('.sale-notice');
        const notice=chart.locator('.inheritance-notice');
        assert.ok(await sale.locator('svg').isVisible());
        assert.ok(await notice.locator('svg').isVisible());
        assert.match(await sale.innerText(),/Home sale, 2030, age 56/);
        assert.match(await notice.innerText(),/Inheritance, 2030, age 56/);
        assert.match(await notice.innerText(),/September 15, 2030, Estate, \$90,000 to cash/);
        assert.equal((await notice.innerText()).match(/\$90,000/g).length,1);
        assert.ok(await notice.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      }
    }
    await p.setViewportSize({width:1440,height:900});
    await p.locator('.dollar-switch:visible button').last().click();
    for await (const chart of charts()) {
      assert.match(await chart.locator('.inheritance-notice').innerText(),/\$85,663/);
      assert.match(await chart.locator('.sale-notice').innerText(),/\$237,954/);
    }
    await summary.getByRole('button',{name:'Expand chart'}).click();
    await flow.locator('.inheritance-notice').press('Enter');
    await p.getByRole('heading',{name:'Age 56 in 2030'}).waitFor();
    await openPlannerPage(p,'Spending','Edit my plan');
    assert.equal(await expanded.count(),0);
    assert.deepEqual(await shown(),[working]);
    await search('Home, mortgage and rent','Home, mortgage and rent');
    await heading('Home, mortgage and rent').waitFor();
    assert.deepEqual(await shown(),['Home, mortgage and rent']);
    await search('Your budget month by month','Your budget month by month');
    const budget=p.locator('[data-settings-title="Your budget month by month"]');
    await budget.getByLabel('Budget year').selectOption('2030');
    assert.match(await budget.innerText(),/Year-end inheritance deposits\. Cash \$90,000.*January 2031/);
    assert.doesNotMatch(await budget.innerText(),/January deposits to cash\. Inheritance/);
    await search('Year-end accounts','Year-end accounts');
    const report=p.locator('.rr-page [role=tabpanel]');
    await report.locator('.pv-inheritance-marker[data-year="2030"]').waitFor();
    await report.locator('.sale-notice svg').waitFor();
    await p.locator('.rr-page').getByLabel('Through year').selectOption('2029');
    await report.locator('.pv-inheritance-marker, .sale-notice').waitFor({state:'hidden'});
    await search('Quick guide','Quick guide');
    await p.locator('.rx-guide > details[open]').waitFor();
    await search('Breakdown','How the estimate was calculated');
    await p.locator('[data-jump=estate-steps][open]').waitFor();
    await search('inheritance','Inheritances');
    await entry.waitFor();
    assert.deepEqual(await shown(),['Inheritances']);
    assert.equal(await expanded.count(),0);
    assert.equal(await entry.count(),1);
    assert.match(await entry.innerText(),/Can pay bills from January 2031[^]*Sep 15, 2030/);
    assert.ok(await include.isVisible());
    assert.ok(await include.isChecked());
    await include.press('Space');
    assert.ok(!await include.isChecked());
    assert.ok(await include.evaluate(el=>el===document.activeElement));
    assert.equal(await details.isVisible(),false);
    assert.match(await section.innerText(),/Excluded from this plan/);
    await include.press('Space');
    assert.match(await entry.innerText(),/Can pay bills from January 2031[^]*Sep 15, 2030/);
    assert.doesNotMatch(await section.innerText(),/Cash from your saved plan|counted twice/);
    await search('Cash after costs and taxes','Inheritances');
    await details.locator('input:focus').waitFor();
    await details.getByRole('button',{name:'Done'}).click();
    await openPlannerPage(p,'Summary');
    await openPlannerPage(p,'Inheritances & other changes','Edit my plan');
    assert.equal(await expanded.count(),0);
    assert.equal(await p.locator('dialog[open]').count(),0);
    await openPlannerPage(p,'Spending','Edit my plan');
    assert.equal(await expanded.count(),0);
    await search('Working budget',working);
    await heading(working).waitFor();
    assert.deepEqual(await shown(),[working]);
    await search('Cash after costs and taxes','Inheritances');
    await details.locator('input:focus').waitFor();
    await p.keyboard.press('Escape');
    await include.uncheck();
    await p.locator('.plan-save').getByText('Save changes',{exact:true}).click();
    await p.locator('.plan-save .revert-changes').waitFor({state:'hidden'});
    const saved=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs,STORE_KEY);
    assert.equal(saved.inheritanceAmount,0);
    assert.equal(saved.inheritances.length,1);
    assert.equal(saved.inheritances[0].included,false);
    await p.reload();
    await summary.locator('.sale-notice').waitFor();
    assert.equal(await summary.locator('.age-road').getByText(/Inheritance/).count(),0);
    for await (const chart of charts()) {
      assert.equal(await chart.locator('.pv-inheritance-marker, .inheritance-notice').count(),0);
    }
    // Only the explicit healthcare shortcut opens a section on arrival.
    await p.locator('#planner-sidebar').getByRole('button',{name:'Expand groups'}).click();
    const pages=p.locator('#planner-sidebar .planner-destination:not(#try-changes-button):not([aria-label^="Things to check"])');
    const names=await pages.evaluateAll(nodes=>nodes.map(node=>node.ariaLabel));
    assert.ok(names.includes('Summary') && names.includes('Basics'));
    assert.equal(names.length,27);
    assert.ok(names.includes('Portfolio over time'));
    assert.ok(names.includes('Enter healthcare costs'));
    for(const name of names) {
      await openPlannerPage(p,name);
      if(name==='Enter healthcare costs') {
        await heading('Healthcare in retirement').waitFor();
        assert.deepEqual(await shown(),['Healthcare in retirement']);
      } else if (await p.locator('.section-list').isVisible()) {
        assert.deepEqual(await shown(),[await p.locator('.section-list .section-row').first().getAttribute('data-section-row')],name);
      }
      assert.equal(await expanded.count(),0,name+' opened a subsection');
    }
    // Start a separate, blank household without touching the saved fixture.
    const fresh=await browser.newPage();
    fresh.on('pageerror',error=>errors.push(error.message));
    await useBuild(fresh);
    await fresh.goto('http://localhost/');
    await fresh.getByRole('button',{name:'Married couple'}).click();
    for (const owner of ['primary','spouse']) {
      for (const [field,value] of Object.entries({currentAge:51,retirementAge:55,planThroughAge:90})) {
        await fresh.locator('input[name='+owner+field+']').fill(String(value));
      }
    }
    await fresh.getByRole('button',{name:/Continue to Basics/}).click();
    await fresh.locator('.section-list').waitFor();
    // The first section shows. Nothing else starts open, on this page or the hidden ones.
    assert.equal(await fresh.locator('.list-section:visible').getAttribute('data-settings-title'),'Who this plan is for');
    assert.equal(await fresh.locator('.workspace-content :is(details,dialog)[open],.workspace-content button[aria-expanded=true]').count(),0);
    assert.equal(await fresh.locator('[data-inheritance-index]').count(),0);
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
}
check().catch(error=>{console.error(error);process.exitCode=1;});
