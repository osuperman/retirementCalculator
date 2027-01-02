// Run against dist with the sample plan. Set WEBKIT_PATH to exercise WebKit too.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const { openPlannerPage, openSection } = require('./menu-helpers.cjs');

async function check() {
  const browser = process.env.WEBKIT_PATH
    ? await webkit.launch({executablePath:process.env.WEBKIT_PATH})
    : await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({
      viewport:{width:430,height:932}, isMobile:true, hasTouch:true, reducedMotion:'reduce',
    });
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(10000);
    await page.route('http://localhost/**',route=>{
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    const frame = ()=>page.evaluate(async()=>{
      await document.fonts.ready;
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    });
    const cue = page.locator('.planner-actions .scroll-cue');
    const views = page.locator('.page-views:visible');
    const checkSpacing = async()=>{
      await views.waitFor();
      await frame();
      const tools = await page.locator('.page-navigation:visible').boundingBox();
      const tabs = await views.boundingBox();
      assert.ok(tabs.y-tools.y-tools.height>=8,'Separate the two groups of choices');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    };
    await checkSpacing();
    for (const name of ['Financial timeline','Portfolio over time','Year by year']) {
      await views.getByRole('button',{name,exact:true}).click();
      await checkSpacing();
    }
    await openPlannerPage(page,'Accounts & contributions','Edit my plan');
    await checkSpacing();
    await views.getByRole('button',{name:'Edit balances & contributions'}).click();
    for (const width of [320,375,440,760,430]) {
      await page.setViewportSize({width,height:932});
      await checkSpacing();
    }
    const reserve = ()=>page.evaluate(()=>[
      document.documentElement.style.getPropertyValue('--cue-height'),
      getComputedStyle(document.querySelector('.planner-workspace')).paddingBottom,
    ]);
    // Simulate the keyboard moving a fixed bar independently of innerHeight.
    // The rail itself has the same height and CSS safe-area inset.
    const displace = async pixels=>{
      await cue.evaluate((el,pixels)=>{
        if (pixels) {
          el.getBoundingClientRect = ()=>{
            const r = Element.prototype.getBoundingClientRect.call(el);
            return new DOMRect(r.x,r.y-pixels,r.width,r.height);
          };
        } else delete el.getBoundingClientRect;
        window.dispatchEvent(new Event('resize'));
      },pixels);
      await frame();
    };
    const edit = async(field,value)=>{
      await field.waitFor();
      await frame();
      const before = await reserve();
      assert.ok(parseFloat(before[0])>=44);
      await field.tap();
      assert.ok(await field.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=16));
      await displace(378);
      assert.ok(await cue.isHidden());
      assert.deepEqual(await reserve(),before);
      await field.fill('');
      await field.pressSequentially(value);
      await frame();
      assert.equal(await field.inputValue(),value);
      assert.ok(await field.evaluate(el=>el===document.activeElement));
      assert.deepEqual(await reserve(),before);
      await field.blur();
      await displace(0);
      await cue.waitFor();
      assert.deepEqual(await reserve(),before);
    };
    const accounts = 'Cash and brokerage accounts';
    for (const [name,section] of [['balanceCash',accounts],['balanceTaxable',accounts],['balance401k','Retirement accounts and HSA']]) {
      await openSection(page,section);
      await edit(page.locator('[data-balance="individual-'+name+'"] input[type=number]'),'20000');
    }
    // A percentage outside the permitted range blocks saving, even on another
    // page. Keep other edits intact while correcting the percentage.
    const basis = page.locator('[data-brokerage-basis] input');
    const save = page.locator('#save-current-plan');
    await openSection(page,accounts);
    await basis.fill('100.001');
    await basis.blur();
    assert.ok(Number(await basis.inputValue())>100);
    assert.equal(await basis.getAttribute('aria-invalid'),'true');
    await openPlannerPage(page,'Spending','Edit my plan');
    assert.equal(await save.innerText(),'Fix to save');
    await save.tap();
    await page.locator('[data-brokerage-basis] input:focus').waitFor();
    await frame();
    const menu = await page.locator('.planner-menu-toggle').boundingBox();
    assert.ok((await basis.boundingBox()).y>=menu.y+menu.height);
    await basis.fill('85');
    await basis.blur();
    assert.equal(await basis.getAttribute('aria-invalid'),null);
    assert.equal(await save.innerText(),'Save plan');
    await save.tap();
    const dialog = page.getByRole('dialog',{name:'Save a new plan'});
    await dialog.getByLabel('Plan name').fill('Phone example');
    await dialog.getByRole('button',{name:'Save plan'}).tap();
    await dialog.waitFor({state:'hidden'});
    const { STORE_KEY } = await import('../src/ui/scenarioStore.js');
    const saved = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs,STORE_KEY);
    assert.equal(saved.balanceCash,20000);
    assert.equal(saved.taxableBasisPct,0.85);
    await page.keyboard.press('Control+k');
    const search = page.locator('.planner-search').getByRole('combobox');
    await search.fill('SS age');
    await search.press('Enter');
    await edit(page.locator('label[data-search-key=ssAge] + div input:visible'),'65');
    await openPlannerPage(page,'Market crash & other setbacks','What if?');
    await page.getByRole('tab',{name:'Test a range',exact:true}).click();
    await edit(page.locator('.stress-extra').getByLabel('From',{exact:true}),'-25');
    await openPlannerPage(page,'Quick edits','Edit my plan');
    await edit(page.locator('.changes-panel input[type=number]').first(),'49');
    await page.locator('.changes-panel').getByRole('button',{name:'Close',exact:true}).click();
    await openPlannerPage(page,'Spending','Edit my plan');
    await openSection(page,'Everyday costs in retirement');
    const editor=page.locator('.rb-editor');
    const openCategories=editor.getByRole('button',{name:'Edit categories',exact:true});
    const categories=page.getByRole('dialog',{name:'Edit categories',exact:true});
    await openCategories.tap();
    await editor.getByLabel('Category 1',{exact:true}).selectOption('Groceries');
    const essential=editor.locator('[data-budget-field=essential][data-budget-index="0"]');
    await essential.fill('850');
    await essential.evaluate(el=>el.scrollIntoView({block:'center'}));
    await frame();
    assert.ok(await cue.isHidden());
    await categories.getByRole('button',{name:'Done',exact:true}).tap();
    await categories.waitFor({state:'hidden'});
    const apply=editor.getByRole('button',{name:'Apply budget',exact:true});
    await apply.tap();
    assert.ok(await apply.isDisabled(),'A single tap must apply the draft before the scroll controls return');
    assert.match(await editor.locator('.rb-feedback').innerText(),/Choose Save changes/);
    await openCategories.tap();
    assert.equal(await essential.inputValue(),'850');
    await essential.fill('860');
    await page.evaluate(()=>{
      document.documentElement.dataset.reading='extra';
      document.documentElement.dataset.space='true';
    });
    for (const height of [812,480]) {
      await page.setViewportSize({width:375,height});
      await editor.getByLabel('When, Groceries, category 1',{exact:true}).focus();
      await frame();
      for (const name of ['extra','essential']) {
        await page.keyboard.press('Shift+Tab');
        await frame();
        const field=editor.locator('[data-budget-field="'+name+'"][data-budget-index="0"]');
        assert.ok(await field.evaluate(el=>el===document.activeElement));
        const label=await field.locator('..').boundingBox();
        const heading=await categories.locator('.dialog-heading').boundingBox();
        const bar=await categories.locator('.dialog-actions').boundingBox();
        assert.ok(label.y>=heading.y+heading.height,name+' label behind the window title at '+height);
        assert.ok(label.y+label.height<=Math.min(height,bar.y),name+' field behind actions at '+height);
      }
    }
    assert.deepEqual(errors,[]);
  } finally {
    await browser.close();
  }
}

check().catch(error=>{console.error(error);process.exitCode=1;});
