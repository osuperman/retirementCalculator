// Every page header keeps each control in one place. Run after npm run build.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { openPlannerPage } = require('./menu-helpers.cjs');

const controls = {
  back:'.return-back', recent:'.return-current', title:'.overview-heading h2', views:'.plan-views',
  explain:'.explain-tool', sections:'.page-sections > button', print:'.page-navigation .save-pdf',
  dollars:'.page-navigation .dollar-switch',
};

async function check({name,width,height,touch,quick,size}) {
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
    if (size) await page.addInitScript(size=>localStorage.setItem('retirement-reading-v1',JSON.stringify({size})),size);
    await page.goto('http://localhost/');
    await page.getByText(/Explore the sample plan/).first().click();
    await page.locator('.overview-heading').waitFor();
    await page.evaluate(()=>document.fonts.ready);
    if (quick) await openPlannerPage(page,'Quick edits');
    const seen = {};
    const visit = async (label,open)=>{
      await open();
      // A link to one section opens it on its own screen on a phone. Its page header is one step back.
      const back = page.locator('.section-back:visible');
      if (await back.count()) await back.click();
      await page.locator('.overview-heading h2').filter({hasText:label}).waitFor();
      const boxes = await page.evaluate(controls=>{
        window.scrollTo(0,0);
        return Object.fromEntries(Object.entries(controls).flatMap(([key,selector])=>{
          const el = [...document.querySelectorAll(selector)].find(node=>node.checkVisibility({visibilityProperty:true}));
          if (!el) return [];
          const {left,top,height} = el.getBoundingClientRect();
          // A title of one or two lines shares the middle of the 48px row, and a third line runs below it.
          return [[key,[Math.round(left),Math.round(key==='title'?top+Math.min(height,48)/2:top)]]];
        }));
      },controls);
      for (const key of ['back','recent','title']) assert.ok(boxes[key],label+' needs '+key);
      const hidden = await page.evaluate(()=>{
        window.scrollTo(0,document.documentElement.scrollHeight);
        return ['.return-back','.return-forward','.return-current'].filter(selector=>{
          const {left,right,top,bottom} = document.querySelector(selector).getBoundingClientRect();
          return top<0 || left<0 || bottom>innerHeight || right>innerWidth;
        });
      });
      assert.deepEqual(hidden,[],`${name}: ${label} scrolls the history controls off the screen`);
      // Larger text wraps the header differently from page to page.
      if (size) return;
      for (const [key,box] of Object.entries(boxes)) {
        seen[key] ??= {box,label};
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
      if (item.tab==='accounts') await visit('Edit balances & contributions',()=>page.locator('.plan-views').getByRole('button',{name:'Edit balances & contributions',exact:true}).click());
    }
    if (quick) assert.ok(await page.locator('.changes-heading').isVisible(),'Quick edits stays open from page to page');
    if (!size) assert.ok(Object.keys(seen).length>=(touch?5:8),'Found '+Object.keys(seen));
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
}

Promise.all([
  {name:'Laptop',width:1536,height:780},
  {name:'Small laptop',width:1366,height:768},
  {name:'Laptop with Quick edits',width:1536,height:780,quick:true},
  {name:'Phone',width:390,height:844,touch:true},
  {name:'Small phone',width:360,height:740,touch:true},
  {name:'Laptop with larger text',width:1430,height:732,size:'large'},
].map(check)).then(()=>console.log('Every header control keeps one position on every page, and the history controls stay on screen.'))
  .catch(error=>{ console.error(error); process.exitCode=1; });
