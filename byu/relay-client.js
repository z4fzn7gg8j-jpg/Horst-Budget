/* BYU relay client: capabilities for metadata, WebRTC for media. Never sends camera footage to the database. */
(function(){
'use strict';
const cfg=window.BYU_RELAY_CONFIG||{},listeners=new Set(),peers=new Map();
const arcadeKinds=new Set(['Cosmo Run','End Zone Dash','Cougar Tail Chase','Field Goal Challenge']);
const pendingRounds=new Map();let flushRoundsTask=null,gameHeartbeatBusy=false;let uploadPeer=null,uploadChannel=null;
let retryMedia=null,deviceTimer=null,mediaOfferBusy=false;let role='',session=null,pollTimer=null,scoreTimer=null,stopped=false,cursor=0,activity=null,guestPeer=null,guestChannel=null,guestStream=null,lastHeartbeat=0,sendChain=Promise.resolve(),polling=false,connected=false,joinTask=null;
let pendingInvite=null,guestJoinRetry=null,guestJoinAttempts=0;
const temporary=e=>!e.status||e.status>=500||[408,429].includes(e.status);
const emit=m=>{for(const cb of listeners)try{cb(m)}catch(e){console.warn('BYU listener failed',e.message)}};
function status(msg){const projectorStatus=document.getElementById('projectorConnection');if(projectorStatus){projectorStatus.textContent=msg;projectorStatus.hidden=connected&&!!document.querySelector('.joinQR img')?.getAttribute('src')}const a=document.getElementById('connection');if(a)a.textContent=msg;const b=document.getElementById('guestConnection');if(b)b.textContent=msg;const gameStatus=document.querySelector('[data-arcade-connection]');if(gameStatus&&!gameStatus.dataset.round)gameStatus.textContent=connected?'Stadium connected':stopped?'Session ended. Score stays on this phone.':'Reconnecting to TV. Keep playing on this phone.';emit({type:'status',connected,message:msg})}
function parse(v){try{return JSON.parse(v)}catch{return null}}
function saved(){return parse(sessionStorage.getItem('byu-stadium-session'))}
function stash(v){session=v;sessionStorage.setItem('byu-stadium-session',JSON.stringify(v))}
async function openNetwork(){const res=await fetch('/byu/api/connect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role}),cache:'no-store',signal:AbortSignal.timeout(12000)});const data=await res.json();if(!res.ok)throw Error(data.error||'Could not connect stadium');return data}
async function request(op,body={}){
 if(!cfg.enabled)throw Error('Wireless service is not activated');
 const headers={'Content-Type':'application/json','apikey':cfg.publishableKey};

 const res=await fetch(cfg.endpoint,{method:'POST',headers,body:JSON.stringify({op,token:session?.token,...body}),cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
 let a=await res.json();if(!res.ok){let e=Error(a.error||'Stadium connection failed');e.status=res.status;throw e}return a;
}
function urlFor(which,token){const url=new URL('/byu/',location.origin);url.searchParams.set('view',which);url.hash=(which==='guest'?'invite':which==='reaction'?'reaction':'projector')+'='+encodeURIComponent(token);return url.toString()}
function qrReady(){return connected&&!!session?.invite&&!!document.querySelector('.joinQR img')?.getAttribute('src')}
function refreshQR(){const img=document.querySelector('.joinQR img'),box=document.querySelector('.joinQR');if(!img||!box)return false;const info=document.getElementById('projectorConnection');if(!connected||!session?.invite||typeof qrcode!=='function'){img.removeAttribute('src');box.hidden=true;if(info){info.hidden=false;info.textContent=!connected?'Projector is not connected to the stadium.':!session?.invite?'No guest invitation available. Reload this page.':'QR generator unavailable. Reload this page.'}return false}try{const code=qrcode(0,'M');code.addData(urlFor('guest',session.invite),'Byte');code.make();img.src=code.createDataURL(6,24);if(info)info.hidden=true;return true}catch(e){img.removeAttribute('src');box.hidden=true;if(info){info.hidden=false;info.textContent='Could not generate guest QR code. Reload the projector.'}return false}}
function links(){refreshQR();const r=document.getElementById('wirelessReactionLink');if(r&&session?.reaction){r.href=urlFor('reaction',session.reaction);r.hidden=false}const a=document.getElementById('wirelessProjectorLink');if(a&&session?.projector){a.href=urlFor('projector',session.projector);a.hidden=false}const b=document.getElementById('wirelessGuestLink');if(b&&session?.invite){b.href=urlFor('guest',session.invite);b.hidden=false}}
async function initialize(r){
 role=r==='control'?'host':r==='camera'?'guest':r;
 if(!['host','projector','guest','reaction'].includes(role))return false;
 if(!cfg.enabled){status('Wireless session is not activated yet.');return false}
 if(joinTask)return joinTask;
 joinTask=(async()=>{try{
 const hash=new URLSearchParams(location.hash.slice(1)),invitation=hash.get('invite'),old=saved();
 if(invitation||hash.has('projector')||hash.has('reaction'))history.replaceState(null,'',location.pathname+location.search);
 if(role==='guest'){
 if(invitation){pendingInvite=invitation;guestJoinAttempts=0;sessionStorage.removeItem('byu-stadium-session')}
 if(pendingInvite){session=null;stash({...await request('join',{invite:pendingInvite}),role:'guest'})}
 else if(old?.role==='guest'&&old.token){
   stash(old);
   try{stash({...old,...await request('session')})}
   catch(e){session=null;if(!temporary(e))sessionStorage.removeItem('byu-stadium-session');throw e}
 }
 if(!session)throw Error('Scan the current Jumbotron QR code to join.');
 pendingInvite=null;guestJoinAttempts=0;clearTimeout(guestJoinRetry);
 }else{session=null;sessionStorage.removeItem('byu-stadium-session');stash({...await openNetwork(),role});cursor=0}
 connected=true;stopped=false;status(role==='guest'?'Connected — your activity will join the Jumbotron queue.':'Stadium connected');links();poll();if(role!=='reaction')refreshScores();clearInterval(deviceTimer);if(['projector','reaction'].includes(role)){const beat=()=>send({type:'reaction-status',active:role==='projector'||guestPeer?.connectionState==='connected'}).catch(()=>{});beat();deviceTimer=setInterval(beat,5000)}return true;
 }catch(e){
  connected=false;
  if(role==='guest'){
   const retryable=(pendingInvite||saved()?.role==='guest')&&temporary(e);
   if(!stopped&&retryable&&guestJoinAttempts<3){
    const delay=1200*2**guestJoinAttempts++;
    status('Connecting to the stadium again. You can still play here.');
    clearTimeout(guestJoinRetry);guestJoinRetry=setTimeout(()=>initialize(r),delay);
   }else{
    pendingInvite=null;
    status(retryable?'Could not reach the stadium. Reopen your family invitation to try again.':e.message);
   }
  }else{
   status('Media service will retry automatically');
   if(!stopped)setTimeout(()=>initialize(role==='host'?'control':role),10000);
  }
  return false;
 }finally{joinTask=null}})();return joinTask;
}
function queue(op,body){const p=sendChain.catch(()=>{}).then(()=>request(op,body));sendChain=p.catch(e=>{status(e.message)});return p}
function send(m){if(!connected)return Promise.reject(Error('Stadium not connected'));const payload={...m};delete payload.type;delete payload.source;delete payload.frame;delete payload.stream;delete payload.member;return queue('send',{kind:m.type,payload})}
async function refreshScores(){if(stopped||!session)return;try{const scores=await request('scores');emit({type:'scores',scores})}catch{}clearTimeout(scoreTimer);scoreTimer=setTimeout(refreshScores,20000)}
async function poll(){if(stopped||!session||polling)return;polling=true;try{
 const data=await request('poll',{after:cursor});if(!connected){connected=true;status('Stadium reconnected');links();if(activity&&role==='guest')heartbeat(activity,true);if(activity&&['guest','reaction'].includes(role)&&!['connected','connecting'].includes(guestPeer?.connectionState))scheduleMediaRetry()}
 if(Array.isArray(data.chat))emit({type:'chat-list',messages:data.chat});
 const rows=Array.isArray(data.messages)?data.messages:[];
 // A reloaded big screen may receive two minutes of history. Only the last
 // message for each arcade round can be live; do not animate old rounds.
 const newestArcade=new Map();
 for(const row of rows){
   const key=row.from_id+':'+row.payload?.id;
   if(row.kind==='activity'&&arcadeKinds.has(row.payload?.kind)||row.kind==='leave')newestArcade.set(key,row);
 }
 for(const row of rows){
   cursor=Math.max(cursor,Number(row.id));
   const age=row.created_at?Date.now()-Date.parse(row.created_at):0;
   if(age>30000&&['command','signal'].includes(row.kind))continue;
   if(row.kind==='activity'&&arcadeKinds.has(row.payload?.kind)&&
      (newestArcade.get(row.from_id+':'+row.payload.id)!==row||age>(row.payload.finished?5000:6500)))continue;
   if(row.kind==='signal'){handleSignal(row).catch(e=>status('Media connection: '+e.message));continue}
   emit({type:row.kind==='reaction-status'&&row.payload.device==='projector'?'device-status':row.kind,...row.payload,member:row.payload.member||row.from_id})
 }
 flushRounds();
 }catch(e){connected=false;if(e.status===401||e.status===410){stopped=true;pendingRounds.clear();sessionStorage.removeItem('byu-stadium-session');status(role==='guest'?'Session ended. Scan the current QR code.':'Reconnecting stadium…');closePeers();session=null;if(role!=='guest')setTimeout(()=>initialize(role==='host'?'control':role),2000)}else status('Reconnecting to stadium…')}finally{polling=false;if(!stopped)pollTimer=setTimeout(poll,role==='guest'&&!activity?2500:role==='reaction'?2500:role==='projector'?850:1500)}
}
function waitICE(pc){if(pc.iceGatheringState==='complete')return Promise.resolve();return new Promise(resolve=>{const done=()=>{pc.removeEventListener('icegatheringstatechange',onChange);clearTimeout(timer);resolve()};const onChange=()=>{if(pc.iceGatheringState==='complete')done()};const timer=setTimeout(done,5000);pc.addEventListener('icegatheringstatechange',onChange)})}
function rtc(){return new RTCPeerConnection({iceServers:[]})} // Home Wi-Fi direct connection; TURN is intentionally not configured.
function scheduleMediaRetry(){
 clearTimeout(retryMedia);
 const activityId=activity?.id;
 if(!activityId||stopped)return;
 retryMedia=setTimeout(()=>{
  if(stopped||activity?.id!==activityId||guestPeer?.connectionState==='connected')return;
  if(connected)guestConnect(guestStream).catch(()=>{if(activity?.id===activityId)scheduleMediaRetry()});
  else scheduleMediaRetry();
 },4000)
}
async function guestConnect(stream){
 if(!connected||!activity)return;
 if(stream&&!stream.getVideoTracks().some(track=>track.readyState==='live'))return;
 clearTimeout(retryMedia);
 const old=guestPeer,pc=rtc(),activityId=activity.id;
 guestPeer=pc;guestChannel=null;old?.close();
 if(stream){guestStream=stream;for(const track of stream.getVideoTracks())pc.addTrack(track,stream)}
 else guestChannel=pc.createDataChannel('byu-game',{ordered:false,maxRetransmits:0});
 pc.onconnectionstatechange=()=>{if(pc!==guestPeer)return;if(['failed','disconnected'].includes(pc.connectionState)){status('Media reconnecting; phone activity continues.');scheduleMediaRetry()}else if(pc.connectionState==='connected'){clearTimeout(retryMedia);status('Media connected.')}};
 const offer=await pc.createOffer();if(pc!==guestPeer||activity?.id!==activityId)return;await pc.setLocalDescription(offer);await waitICE(pc);if(pc!==guestPeer||activity?.id!==activityId)return;await send({type:'signal',description:pc.localDescription.toJSON()});
}
async function handleSignal(row){if(row.payload?.media){return handleUploadSignal(row)}
 const description=row.payload?.description;if(!description)return;
 if(['guest','reaction'].includes(role)&&description.type==='answer'&&guestPeer&&guestPeer.signalingState==='have-local-offer'){await guestPeer.setRemoteDescription(description);return}
 if(role!=='projector'||description.type!=='offer')return;
 const member=row.from_id,old=peers.get(member),pc=rtc();peers.set(member,pc);old?.close();
 pc.ontrack=e=>{if(peers.get(member)!==pc||e.track.kind!=='video')return;const stream=new MediaStream((e.streams[0]?.getVideoTracks()||[e.track]));emit({type:row.payload.reaction?'reaction-stream':'stream',member,stream})};
 pc.ondatachannel=e=>{const dc=e.channel;if(dc.label!=='byu-game'){dc.close();return}dc.onmessage=ev=>{if(typeof ev.data!=='string'||ev.data.length>250000)return;const frame=parse(ev.data);if(frame?.state&&typeof frame.activityId==='string'){const state=window.ByuSpectator?.validate(frame.state);if(state)emit({type:'game-state',member,activityId:frame.activityId,state,score:frame.score,seconds:frame.seconds});return}if(typeof frame?.frame!=='string'||!frame.frame.startsWith('data:image/jpeg;base64,'))return;emit({type:'frame',member,frame:frame.frame})}};
 let disconnectTimer;
 const dispose=()=>{
  clearTimeout(disconnectTimer);
  if(peers.get(member)!==pc)return;
  peers.delete(member);pc.close();
  emit({type:row.payload.reaction?'reaction-ended':'media-ended',member})
 };
 pc.onconnectionstatechange=()=>{
  clearTimeout(disconnectTimer);
  if(['closed','failed'].includes(pc.connectionState))dispose();
  // WebKit can briefly report disconnected while the replacement handshake
  // is in flight. Reap that stream only if this remains the current peer.
  else if(pc.connectionState==='disconnected')disconnectTimer=setTimeout(dispose,6500)
 };
 await pc.setRemoteDescription(description);if(peers.get(member)!==pc)return;
 const answer=await pc.createAnswer();if(peers.get(member)!==pc)return;
 await pc.setLocalDescription(answer);await waitICE(pc);if(peers.get(member)!==pc)return;
 await send({type:'signal',target:member,description:pc.localDescription.toJSON()});
}
async function startReaction(stream){if(role!=='reaction'||!connected)throw Error('Reaction session required');activity={id:crypto.randomUUID()};await guestConnect(stream);await send({type:'reaction-status',active:true})}function stopReaction(){if(role!=='reaction')return;clearTimeout(retryMedia);if(activity&&connected)send({type:'reaction-status',active:false}).catch(()=>{});activity=null;guestPeer?.close();guestPeer=null;guestStream=null}function closePeers(){uploadPeer?.close();uploadPeer=null;uploadChannel=null;guestPeer?.close();guestPeer=null;guestChannel=null;guestStream=null;for(const p of peers.values())p.close();peers.clear()}
async function handleUploadSignal(row){const desc=row.payload.description;if(role==='host'&&desc.type==='answer'&&uploadPeer?.signalingState==='have-local-offer'){await uploadPeer.setRemoteDescription(desc);return}if(role!=='projector'||desc.type!=='offer')return;uploadPeer?.close();const pc=rtc();uploadPeer=pc;pc.ondatachannel=e=>{if(e.channel.label!=='byu-host-media'){e.channel.close();return}window.ByuTransfer?.receive(e.channel)};await pc.setRemoteDescription(desc);await pc.setLocalDescription(await pc.createAnswer());await waitICE(pc);await send({type:'signal',media:true,description:pc.localDescription.toJSON()})}
async function openUpload(){if(role!=='host'||!connected)throw Error('Media service is starting');if(uploadChannel?.readyState==='open')return uploadChannel;uploadPeer?.close();const pc=rtc();uploadPeer=pc;const channel=pc.createDataChannel('byu-host-media',{ordered:true});uploadChannel=channel;const ready=new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Playback preparation timed out')),18000);channel.onopen=()=>{clearTimeout(timeout);resolve(channel)};channel.onerror=()=>{clearTimeout(timeout);reject(Error('Media connection failed'))}});ready.catch(()=>{});await pc.setLocalDescription(await pc.createOffer());await waitICE(pc);await send({type:'signal',media:true,description:pc.localDescription.toJSON()});return ready}
function begin(a,stream=null){
 activity={...a};guestStream=stream;lastHeartbeat=0;
 if(connected)guestConnect(stream).catch(e=>{if(activity?.id!==a.id)return;status('Media connection: '+e.message);scheduleMediaRetry()});
 else scheduleMediaRetry();
 heartbeat(a,true)
}
function gameState(a,state){
 const direct=guestChannel?.readyState==='open'&&guestChannel.bufferedAmount<20000;
 if(direct)try{guestChannel.send(JSON.stringify({activityId:a.id,state,score:a.score,seconds:a.seconds}))}catch{}
 // Keep the latest compact snapshot in the existing rate-limited relay heartbeat.
 // An open data channel on the guest does not guarantee the projector consumed it.
 heartbeat({...a,gameState:state});
}
function heartbeat(a,force=false){
 if(!activity||activity.id!==a.id)return;
 activity={...a};
 const game=arcadeKinds.has(a.kind);
 if(!connected||game&&gameHeartbeatBusy)return;
 if(!force&&Date.now()-lastHeartbeat<(a.kind==='Roar Cam'||a.gameState?850:2000))return;
 lastHeartbeat=Date.now();
 if(game)gameHeartbeatBusy=true;
 send({type:'activity',...activity}).catch(()=>{}).finally(()=>{if(game)gameHeartbeatBusy=false})
}
function flushRounds(){
 if(!connected||!session||flushRoundsTask||!pendingRounds.size)return;
 flushRoundsTask=(async()=>{
   for(const [id,round] of pendingRounds){
     if(round.sid!==session?.sid||round.token!==session?.token||Date.now()-round.payload.finished>120000){pendingRounds.delete(id);continue}
     if(!connected)break;
     // Score endpoint deduplicates by activity ID. Only retry inside this guest session.
     try {
       await queue('score',{payload:round.payload});
       pendingRounds.delete(id);
       const indicator=document.querySelector('[data-arcade-connection]');
       if(indicator&&indicator.dataset.round===id)indicator.textContent='Score saved to stadium leaderboard.';
       clearTimeout(scoreTimer);refreshScores();
     } catch(e) {
       if([400,401,403,410].includes(e.status))pendingRounds.delete(id);
       if(!pendingRounds.has(id)){
         const indicator=document.querySelector('[data-arcade-connection]');
         if(indicator&&indicator.dataset.round===id)indicator.textContent='Score saved on this phone only.';
       }
       break;
     }
   }
 })().finally(()=>{flushRoundsTask=null})
}
function frame(a,jpeg){heartbeat(a);if(guestChannel?.readyState==='open'&&guestChannel.bufferedAmount<100000&&jpeg.length<250000)try{guestChannel.send(JSON.stringify({frame:jpeg}))}catch{}}
function finish(a){
 clearTimeout(retryMedia);if(!activity||activity.id!==a.id)return;
 if(arcadeKinds.has(a.kind)){
   if(connected)send({type:'activity',...a}).catch(()=>{});
   const indicator=document.querySelector('[data-arcade-connection]');
   if(indicator){indicator.dataset.round=a.id;indicator.textContent=session?'Score saved on this phone. Syncing leaderboard…':'Score saved on this phone only.'}
   if(session){
     if(pendingRounds.size>=8)pendingRounds.delete(pendingRounds.keys().next().value);
     pendingRounds.set(a.id,{sid:session.sid,token:session.token,payload:a});
     flushRounds();
   }
 }else{
   heartbeat(a,true);queue('score',{payload:a}).then(()=>{clearTimeout(scoreTimer);refreshScores()}).catch(()=>{});
 }
 activity=null;const old=guestPeer;setTimeout(()=>{if(guestPeer===old){old?.close();guestPeer=null;guestChannel=null}},5000)
}
function leave(a){clearTimeout(retryMedia);guestStream=null;if(a&&connected)send({type:'leave',id:a.id}).catch(()=>{});activity=null;guestPeer?.close();guestPeer=null;guestChannel=null}
function shutdown(){clearTimeout(guestJoinRetry);pendingInvite=null;clearTimeout(retryMedia);clearInterval(deviceTimer);stopped=true;connected=false;clearTimeout(pollTimer);clearTimeout(scoreTimer);closePeers()}
window.ByuRelay={initialize,subscribe:cb=>{listeners.add(cb);return()=>listeners.delete(cb)},send,chat:(name,text)=>request('chat_send',{name,text}),clearChat:()=>request('chat_clear'),openUpload,begin,heartbeat,frame,gameState,finish,leave,startReaction,stopReaction,ready:()=>connected,guestInvite:()=>role==='host'&&connected&&session?.invite?urlFor('guest',session.invite):null,qrReady,configured:()=>!!cfg.enabled,refreshScores,refreshQR,close:async()=>{await request('close');shutdown();sessionStorage.removeItem('byu-stadium-session')},shutdown};
window.addEventListener('pagehide',()=>{if(role==='reaction')stopReaction();else if(activity)leave(activity);shutdown()});
})();
