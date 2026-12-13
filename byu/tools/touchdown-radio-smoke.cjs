/* Offline integration with the public SoundCloud Widget API surface mocked. */
const { chromium }=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
try{
 const ctx=await b.newContext({viewport:{width:1600,height:900}});
 await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await ctx.addInitScript(()=>{
  window.calls=[];
  const event={READY:'ready',ERROR:'error',PLAY:'play',PLAY_PROGRESS:'progress',FINISH:'finish'};
  const Widget=frame=>{
   const call={url:frame.src,playing:false};calls.push(call);const handlers={};call.progress=currentPosition=>handlers.progress?.({currentPosition});
   const p={bind:(e,f)=>handlers[e]=f,seekTo:ms=>call.start=ms,setVolume:v=>call.volume=v,
    play:()=>{if(window.radioFails)handlers.error?.();else{call.playing=true;handlers.play?.()}},
    pause:()=>{call.playing=false}};
   setTimeout(()=>handlers.ready?.(),20);return p;
  };
  Widget.Events=event;window.SC={Widget};
 });
 const host=await ctx.newPage(),tv=await ctx.newPage();
 await Promise.all([host.goto('http://127.0.0.1:8742/byu/'),tv.goto('http://127.0.0.1:8742/byu/projector/')]);
 const td=host.locator(`button[onclick="trigger('touchdown')"]`);
 const radio=tv.locator('iframe.touchdown-radio-player');
 const crowd=()=>tv.waitForFunction(()=>[...document.querySelectorAll('#screen audio')].some(a=>!a.paused&&a.src.includes('touchdown-stadium-bed.mp3')));
 await td.click();await tv.waitForFunction(()=>calls[0]?.playing);
 assert.match(await radio.getAttribute('title'),/Bear Bachmeier/);
 assert.match(await radio.getAttribute('src'),/2446567947/);
 assert.equal(await tv.evaluate(()=>calls[0].start),7000);
 assert.equal(await tv.locator('.replay-lane, iframe.youtube-jumbotron, #screen video:visible').count(),0);
 await crowd();
 await tv.evaluate(()=>calls[0].progress(13000));await radio.waitFor({state:'detached'});
 await host.getByRole('button',{name:'LJ Touchdown',exact:true}).click();await tv.waitForFunction(()=>calls[1]?.playing);
 assert.match(await radio.getAttribute('src'),/2446560876/);
 assert.equal(new URL(await radio.getAttribute('src')).searchParams.get('show_artwork'),'false');
 await tv.locator('.br-stage[data-player=lj]').waitFor();
 assert.equal(await tv.locator('.br-stage[data-player=lj] .br-hero').count(),0,'never show Bear as LJ');
 assert.equal(await tv.locator('.pc-number').textContent(),'4');
 await tv.evaluate(()=>calls[1].progress(13000));await radio.waitFor({state:'detached'});
 assert.equal(await tv.locator('.br-stage[data-player=lj]').count(),1,'LJ graphics stay after the six-second call ends');
 await host.getByRole('button',{name:'Stop effects',exact:true}).click();
 await radio.waitFor({state:'detached'});assert.equal(await tv.evaluate(()=>calls[1].playing),false);
 await tv.setViewportSize({width:393,height:852});await tv.evaluate(()=>window.radioFails=true);
 await td.click();await tv.waitForFunction(()=>calls.length===3);
 await radio.waitFor({state:'detached'});await crowd();
 assert.equal(await tv.locator('.replay-lane, iframe.youtube-jumbotron, .playback-recovery:visible').count(),0);
 await tv.evaluate(()=>window.radioFails=false);
 for(const [button,who,track] of [['Bear Touchdown','bear','2446567947'],['Legend Glasker Touchdown','legend','2446514724'],['Prassas Pick-Six','prassas','2446574598'],['Satuala Pick-Six','satuala',null]]){
  await host.getByRole('button',{name:button,exact:true}).click();
  await tv.locator('.br-stage[data-player='+who+']').waitFor();
  if(track)await tv.waitForFunction(id=>calls.at(-1)?.url.includes(id)&&calls.at(-1)?.playing,track);
  else{
   assert.equal(await radio.count(),0,'do not play another athlete’s voice call for Satuala');
   await tv.waitForFunction(()=>[...document.querySelectorAll('#screen audio')].some(a=>!a.paused&&a.src.includes('pick-six-bed.mp3')));
  }
  assert.equal(await tv.locator('iframe.youtube-jumbotron').count(),0);
 }

 console.log('PASS: named player audio-only calls, no video, bounded cue, stop, and independent crowd fallback.');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
