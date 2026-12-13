/* With serve-rehearsal.py running; uses only the local offline website. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const origin=process.env.REVIEW_SITE||'http://127.0.0.1:8742';
  assert.ok(['127.0.0.1','localhost'].includes(new URL(origin).hostname));
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const lobby=origin+'/byu/?view=guest';
  await page.goto(lobby);
  const cards=page.locator('#guestArcadeModes .arcade-poster');
  const titles=await cards.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')));
  assert.deepEqual(titles,['Cosmo Run','End Zone Dash','Cougar Tail Chase','Call the Drive','Explore the Stadium']);
  assert.ok(await cards.evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).backgroundImage.includes('.webp'))));
  assert.equal(await page.getByText('Practice on this device',{exact:true}).count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator('#guestName').fill('Cougar Test');
  for(const [title,route] of [['Call the Drive','break'],['Explore the Stadium','archive']]){
   await page.getByRole('link',{name:title,exact:true}).tap();
   await page.waitForURL('**/byu/'+route+'/');
   await page.waitForFunction(()=>document.querySelector('h1')?.textContent?.trim());
   if(route==='archive')assert.equal(await page.getByRole('heading',{name:'Stadium Archive',exact:true}).count(),1);
   assert.equal(await page.evaluate(()=>sessionStorage.getItem('byu-guest-name')),'Cougar Test');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.goto(lobby);
  }
  console.log('PASS: five photo-backed mobile arcade cards; Call the Drive and the original Stadium Archive open directly without a QR.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
