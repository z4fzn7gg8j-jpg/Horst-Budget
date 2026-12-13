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
 await host.locator('summary').filter({hasText:'Stadium Reels'}).click();
 const roll=host.getByRole('button',{name:'Roll the stadium opener'});
 assert.equal(await tv.locator('.house-intro').count(),0);
 await roll.click();
 await tv.locator('.house-shot.on .house-title',{hasText:'Under the Wasatch'}).waitFor();
 assert.equal(await tv.locator('.house-shot.on img').evaluate(e=>getComputedStyle(e).animationName),'none');
 await tv.locator('.house-shot.on .house-title',{hasText:'One stadium. One roar.'}).waitFor({timeout:6000});
 await tv.waitForFunction(()=>__aud.some(p=>p.src.includes('victory-roar.mp3')&&!p.paused));
 await tv.locator('.house-shot.on .house-title',{hasText:'Rise & Shout'}).waitFor({timeout:6000});
 if(process.env.REVIEW_SCREENSHOTS) await tv.screenshot({path:process.env.REVIEW_SCREENSHOTS+'/House Lights - projector.jpg',type:'jpeg',quality:85,scale:'css'});
 await tv.locator('.house-intro').waitFor({state:'detached',timeout:7000});
 await roll.click();
 await tv.locator('.house-intro').waitFor();
 await host.getByRole('button',{name:'Back to the game'}).click();
 await tv.locator('.house-intro').waitFor({state:'detached'});
 assert.equal(await tv.evaluate(()=>__aud.filter(p=>p.src.includes('victory-roar.mp3')).every(p=>p.paused)),true);
 assert.deepEqual(errors,[]);
 console.log('PASS: 3 live-timed shots, reduced motion, actual local crowd audio, auto-return and immediate manual stop.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
