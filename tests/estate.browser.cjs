const {chromium}=require('playwright');
const {openPlannerPage}=require('./menu-helpers.cjs');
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
    const actions=page.locator('.plan-save');
    const save=actions.getByRole('button',{name:'Save changes',exact:true});
    const saved=()=>actions.getByText('All changes saved',{exact:true}).waitFor();
    const openEstate=()=>openPlannerPage(page,'Estate & beneficiaries');
    const estate=page.locator('.estate-view');
    const year=estate.getByLabel('Year to review',{exact:true});
    const goal=estate.getByLabel('Goal for beneficiaries ($)');
    const gift=estate.getByLabel('Gift to charity ($)');
    const name=estate.getByLabel('Beneficiary 1',{exact:true});
    const share=estate.getByLabel('Share (%) 1',{exact:true});
    const checkEdit=async field=>{
      assert.ok(await field.evaluate(el=>el===document.activeElement));
      assert.equal(await actions.getByRole('status').innerText(),'Unsaved changes');
      assert.ok(await save.isEnabled());
    };
    const revert=async()=>{
      await actions.getByRole('button',{name:'Revert changes'}).click();
      await page.getByRole('dialog',{name:'Revert changes?'}).getByRole('button',{name:'Revert changes'}).click();
      await saved();
    };

    await actions.getByText('Save plan').click();
    await page.locator('dialog[open] .primary-action').click();
    await saved();
    await openEstate();
    const [selected]=await year.selectOption({index:1});
    await saved();
    await goal.pressSequentially('200000');
    await checkEdit(goal);
    await goal.clear();
    await saved();
    await gift.fill('200000');
    await checkEdit(gift);
    await goal.fill('200000');
    await estate.getByRole('button',{name:/Add beneficiary/}).click();
    assert.ok(await save.isDisabled());
    await estate.getByText(/Give each beneficiary a nickname/).waitFor();
    await name.pressSequentially('Alex Lee');
    await checkEdit(name);
    await share.fill('75');
    await checkEdit(share);
    assert.equal(await year.inputValue(),selected);
    await save.press('Enter');
    await saved();

    await page.reload();
    await openEstate();
    await saved();
    assert.equal(await goal.inputValue(),'200000');
    assert.equal(await gift.inputValue(),'200000');
    assert.equal(await name.inputValue(),'Alex Lee');
    assert.equal(await share.inputValue(),'75');
    await gift.fill('45000');
    await checkEdit(gift);
    await revert();
    assert.equal(await gift.inputValue(),'200000');

    await share.fill('101');
    assert.ok(await save.isDisabled());
    await openPlannerPage(page,'Summary');
    assert.ok(await save.isDisabled());
    await page.getByRole('button',{name:/Review Estate & beneficiaries/}).click();
    assert.equal(await share.inputValue(),'101');
    await revert();
    assert.equal(await share.inputValue(),'75');

    await name.fill('Lee');
    await checkEdit(name);
    await page.reload();
    await openEstate();
    assert.equal(await name.inputValue(),'Lee');
    assert.ok(await save.isEnabled());
    await revert();
    assert.equal(await name.inputValue(),'Alex Lee');
  } finally {await browser.close();}
})();
