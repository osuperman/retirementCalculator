const {chromium}=require('playwright');
const {openPlannerPage}=require('./menu-helpers.cjs');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  async function freshPage() {
    const page=await browser.newPage();
    page.setDefaultTimeout(7000);
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    return page;
  }
  const openEstate=page=>openPlannerPage(page,'Estate & beneficiaries');
  const fields=[
    ['Goal for beneficiaries ($)','200000'],['Gift to charity ($)','200000'],
    ['Main home value today ($)','321500.35'],['Annual home growth (%)','-1.5'],
    ['Tax on deferred funds (%)','19.3'],['Fixed settlement costs ($)','4073.99'],
    ['Additional fees (%)','1.2'],['Investment decline (%)','31.25'],
    ['Beneficiary 1','Alex Lee'],['Share (%) 1','62.5'],
  ];
  try {
    for (const couple of [false,true]) {
      const page=await freshPage();
      if (couple) await page.getByRole('button',{name:'Married couple'}).click();
      for (const owner of couple?['primary','spouse']:['primary']) {
        for (const [key,value] of Object.entries({currentAge:owner==='primary'?51:49,retirementAge:65,planThroughAge:90}))
          await page.locator('[name="'+owner+key+'"]').fill(String(value));
      }
      await page.getByText(/Continue to Basics/).click();
      await openEstate(page);
      const estate=page.locator('.estate-view');
      await estate.locator('summary').filter({hasText:'Home value, estimated taxes'}).click();
      await estate.getByRole('button',{name:/Add beneficiary/}).click();
      for (const [label,value] of fields) await estate.getByLabel(label,{exact:true}).fill(value);
      await page.locator('.plan-save').getByText('Unsaved changes').waitFor();

      // Read the actual plain text without touching the system clipboard.
      const menu=page.locator('.scenario-menu');
      await menu.locator('summary').click();
      await menu.getByRole('button',{name:'Export this plan'}).click();
      await page.locator('#settings-export summary').click();
      const text=await page.locator('#settings-export-textarea').inputValue();
      const readable=text.split('Scenario data v2:')[0];
      assert.match(readable,/^## Estate & beneficiaries/m);
      assert.match(readable,/^Goal for beneficiaries: \$200,000$/m);
      assert.match(readable,/^Gift to charity: \$200,000$/m);
      assert.match(readable,/^Main home value today: \$321,500\.35$/m);
      assert.match(readable,/^Annual home growth: -1\.5%$/m);
      assert.match(readable,/^Beneficiary 1 .*Alex Lee: 62\.5%$/m);
      const nickname=page.locator('#settings-export td').filter({hasText:'Alex Lee'});
      assert.ok(await nickname.isVisible());
      await page.emulateMedia({media:'print'});
      assert.ok(await nickname.isHidden());
      assert.ok(await page.locator('#settings-export-textarea').isHidden());
      await page.close();

      // A fresh context can only restore the information carried by the file.
      const restored=await freshPage();
      await restored.getByRole('button',{name:/Import a plan/}).click();
      await restored.getByLabel('Planner text or JSON file').setInputFiles({
        name:'estate.txt',mimeType:'text/plain',buffer:Buffer.from(text),
      });
      await restored.getByRole('button',{name:'Load Settings',exact:true}).click();
      await restored.getByText(/Loaded the whole plan/).waitFor();
      await restored.getByRole('button',{name:'Done',exact:true}).click();
      await openEstate(restored);
      const result=restored.locator('.estate-view');
      const year=await result.getByLabel('Year to review').locator('option').first().innerText();
      assert.match(year,couple?/, ages 51 \/ 49$/:/, age 51$/);
      for (const [label,value] of fields) assert.equal(await result.getByLabel(label,{exact:true}).inputValue(),value);
      await restored.close();
    }
  } finally {await browser.close();}
})();
