// Measure the standalone build using only the sample plan. Follow the menu so
// newly added pages are included without maintaining a second list of pages.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage, openPageSection } = require('./menu-helpers.cjs');

function measure(expected) {
  const problems = new Set();
  const ordinary = [];
  const tokens = getComputedStyle(document.documentElement);
  const color = document.createElement('span').style;
  const controls = document.querySelectorAll('button,summary,input,select,textarea,[role=button],[role=option],.rb-caption,.pv-year-caption');
  for (const el of controls) {
    const style = getComputedStyle(el);
    const height = el.getBoundingClientRect().height;
    if (!height || style.visibility === 'hidden') continue;
    const name = el.className || el.parentElement.className || el.ariaLabel || el.localName;
    const problem = reason => problems.add(el.localName + ' ' + name + ' ' + reason);
    if (el.matches('input[type=checkbox],input[type=radio]')) {
      const side = expected === 46 ? 21 : 18;
      if (height !== side || el.offsetWidth !== side) problem('size ' + el.offsetWidth + '×' + height);
      continue;
    }
    if (el.matches('.road-plate')) {
      // Plates share the road with other years. The year picker beside them is full size.
      const lane = height - 2 * parseFloat(getComputedStyle(el,'::before').top);
      if (lane < 24 || el.offsetWidth < 24) problem('small plate target');
      continue;
    }
    if (el.matches('.help-mark,.ra-steps button,.scroll-cue button,.sidebar-collapse')) {
      if (height < 24 || el.offsetWidth < 24) problem('small icon target');
      continue;
    }
    if (el.matches('input[type=range],.ra-currency input')) {
      const target = el.type === 'range' ? el : el.parentElement;
      if (target.offsetHeight < expected) problem('small input target');
      continue;
    }
    if (el.matches('.rb-category .rb-choice select,.rb-category .rb-remove')) {
      if (height < Math.max(expected,44)) problem('small budget tap target');
      continue;
    }
    // Section rows and data cards have their own minimum and may grow with content.
    if (el.matches('.section-row,.scenario-cell,.explore-details button')) {
      if (height < expected) problem('short row ' + height);
      continue;
    }
    // Inspect the visible caption where a transparent native select overlays it.
    const field = el.matches('input,select,textarea,.rb-caption,.pv-year-caption') &&
      !el.matches('.pv-year-caption + select,.rb-choice select');
    const arrow = el.matches('.year-stepper > button');
    if (arrow && (parseFloat(style.fontSize) < 22 || style.fontSize !== tokens.getPropertyValue('--year-arrow-size').trim()
      || style.textAlign !== 'center' || el.offsetWidth < expected)) {
      problem('year arrow size or alignment');
    }
    const action = arrow || el.matches('.primary-action,.secondary-action,.control-switch > button,.control-tabs > button,.search-launch,.changes-heading button,'+
      '.revert-changes,#save-current-plan,.outlook-actions button:first-child');
    if (field || action) {
      if (style.fontFamily !== tokens.fontFamily) problem('unexpected font '+style.fontFamily);
      // Choices are underlined words and tabs are rounded on top. The parts of a year picker join into one control.
      const corner = tokens.getPropertyValue('--control-corner').trim();
      const wanted = el.matches('.control-switch > button') ? ['0px']
        : el.matches('.control-tabs > button') ? [`${corner} ${corner} 0px 0px`]
        : arrow ? [`${corner} 0px 0px ${corner}`,`0px ${corner} ${corner} 0px`]
          : el.matches('.year-stepper > *') ? ['0px'] : [corner];
      if (!wanted.includes(style.borderRadius)) problem('corners '+style.borderRadius);
      if (field && !el.matches(':focus,:disabled,[aria-invalid=true],[data-needs-review=true]')) {
        // Tinted panels can strengthen their local line color for contrast.
        color.color = style.getPropertyValue('--line-strong');
        if (style.border !== '1px solid '+color.color) problem('field border '+style.border);
      }
      if (field && !el.closest('.planner-header,html[data-reading]') &&
          style.fontSize !== tokens.getPropertyValue('--field-font-size').trim()) {
        problem('text size '+style.fontSize);
      }
      if (el.matches('.revert-changes,#save-current-plan,.changes-heading button') && style.borderWidth !== '1px') {
        problem('outline thickness '+style.borderWidth);
      }
      if (el.matches('.control-switch > button:is([aria-current=page],[aria-selected=true],[aria-pressed=true])')) {
        color.color = tokens.getPropertyValue('--ink');
        if (style.borderBottomColor !== color.color || style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.boxShadow !== 'none') problem('selected choice');
      }
      if (el.matches('.control-tabs > button')) {
        const open = el.matches('[aria-current=page],[aria-selected=true],[aria-pressed=true]');
        color.color = tokens.getPropertyValue(open ? '--surface' : '--surface-muted');
        if (style.backgroundColor !== color.color || (style.boxShadow !== 'none') !== open) problem('tab');
      }
      const pad = tokens.getPropertyValue(field ? '--field-pad-y' : '--button-pad-y').trim();
      const after = el.matches('.control-switch > button') && el.nextElementSibling;
      const space = after && after.getBoundingClientRect().left - el.getBoundingClientRect().right;
      if (after && after.offsetTop === el.offsetTop && space < 12) problem('choices only '+Math.round(space)+'px apart');
      if (!arrow && !el.matches('.rb-caption') && style.paddingBlock !== pad) {
        problem('vertical padding '+style.paddingBlock);
      }
    }
    if (expected === 36) ordinary.push({el,problem,field,action});
    if ((expected === 36 && parseFloat(style.minHeight) !== expected) || height < expected) {
      problem('minimum ' + style.minHeight + ', rendered ' + Math.round(height));
    }
    // A stretched grid row or excessive padding can defeat the minimum.
    // Native selects covering wrapping captions grow with their visible labels.
    if (expected === 36 && el.matches('input,select') && !el.matches('.pv-year-caption + select')) {
      if (height > 36) problem('single line grew to ' + Math.round(height));
      if (parseFloat(style.paddingBlockStart) > 5) problem('padding ' + style.paddingBlockStart);
    }
  }
  // Catch page-specific rules that happen to match the defaults today.
  // Tokens must also reach controls that live in portals or dialogs.
  if (ordinary.length) {
    const root = document.documentElement.style;
    const previous = root.getPropertyValue('--control-height');
    const corner = root.getPropertyValue('--control-corner');
    try {
      root.setProperty('--control-height','40px');
      root.setProperty('--control-corner','7px');
      for (const {el,problem,field,action} of ordinary) {
        const style = getComputedStyle(el);
        if (style.minHeight !== '40px') problem('ignores --control-height');
        if ((field || action) && !el.matches('.control-switch > button,.year-stepper > :not(button)') && !style.borderRadius.includes('7px')) problem('ignores --control-corner');
      }
    } finally {
      root.setProperty('--control-height',previous);
      root.setProperty('--control-corner',corner);
    }
  }
  return [...problems];
}

