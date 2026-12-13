/* Check shipped sound defaults and mute isolation on an offline rehearsal server. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{
  const ctx=await browser.newContext();
  await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const tv=await ctx.newPage(),host=await ctx.newPage();
  await host.goto('http://127.0.0.1:8742/byu/');
  await tv.goto('http://127.0.0.1:8742/byu/?view=projector');
  const playing=()=>tv.locator('#screen audio').evaluateAll(p=>p.some(a=>!a.paused&&!a.muted));
  assert.equal(await playing(),false,'idle does not start stadium audio');
  const mapped=await tv.evaluate(()=>ByuCueSettings.keys().map(k=>[k,ByuStadiumMix.defaultSound(k)]));
  assert.ok(mapped.length===14&&mapped.every(([,url])=>url));
  assert.ok(new Set(mapped.map(([,url])=>url)).size>=8,'event-specific variety');
  for(const [cue,bed] of [...mapped,['customsoundtest001','/byu/assets/pressbox/crowd-turn.mp3']]){
    await tv.evaluate(([cue])=>window.byuRemoteCue(cue,{sound:'none',duration:12}),[cue]);
    assert.ok(await playing(),cue+' starts real audio');
    assert.equal(await tv.locator('#screen audio').evaluateAll(p=>new URL(p.find(a=>!a.paused).src).pathname),bed);
  }
  await host.getByRole('button',{name:'Back to the game'}).click();
  await tv.waitForFunction(()=>[...document.querySelectorAll('#screen audio')].every(a=>a.paused));
  assert.equal(await playing(),false,'Back to the game kills the fallback sound');
  await tv.evaluate(()=>window.byuRemoteCue('touchdown',{sound:'custommissing00001',duration:12}));
  assert.ok(await playing(),'missing assigned audio falls back');
  await host.evaluate(()=>ByuDirector.hostCommand('mute',{value:true}));
  await tv.waitForFunction(()=>[...document.querySelectorAll('#screen audio')].every(a=>a.paused));
  assert.equal(await playing(),false,'Stop sound works');
  console.log('PASS: 14 playable stadium tracks, custom and missing-audio fallback, silent idle and stop.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
