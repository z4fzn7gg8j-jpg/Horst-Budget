/* Isolated celebration test. Needs Playwright, Chromium and ffmpeg. */
const { chromium } = require('playwright');
const http=require('node:http'), fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const { tmpdir }=require('node:os');
const { execFileSync }=require('node:child_process');
const base=path.resolve(__dirname,'../..');
const scratch=fs.mkdtempSync(path.join(tmpdir(),'hfs-cue-test-'));
const testRoot=process.env.CELEBRATION_SCREENSHOTS;
if(testRoot)fs.mkdirSync(testRoot,{recursive:true});
const files={'/test-tone.wav':path.join(scratch,'tone.wav'),'/test-video.mp4':path.join(scratch,'video.mp4')};
execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','sine=frequency=145:duration=18',files['/test-tone.wav']]);
execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','smptebars=size=640x360:rate=24','-t','8','-pix_fmt','yuv420p',files['/test-video.mp4']]);
const mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.mp4':'video/mp4','.wav':'audio/wav','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
  const address=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const target=files[address]||path.resolve(base,'.'+address,address.endsWith('/')?'index.html':'');
  if(!Object.values(files).includes(target)&&!target.startsWith(base+path.sep)){res.writeHead(403).end();return}
  try{
    if(address==='/byu/relay-config.js'){res.writeHead(200,{'Content-Type':'application/javascript'}).end('window.BYU_RELAY_CONFIG=Object.freeze({enabled:false})');return}
    res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream'});
    res.end(fs.readFileSync(target));
  }catch{res.end()}
});
async function run(){
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.BYU_CHROMIUM||undefined,headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  const context=await browser.newContext({viewport:{width:1920,height:1080},reducedMotion:'reduce'});
  await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url+'/byu/projector/');
  await page.waitForSelector('#scene');
  await page.evaluate(()=>{window.testTransport=new BroadcastChannel('horst-byu-director-local-v2')});
  async function cue(key,config={}){
    await page.evaluate(([key,config])=>{window.beforeCue=document.querySelector('.br-stage');testTransport.postMessage({type:'command',source:'offline-smoke',action:'preview',key,config})},[key,config]);
    await page.waitForFunction(()=>{const art=document.querySelector('.br-stage');return art&&art!==beforeCue},null,{timeout:3000});
    await page.evaluate(async()=>{const photo=document.querySelector('.br-image,.tm-photo');try{await photo.decode()}catch{await photo.decode()}});
  }
  const keys=await page.evaluate(()=>ByuBroadcast.keys);
  assert.equal(keys.length,14);
  const layouts=new Set();
  for(const key of keys){
    await cue(key,{sound:'none'});
    const data=await page.locator('.br-stage').evaluate(el=>[el.dataset.look,el.querySelector('img.br-image,img.tm-photo').naturalWidth,el.querySelector('h1').getBoundingClientRect().width]);
    layouts.add(data[0]);assert.ok(data[1]>0&&data[2]>0,key);
    if(testRoot&&['touchdown','sack','interception','field','fourth','victory'].includes(key))await page.screenshot({path:testRoot+'/'+key+'-tv.png'});
  }
  assert.equal(layouts.size,14);
  const samples=[{width:390,height:844,label:'iphone'},{width:1024,height:1366,label:'ipad'},{width:1366,height:768,label:'wide'}];
  for(const {width,height,label} of samples){
    await page.setViewportSize({width,height});
    for(const key of ['downs','touchdown','fourth','victory']){
      await cue(key,{sound:'none'});
      const [a,b]=await page.evaluate(()=>[document.querySelector('.br-stage').getBoundingClientRect().toJSON(),document.querySelector('.br-title').getBoundingClientRect().toJSON()]);
      assert.ok(b.left>=a.left&&b.top>=a.top&&b.right<=a.right+1&&b.bottom<=a.bottom+1,label+' '+key);
    }
  }
  await page.evaluate(async()=>{
    const [a,v]=await Promise.all([fetch('/test-tone.wav').then(r=>r.blob()),fetch('/test-video.mp4').then(r=>r.blob())]);
    byuSetTransferredAudio('customabcdefghijkl',await ByuMedia.saveAudio('customabcdefghijkl',new File([a],'test.wav',{type:'audio/wav'})));
    await ByuMedia.saveVisual('custombcdefghijklm',new File([v],'test.mp4',{type:'video/mp4'}));
  });
  await cue('touchdown',{sound:'customabcdefghijkl',videoKey:'custombcdefghijklm',videoMode:'muted'});
  await page.waitForFunction(()=>ByuSoundboard.hasContinuingAudio());
  for(const {width,height,label} of samples){
    await page.setViewportSize({width,height});
    const {a,b,paused,muted}=await page.evaluate(()=>{
      const video=document.querySelector('video.cue-split-media');
      return {a:document.querySelector('.br-stage').getBoundingClientRect().toJSON(),b:video.getBoundingClientRect().toJSON(),paused:video.paused,muted:video.muted};
    });
    assert.ok(width<height?a.bottom<=b.top+1:a.right<=b.left+1,'No visual overlap: '+label);
    assert.equal(paused,false,label);assert.equal(muted,true,label);
    if(testRoot)await page.screenshot({path:testRoot+'/split-'+label+'.png'});
  }
  const host=await context.newPage();await host.goto(url+'/byu/?view=control');
  await host.evaluate(()=>ByuDirector.hostCommand('normal'));
  await page.waitForFunction(()=>!document.querySelector('video.cue-split-media:not([hidden])'));
  assert.equal(await page.evaluate(()=>ByuSoundboard.hasContinuingAudio()),true);
  await page.evaluate(async()=>{
    const img=await fetch('/byu/assets/IMG_0823.webp').then(r=>r.blob());
    await ByuMedia.saveVisual('victory',new File([img],'example.webp',{type:'image/webp'}));
  });
  await cue('victory',{graphic:'uploaded',sound:'none'});
  await page.waitForSelector('.br-stage img[data-broadcast="custom"]',{timeout:3000});
  await page.evaluate(()=>{
    // This is a deterministic iframe stand-in; it never contacts YouTube.
    const real=window.ByuYouTube;
    Object.assign(real,{play:async(_,mode,parent)=>{
      if(mode!=='muted')throw Error('Expected muted video');
      const video=document.createElement('div');video.className='youtube-jumbotron cue-split-media test-fake-youtube';parent.append(video);
    },stop:()=>document.querySelector('.test-fake-youtube')?.remove()});
  });
  await cue('touchdown',{sound:'customabcdefghijkl',youtubeId:'abcdefghijk',videoMode:'muted'});
  await page.waitForFunction(()=>document.querySelector('.test-fake-youtube')&&ByuSoundboard.hasContinuingAudio());
  await host.evaluate(()=>ByuDirector.hostCommand('normal'));
  await page.waitForFunction(()=>!document.querySelector('.test-fake-youtube'));
  assert.equal(await page.evaluate(()=>ByuSoundboard.hasContinuingAudio()),true);
  throwIfErrors();
  console.log(JSON.stringify({verifiedCues:keys.length,uniqueLayouts:layouts.size,tested:samples.map(s=>s.label),video:'nonoverlapping muted playback',audio:'continues after normal command',errors},null,2));
  await browser.close();
  function throwIfErrors(){if(errors.length)throw Error(errors.join('\n'))}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{
  server.close();
  fs.rmSync(scratch,{recursive:true,force:true});
  // Close the browser subprocess on errors as well, after local fixture cleanup.
  if(process.exitCode)process.exit(process.exitCode);
});
