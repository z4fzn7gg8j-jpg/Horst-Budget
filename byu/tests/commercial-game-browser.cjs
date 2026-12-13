/* Exercises the couch commercial game in Chromium without network requests. */
const { chromium }=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'), base='https://stadium-review.test';
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.mp3':'audio/mpeg'};
async function main(){
 const browser=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM||undefined,args:['--no-sandbox']});
 const seen=[],errors=[];
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin!==base)return route.abort();
   if(u.pathname==='/mock'){
    const body=route.request().postDataJSON();seen.push(body);
    return route.fulfill({json:{messages:[]}});
   }
   if(u.pathname==='/byu/relay-config.js')return route.fulfill({contentType:'text/javascript',body:"window.BYU_RELAY_CONFIG={enabled:true,endpoint:'/mock',publishableKey:'test-only'};"});
   if(!u.pathname.startsWith('/byu/'))return route.abort();
   const file=path.resolve(root,'.'+u.pathname,u.pathname.endsWith('/')?'index.html':'');
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
   return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
  });
  context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  const page=await context.newPage();
  await page.addInitScript(()=>{Math.random=()=>0});
  await page.goto(base+'/byu/break/');
  const camera=page.locator('#plate');
  const photoReady=()=>page.waitForFunction(()=>document.querySelector('#plate')?.complete&&document.querySelector('#plate').naturalWidth>0);
  const shot=async name=>{
   if(process.env.SIDE_SCREEN_SHOTS){fs.mkdirSync(process.env.SIDE_SCREEN_SHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.SIDE_SCREEN_SHOTS,name),animations:"disabled"});}
  };
  await photoReady();await shot('Call the Drive - entrance.png');
  await page.getByRole('button',{name:'Start a drive'}).tap();
  const gallery=[],calls=[],paths=[];
  for(let i=0;i<4;i++){
   await photoReady();
   gallery.push(await camera.getAttribute('src'));
   calls.push(await page.locator('#situation').textContent());
   const option=page.locator('#options button').nth([0,1,2,0][i]);
   assert.ok(await option.evaluate(b=>b.getBoundingClientRect().height>=44));
   await option.tap();
   assert.equal(await page.locator('#comment').getAttribute('data-result'),i===1?'miss':'hit');
   assert.match(await page.locator('#comment').textContent(),/Good read|Best read/);
   assert.match(await page.locator('#resultTag').textContent(),/Edge is open|Slow to develop|Screen breaks free|Touchdown/);
   paths.push(await page.locator('#route').getAttribute('d'));
   if(i===1)await shot('Call the Drive - replay.png');
   if(i===2)await shot('Call the Drive - called play.png');
   await page.locator('#next').tap();
  }
  assert.ok(new Set(paths).size>=3,'different choices draw distinct paths');
  assert.ok(new Set(gallery).size>=3,'different reads show distinct local action photos');
  assert.equal(await page.locator('#result').textContent(),'3 / 4 calls');
  await page.getByRole('button',{name:'Same drive',exact:true}).tap();
  for(let i=0;i<4;i++){
   assert.equal(await page.locator('#situation').textContent(),calls[i]);
   await page.locator('#options button').nth([0,0,2,0][i]).tap();
   await page.locator('#next').tap();
  }
  assert.equal(await page.locator('#result').textContent(),'4 / 4 calls');
  await page.getByRole('button',{name:'Hand off the headset'}).tap();
  assert.equal(await page.locator('#progress').textContent(),'SNAP 1 / 4');
  await page.locator('#options button').first().tap();await page.locator('#next').tap();
  assert.notEqual(await page.locator('#situation').textContent(),calls[1],'new drive changes despite repeating random fixture');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await page.locator('#credit').getAttribute('target'),'_blank');
  assert.equal(await page.locator('audio,video,iframe').count(),0);
  assert.deepEqual(errors,[]);
  assert.equal(seen.length,0);
  assert.equal(await page.locator('audio,video,iframe').count(),0);
  console.log('PASS: distinguishable photos and illustrated calls, good/missed reads, same-drive and fresh replays, phone layout, no media playback, and zero relay calls.');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
