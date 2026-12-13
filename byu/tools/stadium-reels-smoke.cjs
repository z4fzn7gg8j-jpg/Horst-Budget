/* Host and projector on loopback. Fakes the YouTube iframe API; never streams externally. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true});
 const playback=[];
 const errors=[];
 ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
 await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await ctx.addInitScript(()=>{
  window.__yt=[];
  window.YT={Player:function(iframe,{events}){
    const record={url:iframe.src,muted:false,playing:false,destroyed:false};
    __yt.push(record);
    let volume=0;
    this.setVolume=n=>volume=n;
    this.getVolume=()=>volume;
    this.mute=()=>record.muted=true;
    this.unMute=()=>record.muted=false;
    this.isMuted=()=>record.muted;
    this.destroy=()=>record.destroyed=true;
    this.playVideo=()=>{record.playing=true;events.onStateChange({data:1,target:this})};
    setTimeout(()=>events.onReady({target:this}),5);
  }};
 });
 const host=await ctx.newPage(), tv=await ctx.newPage();
 await Promise.all([host.goto('http://127.0.0.1:8742/byu/'),tv.goto('http://127.0.0.1:8742/byu/projector/')]);
 await tv.setViewportSize({width:1600,height:900});
 await host.locator('summary').filter({hasText:'Stadium Reels'}).click();
 assert.equal(await host.locator('.reels-item').count(),13);
 assert.equal(await host.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.equal(await tv.evaluate(()=>__yt.length),0);
 await host.getByRole('button',{name:'Play on Jumbotron: The Cut · Holy War',exact:true}).click();
 await tv.waitForFunction(()=>__yt.at(-1)?.playing);
 playback.push(await tv.evaluate(()=>__yt.at(-1)));
 assert.ok(playback[0].url.includes('/embed/MBF-schEAuM'));
 assert.equal(playback[0].muted,false);
 assert.equal(new URL(playback[0].url).searchParams.get('end'),null);
 await host.getByRole('button',{name:'Play 32-second excerpt: Kalani after Notre Dame'}).click();
 await tv.waitForFunction(()=>__yt.length===2&&__yt.at(-1)?.playing);
 playback.push(await tv.evaluate(()=>__yt.at(-1)));
 const clip=new URL(playback[1].url);
 assert.ok(clip.pathname.endsWith('/Cipz3DS_GSE'));
 assert.equal(clip.searchParams.get('start'),'0');
 assert.equal(clip.searchParams.get('end'),'32');
 await host.getByRole('button',{name:'Back to the game'}).click();
 await tv.waitForFunction(()=>__yt.every(r=>r.destroyed));
 assert.equal(await tv.locator('iframe.youtube-jumbotron').count(),0);
 await tv.reload();
 assert.equal(await tv.evaluate(()=>__yt.length),0);
 assert.deepEqual(errors,[]);
 if(process.env.REVIEW_SCREENSHOTS){
   await host.locator('.stadium-reel-shelf').scrollIntoViewIfNeeded();
   await host.screenshot({path:process.env.REVIEW_SCREENSHOTS+'/Stadium Reels on phone.jpg',type:'jpeg',quality:85});
 }
 console.log('PASS: hype and band shelf, Kalani 32-second source window, host to projector request, Back to Game teardown, no idle video.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
