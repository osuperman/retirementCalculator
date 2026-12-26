// Run against the production build with Playwright on NODE_PATH.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

async function check() {
  const {zero}=await import('./fixtures.mjs');
  const {normalizeInputs}=await import('../src/finance/engine.js');
  const {STORE_KEY}=await import('../src/ui/scenarioStore.js');
  const {readingKey}=await import('../src/ui/readingPreferences.js');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors=[];
  async function openYear(changes) {
    const p=await browser.newPage({viewport:{width:1440,height:900}});
    p.setDefaultTimeout(6000);
    p.on('pageerror',err=>errors.push(err.message));
    await p.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    const inputs=normalizeInputs({...zero,retirementAge:55,planThroughAge:90,...changes});
    const data={version:1,activeScenarioId:'test',scenarios:[{id:'test',name:'Test',inputs}]};
    await p.addInitScript(([key,data,readingKey])=>{
      if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(data));
      localStorage.setItem(readingKey,JSON.stringify({size:'large',contrast:true,space:true}));
    },[STORE_KEY,data,readingKey]);
    await p.goto('http://localhost/');
    await p.locator('#planner-sidebar').getByRole('button',{name:'Year by year',exact:true}).click();
    await p.locator('.year-answer').waitFor();
    return p;
  }
  async function widths(p) {
    for (const width of [720,320,1440]) {
      await p.setViewportSize({width,height:900});
      assert.ok(await p.locator('.year-detail').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Year at '+width);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Page at '+width);
    }
    await p.evaluate(()=>{document.documentElement.style.zoom='200%';});
    assert.ok(await p.locator('.year-detail').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Year at 200%');
    await p.evaluate(()=>{document.documentElement.style.zoom='';});
  }
  try {
    const first=await openYear({currentAge:55,balanceCash:350000,cashReturn:.04,healthcarePost65:1000});
    assert.match(await first.locator('.year-answer').innerText(),/state income tax and no living expenses/);
    assert.match(await first.locator('.year-figures').innerText(),/Not entered/);
    assert.doesNotMatch(await first.locator('.workspace-status').innerText(),/cover expenses through/);
    await widths(first);
    await first.locator('.year-answer button').press('Enter');
    const budget=first.locator('details[data-settings-title="Everyday costs in retirement"][open]');
    await budget.waitFor();
    await budget.getByLabel('Category 1',{exact:true}).selectOption('Groceries');
    await budget.getByLabel('Essential ($) 1',{exact:true}).fill('500');
    await budget.getByRole('button',{name:'Apply budget',exact:true}).click();
    await first.getByRole('button',{name:/Back to Year (by year|2026)/}).click();
    await first.getByRole('heading',{name:'Age 55 in 2026'}).waitFor();
    await first.locator('.year-answer').waitFor();
    assert.match(await first.locator('.year-figures').innerText(),/\$6,000/);
    assert.doesNotMatch(await first.locator('.year-answer').innerText(),/no living expenses/);
    const later=await openYear({currentAge:66,balanceInherited:400001.50,inheritedDeathYear:2025,
      inheritedDeceasedBirthYear:1950,inheritedContractFinalDistributionMode:'explicitYear',
      inheritedContractFinalDistributionYear:2026});
    const summary=later.getByRole('tabpanel',{name:'Year summary'});
    assert.match(await summary.innerText(),/Required withdrawal from inherited accounts/);
    assert.match(await summary.innerText(),/Kept in your portfolio/);
    assert.match(await summary.innerText(),/\$400,001\.50.*\$135,624\.38.*\$264,377\.12/);
    await widths(later);
    await later.emulateMedia({media:'print'});
    assert.ok(await summary.getByText(/We round each amount/).isVisible());
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
}
check().catch(err=>{console.error(err);process.exitCode=1;});
