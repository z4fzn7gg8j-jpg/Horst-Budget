/* Guest-owned camera. No capture begins until the guest taps Start. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const stopTracks=stream=>stream?.getTracks().forEach(track=>track.stop());
function markup(mode,roar){
 return `<main class="guestPlay guest-camera-view"><h2>${mode}</h2>
   <div class="guest-camera-stage">
     <video id="cam" autoplay playsinline muted></video>
     ${roar?'<div class="roar-game-hud"><strong id="roarTime">15s</strong><div class="roar-game-track"><div id="roarLevel"></div></div><strong id="roarScore">0 / 100</strong><p id="roarPeak">Peak roar: 0</p></div>':''}
   </div>
   <div class="guest-camera-controls"><button id="startCam">${roar?'Start Roar Challenge':'Start Fan Cam'}</button>
     <button id="stopCam" class="danger" disabled>Stop camera</button>
     <a class="button" href="/byu/?view=guest">Back to activities</a></div>
   <p id="camStatus" role="status">${roar?'Cheer for 15 seconds. Your mic scores your cheer on this device only. The Jumbotron gets silent video and your score.':'Your video may appear on the Jumbotron. Your microphone stays off.'}</p>
   <p id="camConnection" aria-live="polite" hidden></p>
 </main>`;
}
function cameraError(error,roar){
 const which=roar?'camera and microphone':'camera';
 switch(error?.name){
  case 'NotAllowedError': case 'PermissionDeniedError': case 'SecurityError':
    return 'Allow '+which+' access in your browser’s site settings, then tap Start again.';
  case 'NotFoundError': case 'DevicesNotFoundError':
    return 'No '+(roar?'camera or microphone':'camera')+' was found. Check that your device is connected.';
  case 'NotReadableError': case 'TrackStartError': case 'AbortError':
    return 'The '+(roar?'camera or microphone':'camera')+' couldn’t start. Close other apps using it and try again.';
  case 'OverconstrainedError':
    return 'This device couldn’t use the requested camera setup. Try another camera or browser.';
  default: return error?.message||'Couldn’t start the camera. Try again.';
 }
}
function mount({mode,remote}){
 const roar=mode==='Roar Cam', video=$('cam'), start=$('startCam'), stopButton=$('stopCam');
 const status=$('camStatus'), connection=$('camConnection'), relay=window.ByuRelay, director=window.ByuDirector;
 const frame=window.ByuCamFrames.frame(video,mode);
 let phase='idle', generation=0, stream=null, mic=null, audio=null, pulse=0, finalTimer=0, animation=0, pageAway=false;
 function message(text){if(status.textContent!==text)status.textContent=text}
 function controls(next){
  phase=next;
  start.disabled=next!=='idle';
  stopButton.disabled=next==='idle';
 }
 function network(text){
  connection.hidden=!text;
  if(connection.textContent!==text)connection.textContent=text;
 }
 function clearMic(){
  cancelAnimationFrame(animation);animation=0;
  stopTracks(mic);mic=null;
  if(audio){const context=audio;audio=null;context.close().catch(()=>{})}
 }
 function reset(text=''){
  const ending=phase;
  generation++;
  clearInterval(pulse);pulse=0;clearTimeout(finalTimer);finalTimer=0;
  clearMic();
  if(ending!=='idle')director.leave();
  // finish() releases the activity but leaves the last five seconds of
  // picture up. Stop or page navigation must also end that residual peer.
  if(ending==='result'&&remote)relay.leave();
  stopTracks(stream);stream=null;
  video.pause();video.srcObject=null;frame?.refreshCamera();
  controls('idle');
  if(text)message(text);
 }
 function hud(seconds,level,peak){
  $('roarTime').textContent=seconds+'s';
  $('roarLevel').style.width=level+'%';
  $('roarScore').textContent=level+' / 100';
  $('roarPeak').textContent='Peak roar: '+peak;
 }
 const onStatus=event=>{
  if(!remote||event.type!=='status'||pageAway)return;
  const text=String(event.message||'');
  if(!event.connected&&/session ended|scan the current/i.test(text)){
   if(phase!=='idle')reset('Camera stopped because this stadium session ended.');
   network('Scan the current Jumbotron QR code to rejoin.');
  }else if(!event.connected){
   network(/reconnect|network/i.test(text)?'Reconnecting to the Jumbotron. Your camera is still under your control.':text);
  }else if(/media reconnect|media connection:/i.test(text)){
   network('Reconnecting the live picture. Your camera preview stays on this device.');
  }else{
   network('');
  }
 };
 relay?.subscribe(onStatus);
 start.onclick=async()=>{
  if(phase!=='idle'||pageAway)return;
  if(remote&&!relay.ready()){message('Not connected yet. Scan the current Jumbotron QR code, or wait for the connection to return.');return}
  const devices=navigator.mediaDevices;
  if(!window.isSecureContext||typeof devices?.getUserMedia!=='function'){
   message(!window.isSecureContext?'Open this page over HTTPS to use your camera.':'This browser can’t open the camera. Try Safari or Chrome.');return;
  }
  const run=++generation;
  controls('starting');network('');message('Waiting for '+(roar?'camera and microphone':'camera')+' permission…');
  if(roar)hud(15,0,0);
  let input;
  try{
   let resumed;
   if(roar){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)throw Error('Microphone scoring is unavailable on this browser.');
    audio=new Audio();
    // Kick off both APIs from this tap; neither may block the browser from
    // presenting the other permission prompt on a mobile device.
    resumed=audio.resume().then(()=>true,()=>false);
   }
   input=await devices.getUserMedia({video:{facingMode:{ideal:'user'}},audio:roar?{echoCancellation:false,autoGainControl:false,noiseSuppression:false}:false});
   if(run!==generation||pageAway){stopTracks(input);return}
   const camera=input.getVideoTracks()[0];
   if(!camera)throw Error('No camera picture was received. Check your camera and try again.');
   stream=new MediaStream([camera]);
   if(roar){
    const microphone=input.getAudioTracks()[0];
    if(!microphone)throw Error('Allow microphone access to enter the Roar Challenge.');
    mic=new MediaStream([microphone]);
   }
   input.getTracks().filter(track=>!stream.getTracks().includes(track)&&!mic?.getTracks().includes(track)).forEach(track=>track.stop());
   camera.addEventListener('ended',()=>{
    if(run===generation)reset('Your camera disconnected. Tap Start to reconnect it.');
   },{once:true});
   camera.addEventListener('mute',()=>{if(run===generation){frame?.refreshCamera();if(camera.muted)network('Camera interrupted. If it doesn’t return, stop and start it again.')}});
   camera.addEventListener('unmute',()=>{if(run===generation){frame?.refreshCamera();if(!remote||relay.ready())network('')}});
   if(roar)mic.getAudioTracks()[0].addEventListener('ended',()=>{
    if(run===generation&&phase!=='result')reset('Your microphone disconnected. Tap Start to try the challenge again.');
   },{once:true});
   video.srcObject=stream;
   video.play().catch(()=>{}); // muted & inline; metadata still owns frame fitting
   const name=sessionStorage.getItem('byu-guest-name')||'Cougar Fan';
   if(!roar){
    controls('running');
    if(remote){director.start(mode,name,0,stream);pulse=setInterval(()=>director.pulse(),2000)}
    message(remote?'Fan Cam joined the Jumbotron queue. Your microphone is off.':'Local preview only. Your microphone is off.');
    return;
   }
   // A revoked AudioContext must not leave an already-granted camera running
   // indefinitely. The timer is cleared when the context settles normally.
   let audioTimeout;
   const started=await Promise.race([resumed,new Promise(resolve=>{audioTimeout=setTimeout(()=>resolve(false),2500)})]);
   clearTimeout(audioTimeout);
   if(run!==generation||pageAway)return;
   if(!started||!audio||audio.state!=='running')throw Error('Couldn’t start microphone scoring. Tap Start again.');
   const source=audio.createMediaStreamSource(mic),analyser=audio.createAnalyser();
   analyser.fftSize=1024;source.connect(analyser);
   const samples=new Float32Array(analyser.fftSize);
   let peak=0,level=0,lastPublish=0;
   const deadline=performance.now()+15000;
   controls('running');director.start(mode,name,15,stream);director.updateScore(0,15);
   message('Roar! Only your silent video and score are shared.');
   function tick(){
    if(run!==generation||phase!=='running')return;
    analyser.getFloatTimeDomainData(samples);
    level=Math.round(level*.65+window.ByuRoar.score(samples)*.35);
    peak=Math.max(peak,level);
    const now=performance.now(),seconds=Math.max(0,Math.ceil((deadline-now)/1000));
    hud(seconds,level,peak);
    if(now-lastPublish>=500){lastPublish=now;director.updateScore(peak,seconds,level)}
    if(seconds>0){animation=requestAnimationFrame(tick);return}
    controls('result');clearMic();director.finish(peak);
    hud(0,peak,peak);message('Final roar score: '+peak+' / 100.');
    finalTimer=setTimeout(()=>{if(run===generation)reset()},5000);
   }
   tick();
  }catch(error){
   stopTracks(input);
   if(run===generation)reset(cameraError(error,roar));
  }
 };
 stopButton.onclick=()=>reset('Camera stopped.');
 // pagehide also runs when Safari freezes this page into its back/forward cache.
 window.addEventListener('pagehide',()=>{pageAway=true;reset()});
 window.addEventListener('pageshow',event=>{
  if(!event.persisted)return;
  pageAway=false;
  message('Camera is off. Tap Start to turn it back on.');
  if(remote)relay.initialize('camera');
 });
}
window.ByuGuestCamera={markup,mount};
})();
