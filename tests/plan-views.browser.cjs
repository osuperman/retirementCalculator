// Run with Playwright on NODE_PATH after npm run build. No live plan data.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {openPlannerPage, openPageSection} = require('./menu-helpers.cjs');

async function check() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const [width,height] of [[1366,812],[1440,1100],[375,812]]) {
      const page = await browser.newPage({viewport:{width,height}});
      const errors = [];
      page.on('pageerror',error=>errors.push(error.message));
      page.setDefaultTimeout(9000);
      await page.route('http://localhost/**',route=>{
        const path = new URL(route.request().url()).pathname;
        return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
      });
      await page.goto('http://localhost/');
      await page.getByText(/Explore the sample plan/).first().click();
      const views = page.getByRole('navigation',{name:'Plan views'});
      const accounts = page.getByRole('navigation',{name:'Account views'});
      const activate = async (nav,name)=>{
        const button = nav.getByRole('button',{name,exact:true});
        await button.press('Enter');
        await button.and(page.locator('[aria-current=page]')).waitFor();
        await page.locator('.overview-heading h2:focus').waitFor();
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      };
      const plan = page.locator('#settings-export-textarea');
      const initial = await plan.inputValue();
      const paths = ['Summary','Financial timeline','Year by year'];
      assert.deepEqual(await views.getByRole('button').allTextContents(),paths);
      await activate(views,paths[2]);
      const year = page.locator('.year-inspector h2');
      await page.locator('.year-tools button').last().click();
      const selected = await year.innerText();
      await activate(views,paths[1]);
      const ordinaryYear=selected.match(/\d{4}/)[0];
      const date=page.locator('.tl-dates [aria-pressed=true]');
      assert.match(await date.innerText(),/No milestones this year/);
      assert.ok((await date.innerText()).includes(ordinaryYear));
      const review=page.locator('.tl-selected button');
      assert.ok((await review.innerText()).includes(ordinaryYear));
      await review.press('Enter');
      await year.waitFor();
      assert.equal(await year.innerText(),selected);
      await activate(views,paths[1]);
      await activate(views,paths[0]);
      await activate(views,paths[2]);
      assert.equal(await year.innerText(),selected);
      await activate(views,paths[1]);
      await page.locator('.tl-dates button').filter({hasText:'Retirement'}).press('Enter');
      assert.match(await date.innerText(),/Retirement/);
      assert.equal(await page.locator('.tl-dates').getByText('No milestones this year').count(),0);
      await activate(views,paths[0]);
      await activate(views,paths[2]);
      await page.locator('.return-back').click();
      await page.locator('.workspace-plan .outlook-main').waitFor();
      await openPlannerPage(page,'Accounts & contributions','Edit my plan');
      const reserve=page.locator('[data-settings-title="Cash reserve and withdrawal order"]');
      await page.locator('.accounts-view').getByRole('button',{name:/Edit cash reserve and withdrawal order/}).press('Enter');
      await reserve.locator('[data-section-toggle][aria-expanded=true]:focus').waitFor();
      await activate(accounts,'Review balances');
      await activate(accounts,'Edit balances & contributions');
      const previews=page.locator('[data-settings-page=savings] .section-description');
      assert.equal(await previews.count(),4);
      for (const [index,topic] of [/brokerage/i,/cash to set aside/i,/employer match/i,/IRA and brokerage/i].entries()) {
        const preview=previews.nth(index);
        assert.ok(await preview.isVisible());
        assert.match(await preview.innerText(),topic);
        assert.ok(await preview.evaluate(el=>{
          const toggle=el.closest('button,summary');
          const descriptions=toggle.getAttribute('aria-describedby').split(' ');
          return descriptions.includes(el.id) && descriptions.includes(toggle.querySelector('.section-value').id) &&
            el.scrollWidth<=el.clientWidth+1 &&
            (toggle.tagName==='SUMMARY' ? !toggle.parentElement.open : toggle.getAttribute('aria-expanded')==='false');
        }));
      }
      await previews.last().click();
      await page.locator('details[data-settings-title="Additional contributions and account rules"][open] > summary').press('Space');
      await page.locator('details[data-settings-title="Additional contributions and account rules"]:not([open])').waitFor();
      await openPageSection(page,'Account balances');
      await page.locator('[data-settings-page=savings] :focus').waitFor();
      await activate(accounts,'Review balances');
      await page.locator('.accounts-view').waitFor();
      const sidebar = page.locator('#planner-sidebar');
      const expectHealthcare = async () => {
        await page.locator('.retirement-healthcare[open] > summary:focus').waitFor();
        await sidebar.locator('[aria-current=page][aria-label="Enter healthcare costs"]').waitFor({state:'attached'});
        assert.equal(await sidebar.locator('[aria-current=page]').count(),1);
      };
      await openPlannerPage(page,'Enter healthcare costs','Edit my plan');
      await expectHealthcare();
      await openPageSection(page,'Everyday costs in retirement');
      await sidebar.locator('[aria-current=page][aria-label="Spending"]').waitFor({state:'attached'});
      for (const [name,group] of [['Tax, Roth & HSA settings','Edit my plan'],['Projected healthcare costs','Tax & healthcare projections']]) {
        await openPlannerPage(page,name,group);
        await page.locator('.page-navigation').getByRole('button',{name:/Enter healthcare costs before and after Medicare starts/}).click();
        await expectHealthcare();
      }
      // Intercept the print call in this isolated page. No job is submitted.
      await page.evaluate(()=>{window.print=()=>{
        document.body.dataset.printed=document.querySelector('.planner-workspace').className;
      };});
      await page.locator('.page-navigation .save-pdf').click();
      await page.locator('body[data-printed~="workspace-plan"] .workspace-settings .save-pdf:focus').waitFor();
      await openPlannerPage(page,'Reports');
      await page.getByRole('button',{name:'Print or save PDF',exact:true}).click();
      await page.locator('body[data-printed~="workspace-reports"]').waitFor();
      await openPlannerPage(page,'Summary');
      assert.equal(await plan.inputValue(),initial);
      if (width===375) {
        await page.setViewportSize({width:320,height:600});
        await page.evaluate(()=>{
          document.documentElement.dataset.reading='extra';
          document.documentElement.dataset.space='true';
        });
        await page.locator('#planner-help-trigger').click();
        await page.getByRole('button',{name:'Guided',exact:true}).click();
        await openPlannerPage(page,'Spending','Edit my plan');
        await page.locator('.workspace-heading h2:focus').waitFor();
        await page.waitForFunction(()=>{
          const heading = document.activeElement.getBoundingClientRect();
          const top = document.querySelector('.planner-menu-toggle').getBoundingClientRect().bottom;
          const bottom = document.querySelector('.planner-actions .scroll-cue').getBoundingClientRect().top;
          return heading.top>=top && heading.bottom<bottom;
        });
      }
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
check().catch(error=>{ console.error(error); process.exitCode=1; });
