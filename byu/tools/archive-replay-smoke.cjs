/* Tests cue intent, wire routing, player clock configuration and split layout. No internet. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const ctx=await browser.newContext({viewport:{width:1600,height:900},reducedMotion:'reduce'});
 const errors=[];
 ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
 await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await ctx.addInitScript(()=>{
   window.__yt=[];
   window.YT={Player:function(iframe,{events}){
     const record={url:iframe.src,muted:false,playing:false,rate:1};
     __yt.push(record);
     this.setVolume=()=>{};
     this.getVolume=()=>100;
     this.mute=()=>record.muted=true;
     this.isMuted=()=>record.muted;
     this.getAvailablePlaybackRates=()=>[.5,.75,1];
     this.setPlaybackRate=rate=>record.rate=rate;
     this.destroy=()=>record.playing=false;
     this.playVideo=()=>{record.playing=true;events.onStateChange({data:1,target:this})};
     setTimeout(()=>events.onReady({target:this}),5);
   }};
 });
 const host=await ctx.newPage(), tv=await ctx.newPage();
 await Promise.all([host.goto('http://127.0.0.1:8742/byu/'),tv.goto('http://127.0.0.1:8742/byu/projector/')]);
 assert.equal(await tv.evaluate(()=>__yt.length),0);
 const saved=await host.evaluate(()=>[ByuCueSettings.get('touchdown'),ByuCueSettings.get('interception')]);
 const td=host.getByRole('button',{name:'Touchdown replay',exact:true});
 await td.click();
 await tv.waitForFunction(()=>__yt.length===1&&__yt[0].playing);
 const first=await tv.evaluate(()=>__yt[0].url);
 const look=await tv.locator('.br-stage').getAttribute('data-look');
 await td.click();
 await tv.waitForFunction(()=>__yt.length===2&&__yt[1].playing);
 assert.notEqual(await tv.evaluate(()=>__yt[1].url),first);
 assert.notEqual(await tv.locator('.br-stage').getAttribute('data-look'),look);
 await host.getByRole('button',{name:'Picked Off replay',exact:true}).click();
 await tv.waitForFunction(()=>__yt.length===3&&__yt[2].playing);
 const pick=await tv.evaluate(()=>__yt[2]);
 assert.equal(pick.rate,.75);
 assert.equal(pick.muted,true);
 assert.ok(new URL(pick.url).searchParams.has('end'));
 const art=await tv.locator('#scene').boundingBox();
 const film=await tv.locator('iframe.cue-split-media').boundingBox();
 assert.ok(art.x+art.width<=film.x,'video beside art at 16:9');
 await host.getByRole('button',{name:'Pick-Six replay',exact:true}).click();
 await tv.waitForFunction(()=>__yt.length===4&&__yt[3].playing);
 await tv.getByText('PICK SIX!',{exact:true}).waitFor();
 assert.ok((await tv.evaluate(()=>__yt[3].url)).includes('zSHZ9NIE1hU'));
 await host.getByRole('button',{name:'Stop effects',exact:true}).click();
 await tv.waitForFunction(()=>__yt.every(x=>!x.playing));
 assert.equal(await tv.locator('iframe.cue-split-media').count(),0);
 assert.deepEqual(await host.evaluate(()=>[ByuCueSettings.get('touchdown'),ByuCueSettings.get('interception')]),saved);
 assert.deepEqual(errors,[]);
 console.log('PASS: nonrepeating touchdown clips and looks, separate picks/pick-sixes, muted slows, side-by-side TV, stop and settings unchanged.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
