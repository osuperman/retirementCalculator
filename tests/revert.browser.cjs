const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page=await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    const sidebar=page.locator('#planner-sidebar');
    const spending=async()=>{
      await sidebar.getByRole('button',{name:'Your information',exact:true}).click();
      await sidebar.getByRole('button',{name:'Spending',exact:true}).click();
    };
    await spending();
    const rent=page.locator('[data-cost-field=monthlyRent] input');
    const revert=page.locator('.plan-save .revert-changes');
    const dialog=page.getByRole('dialog',{name:'Revert changes?'});
    const confirm=dialog.getByRole('button',{name:'Revert changes'});
    const edit=async value=>{
      if (!await rent.isVisible()) await page.locator('details[data-settings-title="Your home"] > summary').click();
      await rent.fill(value);await rent.blur();await revert.waitFor();
    };
    const original=await rent.inputValue();
    await edit('2600');
    await revert.click();
    await confirm.click();
    await revert.waitFor({state:'hidden'});
    assert.equal(await rent.inputValue(),original);
    await edit('1500');
    await page.locator('.plan-save').getByText('Save plan').click();
    await page.locator('dialog[open] .primary-action').click();
    await revert.waitFor({state:'hidden'});
    const saved=await rent.inputValue();
    assert.equal(saved.replace(/\D/g,''),'1500');
    await edit('2800');
    await revert.press('Enter');
    await dialog.waitFor();
    assert.equal(await dialog.locator(':focus').innerText(),'Keep editing');
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    assert.ok(await revert.evaluate(el=>el===document.activeElement));
    await revert.click();
    await dialog.getByText('Keep editing').click();
    assert.equal((await rent.inputValue()).replace(/\D/g,''),'2800');
    await page.setViewportSize({width:375,height:800});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await revert.press('Enter');
    await dialog.waitFor();
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await confirm.press('Enter');
    await revert.waitFor({state:'hidden'});
    assert.equal(await rent.inputValue(),saved);
    await page.setViewportSize({width:1280,height:900});
    await page.reload();
    await spending();
    assert.equal(await rent.inputValue(),saved);
  } finally {await browser.close();}
})();
