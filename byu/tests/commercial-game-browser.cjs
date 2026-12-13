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
    return route.fulfill({json:{messages:commands.filter(row=>row.id>body.after)}});
   }
   if(u.pathname==='/byu/relay-config.js')return route.fulfill({contentType:'text/javascript',body:"window.BYU_RELAY_CONFIG={enabled:true,endpoint:'/mock',publishableKey:'test-only'};"});
   if(!u.pathname.startsWith('/byu/'))return route.abort();
   const file=path.resolve(root,'.'+u.pathname,u.pathname.endsWith('/')?'index.html':'');
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort();
   return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
  });
  context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
  const page=await context.newPage();await page.goto(base+'/byu/break/');
  await page.getByRole('button',{name:'Start a drive'}).click();
  for(let i=0;i<4;i++){
   await page.locator('#options button').first().click();
   assert.match(await page.locator('#comment').textContent(),/Good read|Best read/);
   await page.locator('#next').click();
  }
  assert.match(await page.locator('#result').textContent(),/[0-4] \/ 4 calls/);
  await page.getByRole('button',{name:'Hand off the headset'}).click();
  assert.equal(await page.locator('#progress').textContent(),'SNAP 1 / 4');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.SIDE_SCREEN_SHOTS){
   fs.mkdirSync(process.env.SIDE_SCREEN_SHOTS,{recursive:true});
   await page.screenshot({path:path.join(process.env.SIDE_SCREEN_SHOTS,'Call the Drive.png')});
  }
  assert.deepEqual(errors,[]);
  assert.equal(seen.length,0);
  assert.equal(await page.locator('audio,video,iframe').count(),0);
  console.log('PASS: silent four-snap game, replay, phone layout, and no relay calls.');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
