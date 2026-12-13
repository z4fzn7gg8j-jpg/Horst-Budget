/* Run with byu/tools/serve-rehearsal.py on port 8742. Playwright Chromium only. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[393,852],[568,320],[844,390],[768,1024]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
   await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
   await page.goto('http://127.0.0.1:8742/byu/?arcade=1');
   await page.getByRole('button',{name:'Cougar Tail Chase',exact:true}).tap();
   const pad=page.locator('.arcade-pad button');
   assert.equal(await pad.count(),4);
   for(const b of await pad.all()){
    const d=await b.evaluate(e=>{const p=e.getBoundingClientRect();return [p.width,p.height,parseFloat(getComputedStyle(e).fontSize),p.left,p.right]});
    assert.ok(d[0]>=56&&d[1]>=56&&d[2]>=30&&d[3]>=0&&d[4]<=width,d.join(','));
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   await page.locator('.arcade-down').tap();
   await page.getByRole('button',{name:'Exit',exact:true}).tap();
   await page.getByRole('heading',{name:'Cosmo Arcade'}).waitFor();
   await page.close();
  }
  console.log('PASS: oversize arrows on small phones, portrait and landscape phones, iPad; no horizontal overflow or exit overlap.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
