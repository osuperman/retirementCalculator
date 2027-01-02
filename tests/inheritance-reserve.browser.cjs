// Run against the production build with Playwright on NODE_PATH.
const {chromium}=require('playwright');
const {openPlannerPage}=require('./menu-helpers.cjs');
const assert=require('node:assert/strict');

async function check() {
  const {zero,couple}=await import('./fixtures.mjs');
  const {accountSections}=await import('../src/ui/accountSections.js');
  const {normalizeInputs}=await import('../src/finance/engine.js');
  const {newInheritance}=await import('../src/finance/inheritances.js');
  const {STORE_KEY}=await import('../src/ui/scenarioStore.js');
  const {readingKey}=await import('../src/ui/readingPreferences.js');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors=[];
  try {
    for (const household of [false,true]) {
      const dates={planThroughAge:75,retirementAge:60};
      const shared={baseExpenses:12000,balanceCash:household?3000:500000,
        cashStrategy:'cashFirst',cashReserveFloor:35000,allowReserveAsLastResort:true,
        inheritances:[
          {...newInheritance('property'),included:false},
          {...newInheritance('cash'),name:'Family gift',date:'2029-01-26'},
          {...newInheritance('retirement'),included:household},
        ]};
      const inputs=normalizeInputs(household?{mode:'couple',couple:couple(dates,dates,shared)}:{...zero,...dates,...shared});
      const data={version:1,activeScenarioId:'test',scenarios:[{id:'test',name:'Test',inputs}]};
      const p=await browser.newPage({viewport:{width:1440,height:900}});
      p.setDefaultTimeout(6000);
      p.on('pageerror',err=>errors.push(err.message));
      await p.route('http://localhost/**',route=>{
        const path=new URL(route.request().url()).pathname;
        return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
      });
      await p.addInitScript(([key,data,readingKey])=>{
        if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(data));
        localStorage.setItem(readingKey,JSON.stringify({size:'large',contrast:true,space:true}));
      },[STORE_KEY,data,readingKey]);
      await p.goto('http://localhost/');
      async function layouts(area) {
        for (const width of [320,720,1440]) {
          await p.setViewportSize({width,height:900});
          assert.ok(await area.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'overflow at '+width);
          assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page at '+width);
        }
        await p.evaluate(()=>{document.documentElement.style.zoom='200%';});
        assert.ok(await area.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'overflow at double size');
        await p.evaluate(()=>{document.documentElement.style.zoom='';});
      }
      const warning=p.locator('.preview-note.inherit-warning');
      assert.match(await warning.innerText(),household?/2 selected inheritances/:/Family gift/);
      await layouts(warning);
      await warning.getByRole('button').press('Enter');
      const cash=p.locator('[data-inheritance-index="1"]');
      const amount=cash.getByLabel('Cash after costs and taxes');
      const done=()=>p.locator('dialog[open]').getByRole('button',{name:'Done',exact:true}).press('Enter');
      await cash.locator('input[data-needs-review=true]:focus').waitFor();
      assert.ok(await amount.evaluate(el=>el===document.activeElement && getComputedStyle(el).outlineStyle!=='none'));
      assert.match(await amount.evaluate(el=>el.getAttribute('aria-describedby').split(' ').map(id=>document.getElementById(id).textContent).join(' ')),/Not counted yet/);
      await layouts(cash.locator('..'));
      await amount.fill('12000');
      await amount.blur();
      assert.match(await cash.locator('..').innerText(),/Included in your plan/);
      await amount.clear();
      await amount.blur();
      assert.match(await cash.locator('..').innerText(),/Not counted yet/);
      await amount.fill('12000');
      await amount.blur();
      await done();
      const listed=p.locator('.inherit-item').filter({has:cash});
      await listed.locator('.section-row:focus').waitFor();
      assert.match(await listed.innerText(),/\$12,000.*Included in your plan/s);
      if (household) {
        await openPlannerPage(p,/^Things to check/,'Edit my plan');
        await p.locator('.review-actions').getByRole('button',{name:/Review inheritance/}).click();
        await p.locator('[data-inheritance-index="2"] input[data-needs-review=true]:focus').waitFor();
        await done();
        await p.getByRole('checkbox',{name:/Include in calculations.*BCO/}).press('Space');
      }
      await openPlannerPage(p,'Summary');
      await p.locator('.projection-view .road-plate[data-year="2029"]').waitFor();
      assert.equal(await warning.count(),0);
      await p.keyboard.press('Control+k');
      const search=p.getByRole('combobox',{name:'Search the planner'});
      await search.fill('cash you want to keep untouched');
      await search.press('Enter');
      const section=p.locator('[data-settings-title="'+accountSections.reserve.title+'"]');
      const order=section.getByLabel('Withdrawal order',{exact:true});
      const reserve=section.getByLabel('Cash reserve',{exact:true});
      const lastResort=section.getByRole('checkbox',{name:/Use the cash reserve as a last resort/});
      await reserve.waitFor();
      assert.ok(await reserve.isDisabled());
      assert.equal(await reserve.inputValue(),'35000');
      assert.equal(await lastResort.count(),0);
      assert.match(await section.innerText(),/sets no cash aside/);
      await layouts(section);
      await order.press('Tab');
      assert.ok(!await reserve.evaluate(el=>document.activeElement===el));
      await order.selectOption('preserveReserve');
      await order.press('Tab');
      assert.ok(await reserve.evaluate(el=>document.activeElement===el));
      await reserve.fill('100000');
      await reserve.blur();
      await p.keyboard.press('Control+k');
      await search.fill('cash reserve');
      await search.press('Enter');
      await reserve.and(p.locator(':focus')).waitFor();
      assert.equal(await reserve.inputValue(),'100000');
      for (const strategy of ['cashFirst','proportional','cashLast','preserveReserve','cashFirst']) {
        await order.selectOption(strategy);
        assert.equal(await reserve.isDisabled(),strategy==='cashFirst');
        assert.equal(await reserve.inputValue(),'100000');
        if (strategy==='cashFirst') assert.equal(await lastResort.count(),0);
        else assert.ok(await lastResort.isChecked());
      }
      await p.locator('.plan-save').getByText('Save changes',{exact:true}).click();
      await p.locator('.plan-save .revert-changes').waitFor({state:'hidden'});
      await p.reload();
      await p.locator('.projection-view .road-plate[data-year="2029"]').waitFor();
      assert.equal(await warning.count(),0);
      const saved=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs,STORE_KEY);
      const plan=household?saved.couple.shared:saved;
      assert.equal(plan.cashStrategy,'cashFirst');
      assert.equal(plan.cashReserveFloor,100000);
      assert.equal(plan.inheritances[1].amount,12000);
      assert.equal(plan.inheritances[2].included,false);
      await p.close();
    }
    assert.deepEqual(errors,[]);
    console.log('Inheritance warnings and cash reserve passed for individual and couple plans.');
  } finally {await browser.close();}
}
check().catch(error=>{console.error(error);process.exitCode=1;});
