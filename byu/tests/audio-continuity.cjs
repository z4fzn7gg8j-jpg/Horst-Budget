/* Offline Chromium test of audio on actual jumbotron/Director entry points. */
const { chromium }=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'byu-audio-test-'));
const mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.mp4':'video/mp4','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const track='/byu/assets/pressbox/victory-roar.mp3';
const pausedMedia='/isolated-native-av.mp4';
const clip=path.join(scratch,'video.mp4');
execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','testsrc2=size=640x360:rate=24','-i',path.join(root,'.'+track),'-shortest','-pix_fmt','yuv420p',clip]);
const mockRelay=`{const listeners=new Set();window.ByuRelay={configured:()=>true,subscribe:fn=>{listeners.add(fn);return ()=>listeners.delete(fn)},initialize:()=>Promise.resolve(false),ready:()=>false,qrReady:()=>false};window.feedCue=m=>{for(const f of listeners)f(m)}}`;
const server=http.createServer((req,res)=>{
 const address=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(address==='/byu/relay-config.js')return res.writeHead(200,{'Content-Type':'application/javascript'}).end('window.BYU_RELAY_CONFIG={enabled:false}');
 if(address==='/byu/relay-client.js')return res.writeHead(200,{'Content-Type':'application/javascript'}).end(mockRelay);
 const file=address===pausedMedia?clip:path.resolve(root,'.'+address,address.endsWith('/')?'index.html':'');
 if(file!==clip&&!file.startsWith(root+path.sep))return res.writeHead(403).end();
 try{const data=fs.readFileSync(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':data.length}).end(data)}
 catch{return res.writeHead(404).end()}
});
async function main(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const site='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.BYU_CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const errors=[];
 try{
  async function prepare(){
   const ctx=await browser.newContext({viewport:{width:1440,height:810},reducedMotion:'reduce'});
   await ctx.route('**/*',r=>r.request().url().startsWith(site+'/')?r.continue():r.abort());
   const page=await ctx.newPage();page.on('pageerror',e=>{errors.push(e.message);process.stderr.write(e.message+'\n')});
   await page.goto(site+'/byu/projector/');
   await page.waitForFunction(()=>!!window.feedCue&&!!document.querySelector('#screen audio'));
   await page.evaluate(async([audioPath,videoPath])=>{
    const a=await fetch(audioPath).then(r=>r.blob()),v=await fetch(videoPath).then(r=>r.blob());
    const k='customabcdefghijkl',f=new File([a],'crowd.mp3',{type:'audio/mpeg'});
    byuSetTransferredAudio(k,await ByuMedia.saveAudio(k,f));
    for(const id of ['custombcdefghijklm','victory'])await ByuMedia.saveVisual(id,new File([v],'native-av.mp4',{type:'video/mp4'}));
    window.audioFixture=document.querySelector('#screen audio');
    const c=document.createElement('canvas');c.width=260;c.height=150;
    const x=c.getContext('2d');x.fillStyle='royalblue';
    window.camStream=c.captureStream(10);
    window.camFrame=setInterval(()=>x.fillRect(0,0,260,150),100);
    const now=Date.now();
    feedCue({type:'stream',member:'test-member',stream:camStream});
    feedCue({type:'activity',member:'test-member',id:crypto.randomUUID(),name:'Test Fan',kind:'Cougar Cam',score:null,last:now});
   },[track,pausedMedia]);
   return {ctx,page};
  }
  async function cue(page,key,config){
   await page.evaluate(([key,config])=>feedCue({type:'command',action:'cue',key,config:{capture:false,replay:false,animation:'none',lettering:'none',returnTo:'activity',...config}}),[key,config]);
   await page.waitForSelector('.br-stage',{timeout:2400});
  }
  async function fan(page){
   await page.waitForSelector('.fan-broadcast-grid[data-count="1"] video',{timeout:3500});
   assert.equal(await page.locator('.fan-broadcast-grid[data-count="1"] video').evaluate(v=>v.muted&&v.volume===0&&v.srcObject.getAudioTracks().length===0),true);
  }

  const a=await prepare();
  await a.page.evaluate(()=>{
   const restore=ByuAV.preparePlayback;
   ByuAV.preparePlayback=refs=>refs.some(r=>r.kind==='video')?new Promise(r=>setTimeout(r,2200)):restore(refs);
  });
  await cue(a.page,'touchdown',{duration:1,sound:'customabcdefghijkl',videoKey:'custombcdefghijklm',videoMode:'muted',mediaRefs:[{kind:'video'}]});
  // A delayed video must not hold the visual clock or sideline the soundtrack.
  await a.page.waitForFunction(()=>ByuSoundboard.hasContinuingAudio(),null,{timeout:850});
  const before=await a.page.evaluate(()=>({src:audioFixture.src,time:audioFixture.currentTime}));
  await a.page.evaluate(()=>ByuSoundboard.unlock());
  const after=await a.page.evaluate(()=>({src:audioFixture.src,time:audioFixture.currentTime,playing:!audioFixture.paused}));
  assert.ok(after.playing&&after.src===before.src&&after.time>=before.time,'Fullscreen priming does not replace active audio');
  await fan(a.page);
  assert.equal(await a.page.evaluate(()=>ByuSoundboard.hasContinuingAudio()),true,'track continues over Fan Cam');
  await a.page.evaluate(()=>{
   feedCue({type:'stream',member:'test-member-2',stream:camStream});
   feedCue({type:'activity',member:'test-member-2',id:crypto.randomUUID(),name:'Second Fan',kind:'Cosmo Dance Cam',score:null});
  });
  await a.page.waitForFunction(()=>document.querySelectorAll('.fan-broadcast-grid video').length===2);
  assert.equal(await a.page.locator('.fan-broadcast-grid').evaluate(el=>Array.from(el.querySelectorAll('video')).every(v=>v.muted&&v.volume===0&&v.srcObject.getAudioTracks().length===0)),true);
  assert.equal(await a.page.evaluate(()=>ByuSoundboard.hasContinuingAudio()),true,'track is still playing over two silent Fan Cams');
  await a.page.waitForTimeout(1450);
  assert.equal(await a.page.locator('.cue-split-media:not([hidden])').count(),0,'late video ignored');
  assert.equal(await a.page.evaluate(()=>ByuSoundboard.hasContinuingAudio()),true);
  await a.page.waitForFunction(()=>!ByuSoundboard.hasContinuingAudio(),null,{timeout:5000});
  await a.ctx.close();

  const b=await prepare();
  await cue(b.page,'victory',{duration:1,graphic:'uploaded',videoMode:'av',sound:'none'});
  const video=b.page.locator('video.cue-split-media:not([hidden])');
  await video.waitFor();
  assert.equal(await video.evaluate(v=>!v.paused&&!v.muted),true);
  await fan(b.page);
  assert.equal(await video.count(),0,'native AV picture hides at the timer');
  assert.equal(await b.page.evaluate(()=>ByuSoundboard.hasContinuingAudio()),true,'native AV soundtrack continues over Fan Cam');
  await b.page.evaluate(()=>feedCue({type:'command',action:'mute',value:true}));
  await b.page.waitForFunction(()=>!ByuSoundboard.hasContinuingAudio());
  await b.ctx.close();

  const c=await prepare();
  await c.page.evaluate(()=>{
   const original=HTMLMediaElement.prototype.play;
   window.blockUnmuted=true;
   HTMLMediaElement.prototype.play=function(){
    if(window.blockUnmuted&&this===audioFixture&&!this.muted)return Promise.reject(new DOMException('Test activation required','NotAllowedError'));
    return original.call(this);
   };
   document.addEventListener('click',e=>{if(e.target.id==='fullscreenButton')window.blockUnmuted=false},true);
  });
  await cue(c.page,'first',{duration:1,sound:'customabcdefghijkl'});
  assert.equal(await c.page.getByRole('button',{name:'Enable sound',exact:true}).isVisible(),false,'blocked celebration must not prompt');
  assert.equal(await c.page.evaluate(()=>ByuSoundboard.hasContinuingAudio()),false);
  await fan(c.page);
  await c.page.getByRole('button',{name:'Fullscreen',exact:true}).click();
  await cue(c.page,'first',{duration:1,sound:'customabcdefghijkl'});
  await c.page.waitForFunction(()=>ByuSoundboard.hasContinuingAudio());
  assert.equal(await c.page.getByRole('button',{name:'Enable sound',exact:true}).isVisible(),false);
  await c.ctx.close();

  const d=await prepare();
  await d.page.evaluate(()=>{
   const original=HTMLMediaElement.prototype.play;
   window.blockVideoSound=true;
   HTMLMediaElement.prototype.play=function(){
    if(window.blockVideoSound&&this.src.startsWith('blob:')&&this.tagName==='VIDEO'&&!this.muted)return Promise.reject(new DOMException('Test AV activation required','NotAllowedError'));
    return original.call(this);
   };
   document.addEventListener('click',e=>{if(e.target.textContent==='Enable sound')window.blockVideoSound=false},true);
  });
  await cue(d.page,'victory',{duration:2,videoKey:'custombcdefghijklm',videoMode:'av',sound:'customabcdefghijkl'});
  const quietVideo=d.page.locator('video.cue-split-media:not([hidden])');
  await quietVideo.waitFor();
  assert.equal(await quietVideo.evaluate(v=>v.muted&&!v.paused),true,'native video still shows when autoplay sound is blocked');
  assert.equal(await d.page.getByRole('button',{name:'Enable sound',exact:true}).isVisible(),false,'no video sound prompt');
  await d.page.waitForFunction(()=>ByuSoundboard.hasContinuingAudio());
  assert.equal(await d.page.evaluate(()=>!audioFixture.paused),true,'independent sound covers the blocked track');
  await d.ctx.close();
  assert.deepEqual(errors,[]);
  console.log('Audio continuity passed: real crowd track over a silent Fan Cam, independent visual timer, late video ignored, native AV audio after picture closes, no fullscreen reset, and native video keeps showing without a prompt.');
 }finally{await browser.close()}
}
main().then(()=>server.close()).catch(e=>{console.error(e);process.exitCode=1;server.close()}).finally(()=>fs.rmSync(scratch,{recursive:true,force:true}));
