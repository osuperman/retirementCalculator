// Run after npm run build with Playwright on NODE_PATH. All requests stay local.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage } = require('./menu-helpers.cjs');

async function check() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors = [];
  try {
    for (const [width,height] of [[1366,812],[1440,1100],[375,812]]) {
      const page = await browser.newPage({viewport:{width,height}});
      page.setDefaultTimeout(6000);
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',route=>{
        const url = new URL(route.request().url());
        if (url.origin!=='http://localhost' || route.request().method()!=='GET') {
          errors.push('Unexpected request outside the local build');
          return route.abort();
        }
        return route.fulfill({path:(process.env.PLANNER_DIST || 'dist')+(url.pathname==='/'?'/index.html':url.pathname)});
      });
      await page.goto('http://localhost/');
      await page.getByText(/Explore the sample plan/).first().click();
      const help = page.getByRole('button',{name:'Help',exact:true});
      const actions = page.locator('#plan-actions-trigger');
      const helpAction = name=>page.locator('.help-options').getByRole('button',{name,exact:true});
      const active = async id=>page.locator('#'+id+':focus').waitFor();
      const summary = await page.locator('#settings-export-textarea').inputValue();
      for (const trigger of [help,actions]) {
        await trigger.press('Enter');
        assert.equal(await trigger.getAttribute('aria-expanded'),'true');
        const panel = page.locator('[id="'+await trigger.getAttribute('aria-controls')+'"]');
        const box = await panel.boundingBox();
        assert.ok(box && box.x>=0 && box.x+box.width<=width);
        await page.keyboard.press('Tab');
        await panel.locator('button:focus').waitFor();
        await page.keyboard.press('Escape');
        assert.equal(await trigger.getAttribute('aria-expanded'),'false');
        await active(await trigger.getAttribute('id'));
      }
      await actions.click();
      await help.click();
      assert.equal(await actions.getAttribute('aria-expanded'),'false');
      await helpAction('Page guide').click();
      await active('page-guide-heading');
      await page.getByRole('button',{name:'Close guide'}).click();
      await active('planner-help-trigger');
      for (const name of ['Explain my numbers','Glossary','Retirement questions','Reading preferences']) {
        await help.click();
        await helpAction(name).click();
        await page.locator('dialog[open]').waitFor();
        await page.keyboard.press('Escape');
        await active('planner-help-trigger');
      }
      for (const view of ['Guided','Compact']) {
        await help.click();
        await helpAction(view).click();
        await active('planner-help-trigger');
        assert.equal(await page.locator('#page-guide-heading').isVisible(),view==='Guided');
        assert.equal(await page.evaluate(()=>localStorage.getItem('retirement-planner-view-v1')),view==='Guided'?'beginner':'advanced');
      }
      await help.click();
      await helpAction('Ask AI about this plan').click();
      await active('plan-chat-title');
      assert.equal(await page.getByRole('checkbox',{name:/Allow sending questions/}).isChecked(),false);
      assert.ok(await page.getByRole('button',{name:'Send',exact:true}).isDisabled());
      await page.getByRole('button',{name:'Hide',exact:true}).click();
      await active('planner-help-trigger');
      await actions.click();
      await page.locator('.scenario-menu').getByRole('button',{name:'Back up or restore everything'}).click();
      await page.locator('dialog[open]').waitFor();
      await page.keyboard.press('Escape');
      await active('plan-actions-trigger');
      await openPlannerPage(page,'Quick edits','Edit my plan');
      const edits = await page.locator('.changes-panel').boundingBox();
      const cue = await page.locator('.planner-actions .scroll-cue').boundingBox();
      assert.ok(edits.x+edits.width<=cue.x || cue.x+cue.width<=edits.x || edits.y+edits.height<=cue.y,
        'Quick edits and page scroll buttons need separate space');
      assert.equal(await page.locator('#settings-export-textarea').inputValue(),summary);
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('Header menus, keyboard, guidance, unchanged inputs and consent passed.');
  } finally {
    await browser.close();
  }
}

check().catch(error=>{console.error(error);process.exitCode=1;});
