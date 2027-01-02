// Exercise the built planner with a real press and release, including focus between them.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage, openPageSection } = require('./menu-helpers.cjs');

async function check() {
  const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport:{width:1366,height:768}, hasTouch:true, reducedMotion:'reduce' });
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(8000);
    await page.route('http://localhost/**', route => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    await page.locator('#planner-sidebar').waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const exported = page.locator('#settings-export-textarea');
    const before = await exported.inputValue();
    const press = async target => {
      await target.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
      await target.click({delay:100});
    };
    const { NAV_GROUPS } = await import('../src/ui/navigation.js');
    // Opening any of these controls can change the current section in the page heading.
    for (const [group, items] of NAV_GROUPS) {
      for (const [id, name] of items) {
        if (['settings','accounts'].includes(id)) continue;
        await openPlannerPage(page, name, items.length>1 ? group : undefined);
        const content = page.locator('.workspace-content');
        const row = content.locator('summary:visible').first();
        if (await row.count()) {
          const original = await row.evaluate(el=>el.parentElement.open);
          await press(row);
          assert.equal(await row.evaluate(el=>el.parentElement.open), !original, name+' section on first click');
          await press(row);
          assert.equal(await row.evaluate(el=>el.parentElement.open), original, name+' section on next click');
        }
        const sections = content.getByRole('button',{name:'On this page',exact:true});
        await press(sections);
        assert.equal(await sections.getAttribute('aria-expanded'),'true',name+' section list');
        await sections.press('Escape');
      }
    }

    await openPlannerPage(page,'Year by year','Timeline & results');
    await openPageSection(page,'All years: Full detail');
    await press(page.locator('.table-guide > summary').filter({hasText:'How to read this table'}));
    const term = page.locator('.table-guide .help-mark').first();
    await press(term);
    assert.equal(await term.getAttribute('aria-expanded'),'true','Focus must not cancel the first click on a definition');
    await term.press('Escape');
    assert.equal(await term.getAttribute('aria-expanded'),'false');
    await term.press('Enter');
    assert.equal(await term.getAttribute('aria-expanded'),'true');
    await term.press('Escape');

    await openPlannerPage(page,'Basics','Edit my plan');
    const growth = page.locator('[data-settings-title="Growth and inflation"]');
    await press(page.locator('[data-section-row="Growth and inflation"]'));
    assert.ok(await growth.isVisible(),'A section opens beside its list on the first click');
    const fieldHelp = growth.locator('.help-mark').first();
    await press(fieldHelp);
    assert.equal(await fieldHelp.getAttribute('aria-expanded'),'true','A label must not forward a help click to its input');
    await press(fieldHelp);
    assert.equal(await fieldHelp.getAttribute('aria-expanded'),'false');
    await page.setViewportSize({width:390,height:844});
    await fieldHelp.evaluate(node=>node.scrollIntoView({block:'center'}));
    await fieldHelp.tap();
    assert.equal(await fieldHelp.getAttribute('aria-expanded'),'true','The first tap opens the definition');
    await fieldHelp.tap();
    assert.equal(await fieldHelp.getAttribute('aria-expanded'),'false');
    assert.equal(await exported.inputValue(),before);
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}
check().catch(error=>{ console.error(error); process.exitCode=1; });
