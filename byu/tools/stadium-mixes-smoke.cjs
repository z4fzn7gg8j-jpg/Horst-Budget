/* Loopback only. Fake player transport, real local crowd beds, generated WAV as a clip fixture. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 try{
 const ctx=await browser.newContext({viewport:{width:1600,height:900}});
 const errors=[];
 ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
 await ctx.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await ctx.addInitScript(()=>{
   window.__players=[];window.__yt=[];
   const Native=window.Audio;
   window.Audio=function(...args){const a=new Native(...args);__players.push(a);return a};
   window.YT={Player:function(iframe,{events}){
     const log={url:iframe.src,muted:false,playing:false};
     __yt.push(log);
     this.setVolume=()=>{};
     this.getVolume=()=>100;
     this.mute=()=>log.muted=true;
     this.unMute=()=>log.muted=false;
     this.isMuted=()=>log.muted;
     this.destroy=()=>log.playing=false;
     this.playVideo=()=>{log.playing=true;events.onStateChange({data:1,target:this})};
     setTimeout(()=>events.onReady({target:this}),5);
   }};
 });
 const host=await ctx.newPage(),tv=await ctx.newPage();
 await Promise.all([host.goto('http://127.0.0.1:8742/byu/'),tv.goto('http://127.0.0.1:8742/byu/projector/')]);
 await tv.evaluate(async()=>{
   const rate=8000,count=rate*2,buf=new ArrayBuffer(44+2*count),v=new DataView(buf);
   for(const [at,s] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']])for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));
   v.setUint32(4,36+count*2,true);v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);v.setUint32(40,count*2,true);
   for(let i=0;i<count;i++)v.setInt16(44+i*2,Math.round(1300*Math.sin(2*Math.PI*330*i/rate)),true);
   await ByuMedia.saveAudio('custommixvoice0001',new Blob([buf],{type:'audio/wav'}));
 });
 assert.equal(await tv.evaluate(()=>__players.filter(a=>!a.paused).length),0);
 assert.equal(await host.getByRole('heading',{name:'Stadium audio mixes'}).count(),0);
 assert.equal(await host.getByText('Celebration audio options',{exact:true}).count(),0);
 assert.equal(await host.getByRole('button',{name:/ • Stadium mix$/}).count(),0);
 await host.getByText('Game Modes',{exact:true}).click();
 const kickoff=host.getByRole('button',{name:'Kickoff',exact:true});
 assert.equal(await host.getByRole('button',{name:'Back to the game'}).count(),0);
 const orig=await host.evaluate(()=>ByuCueSettings.get('sack'));
 await host.evaluate(()=>localStorage.setItem('byu-stadium-mix-assignments-v1',JSON.stringify({sack:'custommixvoice0001'})));
 await host.locator(`button[onclick="trigger('sack')"]`).click();
 await tv.waitForFunction(()=>__players.some(p=>p.src.includes('sack-crowd-bed.mp3')&&!p.paused&&p.volume===.64));
 await tv.waitForFunction(()=>__players.some(p=>p.src.startsWith('blob:')&&!p.paused)&&__players.some(p=>p.src.includes('sack-crowd-bed.mp3')&&p.volume===.18));
 await tv.waitForFunction(()=>__players.some(p=>p.src.startsWith('blob:')&&p.ended)&&__players.some(p=>p.src.includes('sack-crowd-bed.mp3')&&p.volume===.64));
 assert.deepEqual(await host.evaluate(()=>ByuCueSettings.get('sack')),orig);
 assert.equal(await tv.locator('.coach-reel').count(),0,'assigned local voice wins over the reel');
 await host.evaluate(()=>localStorage.removeItem('byu-stadium-mix-assignments-v1'));
 await host.locator(`button[onclick="trigger('sack')"]`).click();
 await tv.waitForFunction(()=>__players.some(p=>p.src.includes('sack-crowd-bed.mp3')&&!p.paused));
 assert.equal(await tv.locator('iframe[src*="facebook"]').count(),0,'broken external reel is not shown');
 assert.ok(await host.evaluate(()=>{const d=ByuStadiumMix.celebrationCommand('sack',ByuCueSettings.get('sack')).config.duration;return d>=15&&d<=20}));
 await kickoff.click();
 await host.locator(`button[onclick="trigger('touchdown')"]`).click();
 await tv.waitForFunction(()=>__yt.at(-1)?.playing&&!__yt.at(-1)?.muted&&[...document.querySelectorAll('#screen audio')].some(p=>p.src.includes('touchdown-stadium-bed.mp3')&&!p.paused));
 assert.equal(await tv.locator('.br-stage').count(),1);
 await kickoff.click();
 await tv.waitForFunction(()=>__players.every(p=>p.paused)&&__yt.every(p=>!p.playing));
 await host.locator(`button[onclick="trigger('field')"]`).click();
 await tv.waitForFunction(()=>__players.some(p=>p.src.includes('scoring-boom.mp3')&&!p.paused)&&__players.some(p=>p.src.includes('field-crowd-bed.mp3')&&!p.paused));
 assert.equal(await tv.locator('.br-stage').count(),1);
 await kickoff.click();
 await tv.waitForFunction(()=>__players.every(p=>p.paused));
 assert.equal(await host.getByRole('button',{name:/^TV timeout/i}).count(),0);
 const crowd=host.locator('details:has(summary:text-is("Game Modes"))').getByRole('button',{name:'Commercial',exact:true});
 assert.equal(await crowd.count(),1);
 assert.equal(await host.getByRole('button',{name:'Crowd Timeout',exact:true}).count(),0);
 const starts=[];
 for(let i=0;i<9;i++){
   await crowd.click();
   await tv.waitForFunction(previous=>__yt.at(-1)?.playing&&!__yt.at(-1)?.muted&&__yt.at(-1)?.url.includes('lyy7hgRYpc4')&&new URL(__yt.at(-1).url).searchParams.get('start')!==String(previous),starts.at(-1)??0);
   const {start,end}=await tv.evaluate(()=>{
     const src=new URL(__yt.at(-1).url);
     return {start:Number(src.searchParams.get('start')),end:Number(src.searchParams.get('end'))};
   });
   starts.push(start);
   assert.ok(start>0&&end<1200);
   assert.equal(end-start,26);
   await kickoff.click();
   await tv.waitForFunction(()=>__yt.every(p=>!p.playing));
 }
 assert.equal(new Set(starts.slice(0,8)).size,8,'shuffle uses all windows before repeating');
 assert.notEqual(starts[7],starts[8],'no consecutive repeat across a reshuffle');
 console.log('PASS: Commercial varies the start, keeps its 26-second window and source audio, and stops on Kickoff.');
 assert.deepEqual(errors,[]);
 console.log('PASS: effects→voice duck→crowd recovery, touchdown replay with local mix, audible Commercial, quiet Kickoff, no TV broadcast control.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
