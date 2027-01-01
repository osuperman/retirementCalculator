// A new person answers a few questions and gets a first answer before the full setup.
// Fictional numbers only. Set DIST to test a build in another folder.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const dist = process.env.DIST || 'dist';

async function check() {
  const {STORE_KEY} = await import('../src/ui/scenarioStore.js');
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors = [];
  async function open(viewport) {
    const phone = viewport.width<700;
    const page = await browser.newPage({viewport,isMobile:phone,hasTouch:phone,reducedMotion:'reduce'});
    page.setDefaultTimeout(15000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{
      const url = new URL(r.request().url());
      return url.host==='localhost' ? r.fulfill({path:dist+(url.pathname==='/'?'/index.html':url.pathname)}) : r.abort();
    });
    await page.goto('http://localhost/');
    await page.locator('.start-page').waitFor();
    const fill = async values=>{for (const [name,value] of Object.entries(values)) await page.locator('[name="'+name+'"]').fill(String(value));};
    return {page,fill,press:name=>page.getByRole('button',{name,exact:true}).click(),
      // Focus moves on the next frame, after the errors show.
      focused:name=>page.waitForFunction(name=>document.activeElement.name===name,name),
      headline:page.locator('.overview-heading'),
      wide:()=>page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)};
  }
  const ages = {primarycurrentAge:45,primaryretirementAge:65,primaryplanThroughAge:90};
  const money = {primarysavings:'$300,000',primarypay:'90,000',primarysaving:'15000',primarysocial:'28000',spending:'55000'};

  async function single() {
    const {page,fill,press,focused,headline} = await open({width:1430,height:732});
    await fill(ages);
    // Each blank is named, and the first one gets the keyboard.
    await press('See my first answer');
    await page.getByText('Enter an amount, or 0 if you have none.').first().waitFor();
    assert.equal(await page.getByText('Enter an amount, or 0 if you have none.').count(),4);
    await focused('primarysavings');
    await fill({...money,primarysaving:'95000'});
    await press('See my first answer');
    await page.getByText('Enter yearly saving that is no more than the pay it comes from.').waitFor();
    assert.equal(await page.locator('[name=primarysavings]').inputValue(),'$300,000');
    await fill({primarysaving:'15000',spending:'0'});
    await press('See my first answer');
    await focused('spending');
    await fill(money);
    await press('See my first answer');
    await headline.waitFor();
    // The answer fits on the first screen, ahead of the guide.
    const box = await page.getByRole('heading',{name:/expenses|money|savings|short/i}).first().boundingBox();
    assert.ok(box.y+box.height<732,'The first answer must show without scrolling: '+JSON.stringify(box));
    await page.getByText(/This is a rough first answer/).waitFor();
    await page.getByRole('button',{name:'Start with Basics',exact:true}).waitFor();
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),STORE_KEY),null,'A first answer is not saved until the person saves it');
    // The numbers are in the ordinary fields.
    await press('Start with Basics');
    assert.equal(await page.getByText(/This is a rough first answer/).count(),0);
    assert.equal(await page.getByLabel('Age now',{exact:true}).first().inputValue(),'45');
    await press('Save plan');
    await page.getByRole('dialog').getByRole('textbox').first().fill('Example');
    await page.getByRole('dialog').getByRole('textbox').first().press('Enter');
    await page.waitForFunction(key=>localStorage.getItem(key),STORE_KEY);
    const saved = await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).scenarios[0].inputs,STORE_KEY);
    assert.deepEqual([saved.balance401k,saved.salaryIncome,saved.contrib401k,saved.ssIncome,saved.baseExpenses],[300000,90000,15000,28000,55000]);
    await page.close();
  }

  async function detailed() {
    const {page,fill,press} = await open({width:1536,height:780});
    await fill(ages);
    await press('Continue to Basics');
    await page.getByRole('button',{name:/Mark Basics reviewed and continue/}).waitFor();
    assert.equal(await page.getByText(/This is a rough first answer/).count(),0);
    await page.close();
  }

  async function couple() {
    const {page,fill,press,headline,wide} = await open({width:390,height:844});
    await press('Married couple');
    await fill({...ages,...money,spousecurrentAge:70,spouseretirementAge:66,spouseplanThroughAge:92,spousesavings:'120000',spousesocial:'20000',spending:'80000'});
    assert.equal(await wide(),false);
    // The spouse is retired, so blank pay and saving are fine.
    await press('See my first answer');
    await headline.waitFor();
    assert.equal(await wide(),false);
    await page.close();
  }

  try {
    await Promise.all([single(),detailed(),couple()]);
    assert.deepEqual(errors,[]);
    console.log('First answer: blanks, mistakes, result, save, detailed setup and couple passed.');
  } finally { await browser.close(); }
}
check().catch(error=>{console.error(error);process.exit(1);});
