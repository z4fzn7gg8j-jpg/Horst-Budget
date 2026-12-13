/* Loopback and local assets only. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 try{
 const ctx=await browser.newContext({viewport:{width:1600,height:900},reducedMotion:'reduce'});
 const errors=[];
 ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
 await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await ctx.addInitScript(()=>{
   const AudioImpl=window.Audio;
   window.__aud=[];
   window.Audio=function(...args){const p=new AudioImpl(...args);window.__aud.push(p);return p};
 });
 const host=await ctx.newPage(), tv=await ctx.newPage();
 await Promise.all([host.goto('http://127.0.0.1:8742/byu/'),tv.goto('http://127.0.0.1:8742/byu/projector/')]);
 await host.getByText('Game Modes',{exact:true}).click();
 const roll=host.getByRole('button',{name:'Pregame',exact:true});
 assert.equal(await tv.locator('.house-intro').count(),0);
 await roll.click();
 await tv.locator('.house-shot.on .house-title',{hasText:'Under the Wasatch'}).waitFor();
 assert.equal(await tv.locator('.house-shot.on img').evaluate(e=>getComputedStyle(e).animationName),'none');
 await tv.locator('.house-shot.on .house-title',{hasText:'Power of the Wasatch'}).waitFor({timeout:6000});
 assert.ok(await tv.locator('.house-shot.on .house-photo').evaluate(img=>img.decode().then(()=>img.naturalWidth===1760)));
 if(process.env.REVIEW_SCREENSHOTS) await tv.screenshot({path:process.env.REVIEW_SCREENSHOTS+'/Marching band - projector.jpg',type:'jpeg',quality:85});
 await tv.waitForFunction(()=>__aud.some(p=>p.src.includes('victory-stadium-bed.mp3')&&!p.paused));
 await tv.locator('.house-shot.on .house-title',{hasText:'Rise & Shout'}).waitFor({timeout:6000});
 const openerBadge=tv.locator('.house-shot.on .cfp-lockup-mark');
 await openerBadge.waitFor();
 assert.ok(await openerBadge.evaluate(im=>im.decode().then(()=>im.naturalWidth>0)));
 assert.match(await openerBadge.getAttribute('src'),/IMG_0871\.jpeg$/);
 if(process.env.REVIEW_SCREENSHOTS) await tv.screenshot({path:process.env.REVIEW_SCREENSHOTS+'/House Lights - projector.jpg',type:'jpeg',quality:85,scale:'css'});
 await tv.locator('.house-intro').waitFor({state:'detached',timeout:7000});
 const badge=tv.locator('.playoff-marquee .cfp-lockup-mark');
 await badge.waitFor();
 for(const view of [{width:1600,height:900},{width:390,height:844},{width:844,height:390}]){
  await tv.setViewportSize(view);
  assert.match(await badge.getAttribute('src'),/IMG_0869\.jpeg$/);
  if(process.env.REVIEW_SCREENSHOTS) await tv.screenshot({path:process.env.REVIEW_SCREENSHOTS+'/Pregame '+view.width+'.jpg',type:'jpeg',quality:88,scale:'css'});
  const bounds=await badge.locator('..').boundingBox(),title=await tv.locator('.playoff-marquee h1').boundingBox();
  assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=view.width+1&&bounds.y+bounds.height<=view.height+1);
  const overlapX=Math.max(0,Math.min(title.x+title.width,bounds.x+bounds.width)-Math.max(title.x,bounds.x));
  const overlapY=Math.max(0,Math.min(title.y+title.height,bounds.y+bounds.height)-Math.max(title.y,bounds.y));
  assert.ok(overlapX<=3||overlapY<=2,'CFP mark clears the headline '+JSON.stringify({view,bounds,title}));
 }
 await roll.click();
 await tv.locator('.house-intro').waitFor();
 await host.getByRole('button',{name:'Kickoff',exact:true}).click();
 await tv.locator('.house-intro').waitFor({state:'detached'});
 assert.equal(await tv.evaluate(()=>__aud.filter(p=>p.src.includes('victory-stadium-bed.mp3')).every(p=>p.paused)),true);
 assert.deepEqual(errors,[]);
 console.log('PASS: 3 live-timed shots, owner-supplied CFP artwork on opener and marquee, mobile stage clearance, reduced motion, and immediate stop.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
