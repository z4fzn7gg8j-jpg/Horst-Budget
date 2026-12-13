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
  assert.ok(await tv.evaluate(()=>ByuCueSettings.keys().every(k=>{const {duration}=ByuCueSettings.get(k);return duration>=15&&duration<=20})));
  assert.ok(new Set(mapped.map(([,url])=>url)).size>=8,'event-specific variety');
  for(const [cue,bed] of [...mapped,['customsoundtest001','/byu/assets/pressbox/drive-cheer-bed.mp3']]){
    await tv.evaluate(([cue])=>window.byuRemoteCue(cue,{sound:'none',duration:12}),[cue]);
    assert.ok(await playing(),cue+' starts real audio');
    const length=await tv.locator('#screen audio').evaluateAll(p=>p.find(a=>!a.paused).duration);
    assert.ok(length>=8&&length<=12,cue+' actual audio length: '+length);
    assert.equal(await tv.locator('#screen audio').evaluateAll(p=>new URL(p.find(a=>!a.paused).src).pathname),bed);
  }
  await host.getByText('Game Modes',{exact:true}).click();
 await host.getByRole('button',{name:'Kickoff',exact:true}).click();
  await tv.waitForFunction(()=>[...document.querySelectorAll('#screen audio')].every(a=>a.paused));
  assert.equal(await playing(),false,'Kickoff stops the fallback sound');
  await tv.evaluate(()=>window.byuRemoteCue('touchdown',{sound:'custommissing00001',duration:12}));
  assert.ok(await playing(),'missing assigned audio falls back');
  for(const form of ['av','muted','blocked']){
    await tv.evaluate(async form=>{
      const prepare=ByuAV.preparePlayback, resolve=ByuMedia.soundboardURL, play=HTMLMediaElement.prototype.play;
      ByuAV.preparePlayback=async ()=>{};
      ByuMedia.soundboardURL=async (key,video)=>video?'/byu/unlock.mp4':resolve(key,false);
      if(form==='blocked')HTMLMediaElement.prototype.play=function(){
        if(this.tagName==='VIDEO'&&!this.muted)return Promise.reject(new DOMException('Browser denied sound','NotAllowedError'));
        return play.call(this);
      };
      try{
        await window.byuRemoteCue('touchdown',{sound:'none',videoKey:'customfixture00000',videoMode:form==='muted'?'muted':'av',duration:15});
        const v=document.querySelector('#screen .soundboard-video');
        if(!v||v.hidden||v.muted!==(form!=='av'))throw Error('projector video state: '+form);
        if(v.controls)throw Error('celebration showed native recovery controls: '+form);
      }finally{
        ByuAV.preparePlayback=prepare;ByuMedia.soundboardURL=resolve;HTMLMediaElement.prototype.play=play;
      }
    },form);
    assert.ok(await playing(),form+' uploaded video retains independent stadium sound');
    assert.equal(await tv.locator('.playback-recovery:visible').count(),0);
  }
  await host.evaluate(()=>ByuDirector.hostCommand('mute',{value:true}));
  await tv.waitForFunction(()=>[...document.querySelectorAll('#screen audio')].every(a=>a.paused));
  assert.equal(await playing(),false,'Stop sound works');
  console.log('PASS: 14 playable stadium tracks, custom and missing-audio fallback, independent uploaded-video sound, silent idle and stop.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
