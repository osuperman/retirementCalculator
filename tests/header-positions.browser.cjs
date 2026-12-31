// Every page header keeps each control in one place. Run after npm run build.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage } = require('./menu-helpers.cjs');

const controls = {
  back:'.return-back', recent:'.return-current', title:'.overview-heading h2', views:'.plan-views',
  explain:'.explain-tool', sections:'.page-sections > button', print:'.page-navigation .save-pdf',
  dollars:'.page-navigation .dollar-switch', action:'.page-views > button',
};

async function check({name,width,height,touch,quick}) {
  const { PLANNER_MENU } = await import('../src/ui/navigation.js');
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('http://localhost/**',route=>{
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({path:'dist'+(path==='/'?'/index.html':path)});
    });
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    await page.locator('.overview-heading').waitFor();
    await page.evaluate(()=>document.fonts.ready);
    if (quick) await openPlannerPage(page,'Quick edits');
    const seen = {};
    const visit = async (label,open)=>{
      await open();
      await page.locator('.overview-heading h2').filter({hasText:label}).waitFor();
      const boxes = await page.evaluate(controls=>{
        window.scrollTo(0,0);
        return Object.fromEntries(Object.entries(controls).flatMap(([key,selector])=>{
          const el = [...document.querySelectorAll(selector)].find(node=>node.checkVisibility({visibilityProperty:true}));
          if (!el) return [];
          const {left,right,top,height} = el.getBoundingClientRect();
          // The main button hangs from the right. A title of one or two lines shares the
          // middle of the 48px row, and a third line runs below it.
          return [[key,[Math.round(key==='action'?right:left),Math.round(key==='title'?top+Math.min(height,48)/2:top)]]];
        }));
      },controls);
      for (const key of ['back','recent','title']) assert.ok(boxes[key],label+' needs '+key);
      for (const [key,box] of Object.entries(boxes)) {
        seen[key] ??= {box,label};
        // The button sits lower only where the plan views share its row on a phone.
        const moved = box.map((n,i)=>Math.abs(n-seen[key].box[i]));
        assert.ok(Math.max(...moved)<=1,`${name}: ${key} moved between ${seen[key].label} ${seen[key].box} and ${label} ${box}`);
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' scrolls sideways');
    };
    for (const [group,items] of PLANNER_MENU) for (const item of items) {
      if (item.tab==='changes') continue;
      const menuName = item.tab==='history' ? /^Things to check/ : item.label;
      const title = item.section ? 'Spending' : item.label;
      await visit(title,()=>openPlannerPage(page,menuName,items.length>1 ? group : undefined));
      if (item.tab==='accounts') await visit('Edit balances & contributions',()=>page.locator('.page-views > .primary-action').click());
    }
    if (quick) assert.ok(await page.locator('.changes-heading').isVisible(),'Quick edits stays open from page to page');
    assert.ok(Object.keys(seen).length>=(touch?6:9),'Found '+Object.keys(seen));
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}

Promise.all([
  {name:'Laptop',width:1536,height:780},
  {name:'Small laptop',width:1366,height:768},
  {name:'Laptop with Quick edits',width:1536,height:780,quick:true},
  {name:'Phone',width:390,height:844,touch:true},
  {name:'Small phone',width:360,height:740,touch:true},
].map(check)).then(()=>console.log('Every header control keeps one position on every page.'))
  .catch(error=>{ console.error(error); process.exitCode=1; });
