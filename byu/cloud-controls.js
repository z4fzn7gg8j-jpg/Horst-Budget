/* Public cloud celebration channel. No media, camera access, account or network matching. */
(function(){
'use strict';
const cfg=window.BYU_RELAY_CONFIG||{},allowed=new Set(['normal','resume','next','clear','hold','cue','mute','sound','leaderboard','preview','preload']);let role='',cursor=0,live=false,projectorAt=0,lastAck=0,pending=0,pendingAt=0,playbackError='',lastFailure=0,lastFailureText='',stopped=false,timer=null,beat=0,receiver=null,chain=Promise.resolve(),sendVersion=0,preparing=0,sendError='',mediaNote='',lastHardStop=0,lastPlaybackOutcome=0,projectorStopCursor=0;
const enabled=cfg.enabled===true&&typeof cfg.endpoint==='string'&&cfg.endpoint.length>0;
const el=()=>document.getElementById('cloudControlStatus');
const effect=a=>['cue','preview','sound'].includes(a?.action);
const hardStop=a=>a?.value===true&&(a.action==='normal'||a.action==='mute'||a.action==='cue'&&a.key==='kickoff');
function observe(id,error=''){
 if(id<lastPlaybackOutcome)return;
 lastPlaybackOutcome=id;
 playbackError=error?'Jumbotron command failed: '+error:'';
}
function status(msg){const e=el();if(e){e.textContent=msg;e.hidden=role==='projector'&&live&&!msg.includes('failed')}}
async function request(op,body={}){const res=await fetch(cfg.endpoint,{method:'POST',headers:{apikey:cfg.publishableKey,'Content-Type':'application/json'},body:JSON.stringify({op,...body}),cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});const data=await res.json();if(!res.ok)throw Error(data.error||'Cloud controls unavailable');return data}
async function ack(id=0,error=''){await request('cloud_ack',{ack:id,error});beat=Date.now()}
async function poll(){if(stopped)return;try{const data=await request('cloud_poll',{role,after:cursor});live=true;const messages=data.messages||[];
// Polls may return a backlog after a device reconnects. A later explicit stop
// in that batch cancels the older effects before any player can start.
if(role==='projector')for(const row of messages){
 if(row.kind==='command'&&hardStop(row.payload))projectorStopCursor=Math.max(projectorStopCursor,Number(row.id)||0);
}
for(const row of messages){
 cursor=Math.max(cursor,Number(row.id)||0);
 if(role==='projector'){
  if(row.kind!=='command'||!allowed.has(row.payload?.action))continue;
  if(row.payload.action==='preload'){
   window.ByuAV.preparePlayback(row.payload.config?.mediaRefs||[]).catch(()=>{});continue;
  }
  const commandId=Number(row.id);
  if(effect(row.payload)&&commandId<projectorStopCursor)continue;
  Promise.resolve().then(()=>receiver?.({...row.payload,type:'command'})).then(()=>{
   observe(commandId);
   return ack(commandId).catch(()=>{});
  },e=>{
   if(commandId<projectorStopCursor||commandId<lastPlaybackOutcome)return;
   console.error('Cloud command failed',e);
   observe(commandId,e.message);
   return ack(commandId,e.message).catch(()=>{});
  });
 }else if(row.payload?.device==='cloud-projector'){
  const seen=Date.parse(row.created_at);
  if(Number.isFinite(seen))projectorAt=Math.max(projectorAt,seen);
  if(row.payload.error){
   const reported=Number(row.payload.ack)||0;
   if(reported>=lastFailure){lastFailure=reported;lastFailureText=String(row.payload.error)}
  }else lastAck=Math.max(lastAck,Number(row.payload.ack)||0);
 }
}
if(role==='projector'){if(Date.now()-beat>5000)await ack();status(playbackError||'Cloud controls ready')}else{const active=Date.now()-projectorAt<16000;status(sendError|| (preparing?'Checking media assignment…':!active?'Cloud ready • Jumbotron standby':pending&&lastFailure===pending&&lastAck<pending?'Playback failed: '+lastFailureText:pending&&lastAck<pending?(Date.now()-pendingAt>12000?'Playback not confirmed • check Jumbotron sound or media':'Command sent • waiting for Jumbotron'):pending?('Jumbotron playback confirmed'+(mediaNote?' • '+mediaNote:'')):'Cloud connected • Jumbotron ready'))}
}catch(e){live=false;status('Cloud controls: '+e.message+' • retrying')}finally{if(!stopped)timer=setTimeout(poll,role==='projector'?350:1200)}}
function enqueue(command,version,note=''){const run=chain.catch(()=>{}).then(async()=>{if((effect(command)&&version<lastHardStop)||(version!==sendVersion&&note==='deferred'))return {cancelled:true};const result=await request('cloud_send',{payload:command});if(version===sendVersion){pending=Number(result.id)||0;pendingAt=Date.now();preparing=0;sendError='';status('Command sent • waiting for Jumbotron')}return result});chain=run.catch(()=>{});return run}
function send(command){if(!enabled)return Promise.reject(Error('Cloud controls are off in this rehearsal'));if(!allowed.has(command?.action))return Promise.reject(Error('Not a public celebration action'));const version=++sendVersion;if(hardStop(command))lastHardStop=version;sendError='';mediaNote='';preparing=0;status('Sending '+(command.config?.title||command.key||command.action)+'…');const finish=e=>{if(version===sendVersion){preparing=0;sendError='Command failed: '+e.message;status(sendError)}throw e};const custom=k=>typeof k==='string'&&/^custom[a-z0-9]{12}$/.test(k);const needsMedia=['cue','preview','sound'].includes(command.action)&&(custom(command.config?.sound)||custom(command.config?.videoKey)||(command.action==='sound'&&custom(command.key)));if(!needsMedia)return enqueue(command,version).catch(finish);
preparing=version;return (async()=>{let prepared;try{prepared=await window.ByuAV.prepareCommand(command)}catch(e){if(version!==sendVersion)return {cancelled:true};if(command.action==='sound')throw e;mediaNote=e.message+' — displaying graphics only.';const config={...command.config,sound:'none',videoKey:'',videoMode:'muted',mediaRefs:[]};if(config.graphic==='uploaded')config.graphic='rotate';prepared={...command,config}}
if(version!==sendVersion)return {cancelled:true};return enqueue(prepared,version,'deferred')})().catch(finish)}
let preloadTimer;async function preload(){if(stopped||role!=='host')return;try{if(Date.now()-projectorAt<16000){const refs=await window.ByuAV.preloadAssigned();for(let i=0;i<Math.min(refs.length,40);i+=2)await request('cloud_send',{payload:{action:'preload',config:{mediaRefs:refs.slice(i,i+2)}}})}}catch{}finally{if(!stopped)preloadTimer=setTimeout(preload,12000)}}function init(view,handler){if(view!=='control'&&view!=='projector')return;role=view==='control'?'host':'projector';receiver=handler;if(!enabled){stopped=true;status('Local rehearsal • No cloud connection');return}stopped=false;status('Connecting cloud controls…');poll();if(role==='host')preloadTimer=setTimeout(preload,1500)}
async function dispatch(command){
 if(!allowed.has(command?.action))throw Error('Unknown jumbotron action');
 if(enabled)return send(command);
 if(!window.ByuDirector)throw Error('Local jumbotron controls are not ready');
 const {action,...extra}=command;
 window.ByuDirector.hostCommand(action,extra);
 return {local:true};
}
window.ByuCloud={init,send,dispatch,handles:a=>enabled&&allowed.has(a),ready:()=>live,projectorReady:()=>live&&Date.now()-projectorAt<16000};
window.addEventListener('pagehide',()=>{stopped=true;clearTimeout(timer);clearTimeout(preloadTimer)});
})();