const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
// Run with Node + Playwright. Set BYU_CHROMIUM for a local browser binary.
const root = process.env.BYU_TEST_ROOT || path.resolve(__dirname,'../..');
const out = process.env.BYU_TEST_OUTPUT || path.join(require('node:os').tmpdir(),'horst-fancam-previews');
const stub = `window.BYU_RELAY_CONFIG={enabled:false};
window.byuTestListeners=[];window.cameraRelayStarts=[];window.cameraRelayLeaves=[];
window.cameraRelayReady=true;window.cameraRelayInitializations=[];
window.ByuRelay = new Proxy({}, {get:(_t,k)=>{
 if(k==='configured'||k==='qrReady') return ()=>true;
 if(k==='ready') return ()=>window.cameraRelayReady;
 if(k==='initialize') return role=>window.cameraRelayInitializations.push(role);
 if(k==='begin') return (a,stream)=>window.cameraRelayStarts.push({a,stream});
 if(k==='leave') return a=>window.cameraRelayLeaves.push(a);
 if(k==='subscribe') return fn=>{window.byuTestListeners.push(fn);return()=>{}};
 return ()=>Promise.resolve();
}});`;
const streamHelper = `function fake(w,h,seed) {
 const c=document.createElement('canvas'); c.width=w;c.height=h;
 const g=c.getContext('2d');
 const paint=()=>{g.fillStyle=seed%2?'#435870':'#34575e';g.fillRect(0,0,w,h);g.fillStyle='#dfedf3';g.fillRect(9,9,w-18,3);g.fillRect(9,h-12,w-18,3);g.fillRect(9,9,3,h-18);g.fillRect(w-12,9,3,h-18);g.fillStyle=seed%2?'#e1c5ac':'#ccae97';g.beginPath();g.ellipse(w*.5,h*.39,Math.min(w,h)*.122,Math.min(w,h)*.155,0,0,7);g.fill();g.fillStyle='#23344f';g.beginPath();g.ellipse(w*.5,h*.82,Math.min(w,h)*.24,Math.min(w,h)*.27,0,0,7);g.fill();g.fillStyle='#f8faff';g.textAlign='center';g.font='bold '+Math.min(w,h)*.045+'px sans-serif';g.fillText('SYNTHETIC TEST FEED',w*.5,h*.89);}; paint();setInterval(paint,100);return c.captureStream(15);
}`;
const kinds = ['Cougar Cam','Cosmo Dance Cam','Cougar Kiss Cam','Roar Cam','Cougar Flex Cam'];
const types = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.BYU_CHROMIUM || undefined,headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try {
  const ctx=await browser.newContext({viewport:{width:1440,height:810},reducedMotion:'reduce'});
  await ctx.route('**/*',async r=>{
   const url=new URL(r.request().url());
   if(url.hostname!=='localhost') return r.abort();
   if(url.pathname==='/byu/relay-client.js') return r.fulfill({contentType:'text/javascript',body:stub});
   const f=path.join(root,url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname);
   if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
   return r.fulfill({contentType:types[path.extname(f)]||'application/octet-stream',path:f});
  });
  const page=await ctx.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://localhost/byu/projector/');
  await page.waitForURL('**/?view=projector');
  await page.waitForSelector('#scene');
  await page.evaluate(new Function(streamHelper+`
    window.testStream=fake;
    window.emit=(m)=>byuTestListeners.forEach(f=>f(m));
    window.attach=(idx,kind,w,h)=>{
      const a={id:'guest-'+idx, member:'cell-'+idx, name:'Guest '+(idx+1), kind,duration:15,score:26,seconds:9};
      const stream=fake(w,h,idx);
      const ac = new AudioContext(); const mic = ac.createMediaStreamDestination();
      stream.addTrack(mic.stream.getAudioTracks()[0]);
      window.emit({type:'activity',...a});
      window.emit({type:'stream',member:a.member,stream});
    };
    window.detach=(idx)=>{window.emit({type:'media-ended',member:'cell-'+idx});window.emit({type:'leave',member:'cell-'+idx,id:'guest-'+idx});};
  `));
  const verify = async (p,w,h)=>{
    const cam=p.locator('.cam-bcast[data-ready=true]').first();
    await cam.waitFor();
    const props=await cam.locator('video').evaluate(v=>{
      const b=v.getBoundingClientRect(), c=v.closest('.cam-bcast').getBoundingClientRect(), style=getComputedStyle(v);
      return {width:v.videoWidth,height:v.videoHeight,ratio:b.width/b.height,fit:style.objectFit,box:{w:b.width,h:b.height},audio:v.srcObject.getAudioTracks().length,muted:v.muted,volume:v.volume,within:b.left>=c.left&&b.right<=c.right&&b.top>=c.top&&b.bottom<=c.bottom};
    });
    assert.equal(props.width,w); assert.equal(props.height,h); assert.ok(Math.abs(props.ratio-w/h)<0.02,JSON.stringify(props));
    assert.equal(props.fit,'contain'); assert.equal(props.muted,true); assert.equal(props.volume,0); assert.equal(props.audio,0); assert.equal(props.within,true);
    return props;
  };
  fs.mkdirSync(out,{recursive:true});
  for(let i=0;i<kinds.length;i++){
    await page.evaluate(([i,kind])=>window.attach(i,kind, i%2?360:640, i%2?640:360),[i,kinds[i]]);
    const props=await verify(page,i%2?360:640,i%2?640:360);
    await page.locator('.cam-bcast').screenshot({path:out+'/'+i+'-wide.jpg',quality:90});
    console.log(kinds[i],props);
    await page.evaluate(i=>window.detach(i),i);
  }
  for(let i=0;i<4;i++)await page.evaluate(([i,kind])=>window.attach(i,kind, i%2?360:640, i%2?640:360),[i,kinds[i]]);
  await page.waitForSelector('.fan-broadcast-grid[data-count="4"] .cam-bcast[data-ready=true]');
  await page.waitForFunction(()=>document.querySelectorAll('.fan-broadcast-grid .cam-bcast[data-ready=true]').length===4);
  await page.evaluate(()=>window.stable = document.querySelector('.fan-tile[data-activity="cell-2:guest-2"] video'));
  await page.screenshot({path:out+'/multiview-wide.jpg',quality:90});
  await page.evaluate(()=>window.detach(1));
  await page.waitForSelector('.fan-broadcast-grid[data-count="3"]');
  assert.equal(await page.evaluate(()=>window.stable===document.querySelector('.fan-tile[data-activity="cell-2:guest-2"] video')),true);
  await page.evaluate(()=>window.attach(1,'Cosmo Dance Cam',360,640));
  await page.waitForSelector('.fan-broadcast-grid[data-count="4"] .fan-tile[data-activity="cell-1:guest-1"] .cam-bcast[data-ready=true]');
  assert.equal(await page.evaluate(()=>window.stable===document.querySelector('.fan-tile[data-activity="cell-2:guest-2"] video')),true);
  await page.evaluate(()=>window.detach(1));
  for(const [w,h,label] of [[390,844,'iphone'],[820,1180,'ipad'],[1920,1080,'tv']]){
    await page.setViewportSize({width:w,height:h});
    await page.screenshot({path:out+'/multiview-'+label+'.jpg',quality:87});
    assert.equal(await page.locator('.fan-grid').evaluate(e=>e.scrollWidth<=e.clientWidth+2),true);
  }
  for(const [w,h,label] of [[390,844,'iphone'],[820,1180,'ipad']]){
    await page.setViewportSize({width:w,height:h});
    await page.goto('http://localhost/byu/?view=camera&mode=Cosmo%20Dance%20Cam');
    await page.waitForSelector('#startCam');
    await page.evaluate(new Function(streamHelper+`navigator.mediaDevices.getUserMedia=async()=>fake(360,640,7);`));
    await page.locator('#startCam').click();
    await verify(page,360,640);
    assert.equal(await page.locator('#startCam').isDisabled(),true);
    assert.equal(await page.locator('#stopCam').isEnabled(),true);
    await page.screenshot({path:out+'/guest-'+label+'.jpg',quality:87});
    await page.locator('#stopCam').click();
    await page.waitForSelector('.cam-bcast[data-ready=false]');
  }
  await page.setViewportSize({width:390,height:844});
  await page.goto('http://localhost/byu/camera/?mode=Cosmo%20Dance%20Cam');
  await page.waitForSelector('#startCam');
  assert.equal(await page.locator('.cam-bcast').getAttribute('data-camera-kind'),'Cosmo Dance Cam');
  assert.equal(await page.locator('#stopCam').isDisabled(),true);
  await page.evaluate(new Function(streamHelper+`
    window.fakeCamera=fake;
    window.camEmit=(connected,message)=>window.byuTestListeners.forEach(cb=>cb({type:'status',connected,message}));
    window.captureCalls=0;
    navigator.mediaDevices.getUserMedia=async()=>{
      window.captureCalls++;
      throw new DOMException('Synthetic denied permission','NotAllowedError');
    };
  `));
  assert.equal(await page.evaluate(()=>captureCalls),0);
  await page.locator('#startCam').click();
  await page.waitForFunction(()=>document.getElementById('camStatus').textContent.includes('browser’s site settings'));
  assert.equal(await page.locator('#startCam').isEnabled(),true);
  await page.evaluate(()=>{
    navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>{window.resolveCamera=resolve});
  });
  await page.locator('#startCam').click();
  await page.waitForFunction(()=>typeof window.resolveCamera==='function');
  await page.locator('#stopCam').click();
  await page.evaluate(()=>{
    window.cancelledCapture=fakeCamera(360,640,11);
    resolveCamera(cancelledCapture);
  });
  await page.waitForFunction(()=>cancelledCapture.getVideoTracks()[0].readyState==='ended');
  assert.equal(await page.evaluate(()=>cameraRelayStarts.length),0);
  assert.equal(await page.locator('#cam').evaluate(v=>v.srcObject===null),true);
  await page.evaluate(()=>{
    navigator.mediaDevices.getUserMedia=async()=>{
      const stream=fakeCamera(360,640,15);
      const audio=new AudioContext();
      stream.addTrack(audio.createMediaStreamDestination().stream.getAudioTracks()[0]);
      window.currentCapture=stream;
      return stream;
    };
  });
  await page.locator('#startCam').click();
  await verify(page,360,640);
  assert.equal(await page.evaluate(()=>currentCapture.getAudioTracks()[0].readyState), 'ended');
  assert.equal(await page.evaluate(()=>cameraRelayStarts[0].stream.getAudioTracks().length),0);
  await page.evaluate(()=>camEmit(false,'Reconnecting to stadium…'));
  await page.waitForFunction(()=>document.getElementById('camConnection').textContent.includes('Reconnecting'));
  assert.match(await page.locator('#camStatus').textContent(), /joined the Jumbotron/);
  await page.evaluate(()=>camEmit(true,'Stadium reconnected'));
  await page.locator('#camConnection').waitFor({state:'hidden'});
  await page.evaluate(()=>{
    const camera=currentCapture.getVideoTracks()[0];
    camera.stop();camera.dispatchEvent(new Event('ended'));
  });
  await page.waitForFunction(()=>document.getElementById('camStatus').textContent.includes('camera disconnected'));
  assert.equal(await page.locator('#cam').evaluate(v=>v.srcObject===null),true);
  assert.equal(await page.evaluate(()=>cameraRelayLeaves.length),1);
  await page.locator('#startCam').click();
  await verify(page,360,640);
  await page.evaluate(()=>camEmit(false,'Session ended. Scan the current QR code.'));
  await page.waitForFunction(()=>document.getElementById('camStatus').textContent.includes('session ended'));
  assert.equal(await page.evaluate(()=>currentCapture.getVideoTracks()[0].readyState),'ended');
  await page.locator('#startCam').click();
  await verify(page,360,640);
  await page.evaluate(()=>{
    dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
    dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
  });
  assert.equal(await page.evaluate(()=>currentCapture.getVideoTracks()[0].readyState),'ended');
  assert.equal(await page.evaluate(()=>cameraRelayInitializations.at(-1)),'camera');
  assert.equal(await page.locator('#cam').evaluate(v=>v.srcObject===null),true);
  assert.match(await page.locator('#camStatus').textContent(),/Camera is off/);

  await page.goto('http://localhost/byu/?view=camera&mode=Roar%20Cam');
  await page.waitForSelector('#startCam');
  await page.evaluate(new Function(streamHelper+`
    window.testRoarNow=1000;
    window.performance.now=()=>window.testRoarNow;
    navigator.mediaDevices.getUserMedia=async constraints=>{
      window.roarConstraints=constraints;
      const stream=fake(360,640,19);
      const audio=new AudioContext();
      stream.addTrack(audio.createMediaStreamDestination().stream.getAudioTracks()[0]);
      window.roarCapture=stream;
      return stream;
    };
  `));
  await page.locator('#startCam').click();
  await verify(page,360,640);
  await page.waitForFunction(()=>document.getElementById('camStatus').textContent.startsWith('Roar!'));
  assert.equal(await page.evaluate(()=>cameraRelayStarts.at(-1).stream.getAudioTracks().length),0);
  assert.equal(await page.evaluate(()=>roarCapture.getAudioTracks()[0].readyState),'live');
  assert.equal(await page.evaluate(()=>Boolean(roarConstraints.audio)),true);
  await page.evaluate(()=>window.testRoarNow=17000);
  await page.waitForFunction(()=>document.getElementById('camStatus').textContent.startsWith('Final roar score:'));
  assert.equal(await page.evaluate(()=>roarCapture.getAudioTracks()[0].readyState),'ended','scoring releases the microphone immediately');
  assert.equal(await page.evaluate(()=>roarCapture.getVideoTracks()[0].readyState),'live','the final picture can stay up briefly');
  await page.locator('#stopCam').click();
  assert.deepEqual(await page.evaluate(()=>roarCapture.getTracks().map(x=>x.readyState)),['ended','ended']);
  assert.equal(await page.evaluate(()=>cameraRelayLeaves.length),1,'Stop closes the residual video peer after finishing');
  console.log('PASS: permission denied, late permission cancelled, mic never forwarded, hardware loss, transient recovery, expired session cleanup, pagehide/bfcache restore, Roar mic cleanup.');
  assert.equal(errors.length,0,errors.join('\n')); console.log('PASS: five Jumbotron modes, 4-way mixed orientation, third camera retains video after second exits, responsive three-up, iPhone/iPad guest start/stop, synthetic audio stripped.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
