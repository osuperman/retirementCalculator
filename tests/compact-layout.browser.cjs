// Run against the local production build with Playwright on NODE_PATH.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function checkHeaderPickers(page, minimumHeight) {
  for (const selector of ['#header-forecast', '#scenario-picker']) {
    const { height } = await page.locator(selector).boundingBox();
    if (minimumHeight === undefined) assert.equal(height, 36, selector);
    else assert.ok(height >= minimumHeight, `${selector} is ${height}px high, expected at least ${minimumHeight}px`);
  }
}

async function checkBasics(page, compact) {
  const header = page.locator('.planner-header');
  const headerHeight = (await header.boundingBox()).height;
  if (compact) assert.ok(Math.abs(headerHeight - 54) <= 1, 'The sample plan fits one 54px header row');
  else assert.ok(headerHeight >= 54);
  await checkHeaderPickers(page);
  for (const selector of ['.search-launch', '#planner-help-trigger', '.forecast-toolbar button', '#plan-actions-trigger']) {
    const { height } = await page.locator(selector).boundingBox();
    assert.equal(height, 36, selector);
  }
  const arrows=header.locator('.return-path button');
  assert.equal(await arrows.count(),2);
  const [back,forward]=await arrows.evaluateAll(b=>b.map(el=>[el.offsetWidth,el.offsetHeight,el.offsetTop]));
  assert.deepEqual(back,forward);
  assert.deepEqual(back.slice(0,2),[36,36]);
  const titleSize = await page.locator('.workspace-heading .overview-heading h2')
    .evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  assert.equal(titleSize, 22);

  const menu = page.locator('#planner-sidebar');
  for (const [name, regularSize] of [['Edit my plan', 16], ['Summary', 16], ['Basics', 15]]) {
    const sizes = await menu.getByRole('button', { name, exact:true }).evaluate(el => {
      const style = getComputedStyle(el);
      return [parseFloat(style.minHeight), parseFloat(style.fontSize)];
    });
    assert.deepEqual(sizes, [36, compact ? 14 : regularSize], name);
  }

  // A row in the list is the same size in any window. Its section opens beside it.
  const row = page.locator('[data-section-row="Your ages"]');
  const sizes = await row.evaluate(el => ['.section-label','.section-value'].map(part => {
    const { fontSize, fontWeight } = getComputedStyle(el.querySelector(part));
    return [fontSize, fontWeight];
  }).concat(getComputedStyle(el).minHeight));
  assert.deepEqual(sizes, [['15px','600'],['14px','600'],'44px']);
  const list = await page.locator('.section-list').boundingBox();
  const section = await page.locator('.list-section:visible').boundingBox();
  assert.ok(list.x + list.width <= section.x + 1, 'The section opens beside its list');
}

// Laptop browsers often leave less than 780px. Both charts, the four figures and their links must still fit.
async function checkCharts() {
  const {zero} = await import('./fixtures.mjs');
  const {STORE_KEY} = await import('../src/ui/scenarioStore.js');
  const {readingKey} = await import('../src/ui/readingPreferences.js');
  const inputs = {...zero,currentAge:50,retirementAge:62,planThroughAge:92,baseExpenses:42_000,
    balanceTaxable:600_000,balance401k:900_000,preReturn:.05,postReturn:.045,inflation:.025,salaryIncome:110_000,ssIncome:30_000};
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:{width:1472,height:750}});
    await page.route('http://localhost/**',route=>{
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.addInitScript(([key,plan])=>localStorage.setItem(key,JSON.stringify({version:1,
      activeScenarioId:'test',scenarios:[{id:'test',name:'Test',inputs:plan}]})),[STORE_KEY,inputs]);
    await page.goto('http://localhost/');
    await page.getByRole('heading',{name:'Your plan could cover expenses through age 92'}).waitFor();
    for (const [width,height] of [[1472,750],[1536,703],[1920,945]]) {
      await page.setViewportSize({width,height});
      await page.waitForTimeout(200);
      const [curve,bars,left] = await page.evaluate(()=>['.pv-curve','.pv-bars','.pv-flow'].map(name=>document.querySelector(name).getBoundingClientRect().toJSON()));
      const size = `${width} by ${height}`;
      assert.ok(Math.max(bars.bottom,left.bottom)<=height,`Both charts fit at ${size}, bars end at ${bars.bottom}`);
      assert.ok(curve.height>=84 && bars.height>=116,`Charts stay readable at ${size}`);
    }
    await page.setViewportSize({width:1430,height:732});
    for (const menu of ['open','closed']) {
      if (menu==='closed') await page.getByRole('button',{name:'Collapse sidebar'}).click();
      await page.waitForTimeout(200);
      const ends = await page.locator('.outlook-metrics .compact-metric > .text-action').evaluateAll(links=>links.map(link=>{
        const words = document.createRange();
        words.selectNodeContents(link);
        return words.getBoundingClientRect().bottom;
      }));
      assert.equal(ends.length,4);
      assert.ok(Math.max(...ends)<=732,`The four figures and their links fit with the menu ${menu}, ending at ${Math.max(...ends)}`);
    }
    // Larger text or wider spacing must not push the year picker onto the portfolio value.
    for (const reading of [{size:'large'},{size:'extra'},{space:true}]) {
      await page.evaluate(([key,value])=>localStorage.setItem(key,JSON.stringify(value)),[readingKey,reading]);
      await page.reload();
      await page.locator('.pv-bars svg').first().waitFor();
      const [picker,value] = await page.evaluate(()=>['.pv-years','.pv-worth h4'].map(name=>document.querySelector(name).getBoundingClientRect().toJSON()));
      assert.ok(picker.bottom<=value.top+1,`The year picker clears the portfolio value with ${JSON.stringify(reading)}: ${picker.bottom} and ${value.top}`);
    }
  } finally { await browser.close(); }
}

