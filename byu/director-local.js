/* Local-only director prototype. Network transport intentionally not enabled. */
(function(){
const durations={first:5,third:10,defense:8,touchdown:25,field:10,fourth:45,interception:12,sack:10,penalty:6,victory:0};
const transport=new BroadcastChannel('horst-byu-director-local-v2');
const id=crypto.randomUUID(), activities=new Map();
let current=null, hold=false, until=0, guest=null, lastFrame=0, mute=false, wake=null, projector=false, host=false, lastView='', statusTimer;
const send=(m)=>transport.postMessage({...m,source:id});
function choose(now){for(const [k,a] of activities)if(now-a.last>5000||a.finished&&now-a.finished>5000)activities.delete(k);
if(current&&!activities.has(current))current=null;if(!current)current=[...activities.values()].sort((a,b)=>a.join-b.join)[0]?.id||null;
return !hold&&now>=until?activities.get(current)||null:null}
function localDay(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function stats(){try{return JSON.parse(localStorage.getItem('byu-director-records')||'[]')}catch{return []}}
function saveScore(a){if(!a||!Number.isFinite(a.score)||!a.id)return;const rows=stats();if(rows.some(x=>x.id===a.id))return;rows.push({id:a.id,name:a.name,kind:a.kind,score:a.score,duration:a.duration,day:localDay()});localStorage.setItem('byu-director-records',JSON.stringify(rows.slice(-1000)))}
function textNode(tag,txt){let el=document.createElement(tag);el.textContent=txt;return el}
function render(){if(!projector)return;let a=choose(Date.now()),scene=document.querySelector('#scene'),qr=document.querySelector('.joinQR');if(!scene)return;
if(a){if(qr)qr.hidden=true;if(lastView!==a.id){lastView=a.id;scene.replaceChildren();const title=textNode('h2',a.kind.toUpperCase()+' • '+a.name);title.className='spectator-title';const img=document.createElement('img');img.className='spectator-frame';img.alt='Live local activity preview';img.id='spectatorFrame';const sub=textNode('p','');sub.id='spectatorInfo';scene.append(title,img,sub)}
const img=document.querySelector('#spectatorFrame');if(img&&a.frame&&img.getAttribute('src')!==a.frame)img.src=a.frame;
const sub=document.querySelector('#spectatorInfo');if(sub)sub.textContent=a.finished?'FINAL SCORE '+a.score:a.score==null?'LIVE FAN CAM':'SCORE '+a.score+' • '+Math.max(0,Number(a.seconds)||0)+'s';
}else{if(qr)qr.hidden=false;if(lastView){lastView='';window.byuRestoreBillboard?.()}}}
function command(m){if(m.action==='normal'){hold=true;until=0;window.byuShowNormal?.()}else if(m.action==='resume'){hold=false;until=0}else if(m.action==='next'){const a=activities.get(current);if(a){a.join=Date.now();current=null}hold=false;until=0}else if(m.action==='clear'){activities.clear();current=null;hold=false;until=0}else if(m.action==='hold'){hold=true;until=0}else if(m.action==='cue'){const d=durations[m.key];if(d!==undefined){hold=false;until=d===0?Infinity:Date.now()+d*1000}else if(['stop','scoreboard','pregame','kickoff','halftime','stats'].includes(m.key)){hold=true;until=0}}else if(m.action==='mute'){mute=!!m.value;if(mute)window.byuStopSound?.()}else if(m.action==='sound'&&!mute){window.byuPlaySound?.(m.key)}
if(projector)render()}
transport.onmessage=e=>{const m=e.data;if(!m||typeof m!=='object'||m.source===id)return;if(m.type==='activity'&&(projector||host)){if(typeof m.id!=='string'||typeof m.name!=='string'||m.name.length>20||typeof m.kind!=='string')return;let old=activities.get(m.id);activities.set(m.id,{...old,...m,id:m.id,join:old?.join||Date.now(),last:Date.now()});if(m.finished&&m.score!=null)saveScore(m);render();showQueue()}else if(m.type==='leave'){activities.delete(m.id);if(current===m.id)current=null;render();showQueue()}else if(m.type==='command'&&projector)command(m)};
function showQueue(){if(!host)return;const list=document.querySelector('#directorQueue');if(!list)return;choose(Date.now());list.replaceChildren();const sorted=[...activities.values()].sort((a,b)=>a.join-b.join);if(!sorted.length)list.append(textNode('p','No active guests on this browser.'));for(const a of sorted){const r=textNode('p',a.name+' · '+a.kind+' · '+(a.id===current?'On screen':'Waiting'));list.append(r)}}
function start(kind,name,duration){leave();guest={id:crypto.randomUUID(),kind:String(kind),name:String(name||'Cougar Fan').slice(0,20),duration:Number(duration)||0,score:null,seconds:null};lastFrame=0;send({type:'activity',...guest});return guest.id}
function frame(canvas,score,seconds){if(!guest||Date.now()-lastFrame<180)return;lastFrame=Date.now();try{let frame=canvas.toDataURL('image/jpeg',.6);if(frame.length>250000)return;Object.assign(guest,{score,seconds,frame});send({type:'activity',...guest})}catch{}}
function finish(score){if(!guest)return;guest.score=score;guest.finished=Date.now();saveScore(guest);send({type:'activity',...guest});guest=null}
function leave(){if(guest){send({type:'leave',id:guest.id});guest=null}}
function hostCommand(action,extra={}){send({type:'command',action,...extra})}
async function keepAwake(){try{if(!wake&&navigator.wakeLock&&document.visibilityState==='visible'){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>wake=null)}}catch{}}
function init(role){projector=role==='projector';host=role==='control';if(projector){keepAwake();document.addEventListener('visibilitychange',keepAwake)}if(projector||host)statusTimer=setInterval(()=>{render();showQueue()},250);window.addEventListener('pagehide',leave)}
window.ByuDirector={init,start,frame,finish,leave,hostCommand,cue:key=>hostCommand('cue',{key}),active:()=>projector&&!!choose(Date.now()),muted:()=>mute,stats,localDay};
})();
