// Run with Playwright on NODE_PATH after npm run build. No live plan data.
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {openPlannerPage, openPageSection, openSection} = require('./menu-helpers.cjs');

async function check() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const [width,height] of [[1536,780],[1366,812],[1440,1100],[375,812]]) {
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
      const activate = async (nav,name)=>{
        const button = nav.getByRole('button',{name,exact:true});
        await button.press('Enter');
        await button.and(page.locator('[aria-current=page]')).waitFor();
        await page.locator('.overview-heading h2:focus').waitFor();
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      };
      const plan = page.locator('#settings-export-textarea');
      const initial = await plan.inputValue();
      const paths = ['Summary','Financial timeline','Portfolio over time','Year by year'];
      assert.deepEqual(await views.getByRole('button').allTextContents(),paths);
      const [summary,timeline,portfolio,years] = paths;
      if (width===1536) {
        await page.evaluate(()=>document.fonts.ready);
        const [title,dollars] = await Promise.all(['.overview-heading h2','.dollar-switch'].map(name=>page.locator(name+':visible').boundingBox()));
        assert.ok(Math.abs(title.y+title.height/2-dollars.y-dollars.height/2)<2,'Keep the page tools in the title row on a laptop');
      }
      await activate(views,years);
      const year = page.locator('.year-inspector h2');
      await page.locator('.year-inspector').getByRole('button',{name:/^Next year/}).click();
      const selected = await year.innerText();
      const ordinaryYear=selected.match(/\d{4}/)[0];
      await activate(views,portfolio);
      assert.equal(await page.getByLabel('Portfolio over time year',{exact:true}).inputValue(),ordinaryYear);
      await openPageSection(page,'Balances for the selected year');
      await page.locator('.portfolio-chart .selected-accounts:focus').waitFor();
      await activate(views,timeline);
      const chosen=page.locator('.tl-now');
      assert.match(await chosen.innerText(),/No milestones this year/);
      const review=chosen.locator('button');
      assert.ok((await review.innerText()).includes(ordinaryYear));
      await review.press('Enter');
      await year.waitFor();
      assert.equal(await year.innerText(),selected);
      await activate(views,timeline);
      await activate(views,summary);
      await activate(views,years);
      assert.equal(await year.innerText(),selected);
      await activate(views,timeline);
      await page.locator('.tl-row').filter({hasText:'Retirement'}).first().locator('.tl-plate').press('Enter');
      assert.match(await chosen.innerText(),/Retirement/);
      assert.doesNotMatch(await chosen.innerText(),/No milestones this year/);
      await activate(views,summary);
      await activate(views,years);
      await page.locator('.return-back').click();
      await page.locator('.workspace-plan :is(.outlook-main,.phone-answer)').waitFor();
      await openPlannerPage(page,'Accounts & contributions','Edit my plan');
      const heading=title=>page.locator('[data-settings-title="'+title+'"] .section-heading > h3:focus');
      // On a phone the open section has the screen to itself, so go back to its list first.
      const leaveSection=async()=>{ if (width===375) await page.locator('.section-back:visible').click(); };
      await page.locator('.accounts-view').getByRole('button',{name:/Edit cash reserve and withdrawal order/}).press('Enter');
      await heading('Cash reserve and withdrawal order').waitFor();
      await leaveSection();
      // The balances and the form that changes them are two tabs, in the same place on both pages.
      const accountViews = page.getByRole('navigation',{name:'Account views'});
      const place = ()=>accountViews.evaluate(el=>{ const {left,top}=el.getBoundingClientRect(); return [left,top+scrollY].map(Math.round); });
      await activate(accountViews,'Your accounts');
      const before = await place();
      await activate(accountViews,'Edit balances & contributions');
      assert.deepEqual(await place(),before);
      // Each row reads out its value. The section then explains what belongs in it.
      const topics={'Cash and brokerage accounts':/brokerage/i,'Retirement accounts and HSA':/workplace plan, IRA/i,
        'Cash reserve and withdrawal order':/cash to set aside/i,'Workplace and HSA contributions':/employer match/i,
        'Additional contributions and account rules':/IRA and brokerage/i};
      const rows=page.locator('.section-list .section-row:visible');
      assert.deepEqual(await rows.evaluateAll(list=>list.map(row=>row.dataset.sectionRow)),Object.keys(topics));
      for (const [title,topic] of Object.entries(topics)) {
        assert.ok(await page.locator('[data-section-row="'+title+'"]').evaluate(row=>{
          const value=row.querySelector('.section-value');
          return row.getAttribute('aria-describedby').split(' ').includes(value.id) && value.scrollWidth<=value.clientWidth+1;
        }));
        const section=await openSection(page,title);
        await heading(title).waitFor();
        assert.match(await section.locator('.section-heading + p').innerText(),topic);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      }
      await page.keyboard.press('Escape');
      await page.locator('[data-section-row="Additional contributions and account rules"]:focus').waitFor();
      await openPageSection(page,'Cash and brokerage accounts');
      await heading('Cash and brokerage accounts').waitFor();
      await leaveSection();
      await activate(accountViews,'Your accounts');
      await page.locator('.accounts-view').waitFor();
      const sidebar = page.locator('#planner-sidebar');
      const expectHealthcare = async (target=heading('Healthcare in retirement')) => {
        await target.waitFor();
        await sidebar.locator('[aria-current=page][aria-label="Enter healthcare costs"]').waitFor({state:'attached'});
        assert.equal(await sidebar.locator('[aria-current=page]').count(),1);
      };
      await openPlannerPage(page,'Enter healthcare costs','Edit my plan');
      await expectHealthcare();
      await leaveSection();
      await openPageSection(page,'Everyday costs in retirement');
      await sidebar.locator('[aria-current=page][aria-label="Spending"]').waitFor({state:'attached'});
      // The way to change these costs sits with the page's own controls.
      await openPlannerPage(page,'Tax, Roth & HSA settings','Edit my plan');
      await (await openSection(page,'HSA eligibility')).getByRole('button',{name:'Enter healthcare costs'}).click();
      await expectHealthcare(page.locator('[data-review-field=healthcarePre65] input:focus'));
      await openPlannerPage(page,'Projected healthcare costs','Tax & healthcare projections');
      await page.getByRole('button',{name:'Edit healthcare costs and Medicare start date'}).click();
      await expectHealthcare();
      // Intercept the print call in this isolated page. No job is submitted.
      await page.evaluate(()=>{window.print=()=>{
        document.body.dataset.printed=document.querySelector('.planner-workspace').className;
      };});
      // Phones list Print under On this page.
      await leaveSection();
      if (width===375) await openPageSection(page,'Print summary');
      else await page.locator('.page-navigation .save-pdf').click();
      await page.locator('body[data-printed~="workspace-plan"] .workspace-settings '
        +(width===375 ? '.page-sections > button' : '.save-pdf')+':focus').waitFor();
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
