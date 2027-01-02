// Yearly spending in Quick edits, the dates list on Spending and the review link under a form.
// Fictional plans only. Set DIST to test a build in another folder.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage, openSection } = require('./menu-helpers.cjs');

const dist = process.env.DIST || 'dist';

async function check() {
  const {zero} = await import('./fixtures.mjs');
  const {STORE_KEY} = await import('../src/ui/scenarioStore.js');
  const plan = {...zero,projectionStartYear:2026,currentAge:50,retirementAge:60,planThroughAge:90,balanceCash:500000,balanceTaxable:800000,
    baseExpenses:50000,workingExpenses:50000,salaryIncome:90000,salaryConfirmed:true,ssIncome:30000,homeExpense:12000,
    mortgageBalance:60000,mortgageApr:0,mortgageMonths:60,saleYear:2040,saleProceeds:300000};
  const budget = {...plan,baseExpenses:36000,lifestyleBudget:{enabled:true,simpleAnnual:0,level:'desired',phases:[],
    items:[{label:'Groceries',essential:2000,desired:2000},{label:'Travel',essential:0,desired:1000,from:70}]}};
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors = [];
  async function open(inputs,viewport) {
    const phone = viewport.width<700;
    const page = await browser.newPage({viewport,isMobile:phone,hasTouch:phone,reducedMotion:'reduce'});
    page.setDefaultTimeout(15000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.setFixedTime(new Date(2026,5,15));
    await page.route('**/*',r=>{
      const url = new URL(r.request().url());
      return url.host==='localhost' ? r.fulfill({path:dist+(url.pathname==='/'?'/index.html':url.pathname)}) : r.abort();
    });
    await page.goto('http://localhost/');
    await page.evaluate(([key,inputs])=>localStorage.setItem(key,JSON.stringify(
      {version:1,activeScenarioId:'a',scenarios:[{id:'a',name:'Example',notes:'',inputs}]})),[STORE_KEY,inputs]);
    await page.reload();
    await page.locator('.overview-heading').waitFor();
    return {page,quick:page.locator('.quick-spending'),
      saved:()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs,STORE_KEY)};
  }

  async function amount() {
    const {page,quick,saved} = await open(plan,{width:1430,height:732});
    await openPlannerPage(page,'Quick edits');
    const field = quick.getByRole('spinbutton');
    assert.equal(await field.inputValue(),'50000');
    // A mistake is explained, and the plan keeps its last good amount.
    for (const wrong of ['0','-5','1200.5']) {
      await field.fill(wrong);
      await field.press('Tab');
      await quick.getByText('Enter a whole dollar amount above $0. We’ve kept $50,000 for now.').waitFor();
    }
    assert.equal(await page.getByText('Unsaved changes').count(),0);
    await field.fill('62000');
    await field.press('Tab');
    await page.getByText('Unsaved changes').first().waitFor();
    assert.equal(await quick.getByText(/We’ve kept/).count(),0);
    assert.match(await page.locator('.spending-fold > summary').innerText(),/\$62,000 a year/);
    assert.equal((await saved()).baseExpenses,50000,'Nothing is saved until the person saves');
    await page.getByRole('button',{name:'Save changes',exact:true}).click();
    await page.getByText('All changes saved').first().waitFor();
    assert.equal((await saved()).baseExpenses,62000);
    await quick.getByRole('button',{name:'Edit retirement costs in Spending'}).click();
    await page.locator('[data-settings-title="Everyday costs in retirement"]').waitFor();
    assert.equal(await page.locator('dialog[open]').count(),0,'The link opens the section, not a screen on top of it');
    await page.close();
  }

  // The link opens the place where categories are listed, and a phone shows that page and not the panel.
  async function categories(viewport) {
    const {page,quick} = await open(budget,viewport);
    await openPlannerPage(page,'Quick edits');
    // Groceries cost $2,000 a month from the start and travel waits until 70, so retirement starts at $24,000 a year.
    // Summary shows the same amount. Categories are edited where they are listed.
    assert.match(await quick.innerText(),/\$24,000, from your budget categories/);
    assert.match(await page.locator('.spending-fold > summary').innerText(),/\$24,000 a year/);
    assert.equal(await quick.getByRole('spinbutton').count(),0);
    await quick.getByRole('button',{name:'Edit categories in Spending'}).click();
    const section = page.locator('[data-settings-title="Everyday costs in retirement"]');
    await section.getByRole('button',{name:'Edit categories',exact:true}).filter({hasText:'2 categories'}).waitFor();
    assert.equal(await quick.isVisible(),viewport.width>1100);
    await page.close();
  }

  async function datesAndReview(viewport) {
    const {page} = await open(plan,viewport);
    await openPlannerPage(page,'Spending','Edit my plan');
    const dates = await openSection(page,'When these costs happen');
    assert.match(await page.locator('[data-section-row="When these costs happen"]').innerText(),/2 dates/);
    const rows = dates.getByRole('listitem');
    await rows.first().waitFor();
    // 60 payments from January 2026 end in 2030, at 54. The sale in 2040 comes at 64.
    const text = await rows.allInnerTexts();
    assert.ok(text.some(row=>/mortgage/i.test(row) && /\b54\b/.test(row)),JSON.stringify(text));
    assert.ok(text.some(row=>/^64\b[\s\S]*2040/.test(row)),JSON.stringify(text));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await rows.filter({hasText:'2040'}).getByRole('button',{name:/^Edit year/}).click();
    await page.waitForFunction(()=>document.activeElement.matches('input') && document.activeElement.value==='2040');
    const mark = page.getByRole('button',{name:'Mark Spending as reviewed',exact:true});
    assert.equal(await mark.evaluate(node=>node.className),'text-action');
    await mark.click();
    await page.getByText('1 of 6 pages reviewed').first().waitFor();
    await page.getByRole('button',{name:'Spending reviewed. Undo',exact:true}).click();
    await mark.waitFor();
    await page.close();
  }

  async function noDates() {
    const {page} = await open({...plan,homeExpense:0,mortgageBalance:0,mortgageMonths:0,saleYear:null,saleProceeds:0},{width:1430,height:732});
    await openPlannerPage(page,'Spending','Edit my plan');
    await page.getByRole('button',{name:'Open Financial timeline'}).first().waitFor();
    assert.equal(await page.locator('[data-section-row="When these costs happen"]').count(),0);
    await page.close();
  }

  try {
    await Promise.all([amount(),categories({width:1536,height:780}),categories({width:390,height:844}),datesAndReview({width:1430,height:732}),datesAndReview({width:390,height:844}),noDates()]);
    assert.deepEqual(errors,[]);
    console.log('Quick edits spending, dates and the review link passed.');
  } finally { await browser.close(); }
}
check().catch(error=>{console.error(error);process.exit(1);});
