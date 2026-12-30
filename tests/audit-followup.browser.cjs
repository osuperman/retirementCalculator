// Fictional plans only. Run against the isolated financial audit build.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {openPlannerPage,openPageSection}=require('./menu-helpers.cjs');
const button=(scope,name)=>scope.getByRole('button',{name,exact:true});

async function audit(){
  const {zero,couple}=await import('./fixtures.mjs');
  const {newInheritance}=await import('../src/finance/inheritances.js');
  const {STORE_KEY}=await import('../src/ui/scenarioStore.js');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors=[];
  const stored=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),STORE_KEY);
  async function open(inputs){
    const page=await browser.newPage({viewport:{width:1536,height:780},reducedMotion:'reduce'});
    page.setDefaultTimeout(12000);
    page.on('pageerror',e=>errors.push(e.message));
    if(!process.env.AUDIT_DEVELOPMENT) await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.addInitScript(([key,inputs])=>{
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
        version:1,activeScenarioId:'test',scenarios:[{id:'test',name:'Audit household',inputs}]}));
    },[STORE_KEY,inputs]);
    await page.goto(process.env.AUDIT_DEVELOPMENT?'http://127.0.0.1:5189/':'http://localhost/');
    await page.locator('#planner-sidebar').waitFor();
    return page;
  }
  try{
    const blocked=await open({...zero,planThroughAge:61,balanceCash:2400,healthcarePre65:1200,
      baseExpenses:12000,lifestyleBudget:{enabled:true,level:'desired',simpleAnnual:12000,
        items:[{label:'Groceries',essential:1000,desired:1000,from:62}],phases:[]}});
    await openPlannerPage(blocked,'Compare forecasts','What if?');
    const limits=blocked.locator('label.forecast-row > span:last-child');
    await limits.nth(3).filter({hasText:'Unavailable'}).waitFor();
    assert.equal(await limits.count(),4);
    for(const value of await limits.allTextContents())assert.match(value,/Unavailable$/);
    assert.doesNotMatch(await blocked.locator('.forecast-grid').innerText(),/250,000/);
    await blocked.close();
    console.log('RISK-08 Four unavailable limits');

    const owner=await open({mode:'couple',couple:couple(
      {currentAge:67,retirementAge:67,planThroughAge:67,balanceHsa:10000,balanceRoth401k:10000,
        roth401kBasis:10000,roth401kFirstYear:2010},
      {currentAge:66,retirementAge:66,planThroughAge:66},{baseExpenses:15000})});
    await openPlannerPage(owner,'Year by year','Timeline & results');
    await openPageSection(owner,'All years · Full detail');
    await owner.getByLabel('Show figures by person').check();
    const row=owner.locator('.projection-owners:visible').first();
    await row.waitFor();
    const entries=await row.locator('td > div > div').allInnerTexts();
    for(const [title,expected] of [['Roth account withdrawal',/^\$10(,000|K|k)$/],['HSA withdrawal',/^\$5(,000|K|k)$/]]){
      const index=entries.indexOf(title);
      assert.ok(index>=0,entries.join('|'));
      assert.match(entries[index+1],expected);
      assert.equal(entries[index+2],'-');
    }
    await owner.close();
    console.log('HA04 By person shows 10,000 and 5,000 once');

    const salary=await open({...zero,retirementAge:61,planThroughAge:61,salaryIncome:50000,baseExpenses:1000,
      balanceCash:10000,moveYear:2026,destinationRate:0});
    await openPlannerPage(salary,'Compare strategies','What if?');
    const panel=salary.locator('.planning-study');
    await panel.locator('form select').first().selectOption('retirement');
    await button(panel,'Compare').press('Enter');
    const first=panel.getByRole('region',{name:'All choices compared with your plan'}).locator('tbody tr').first();
    assert.match(await first.innerText(),/\$7,645/);
    await openPlannerPage(salary,'Reports');
    await salary.locator('.rr-controls select').first().selectOption('Everything');
    await salary.emulateMedia({media:'print'});
    const printable=salary.locator('.rr-print:visible');
    await printable.waitFor();
    const text=await printable.innerText();
    for(const n of ['$3,820','$3,825','$7,645'])assert.ok(text.includes(n),n+' missing in print');
    const pdf=await salary.pdf({format:'Letter',printBackground:true});
    assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
    assert.ok(pdf.length>10000);
    await salary.close();
    console.log('W04 Strategy worker and print show 7,645 including 3,820 income tax');

    const ira={...newInheritance('retirement'),date:'2026-01-01',death:'2025-10-31',
      birth:'1956-03-01',amount:20000,annual:20000,share:100};
    const ny=await open({...zero,baseExpenses:2000,inheritances:[ira]});
    async function exclusion(){
      await openPlannerPage(ny,'Inheritances & other changes','Edit my plan');
      const section=ny.locator('[data-settings-title="Inherited retirement account / BCO"]');
      const display=section.locator('[data-section-toggle]');
      if(await display.getAttribute('aria-expanded')==='false')await display.click();
      const entry=section.locator('details[data-inheritance-index]').first();
      if(await entry.getAttribute('open')===null)await entry.locator('summary').click();
      return entry.getByLabel(/Your annual New York exclusion/);
    }
    const field=await exclusion();
    await ny.setViewportSize({width:390,height:844});
    await ny.evaluate(()=>{document.documentElement.dataset.reading='extra';});
    await field.pressSequentially('20001');
    await field.press('Tab');
    assert.ok(!await field.evaluate(el=>el.checkValidity()) || await field.getAttribute('aria-invalid')==='true');
    assert.equal((await stored(ny)).scenarios[0].inputs.inheritances[0].nyExclusionLimit,undefined);
    await openPlannerPage(ny,'Summary');
    await button(ny,'Fix to save').press('Enter');
    await ny.locator('[data-review-field="nyExclusionLimit"] input:focus').waitFor();
    assert.equal(await field.inputValue(),'20001');
    await field.fill('20000');
    await field.press('Tab');
    assert.ok(await field.evaluate(el=>el.checkValidity()));
    await ny.setViewportSize({width:1536,height:780});
    await ny.locator('#save-current-plan').click();
    await ny.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs.inheritances[0].nyExclusionLimit===20000,STORE_KEY);
    await ny.reload();
    const again=await exclusion();
    assert.equal(Number((await again.inputValue()).replaceAll(',','')),20000);
    assert.equal((await stored(ny)).scenarios[0].inputs.baseExpenses,2000);
    await ny.close();
    console.log('HA03 Exclusion survives validation, save and reload');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
audit().catch(e=>{console.error(e);process.exitCode=1;});