async function checkQuickEdits(page, inspect) {
  await openPlannerPage(page,'Quick edits','Edit my plan');
  const panel = page.locator('.changes-panel');
  const age = panel.getByRole('spinbutton',{name:'Age you retire'});
  const original = await age.inputValue();
  await age.fill(String(Number(original)+1));
  await age.blur();
  await page.locator('.revert-changes').waitFor();
  await inspect('Summary with Quick edits and unsaved changes');

  const appearance = await page.evaluate(() => {
    const tokens = getComputedStyle(document.documentElement);
    const color = document.createElement('span').style;
    const rgb = name => {
      color.color = tokens.getPropertyValue(name);
      return color.color;
    };
    const button = selector => {
      const style = getComputedStyle(document.querySelector(selector));
      return {corners:style.borderRadius,background:style.backgroundColor,color:style.color,
        border:style.border,line:style.borderBottomColor,shadow:style.boxShadow,font:style.font};
    };
    return {
      save:button('#save-current-plan'),revert:button('.revert-changes'),close:button('.changes-heading button'),
      views:button('.plan-views [aria-current=page]'),dollars:button('.dollar-switch [aria-pressed=true]'),
      primary:rgb('--primary'),inverse:rgb('--ink-inverse'),surface:rgb('--surface'),ink:rgb('--ink'),link:rgb('--interactive'),
    };
  });
  assert.equal(appearance.save.background,appearance.primary);
  assert.equal(appearance.save.color,appearance.inverse);
  assert.deepEqual(appearance.revert,appearance.close,'Revert and Close share the secondary action style');
  assert.equal(appearance.revert.background,appearance.surface);
  assert.equal(appearance.revert.color,appearance.link);
  assert.deepEqual(appearance.dollars,appearance.views,'The dollar choice looks like the page tabs');
  assert.equal(appearance.views.line,appearance.surface,'The open tab joins the page below it');
  assert.ok(appearance.views.shadow.startsWith(appearance.ink),'A line on top marks the open tab');

  const link = panel.getByRole('button',{name:/Edit retirement costs/});
  const orphan = await link.evaluate(button => {
    // Use text geometry so a mark left alone on a line fails even when
    // the button has no horizontal overflow.
    const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
    const words = [];
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const word of node.data.matchAll(/\S+/g)) {
        range.setStart(node,word.index);
        range.setEnd(node,word.index+word[0].length);
        words.push({text:word[0],box:range.getBoundingClientRect()});
      }
    }
    return words.at(-1)?.text === '→' && words.at(-1).box.top >= words.at(-2).box.bottom;
  });
  assert.equal(orphan,false,'Keep the arrow with the last word in Quick edits');
  const rows = await panel.locator('.quick-controls input[type=number]').evaluateAll(fields=>fields.map(field=>{
    const rect = field.getBoundingClientRect();
    // Yearly spending has a note and a link under its slider, so measure from the end of its block.
    const block = [...field.closest('.quick-controls').children].find(node=>node.contains(field)).getBoundingClientRect();
    return {top:rect.top,start:block.top,end:block.bottom,label:field.labels[0].getBoundingClientRect().right,left:rect.left};
  }));
  assert.ok(rows.length>1);
  for (const [i,row] of rows.entries()) {
    assert.equal(row.left,rows[0].left,'Quick edits numbers form one column');
    assert.ok(row.label<row.left,'Keep the label clear of the field');
    if (i) assert.ok(row.start-rows[i-1].end<=24 && row.top-row.start<=24,'Avoid excess spacing between Quick edits rows: '+JSON.stringify([rows[i-1],row]));
  }
  const desktop = page.viewportSize();
  await page.setViewportSize({width:375,height:812});
  await inspect('Phone with unsaved changes',44);
  const revert = await page.locator('.revert-changes').boundingBox();
  const save = await page.locator('#save-current-plan').boundingBox();
  assert.equal(save.y,revert.y,'Keep Save and Revert together below the status on phones');
  await page.setViewportSize(desktop);
  await page.locator('.revert-changes').click();
  await page.getByRole('dialog',{name:'Revert changes?'}).getByRole('button',{name:'Revert changes'}).click();
  await page.locator('.revert-changes').waitFor({state:'hidden'});
  assert.equal(await age.inputValue(),original);
  await panel.getByRole('button',{name:'Close',exact:true}).click();
}

