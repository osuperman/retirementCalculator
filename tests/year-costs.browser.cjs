// Run against the production build with Playwright on NODE_PATH.
const {chromium}=require('playwright');
const {openPlannerPage}=require('./menu-helpers.cjs');
const assert=require('node:assert/strict');

async function check() {
  const {zero,couple}=await import('./fixtures.mjs');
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
    await openPlannerPage(p,'Year by year','Timeline & results');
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
    // Check the selected view and return path with large text, strong contrast
    // and roomier controls together on a small screen.
    const savedPlan=await first.evaluate(key=>localStorage.getItem(key),STORE_KEY);
    await first.setViewportSize({width:320,height:700});
    const tabs=first.getByRole('tablist',{name:'Year details'});
    await tabs.getByRole('tab',{name:'Income and taxes'}).click();
    const focusedTab=tabs.locator('[aria-selected=true]:focus');
    await focusedTab.filter({hasText:'Income and taxes'}).waitFor();
    assert.ok(await tabs.evaluate(node=>[...node.children].every(el=>
      el.offsetHeight>=44 && el.scrollWidth<=el.clientWidth+1)));
    await first.getByRole('button',{name:'Back to Year summary'}).click();
    await focusedTab.filter({hasText:'Year summary'}).waitFor();
    assert.equal(await first.evaluate(key=>localStorage.getItem(key),STORE_KEY),savedPlan);
    await first.setViewportSize({width:1440,height:900});
    await first.locator('.year-answer button').press('Enter');
    const budget=first.locator('[data-settings-title="Everyday costs in retirement"]');
    await budget.locator(':focus').waitFor();
    await budget.getByRole('button',{name:'Edit categories',exact:true}).press('Enter');
    await budget.getByLabel('Category 1',{exact:true}).selectOption('Groceries');
    await budget.locator('[data-budget-field=essential][data-budget-index="0"]').fill('500');
    await budget.getByRole('button',{name:'Done',exact:true}).click();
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

    const balances={balanceCash:55000,balanceTaxable:300000,baseExpenses:50000,inflation:.025,taxableBasisPct:.6};
    const accountList={balanceTaxable:[{name:'First',institution:'',amount:200000},{name:'Second',institution:'',amount:100000}]};
    for (const shared of [false,true]) {
      const p=await openYear(shared ? {mode:'couple',couple:couple({planThroughAge:66},
        {currentAge:58,retirementAge:58,planThroughAge:64},{...balances,accountList})} : balances);
      const detail=p.locator('.year-detail');
      const note=detail.locator('.year-brokerage');
      assert.equal(await note.count(),0);
      await p.locator('.year-navigation').getByRole('button',{name:/^Next year/}).press('Enter');
      assert.match(await detail.locator('.year-answer').innerText(),/selling investments in your (shared )?brokerage account/);
      assert.match(await note.innerText(),/\$300,000 in investments outside your retirement accounts/);
      assert.equal((await note.innerText()).includes('together'),shared);
      assert.match(await detail.locator('.composition-legend').innerText(),/Brokerage account/);
      await widths(p);
      await p.locator('.dollar-switch:visible button').last().click();
      assert.match(await note.innerText(),/\$292,683/);
      await note.getByRole('button').press('Enter');
      const owner=shared?'shared':'individual';
      await p.locator('[data-balance="'+owner+'-balanceTaxable"] :focus').waitFor();
      await p.getByRole('button',{name:/Back to Year 2027/}).click();
      await detail.getByRole('heading',{name:/in 2027/}).waitFor();
      // Back returns focus to the page title a moment later. A key pressed before then would land there.
      await p.locator('.overview-heading h2:focus').waitFor();
      await detail.getByRole('tab',{name:'Year summary'}).press('ArrowRight');
      const activity=detail.getByRole('tabpanel',{name:'Account activity'});
      await activity.getByText('Brokerage account sales',{exact:true}).waitFor();
      await activity.getByText('Brokerage account',{exact:true}).first().waitFor();
      await p.close();
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
}
check().catch(err=>{console.error(err);process.exitCode=1;});
