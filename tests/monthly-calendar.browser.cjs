// Run after a production build, with a fictional saved plan and no network.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {openPlannerPage}=require('./menu-helpers.cjs');
const button=(scope,name)=>scope.getByRole('button',{name,exact:true});
async function capture(target,name) {
  if (!process.env.CALENDAR_SHOTS) return;
  await target.evaluate(el=>el.scrollIntoView({block:'start'}));
  await target.page().screenshot({path:process.env.CALENDAR_SHOTS+'/'+name+'.png'});
}
async function checkOpener(target) {
  const visible=await target.evaluate(async el=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const {left,top,width,height}=el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(left+width/2,top+height/2));
  });
  assert.ok(visible,'The expanded month button should remain visible');
}

async function run() {
  const {zero}=await import('./fixtures.mjs');
  const {STORE_KEY}=await import('../src/ui/scenarioStore.js');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page=await browser.newPage({viewport:{width:1536,height:780},reducedMotion:'reduce'});
    page.setDefaultTimeout(12000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('http://localhost/**',route=>{
      const path=new URL(route.request().url()).pathname;
      return route.fulfill({path:(process.env.CALENDAR_BUILD || 'dist')+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    const inputs={...zero,projectionStartYear:2027,planThroughAge:72,baseExpenses:64000,balanceCash:2000000,
      expenseYear:2027,expenseMonth:2,expenseAmount:1500};
    const store={version:1,activeScenarioId:'test',scenarios:[{id:'test',name:'Calendar test',inputs}]};
    await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[STORE_KEY,store]);
    await page.reload();
    await openPlannerPage(page,'Spending','Edit my plan');
    const budget=page.locator('details[data-settings-title="Your budget month by month"]');
    await budget.locator('summary').click();
    await budget.getByLabel('Budget year').selectOption('2027');
    const calendar=budget.locator('.mc-calendar');
    const jan=button(calendar,'January details');
    const feb=button(calendar,'February details');
    const detail=calendar.locator('[data-month-detail]');
    const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),STORE_KEY);
    const previous=await saved();
    assert.match(await budget.innerText(),/Future dollars/);
    assert.equal(await calendar.getByRole('columnheader').count(),6);
    assert.equal(await calendar.locator('[data-budget-month]').count(),12);
    await jan.press('Enter');
    assert.equal(await jan.getAttribute('aria-expanded'),'true');
    assert.equal(await jan.getAttribute('data-trail-location'),'Monthly budget, January 2027');
    assert.equal(await detail.count(),1);
    assert.match(await detail.innerText(),/\$5,333\.33 in bills/);
    assert.match(await detail.innerText(),/unrounded monthly amounts/);
    assert.equal(await detail.locator('[data-month-topic]').count(),5);
    await feb.press('Space');
    assert.equal(await jan.getAttribute('aria-expanded'),'false');
    assert.equal(await detail.count(),1);
    assert.match(await detail.innerText(),/One-time cost/);
    assert.match(await detail.innerText(),/\$6,833\.33 in bills/);
    assert.match(await detail.innerText(),/\$12,166\.67/);
    await checkOpener(feb);
    assert.ok(await detail.locator('.mc-item').evaluateAll(items=>items.every(item=>{
      const source=item.querySelector('button');
      const amount=item.querySelector('dd').getBoundingClientRect();
      return !source || (source.getBoundingClientRect().top<amount.bottom && source.getBoundingClientRect().bottom>amount.top);
    })),'Keep desktop source links on the same line as their amounts');
    await capture(feb,'calendar-desktop');
    const dialog=page.locator('dialog.planner-tool[open]');
    const cost=dialog.locator('[data-cost-field="expenseAmount"] input');
    const returned=()=>page.waitForFunction(()=>document.activeElement?.dataset.budgetMonth==='2');
    await button(detail,'Edit one-time cost').click();
    await cost.fill('2500');
    await button(dialog,'Cancel').click();
    await returned();
    assert.match(await detail.innerText(),/\$6,833\.33 in bills/);
    assert.match(await detail.getByRole('status').innerText(),/Canceled/);
    await button(detail,'Edit one-time cost').click();
    await cost.fill('2500');
    await button(dialog,'Apply and return to February 2027').click();
    await returned();
    assert.match(await detail.innerText(),/\$7,833\.33 in bills/);
    assert.match(await detail.innerText(),/\$13,166\.67/);
    assert.match(await detail.getByRole('status').innerText(),/Previously \$6,833\.33 needed.*Now \$7,833\.33 needed/);
    await button(detail,'Edit withholding').click();
    await dialog.locator('[data-cost-field="withholding"] input').waitFor();
    await page.keyboard.press('Escape');
    await returned();
    await button(detail,'Review income dates').click();
    await dialog.getByText('Yearly salary before tax',{exact:false}).first().waitFor();
    await button(dialog,'Cancel').click();
    await returned();
    assert.deepEqual(await saved(),previous);
    await budget.getByLabel('Budget year').selectOption('2028');
    assert.equal(await detail.count(),0);
    await jan.press('Enter');
    assert.match(await detail.innerText(),/January 2028/);
    assert.doesNotMatch(await detail.innerText(),/One-time cost/);
    await page.setViewportSize({width:375,height:812});
    await page.evaluate(()=>document.documentElement.style.fontSize='125%');
    await jan.scrollIntoViewIfNeeded();
    assert.ok(await calendar.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Phone calendar must fit');
    assert.ok(await calendar.locator('.mc-column').first().isVisible(),'Phone rows need visible column labels');
    await button(calendar,'February details').click();
    await checkOpener(feb);
    await jan.click();
    await checkOpener(jan);
    await capture(jan,'calendar-phone');
    await button(detail,'Edit annual amount').click();
    await dialog.getByRole('spinbutton').fill('84000');
    await button(dialog,'Apply and return to January 2028').click();
    assert.match(await detail.innerText(),/\$7,000\.00 in bills/);
    assert.deepEqual(await saved(),previous);
    await jan.press('Enter');
    assert.equal(await detail.count(),0);
    assert.deepEqual(errors,[]);
    console.log('Monthly calendar · desktop, phone, keyboard, rounding, source apply, cancel and saved original passed');
  } finally {await browser.close();}
}

run().catch(error=>{console.error(error);process.exitCode=1;});