async function checkRothSteps(page) {
  const amount = page.locator('.roth-amount-editor:visible .ra-currency').first();
  const wide = page.viewportSize();
  const placement = () => amount.evaluate(field => {
    const [up,down] = field.querySelectorAll('.ra-steps button');
    return {height:field.offsetHeight,sideBySide:up.offsetTop === down.offsetTop && up.offsetLeft < down.offsetLeft,
      stacked:up.offsetLeft === down.offsetLeft && up.offsetTop + up.offsetHeight <= down.offsetTop};
  });
  assert.deepEqual(await placement(),{height:36,sideBySide:true,stacked:false});
  await page.setViewportSize({width:375,height:812});
  const narrow = await placement();
  assert.ok(narrow.stacked && narrow.height >= 48,'Keep room for both arrows beside a narrow amount');
  await page.setViewportSize(wide);
}

async function check() {
  const { PLANNER_MENU } = await import('../src/ui/navigation.js');
  // Touch is primary here, with a mouse or trackpad available too.
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    // A desktop scrollbar reduces the space available in the Quick edits rail.
    ignoreDefaultArgs:['--hide-scrollbars'],
    args:['--blink-settings=availablePointerTypes=6,primaryPointerType=2']});
  try {
    const page = await browser.newPage({viewport:{width:1324,height:1309},deviceScaleFactor:1.5,reducedMotion:'reduce'});
    const errors = new Map();
    page.setDefaultTimeout(10000);
    page.on('pageerror',error => errors.set(error.message,'Page error'));
    await page.route('**/*',route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'http://localhost') return route.abort();
      return route.fulfill({path:'dist'+(url.pathname === '/' ? '/index.html' : url.pathname)});
    });
    const inspect = async (name,expected=36) => {
      await page.evaluate(() => document.fonts.ready);
      for (const problem of await page.evaluate(measure,expected)) {
        const key = expected+'px expected, '+problem;
        if (!errors.has(key)) errors.set(key,name);
      }
    };
    const dialog = page.getByRole('dialog');
    const checkBackup = async expected => {
      await dialog.getByLabel('Protect this file with a password').check();
      await inspect('Backup',expected);
      await dialog.getByRole('tab',{name:'Restore from a file'}).click();
      await dialog.getByLabel('Backup file',{exact:true}).waitFor();
      await inspect('Restore',expected);
      await page.keyboard.press('Escape');
    };
    await page.goto('http://localhost/');
    await page.locator('.start-page').waitFor();
    assert.ok(await page.evaluate(() => matchMedia('(any-pointer:fine) and (pointer:coarse)').matches));
    await inspect('Start');
    await page.getByRole('button',{name:/Import a plan/}).click();
    await dialog.waitFor();
    await inspect('Import');
    await dialog.getByRole('button',{name:'Cancel'}).click();
    await page.getByRole('button',{name:/Explore the sample plan/}).click();
    const exported = page.locator('#settings-export-textarea');
    const before = await exported.inputValue();
    await checkQuickEdits(page,inspect);
    await page.locator('#plan-actions-trigger').click();
    await inspect('Plan actions');
    await page.locator('.scenario-menu').getByRole('button',{name:'Back up or restore everything'}).click();
    await checkBackup(36);
    await page.keyboard.press('Control+k');
    const search = page.locator('.planner-search');
    await search.getByRole('combobox').fill('age');
    await search.getByRole('button',{name:'Clear',exact:true}).waitFor();
    await inspect('Search');
    await search.getByRole('button',{name:'Close search'}).click();
    const help = async name => {
      await page.locator('#planner-help-trigger').click();
      if (name === 'Explain my numbers') await inspect('Help');
      await page.locator('.help-options').getByRole('button',{name,exact:true}).click();
      await dialog.waitFor();
    };
    for (const name of ['Explain my numbers','Glossary','Retirement questions','Reading preferences']) {
      await help(name);
      await inspect(name);
      await page.keyboard.press('Escape');
    }
    for (const [group,items] of PLANNER_MENU) {
      for (const item of items) {
        const label = item.tab === 'history'
          ? await page.locator('#planner-sidebar [aria-label^="Things to check"]').getAttribute('aria-label')
          : item.label;
        await openPlannerPage(page,label,items.length > 1 ? group : undefined);
        if (item.tab === 'accounts') {
          for (const row of await page.locator('.accounts-view .accounts-toggle').all()) await row.press('Enter');
          await inspect(label);
          await page.locator('.page-views')
            .getByRole('button',{name:'Edit balances & contributions'}).click();
        }
        if (item.page) {
          const rows = page.locator('.settings-editor .section-row:visible');
          await rows.first().waitFor();
          for (const row of await rows.all()) {
            if (await row.evaluate(el => el.matches('details:not([open]) > summary,button[aria-expanded=false]'))) {
              await row.press('Enter');
            }
          }
        }
        await inspect(label);
        if (item.tab === 'history') await page.keyboard.press('Escape');
        if (item.tab === 'years') {
          await openPageSection(page,'All years: Full detail');
          await page.locator('.year-table-scroll').waitFor();
          await inspect('Full detail');
        }
        if (item.page === 'taxes') {
          await page.locator('[data-section-row="Roth conversion settings"]').click();
          await page.getByRole('button',{name:'Edit yearly amounts'}).click();
          await page.locator('.roth-amount-editor:visible').waitFor();
          await inspect('Roth editor');
          await checkRothSteps(page);
        }
      }
    }
    await openPlannerPage(page,'Summary');
    await page.locator('.spending-answer').getByRole('button',{name:'Edit annual amount'}).click();
    await dialog.locator('.budget-source').waitFor();
    await inspect('Budget dialog');
    await dialog.getByRole('button',{name:'Cancel'}).click();
    await page.setViewportSize({width:1536,height:780});
    await page.locator('.planner-app.compact-layout').waitFor();
    await inspect('Laptop');
    await help('Reading preferences');
    await dialog.getByRole('button',{name:'Large',exact:true}).click();
    await inspect('Large text',44);
    await dialog.getByRole('button',{name:'Standard'}).click();
    await dialog.getByLabel(/Give controls more room/).check();
    await inspect('Extra space',46);
    await dialog.getByLabel(/Give controls more room/).uncheck();
    await page.keyboard.press('Escape');
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled',{enabled:true});
    await page.waitForFunction(() => !matchMedia('(any-pointer:fine)').matches);
    await inspect('Touch-only tablet',44);
    for (const name of ['Import a plan','Back up or restore everything']) {
      await page.locator('#plan-actions-trigger').click();
      await page.locator('.scenario-menu').getByRole('button',{name,exact:true}).click();
      await dialog.waitFor();
      if (name === 'Import a plan') {
        await inspect('Touch import',44);
        await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
      } else {
        await checkBackup(44);
      }
    }
    await page.setViewportSize({width:375,height:812});
    await inspect('Phone',44);
    assert.equal(await exported.inputValue(),before,'Opening controls must preserve the exported plan');
    assert.deepEqual([...errors].map(([issue,where]) => where+' — '+issue),[]);
    console.log('Checked all '+PLANNER_MENU.flatMap(([,items]) => items).length+' destinations, setup sections and dialogs.');
  } finally {
    await browser.close();
  }
}
check().catch(error => { console.error(error); process.exitCode=1; });
