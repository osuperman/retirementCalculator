// Exercise the production build using only local assets and fabricated plans.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');

async function run() {
  const {startPlan}=await import('../src/ui/startPlan.js');
  const {STORE_KEY}=await import('../src/ui/scenarioStore.js');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const problems=[];
  const ages={currentAge:60,retirementAge:65,planThroughAge:95};
  const joint=startPlan(ages,{...ages,currentAge:58});
  Object.assign(joint.couple.primary,{name:'Sam',ssAge:67,ssIncome:24000});
  Object.assign(joint.couple.spouse,{name:'Lee',ssAge:68,ssIncome:18000});
  const start=joint.couple.shared.projectionStartYear;
  try {
    for(const [mode,inputs] of [['sample',null],['couple',joint],['new',startPlan(ages)]]) {
      const p=await browser.newPage({viewport:{width:1366,height:850},reducedMotion:'reduce'});
      p.setDefaultTimeout(7000);
      p.on('pageerror',error=>problems.push(error.message));
      await p.route('http://localhost/**',route=>{
        const path=new URL(route.request().url()).pathname;
        return route.fulfill({path:(process.env.SEARCH_BUILD || 'dist')+(path==='/'?'/index.html':path)});
      });
      if (inputs) await p.addInitScript(([key,plan])=>{
        if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({
          version:1,activeScenarioId:'example',scenarios:[{id:'example',name:'Example',inputs:plan,isBase:false}],
        }));
      },[STORE_KEY,inputs]);
      await p.goto('http://localhost/');
      if (!inputs) await p.getByText(/Explore the sample plan/).first().click();
      const dialog=p.locator('.planner-search');
      const search=dialog.getByRole('combobox');
      const best=dialog.locator('.search-best [role=option]');
      const launch=p.locator('.search-launch').first();
      await launch.waitFor();
      const saved=()=>p.evaluate(key=>localStorage.getItem(key),STORE_KEY);
      const before=await saved();
      if (mode==='sample') {
        const cue=p.locator('.planner-actions .scroll-cue');
        await cue.waitFor();
        await p.evaluate(()=>document.fonts.ready);
        const compact=await cue.boundingBox();
        const sidebar=await p.locator('#planner-sidebar').boundingBox();
        assert.ok(compact.x>=sidebar.x && compact.x+compact.width<=sidebar.x+sidebar.width,
          'The compact page controls should stay in the menu column');
        assert.ok(compact.y>=sidebar.y+sidebar.height && compact.y+compact.height<=850,
          'The compact page controls should fit below the menu');
        await p.setViewportSize({width:1440,height:1100});
        await p.locator('.planner-app:not(.compact-layout)').waitFor();
        const start=await cue.boundingBox();
        const toolbar=await p.locator('.planner-actions').boundingBox();
        const content=await p.locator('.workspace-content').boundingBox();
        assert.ok(start.x>=content.x+content.width && start.x+start.width<=p.viewportSize().width);
        assert.ok(Math.abs(start.y+start.height/2-(toolbar.y+toolbar.height+p.viewportSize().height)/2)<1,
          'Page controls should be centered below the sticky toolbar in the right margin');
        await cue.getByText('Scroll down').click();
        await p.waitForFunction(()=>window.scrollY>100);
        await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
        await cue.getByText('End of page').waitFor();
        assert.ok(Math.abs((await cue.boundingBox()).y-start.y)<1,'Top should stay in place at the end of the page');
        await cue.getByRole('button',{name:'Back to top of page'}).press('Enter');
        await p.waitForFunction(()=>window.scrollY===0);
        for (const [width,height] of [[375,812],[800,480]]) {
          await p.setViewportSize({width,height});
          const mobile=await cue.boundingBox();
          const inset=height-mobile.y-mobile.height;
          assert.ok(Math.abs(mobile.x+mobile.width/2-width/2)<1 && inset>=0 && inset<=16,
            'Page controls should be centered at the bottom on narrow or short screens');
        }
        await p.setViewportSize({width:1366,height:850});
        await p.emulateMedia({media:'print'});
        assert.equal(await cue.isVisible(),false);
        await p.emulateMedia({media:'screen'});
      }
      const find=async q=>{
        if(!await search.isVisible()) await p.keyboard.press('Control+k');
        await search.fill(q);
      };
      await find('Save plan');
      await search.press('Enter');
      await p.locator(mode==='sample'?'.plan-save button:focus':'.save-state:focus').waitFor();
      assert.equal(await p.locator('dialog[open]').count(),0);
      assert.equal(await saved(),before);
      if (mode==='sample') {
        await find('market crash');
        assert.equal(await best.count(),2);
        assert.match(await best.first().innerText(),/Market crash & other setbacks/);
        assert.match(await best.nth(1).innerText(),/Simulate different markets/);
        await search.press('Enter');
        const loss=p.getByRole('checkbox',{name:'Market decline'});
        await loss.waitFor();
        assert.equal(await loss.isChecked(),true);
        assert.equal(await p.locator('.stress-results').count(),0);
        await find('What if markets fall?');
        await search.press('Enter');
        await p.getByRole('button',{name:'Run 500 market tests'}).waitFor();
        await find('Try changes');
        await search.press('Enter');
        await p.getByRole('heading',{name:'Quick edits'}).waitFor();
        await p.locator('.changes-heading button').click();
        await find('Beginner view');
        await search.press('Enter');
        await p.getByRole('button',{name:'Guided',exact:true}).waitFor();
        await p.keyboard.press('Escape');
        await find('Delete plan');
        await search.press('Enter');
        await p.getByRole('button',{name:'Delete plan',exact:true}).waitFor();
        await p.keyboard.press('Escape');
        assert.equal(await saved(),before);
      }
      const field=async (query,selector)=>{
        await find(query);
        await search.press('Enter');
        const el=p.locator(selector+':focus');
        await el.waitFor();
        assert.ok(await el.evaluate(input=>{
          const {x,y,width,height}=input.getBoundingClientRect();
          return document.elementFromPoint(x+width/2,y+height/2)===input;
        }),query+' focused field is obscured');
      };
      await find('soc');
      assert.match(await best.first().innerText(),/Change when Social Security starts/);
      await search.fill('Social Security');
      if (mode==='sample') {
        const position=await p.evaluate(()=>window.scrollY);
        await dialog.getByText('More results',{exact:false}).click();
        await p.waitForFunction(()=>document.querySelector('.search-results').scrollTop>0);
        assert.equal(await p.evaluate(()=>window.scrollY),position);
        await dialog.getByRole('button',{name:'Top of search results'}).click();
        await p.waitForFunction(()=>document.querySelector('.search-results').scrollTop===0);
        await search.fill('SS start year');
        await dialog.locator('.scroll-cue').waitFor({state:'hidden'});
        await search.fill('Social Security');
      }
      await search.press('ArrowDown');
      const active=await search.getAttribute('aria-activedescendant');
      assert.ok(await dialog.locator('[role=option][aria-selected=true]').evaluate((el,id)=>el.id===id,active));
      await search.press('ArrowUp');
      assert.equal(await best.first().getAttribute('aria-selected'),'true');
      const review=dialog.getByRole('button',{name:/^Review your projections/});
      await review.click();
      assert.equal(await review.getAttribute('aria-expanded'),'true');
      assert.ok(await dialog.locator('.search-review [aria-selected=true]').count());
      await review.click();
      assert.equal(await review.getAttribute('aria-expanded'),'false');
      await dialog.getByRole('button',{name:/Show all .*Change your plan/}).click();
      assert.ok(await dialog.locator('.search-edit [role=option]').count()>3);
      await find('social securty');
      await dialog.getByRole('button',{name:'social security',exact:true}).first().click();
      assert.match(await best.first().innerText(),/Social Security starts/);
      await search.press('Escape');
      await dialog.waitFor({state:'hidden'});
      assert.equal(await saved(),before);
      for (const width of [375,320,680,1366]) {
        await p.setViewportSize({width,height:width===680?425:820});
        await find('Social Security');
        assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1 &&
          [...el.querySelectorAll('[role=option]')].every(row=>row.scrollWidth<=row.clientWidth+1)));
        await search.press('Escape');
      }
      await p.setViewportSize({width:375,height:810});
      const health=p.locator('[data-settings-title="Healthcare in retirement"]');
      const medicare=p.locator('[data-settings-title="Medicare start, HSA and Marketplace help"]');
      const year='label[data-search-key=ssYear] + div input';
      const age='label[data-search-key=ssAge] + div input';
      if (mode==='couple') {
        await find('Social Security');
        assert.equal(await best.count(),2);
        assert.match(await best.nth(0).innerText(),/Sam.*starts/);
        assert.match(await best.nth(1).innerText(),/Lee.*starts/);
        await field("wife's SS",'[data-search-owner=spouse] '+year);
        assert.equal(await p.locator('input:focus').inputValue(),String(start+10));
        await field('Sam Social Security age','[data-search-owner=primary] '+age);
        await field('Lee Medicare year','[data-review-owner=spouse] [data-review-field=medicareStartYear] input');
        await find('healthcare');
        assert.equal(await best.count(),2);
        assert.match(await best.first().innerText(),/Projected healthcare costs/);
        assert.match(await best.nth(1).innerText(),/Enter healthcare costs/);
        await best.nth(1).click();
        await health.locator('.section-heading > h3:focus').waitFor();
        await find('Where do I set my healthcare requirements?');
        assert.match(await best.first().innerText(),/Enter healthcare costs/);
        await search.press('Enter');
        await health.locator('.section-heading > h3:focus').waitFor();
        await find('health insurance');
        assert.equal(await dialog.locator('.search-edit [role=option] strong').filter({hasText:'healthcare costs'}).count(),4);
        await field('Sam pre-Medicare','.retirement-healthcare [data-review-owner=primary] [data-review-field=healthcarePre65] input');
        await field('Lee Medicare premiums','.retirement-healthcare [data-review-owner=spouse] [data-review-field=healthcarePost65] input');
        await field('Lee pre-Medicare premiums','.retirement-healthcare [data-review-owner=spouse] [data-review-field=healthcarePre65] input');
        await field('Sam medical costs after Medicare','.retirement-healthcare [data-review-owner=primary] [data-review-field=healthcarePost65] input');
        await field('Lee HSA payments','[data-review-owner=spouse] [data-review-field=hsaQualifiedExpenses] input');
        await field('ACA subsidy','[data-review-owner=shared] [data-review-field=useAcaSubsidyEstimate] input');
        assert.equal(await saved(),before);
      } else {
        await field('Social Security',year);
        const originalYear=Number(await p.locator(year).inputValue());
        const originalAge=Number(await p.locator(age).inputValue());
        await p.locator(year).fill('20');
        assert.equal(await p.locator(age).inputValue(),String(originalAge));
        await p.locator(year).blur();
        assert.equal(await p.locator(year).inputValue(),String(originalYear));
        await p.locator(year).fill(String(originalYear-originalAge+66));
        assert.equal(await p.locator(age).inputValue(),'66');
        await field('SS age',age);
        await p.locator(age).fill('');
        await p.locator(age).fill('65');
        assert.equal(await p.locator(year).inputValue(),String(originalYear-originalAge+65));
        await find('Social Security');
        assert.match(await best.innerText(),/age 65/i);
        await field('SS start month','[data-review-field=ssClaimMonth] input');
        await field('mortgage rate','[data-cost-field=mortgageApr] input');
        await field('Social Security amount','[data-settings-title="Social Security"] input');
        assert.match(await p.locator('input:focus').evaluate(el=>el.labels[0].textContent),/Yearly Social Security/);
        if (mode==='new') {
          await find('how do I estimate healthcare costs');
          await search.press('Enter');
          await health.locator('.healthcare-example[open] > summary:focus').waitFor();
          const cost=key=>'.retirement-healthcare [data-review-field='+key+'] input';
          const pre=cost('healthcarePre65'),post=cost('healthcarePost65');
          const date=cost('medicareStartYear');
          const month='.retirement-healthcare [data-review-field=medicareStartMonth] select';
          await field('pre-Medicare healthcare costs',pre);
          assert.equal(await p.locator(pre).inputValue(),'');
          assert.match(await health.innerText(),/You can skip this amount/);
          await field('when does Medicare take over',date);
          await p.locator(date).fill('20');
          await p.locator(date).press('Tab');
          assert.equal(await p.locator(date).inputValue(),'');
          await p.locator(date).fill(String(start+6));
          await field('Medicare start month',month);
          await p.locator(month).selectOption({label:'July'});
          const split='6 months before Medicare and 6 months with Medicare';
          assert.ok((await medicare.locator('.section-heading').innerText()).includes('July '+(start+6)));
          await field('COBRA premiums',pre);
          await health.getByText(split,{exact:false}).waitFor();
          assert.doesNotMatch(await health.innerText(),/You can skip this amount/);
          await p.locator(pre).fill('12000');
          await field('Yearly healthcare costs from Medicare enrollment',post);
          await p.locator(post).fill('6000');
          await p.locator(post).press('Tab');
          await find('Medicare premiums');
          assert.match(await best.innerText(),/6,000 a year/);
          assert.ok((await best.innerText()).includes('July '+(start+6)));
          await search.press('Escape');
          await find('Save changes');
          await search.press('Enter');
          await p.locator('.plan-save button:focus').filter({hasText:'Save changes'}).waitFor();
          assert.equal(await saved(),before);
          await p.keyboard.press('Enter');
          await p.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs.ssAge===65,STORE_KEY);
          assert.ok(!Object.hasOwn(JSON.parse(await saved()).scenarios[0].inputs,'ssYear'));
          await p.reload();
          await launch.waitFor();
          await field('SS',year);
          assert.equal(await p.locator(year).inputValue(),String(originalYear-originalAge+65));
          await field('Medicare start month',month);
          assert.equal(await p.locator(month).inputValue(),'7');
          assert.equal(await p.locator(date).inputValue(),String(start+6));
          assert.equal(await p.locator(pre).inputValue(),'12000');
          assert.equal(await p.locator(post).inputValue(),'6000');
          await p.locator(date).fill('');
          await p.locator(date).press('Tab');
          assert.ok((await medicare.innerText()).includes('July '+(start+5)));
          assert.equal(await medicare.getByText(/Please enter a whole number/).count(),0);
        }
      }
      console.log(mode+' search, keyboard, layout and field navigation passed');
      await p.close();
    }
    assert.deepEqual(problems,[]);
  } finally {await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
