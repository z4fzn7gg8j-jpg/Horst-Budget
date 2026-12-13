const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=process.env.BYU_TEST_ROOT||path.resolve(__dirname,'../..');
const out=process.env.BYU_TEST_OUTPUT;
const kinds=['Cougar Cam','Cosmo Dance Cam','Cougar Kiss Cam','Roar Cam','Cougar Flex Cam'];
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.jpeg':'image/jpeg','.jpg':'image/jpeg'};
async function ready(page,count){
 await page.waitForFunction(count=>document.querySelectorAll('.cam-bcast[data-ready=true]').length===count,count,{timeout:4500});
}
async function measure(page,expected,{viewport,kind,count,orientation}){
 const rows=await page.locator('.cam-bcast video').evaluateAll(videos=>videos.map(v=>{
  const b=v.getBoundingClientRect(),a=v.parentElement.getBoundingClientRect(),cam=v.closest('.cam-bcast'),label=cam.querySelector('.cam-bcast-name').getBoundingClientRect();
  const art=cam.querySelector(cam.dataset.popout?'.cam-bcast-hero':'.cam-bcast-kiss .cam-bcast-cutout')?.getBoundingClientRect();
  const box=cam.getBoundingClientRect();
  const cross=art?Math.max(0,Math.min(art.right,a.right)-Math.max(art.left,a.left)):0;
  const artworkInside=!art||(art.width>0&&art.height>0&&art.left>=box.left-1&&art.right<=box.right+1&&art.top>=box.top-1&&art.bottom<=box.bottom+1);
  const lens=cam.querySelector('.cam-bcast-lens');
  const filter=getComputedStyle(v).filter;
  const overlap=Math.max(0,Math.min(label.right,a.right)-Math.max(label.left,a.left))*Math.max(0,Math.min(label.bottom,a.bottom)-Math.max(label.top,a.top));
  return {natural:[v.videoWidth,v.videoHeight],ratio:b.width/b.height,inside:[b.top>=-1,b.bottom<=innerHeight+1,b.left>=-1,b.right<=innerWidth+1],box:[b.top,b.left,b.width,b.height],audio:v.srcObject?.getAudioTracks().length,muted:v.muted&&v.volume===0,fit:getComputedStyle(v).objectFit,overlap,artworkInside,cross,filter,lens:!!lens,popout:cam.dataset.popout||'',width:a.width};
 }));
 const clipping=await page.evaluate(()=>{
  const panel=document.querySelector('.jumbotron-content').getBoundingClientRect();
  return [...document.querySelectorAll('.fan-cam-title,.fan-roar-hud,.cam-bcast video')].filter(e=>{
   const b=e.getBoundingClientRect();
   return b.top<panel.top-1||b.bottom>panel.bottom+1;
  }).map(e=>e.className||'feed');
 });
 assert.deepEqual(clipping,[],`${viewport}: ${kind}; ${count} feeds; ${orientation}; clipped elements: ${clipping.join(', ')}`);
 assert.equal(rows.length,count,`${viewport} ${kind} ${count} ${orientation}`);
 for (const row of rows) {
  const [width,height]=row.natural, at=`${viewport}: ${kind}; ${count} feeds; ${orientation}; ${JSON.stringify(row)}`;
  assert.ok(expected.includes(width+'x'+height),at);
  assert.ok(row.box[2]>0&&row.box[3]>0,at);
  assert.ok(Math.abs(row.ratio-width/height)<.025,at);
  assert.ok(row.inside.every(Boolean),at);
  assert.equal(row.fit,'contain',at);
  assert.equal(row.audio,0,at);
  assert.equal(row.muted,true,at);
  assert.ok(row.overlap<1,at);
  assert.ok(row.artworkInside,'Cosmo stays inside the stage: '+at);
  assert.ok(row.cross<=Math.max(3,row.width*.075)+1,'a lean-in cannot cover the center of the feed: '+at);
  assert.ok(row.lens&&row.filter!=='none','real camera picture is color graded: '+at);
  if(count===1&&viewport==='TV widescreen')assert.ok(row.popout&&row.cross>1,'solo wide feed should get a visible pop-out: '+at);
 }
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BYU_CHROMIUM||undefined,headless:true,args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({viewport:{width:1920,height:1080},reducedMotion:'reduce'});
  await ctx.route('**/*',r=>{
   const u=new URL(r.request().url());if(u.hostname!=='localhost')return r.abort();
   if(u.pathname==='/byu/relay-client.js')return r.fulfill({contentType:'text/javascript',body:`window.listeners=[];window.ByuRelay=new Proxy({}, {get:(_t,key)=>key==='subscribe'?fn=>listeners.push(fn):['configured','ready','qrReady'].includes(key)?()=>true:()=>Promise.resolve()})`});
   const f=path.join(root,u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname);
   return fs.existsSync(f)?r.fulfill({path:f,contentType:types[path.extname(f)]||'application/octet-stream'}):r.fulfill({status:404});
  });
  const page=await ctx.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://localhost/byu/projector/');
  await page.waitForURL('**/?view=projector');await page.waitForSelector('#scene');
  await page.evaluate(()=>{
   const emit=message=>listeners.forEach(f=>f(message)), sources=new Map(), active=new Map();
   function camSource(w,h){
    const key=w+'x'+h;if(sources.has(key))return sources.get(key);
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');
    const draw=()=>{
     const small=Math.min(w,h);
     // Distinct boundary strips and a round face reveal over-crop/stretch.
     g.fillStyle='#2b5166';g.fillRect(0,0,w,h);
     g.strokeStyle='#e5f5ff';g.lineWidth=3;g.strokeRect(5,5,w-10,h-10);
     g.fillStyle='#debd99';g.beginPath();g.arc(w*.5,h*.45,small*.19,0,Math.PI*2);g.fill();
     g.fillStyle='#fff';g.textAlign='center';g.font='bold '+Math.round(small*.06)+'px system-ui';g.fillText(key+' TEST',w*.5,h*.82);
    };
    draw();setInterval(draw,115);
    const stream=c.captureStream(12);
    window.mockCameraAudio??=new AudioContext();
    stream.addTrack(window.mockCameraAudio.createMediaStreamDestination().stream.getAudioTracks()[0]);
    stream.testRotate=(width,height)=>{w=width;h=height;c.width=w;c.height=h;draw()};
    sources.set(key,stream);return stream;
   }
   window.camAttach=(idx,kind,w,h)=>{
    const id='guest-'+idx,member='cell-'+idx,a={id,member,kind,name:'Guest '+idx,score:kind==='Roar Cam'?72:null,seconds:kind==='Roar Cam'?9:null};
    active.set(idx,a);emit({type:'activity',...a});
    emit({type:'stream',member,stream:camSource(w,h)});
   };
   window.camDrop=idx=>{
    const a=active.get(idx);if(a){emit({type:'media-ended',member:a.member});emit({type:'leave',member:a.member,id:a.id});active.delete(idx)}
   };
   window.camClear=()=>{[...active.keys()].reverse().forEach(window.camDrop)};
   setInterval(()=>{for(const a of active.values())emit({type:'activity',...a})},1800);
  });
  let scenarios=0;const failures=[];
  const check=async(...args)=>{try{await measure(...args)}catch(e){failures.push(e.message)}};
  for(const [width,height,viewport] of [[390,844,'phone portrait'],[844,390,'phone landscape'],[820,1180,'tablet portrait'],[1920,1080,'TV widescreen']]){
   await page.setViewportSize({width,height});
   for(const kind of kinds)for(const [w,h,orientation] of [[480,270,'landscape'],[270,480,'portrait'],[360,360,'square']]){
    await page.evaluate(x=>window.camAttach(0,...x),[kind,w,h]);await ready(page,1);
    await check(page,[w+'x'+h],{viewport,kind,count:1,orientation});scenarios++;
    if(out&&((viewport.startsWith('phone')&&orientation==='portrait')||(kind==='Cougar Kiss Cam'&&viewport==='TV widescreen')))await page.screenshot({path:path.join(out,'solo-'+viewport.replaceAll(' ','-')+'-'+kinds.indexOf(kind)+'.jpg'),quality:88});
    await page.evaluate(()=>window.camClear());
   }
   for(const orientation of ['all landscape','mixed landscape / portrait / square'])for(const count of [2,3,4]){
    await page.evaluate(([kinds,count,mixed])=>{for(let i=0;i<count;i++){const ratio=mixed?[[480,270],[270,480],[360,360],[300,480]][i]:[480,270];window.camAttach(i,kinds[(count+i)%kinds.length],...ratio)}},[kinds,count,orientation!=='all landscape']);
    await ready(page,count);
    await check(page,['480x270','270x480','360x360','300x480'],{viewport,kind:'multi',count,orientation});scenarios++;
    if(out&&orientation!=='all landscape'&&count===4)await page.screenshot({path:path.join(out,'multi-'+viewport.replaceAll(' ','-')+'.jpg'),quality:88});
    await page.evaluate(()=>window.camClear());
   }
  }
  if(failures.length)console.warn(failures.join('\n'));
  await page.evaluate(()=>window.camAttach(0,'Roar Cam',270,480));await ready(page,1);
  await page.evaluate(()=>{window.firstCam=document.querySelector('.cam-bcast video');window.firstStream=firstCam.srcObject;window.camAttach(1,'Cosmo Dance Cam',480,270)});await ready(page,2);
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.cam-bcast video')].includes(window.firstCam)),true,'Starting a second camera must not remount the original');
  await page.evaluate(()=>window.camDrop(1));await ready(page,1);
  assert.equal(await page.evaluate(()=>document.querySelector('.cam-bcast video')===firstCam&&firstCam.srcObject===firstStream),true,'Returning to solo must repaint only layout, not the original video');
  assert.equal(await page.locator('#spectatorRoarTime').textContent(),'9s','Roar scoring must still be shown in solo view');
  assert.equal(await page.locator('.cam-bcast-roar').evaluate(frame=>frame.style.getPropertyValue('--roar-energy')),'0.72','The outer light follows the existing Roar level, not an audio track.');
  assert.equal(await page.locator('.cam-bcast-sidefx').evaluate(e=>getComputedStyle(e).display),'none','Stage motion obeys reduced-motion mode.');
  assert.equal(await page.locator('.cam-bcast-take').evaluate(e=>getComputedStyle(e,'::before').animationName),'none','The opening cue also obeys reduced-motion mode.');
  await page.evaluate(()=>firstCam.cameraSource.testRotate(480,270));
  await page.waitForFunction(()=>firstCam.videoWidth===480&&firstCam.videoHeight===270);
  await measure(page,['480x270'],{viewport:'TV widescreen',kind:'Roar Cam',count:1,orientation:'rotated in place'});
  assert.equal(await page.evaluate(()=>document.querySelector('.cam-bcast video')===firstCam&&firstCam.srcObject===firstStream),true,'Rotation preserves the original feed');
  await page.emulateMedia({reducedMotion:'no-preference'});
  const styles=[];
  for(const kind of kinds){
    await page.evaluate(x=>{window.camClear();window.camAttach(0,x,480,270);},kind);
    await ready(page,1);
    const style=await page.locator('.cam-bcast-lens').evaluate(node=>({
      motion:getComputedStyle(node,'::after').animationName,
      stageMotion:getComputedStyle(node.closest('.cam-bcast').querySelector('.cam-bcast-sidefx i')).animationName,
      photo:getComputedStyle(node.closest('.cam-bcast').querySelector('video')).filter,
      open:getComputedStyle(node.closest('.cam-bcast').querySelector('.cam-bcast-take'),'::before').animationName,
      venue:getComputedStyle(node.closest('.cam-bcast').querySelector('.cam-bcast-venue')).backgroundImage,
      sceneryDepth:Number(getComputedStyle(node.closest('.cam-bcast').querySelector('.cam-bcast-atmosphere')).zIndex)
    }));
    assert.match(style.open,/^air-/);
    assert.ok(style.sceneryDepth < Number(await page.locator('.cam-bcast-aperture').evaluate(el=>getComputedStyle(el).zIndex)),'The complete cue sits behind the live feed.');
    const venue=style.venue.match(/^url\("(.*)"\)$/)?.[1];
    assert.ok(await page.evaluate(async url=>{ const art = new Image();art.src=url;await art.decode();return art.naturalWidth > 0; },venue));
    styles.push(style);
    if(out){
      await page.evaluate(name=>{
        const cue=document.getAnimations().find(animation=>animation.animationName===name);
        if(cue){cue.pause();cue.currentTime=280;}
      },style.open);
      await page.screenshot({path:path.join(out,'open-TV-'+kinds.indexOf(kind)+'.jpg'),quality:90});
    }
  }
  assert.equal(new Set(styles.map(s=>s.motion)).size,5,'each camera animates its own lens accents');
  assert.equal(new Set(styles.map(s=>s.stageMotion)).size,5,'each camera gives the outside stage a distinct motion effect');
  assert.equal(new Set(styles.map(s=>s.photo)).size,5,'each camera has its own visible grade');
  assert.equal(new Set(styles.map(s=>s.open)).size,5,'Five unique entrance cues.');
  assert.equal(new Set(styles.map(s=>s.venue)).size,5,'Five local archive backgrounds.');
  const logo=page.locator('.cam-bcast:not(.cam-bcast-compact) .cfp-lockup-cam .cfp-lockup-mark');
  await logo.waitFor();
  assert.ok(await logo.evaluate(i=>i.decode().then(()=>i.naturalWidth>0)));
  assert.match(await logo.getAttribute('src'),/cfp-2026-dark\.svg$/);
  const box=await logo.locator('..').boundingBox(), aperture=await page.locator('.cam-bcast-aperture').boundingBox();
  assert.ok(box.y>=aperture.y+aperture.height-1,'the playoff badge stays off the camera aperture');
  assert.deepEqual(errors,[]);
  assert.equal(failures.length,0,`${failures.length}/${scenarios} framing cases failed`);
  console.log('PASS: '+scenarios+' camera framing cases, persistent solo-to-duo-to-solo video, and in-place rotation.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
