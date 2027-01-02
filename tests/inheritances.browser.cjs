const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {openSection}=require('./menu-helpers.cjs');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page=await browser.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror',error=>console.error(error));
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    const section=page.locator('[data-settings-title="Inherited retirement account / BCO"]');
    async function search(){
      await page.keyboard.press('Control+k');
      const field=page.getByRole('combobox',{name:'Search the planner'});
      await field.fill('BCO');
      const first=page.locator('.planner-search [role=option]').first();
      console.log(await first.textContent());
      assert.match(await first.textContent(),/Inherited retirement account \/ BCO/);
      await field.press('Enter');
      await section.getByText('+ Add inherited retirement account / BCO').waitFor();
    }
    await page.locator('.search-launch').waitFor();
    await search();
    assert.equal(await section.locator('input').count(),0);
    await openSection(page,'Inheritances');
    await search();
    const list=page.locator('.inherit-list').first();
    const entry=page.locator('dialog[open]');
    for(const [index,kind] of ['cash','property','stocks','retirement'].entries()){
      await openSection(page,'Inheritances');
      await list.getByLabel('Type of inheritance').selectOption(kind);
      await list.getByText('+ Add inheritance',{exact:true}).click();
      // Adding opens the new entry straight away, ready to type.
      await entry.locator('[data-inheritance-index="'+index+'"] input:focus').waitFor();
      assert.match(await entry.innerText(),/Not counted yet. Enter an amount above \$0/);
      await entry.getByRole('button',{name:'Done'}).click();
      const item=page.locator('.inherit-item').filter({has:page.locator('[data-inheritance-index="'+index+'"]')});
      assert.match(await item.getByRole('button').first().innerText(),/Not entered/);
      const include=item.getByRole('checkbox',{name:/Include in calculations/});
      assert.ok(await include.isChecked());
      assert.match(await item.innerText(),/Not counted yet. Enter an amount above \$0/);
      const badge=page.locator('[data-section-row][aria-current=true] .section-check');
      assert.ok(await badge.isVisible());
      await include.uncheck();
      assert.ok(await badge.isHidden());
      assert.equal(await item.locator('.inherit-warning').count(),0);
      await include.check();
      assert.ok(await badge.isVisible());
      await item.getByRole('button',{name:/Enter amount/}).click();
      await entry.locator('[data-review-field=inheritanceAmount] input:focus').waitFor();
      if(kind==='retirement') await entry.getByLabel('Beneficiary arrangement').selectOption('bco');
      await entry.getByLabel('Date you receive it').fill('2031-10-22');
      const amount=entry.getByLabel(/Cash after costs|Value when received/);
      assert.equal(await amount.getAttribute('data-needs-review'),'true');
      await amount.fill('120000'); await amount.blur();
      assert.ok(await badge.isHidden());
      assert.equal(await amount.getAttribute('data-needs-review'),null);
      if(kind!=='cash') await entry.getByLabel('Date the original owner died').fill('2031-07-21');
      if(kind==='retirement') await entry.getByLabel('Original owner’s birth date').fill('1957-09-05');
      if(kind==='property'||kind==='stocks') await entry.getByLabel('Planned sale date').fill('2033-03-01');
      await entry.getByText(/Your share is/).waitFor();
      await entry.getByRole('button',{name:'Done'}).click();
      assert.ok(await include.isVisible());
      await include.uncheck();
      assert.match(await item.innerText(),/Excluded from this plan/);
      assert.equal(await entry.count(),0);
      await include.check();
      assert.match(await item.innerText(),/Included in your plan/);
      assert.match(await item.getByRole('button').first().innerText(),/120,000/);
    }
    await openSection(page,'Inheritances');
    await list.getByText('Compare with and without future inheritances').click();
    assert.equal(await list.locator('tbody tr').count(),4);
    console.log(await list.locator('tbody').innerText());
    await list.getByText('Test earlier retirement ages').click();
    await list.getByText(/First age from your current age/).waitFor();
    for(const width of [1280,640,375]){
      await page.setViewportSize({width,height:800});
      await list.scrollIntoViewIfNeeded();
      assert.ok(await list.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'width '+width);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
    await page.setViewportSize({width:1280,height:900});
    await page.locator('.plan-save').getByText('Save plan').click();
    await page.locator('dialog[open] .primary-action').click();
    await page.locator('.plan-save .revert-changes').waitFor({state:'hidden'});
    await page.reload();
    await page.locator('.search-launch').waitFor();
    await search();
    const entries=page.locator('[data-inheritance-index]');
    assert.equal(await entries.count(),4);
    assert.equal(await section.getByLabel('Beneficiary arrangement').inputValue(),'bco');
    // Removing one asks first, keeps the others and leaves no other entry open.
    await openSection(page,'Inheritances');
    await list.getByRole('button',{name:'House or other real estate',exact:true}).click();
    await entry.getByRole('button',{name:'Remove inheritance'}).click();
    const question=entry.filter({hasText:'Other inheritances will stay'});
    await question.getByRole('button',{name:'Cancel'}).click();
    await question.waitFor({state:'detached'});
    assert.equal(await entries.count(),4);
    await entry.getByRole('button',{name:'Remove inheritance'}).click();
    await question.locator('button').last().click();
    await page.waitForFunction(()=>document.querySelectorAll('[data-inheritance-index]').length===3);
    assert.equal(await entry.count(),0);
    await page.locator('[data-settings-title="Inheritances"] .section-heading > h3:focus').waitFor();
    assert.equal(await list.getByRole('button',{name:'House or other real estate',exact:true}).count(),0);
    await list.getByRole('button',{name:'Stocks or other investments',exact:true}).waitFor();
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
