/* Public cloud celebration channel. No media, camera access, account or network matching. */
(function(){
'use strict';
const cfg=window.BYU_RELAY_CONFIG||{},allowed=new Set(['normal','resume','next','clear','hold','cue','mute','sound','leaderboard','preview']);let role='',cursor=0,live=false,projectorAt=0,lastAck=0,pending=0,stopped=false,timer=null,beat=0,receiver=null,chain=Promise.resolve();
const el=()=>document.getElementById('cloudControlStatus');
function status(msg){const e=el();if(e){e.textContent=msg;e.hidden=role==='projector'&&live&&!msg.includes('failed')}}
async function request(op,body={}){const res=await fetch(cfg.endpoint,{method:'POST',headers:{apikey:cfg.publishableKey,'Content-Type':'application/json'},body:JSON.stringify({op,...body}),cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});const data=await res.json();if(!res.ok)throw Error(data.error||'Cloud controls unavailable');return data}
async function ack(id=0){await request('cloud_ack',{ack:id});beat=Date.now()}
async function poll(){if(stopped)return;try{const data=await request('cloud_poll',{role,after:cursor});live=true;for(const row of data.messages||[]){cursor=Math.max(cursor,Number(row.id)||0);if(role==='projector'){if(row.kind!=='command'||!allowed.has(row.payload?.action))continue;try{receiver?.({...row.payload,type:'command'});await ack(Number(row.id))}catch(e){console.error('Cloud command failed',e);status('Jumbotron command failed: '+e.message)}}else if(row.payload?.device==='cloud-projector'){const seen=Date.parse(row.created_at);if(Number.isFinite(seen))projectorAt=Math.max(projectorAt,seen);lastAck=Math.max(lastAck,Number(row.payload.ack)||0)}}
if(role==='projector'){if(Date.now()-beat>5000)await ack();status('Cloud controls ready')}else{const active=Date.now()-projectorAt<16000;status(!active?'Cloud ready • open Jumbotron page':pending&&lastAck<pending?'Command sent • waiting for Jumbotron':pending?'Jumbotron received command':'Cloud connected • Jumbotron ready')}
}catch(e){live=false;status('Cloud controls: '+e.message+' • retrying')}finally{if(!stopped)timer=setTimeout(poll,role==='projector'?850:1800)}}
function send(command){if(!allowed.has(command?.action))return Promise.reject(Error('Not a public celebration action'));status('Sending '+(command.key||command.action)+'…');const run=chain.catch(()=>{}).then(async()=>{const result=await request('cloud_send',{payload:command});pending=Number(result.id)||0;status('Command sent • waiting for Jumbotron');return result});chain=run.catch(e=>status('Command failed: '+e.message));return run}
function init(view,handler){if(view!=='control'&&view!=='projector')return;role=view==='control'?'host':'projector';receiver=handler;stopped=false;status('Connecting cloud controls…');poll()}
window.ByuCloud={init,send,handles:a=>allowed.has(a),ready:()=>live,projectorReady:()=>live&&Date.now()-projectorAt<16000};
window.addEventListener('pagehide',()=>{stopped=true;clearTimeout(timer)});
})();