async function check(primaryPointer) {
  // Chromium flags: 4 = fine pointer, 2 = coarse. Model a laptop with both.
  const args = primaryPointer ? ['--blink-settings=availablePointerTypes=6,primaryPointerType='+primaryPointer] : [];
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args});
  try {
    const p = await browser.newPage({viewport:{width:1536,height:780},reducedMotion:'reduce'});
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('http://localhost/**',route=>{
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await p.goto('http://localhost/');
    if (primaryPointer) {
      assert.ok(await p.evaluate(()=>matchMedia('(any-pointer:fine) and (any-pointer:coarse)').matches));
      assert.equal(await p.evaluate(()=>matchMedia('(pointer:fine)').matches),primaryPointer===4);
    }
    assert.equal(await p.locator('.start-page h1').evaluate(el=>getComputedStyle(el).fontSize),'32px');
    await p.getByText(/Explore the sample plan/).first().click();
    const layout = compact => p.locator(compact ? '.planner-app.compact-layout' : '.planner-app:not(.compact-layout)').waitFor();
    const resize = async (width,height,compact) => {
      await p.setViewportSize({width,height});
      await layout(compact);
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    };
    const shortcut = p.locator('.setup-shortcut button');
    await shortcut.waitFor();
    await p.evaluate(()=>document.fonts.ready);
    assert.match(await shortcut.innerText(),/Start with Basics/);
    // The answer, both charts and the four figures share the first screen.
    const figures = await p.locator('.outlook-metrics .compact-metric > strong').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().bottom));
    assert.equal(figures.length,4);
    assert.ok(Math.max(...figures)<=780,'Four figures end at '+Math.max(...figures));
    assert.equal(await p.locator('.plan-setup').count(),1);
    assert.ok(await p.locator('.projection-view').evaluate(el=>el.nextElementSibling.matches('.plan-setup')));
    await shortcut.press('Enter');
    await p.locator('.section-list').waitFor();
    const plan = await p.locator('#scenario-picker').boundingBox();
    const forecast = await p.locator('#header-forecast').boundingBox();
    assert.ok(Math.abs(plan.y-forecast.y)<1,'Forecast and plan picker share a header row');
    assert.equal(await p.locator('.workspace-settings .dashboard-overview:visible').count(),0,'The form has the full page width');
    await checkBasics(p, true);
    const ages = p.locator('[data-settings-title="Your ages"]');
    await p.locator('[data-section-row="Your ages"]').press('Enter');
    const ageFields = ages.getByRole('spinbutton');
    await ageFields.first().waitFor();
    assert.deepEqual(await ageFields.evaluateAll(fields=>fields.map(el=>[el.offsetWidth,el.offsetHeight])),
      [[224,36],[224,36],[224,36]], 'Only the number boxes should be narrow');
    const hints = ages.locator('p[id$="-hint"]');
    assert.equal(await hints.count(),2);
    assert.ok(await hints.evaluateAll(nodes=>nodes.every(el=>
      el.offsetWidth>224 && el.offsetWidth===el.parentElement.clientWidth)), 'Age descriptions use the full column');
    await resize(1536,1100,false);
    await checkBasics(p, false);
    await resize(1024,780,false);
    await checkHeaderPickers(p);
    assert.deepEqual(await ageFields.evaluateAll(fields=>fields.map(el=>el.offsetHeight)),[36,36,36]);
    await resize(761,780,false);
    await checkHeaderPickers(p);
    assert.deepEqual(await ageFields.evaluateAll(fields=>fields.map(el=>el.offsetHeight)),[36,36,36]);
    await resize(760,780,false);
    await checkHeaderPickers(p,44);
    assert.ok(await ageFields.evaluateAll(fields=>fields.length===3 && fields.every(el=>el.offsetHeight>=44)));
    // On a phone the section and its list take turns.
    assert.equal(await p.locator('.section-list').isVisible(),false);
    await ages.locator('.section-back').press('Enter');
    await p.locator('[data-section-row="Your ages"]:focus').waitFor();
    assert.equal(await ages.isVisible(),false);
    await resize(375,812,false);
    await checkHeaderPickers(p, 44);
    await resize(1536,780,true);
    assert.equal(await p.locator('.plan-review').isVisible(),false);
    const openReview = p.locator('.workspace-status').getByRole('button',{name:/^Review \d+ items?$/});
    await openReview.press('Enter');
    const review = p.locator('.plan-review:visible .review-close');
    await review.waitFor();
    await p.locator('.workspace-heading h2:focus').filter({hasText:'Things to check'}).waitFor();
    assert.equal(await openReview.isVisible(),false);
    assert.doesNotMatch(await p.locator('.plan-review').innerText(),/Choose one to check|\+ \d+ more/);
    const belowHeader = node => node.getBoundingClientRect().top >=
      parseFloat(document.querySelector('.planner-app').style.getPropertyValue('--workspace-header-height'))-1;
    assert.ok(await review.evaluate(belowHeader));
    await review.press('Space');
    await p.locator('.plan-review').waitFor({state:'hidden'});
    await openReview.and(p.locator(':focus')).waitFor();
    await p.getByRole('button',{name:'Mark Basics as reviewed'}).press('Enter');
    await p.getByRole('button',{name:'Basics reviewed. Undo'}).and(p.locator(':focus')).waitFor();
    await p.locator('#planner-sidebar').getByRole('button',{name:'Summary',exact:true}).press('Enter');
    await shortcut.waitFor();
    assert.match(await shortcut.innerText(),/Continue with Accounts/);

    await p.keyboard.press('Control+k');
    const search = p.locator('.planner-search').getByRole('combobox');
    await search.fill('SS age');
    await search.press('Enter');
    const age = p.locator('label[data-search-key=ssAge] + div input');
    await p.locator('label[data-search-key=ssAge] + div input:focus').waitFor();
    assert.ok(await age.evaluate(belowHeader));
    await age.fill('');
    await age.fill('65');
    await age.press('Tab');
    await p.locator('.save-state[data-dirty=true]').waitFor();
    assert.equal((await p.locator('.planner-header #save-current-plan').boundingBox()).height, 36);
    for (const size of [[1440,1100,false],[1199,780,false],[1200,599,false],[1200,600,true],
      [1366,1000,true],[1366,1001,false],[1366,700,true]]) {
      await resize(...size);
      assert.equal(await age.inputValue(),'65');
      assert.ok(await age.isVisible());
      assert.equal(await p.locator('#save-current-plan').count(),1);
      assert.equal(await p.locator('.save-state').count(),1);
    }
    const columns = () => age.evaluate(input=>getComputedStyle(input.closest('.section-body')).gridTemplateColumns.split(' ').length);
    const divider = p.locator('.sidebar-divider');
    await divider.press('End');
    assert.equal(await columns(),1);
    await divider.press('Home');
    assert.equal(await columns(),2);
    await p.locator('#planner-help-trigger').press('Enter');
    await p.getByRole('button',{name:'Reading preferences'}).press('Enter');
    await p.getByRole('button',{name:'Large',exact:true}).press('Enter');
    await layout(false);
    await checkHeaderPickers(p, 44);
    await p.getByRole('button',{name:'Standard',exact:true}).press('Enter');
    await layout(true);
    const room = p.getByRole('checkbox',{name:/Give controls more room/});
    await room.press('Space');
    await layout(false);
    await checkHeaderPickers(p, 46);
    await room.press('Space');
    await p.getByRole('checkbox',{name:/Increase contrast/}).press('Space');
    await layout(true);
    await p.keyboard.press('Escape');
    assert.equal(await age.inputValue(),'65');
    await p.emulateMedia({media:'print'});
    await layout(false);
    assert.ok(await p.locator('.planner-header').isHidden());
    assert.ok(await p.locator('.return-path').isHidden());
    await p.emulateMedia({media:'screen'});
    await layout(true);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}

checkCharts().then(()=>check()).then(()=>check(4)).then(()=>check(2)).catch(error=>{console.error(error);process.exitCode=1;});
