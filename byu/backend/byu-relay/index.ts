// Deno Edge Function. All requests authenticated in this handler; no browser service-role access.
// Set verify_jwt=false for this function only, because guests use signed stadium capabilities.
const url=Deno.env.get('SUPABASE_URL')||'';let service='';try{service=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||''}catch{}service=service||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';let secret='',owner='',configTask=null;
const origin=Deno.env.get('BYU_ALLOWED_ORIGIN')||'https://horstbudget.netlify.app';
const enc=new TextEncoder(), dec=new TextDecoder(), uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const games=['Cosmo Run','End Zone Dash','Cougar Tail Chase'];
const cams=['Cougar Cam','Cosmo Dance Cam','Cougar Kiss Cam','Roar Cam','Cougar Flex Cam'];
const cues=['pregame','kickoff','touchdown','first','defense','third','interception','sack','fumble','downs','blocked','bigplay','field','fourth','halftime','victory','penalty','stats','scoreboard','stop'];
const actions=['normal','resume','next','clear','hold','cue','mute','sound','leaderboard','replay','noise','record','rewind_record','rewind_save','record_stop','preview'];
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization,apikey,content-type,x-byu-token','Access-Control-Allow-Methods':'POST,OPTIONS','Cache-Control':'no-store','Content-Type':'application/json','Vary':'Origin'};
const fail=(status,message)=>{throw {status,message}};
const b64=a=>btoa(String.fromCharCode(...a)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
async function key(){return crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
async function issue(sid,role,id,exp){const body=b64(enc.encode(JSON.stringify({sid,role,id,exp})));return body+'.'+b64(new Uint8Array(await crypto.subtle.sign('HMAC',await key(),enc.encode(body))))}
async function verify(t,roles){if(typeof t!=='string'||t.length>1024)fail(401,'Session required');try{const [body,signature,...extra]=t.split('.');if(extra.length||!await crypto.subtle.verify('HMAC',await key(),unb64(signature),enc.encode(body)))fail(401,'Invalid invitation');const p=JSON.parse(dec.decode(unb64(body)));if(!uuid.test(p.sid)||!uuid.test(p.id)||!roles.includes(p.role)||!Number.isFinite(p.exp)||p.exp<=Date.now())fail(401,'Session expired');return p}catch(e){if(e.status)throw e;fail(401,'Invalid session')}}
async function db(table,query='',method='GET',body){const r=await fetch(url+'/rest/v1/'+table+'?'+query,{method,headers:{apikey:service,...(service.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+service}),'Content-Type':'application/json',Prefer:'return=representation'},body:body===undefined?undefined:JSON.stringify(body)});if(!r.ok){await r.text();fail(503,'Stadium storage unavailable')}return r.status===204?[]:await r.json()}
const qs=o=>new URLSearchParams(o).toString();
async function loadConfig(){if(secret&&owner)return;if(!configTask)configTask=(async()=>{const rows=await db('byu_stadium_config',qs({singleton:'eq.true',select:'owner_id,signing_key',limit:'1'}));const row=rows[0];if(!row||!uuid.test(row.owner_id)||typeof row.signing_key!=='string'||row.signing_key.length<64)fail(503,'Stadium service not configured');secret=row.signing_key;owner=row.owner_id})();try{await configTask}finally{configTask=null}}
async function rate(bucket,limit){if(await db('rpc/byu_stadium_rate_check','','POST',{p_bucket:bucket,p_limit:limit})!==true)fail(429,'Stadium busy; try again shortly')}
async function guard(p,limit=150){await rate('global',1800);await rate(p.role+':'+p.id,limit)}

async function session(sid){const a=await db('byu_stadium_sessions',qs({id:'eq.'+sid,closed_at:'is.null',expires_at:'gt.'+new Date().toISOString(),limit:'1'}));if(!a[0])fail(410,'Game day session ended');return a[0]}
async function networkOwner(b){
 if(!uuid.test(b.network)||!['host','projector','reaction'].includes(b.role)||!Number.isInteger(b.timestamp)||Math.abs(Date.now()/1000-b.timestamp)>60||typeof b.proof!=='string'||!(/^[a-f0-9]{64}$/.test(b.proof)))fail(403,'Network connection required');
 const derived=new Uint8Array(await crypto.subtle.sign('HMAC',await key(),enc.encode('byu-network-open-v1')));
 const proxyKey=Array.from(derived,x=>x.toString(16).padStart(2,'0')).join('');
 const k=await crypto.subtle.importKey('raw',enc.encode(proxyKey),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 const signature=Uint8Array.from(b.proof.match(/../g),x=>parseInt(x,16));
 if(!await crypto.subtle.verify('HMAC',k,signature,enc.encode('open:'+b.network+':'+b.role+':'+b.timestamp)))fail(403,'Network connection required');
 if(b.network===owner||b.network===CLOUD_SENDER)fail(403,'Invalid network');
 return b.network;
}
async function relay(p,kind,payload,toRole,toId=null){await db('byu_stadium_messages','','POST',{session_id:p.sid,from_id:p.id,to_role:toRole,to_id:toId,kind,payload})}
function validateState(s){if(!s||!['run','dash','snake'].includes(s.mode)||!Number.isInteger(s.tick)||s.tick<0||s.tick>10000)return null;const n=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;const pair=(x)=>Array.isArray(x)&&x.length===2&&n(x[0],0,31)&&n(x[1],0,13);const out={mode:s.mode,tick:s.tick};if(s.mode==='run'){if(!n(s.py,0,300)||!n(s.vy,-40,40)||!Array.isArray(s.obstacles)||s.obstacles.length>20||!s.obstacles.every(x=>n(x,-50,650)))return null;Object.assign(out,{px:65,py:s.py,vy:s.vy,obstacles:s.obstacles})}else if(s.mode==='dash'){if(!n(s.dashX,0,640)||!n(s.dashY,-20,300)||!Array.isArray(s.lanes)||s.lanes.length!==5||!s.lanes.every(l=>l&&n(l.x,0,640)&&n(l.y,0,320)&&n(l.s,-10,10)))return null;Object.assign(out,{dashX:s.dashX,dashY:s.dashY,lanes:s.lanes.map(l=>({x:l.x,y:l.y,s:l.s}))})}else{if(!Array.isArray(s.body)||s.body.length<1||s.body.length>448||!s.body.every(pair)||!pair(s.food))return null;Object.assign(out,{body:s.body,food:s.food})}return out}
function validateActivity(b,p){const a=b.payload||{};if(!uuid.test(a.id)||!([...games,...cams].includes(a.kind))||typeof a.name!=='string'||!a.name.trim()||a.name.length>20)fail(400,'Invalid activity');const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;const roar=a.kind==='Roar Cam',game=games.includes(a.kind)||roar;if(roar&&![0,15,30].includes(a.duration))fail(400,'Invalid Roar Cam duration');if(game&&!roar&&![30,60,90].includes(a.duration))fail(400,'Invalid duration');if(a.score!=null&&!integer(a.score,0,roar?100:100000))fail(400,'Invalid score');if(a.seconds!=null&&!integer(a.seconds,0,roar?(a.duration===30?30:15):90))fail(400,'Invalid time');return {id:a.id,member:p.id,kind:a.kind,name:a.name.trim(),duration:roar?(a.duration===30?30:15):game?a.duration:0,score:game?a.score??0:null,seconds:game?a.seconds??(roar?(a.duration===30?30:15):a.duration):null,level:roar?(integer(a.level,0,100)?a.level:a.score??0):undefined,finished:game&&a.finished?Date.now():null}}

const MEDIA_BUCKET='byu-playback-cache',MEDIA_TTL=7*86400000;
const mediaTypes=new Set(['audio/mpeg','audio/mp4','audio/aac','audio/wav','audio/x-wav','audio/aiff','audio/x-aiff','audio/x-caf','audio/flac','audio/ogg','audio/webm','video/mp4','video/webm','video/quicktime']);
const storageHeaders=()=>({apikey:service,...(service.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+service})});
async function storage(path,method='GET',body,contentType='application/json'){const r=await fetch(url+'/storage/v1/'+path,{method,headers:{...storageHeaders(),'Content-Type':contentType,'Cache-Control':'no-store'},body:body===undefined?undefined:contentType==='application/json'?JSON.stringify(body):body});return r}
let mediaBucketReady=false;
async function ensureMediaBucket(){if(mediaBucketReady)return;let r=await storage('bucket/'+MEDIA_BUCKET);if(r.status===404||r.status===400){r=await storage('bucket','POST',{id:MEDIA_BUCKET,name:MEDIA_BUCKET,public:false,file_size_limit:31457280,allowed_mime_types:[...mediaTypes]});if(!r.ok){r=await storage('bucket/'+MEDIA_BUCKET);if(!r.ok)fail(503,'Playback cache unavailable')}}else if(!r.ok)fail(503,'Playback cache unavailable');const check=await storage('bucket/'+MEDIA_BUCKET);if(!check.ok)fail(503,'Playback cache unavailable');const info=await check.json();if(info.public!==false)fail(503,'Playback cache must be private');mediaBucketReady=true}
async function cleanMedia(){const old=await db('byu_cloud_media',qs({created_at:'lt.'+new Date(Date.now()-MEDIA_TTL).toISOString(),select:'id',limit:'20'}));if(!old.length)return;const r=await storage('object/'+MEDIA_BUCKET,'DELETE',{prefixes:old.map(x=>x.id)});if(r.ok)await db('byu_cloud_media',qs({id:'in.('+old.map(x=>x.id).join(',')+')'}),'DELETE')}
async function mediaUpload(req,u){if(req.headers.get('Origin')!==origin)fail(403,'Origin required');const p=await verify(req.headers.get('x-byu-token'),['host']);await session(p.sid);await guard(p,150);await rate('media-upload',12);const id=u.searchParams.get('id'),mime=(req.headers.get('Content-Type')||'').split(';')[0].toLowerCase(),size=Number(u.searchParams.get('bytes'));if(!uuid.test(id)||!mediaTypes.has(mime)||!Number.isSafeInteger(size)||size<1||size>(mime.startsWith('audio/')?26214400:31457280))fail(400,'Unsupported media or file size');const n=Number(req.headers.get('content-length')||size);if(n!==size)fail(400,'Incorrect media size');await ensureMediaBucket();await cleanMedia();const existing=await db('byu_cloud_media',qs({id:'eq.'+id,select:'id,bytes,mime,ready,created_at',limit:'1'}));if(existing[0]?.ready){if(existing[0].bytes!==size||existing[0].mime!==mime)fail(409,'Media identifier conflict');return {ok:true,expiresAt:Date.parse(existing[0].created_at)+MEDIA_TTL}}if(await db('rpc/byu_cloud_media_reserve','','POST',{p_id:id,p_bytes:size,p_mime:mime})!==true)fail(413,'Playback cache is full; try a smaller selection');const body=await req.arrayBuffer();if(body.byteLength!==size)fail(400,'Incomplete media');const uploaded=await storage('object/'+MEDIA_BUCKET+'/'+id,'POST',body,mime);if(!uploaded.ok){if(uploaded.status!==409&&uploaded.status!==400)fail(503,'Media upload unavailable');const info=await storage('object/info/'+MEDIA_BUCKET+'/'+id);if(!info.ok)fail(503,'Media upload unavailable');const meta=await info.json();if(Number(meta.size??meta.metadata?.size)!==size)fail(503,'Media upload size mismatch')}await db('byu_cloud_media',qs({id:'eq.'+id}),'PATCH',{ready:true});const rows=await db('byu_cloud_media',qs({id:'eq.'+id,select:'created_at',limit:'1'}));return {ok:true,expiresAt:Date.parse(rows[0].created_at)+MEDIA_TTL}}
async function mediaRead(b){await rate('media-read',120);if(!uuid.test(b.id))fail(400,'Invalid media reference');const rows=await db('byu_cloud_media',qs({id:'eq.'+b.id,ready:'eq.true',created_at:'gt.'+new Date(Date.now()-MEDIA_TTL).toISOString(),limit:'1',select:'id,mime,bytes'}));if(!rows[0])fail(404,'Playback file expired or unavailable');await ensureMediaBucket();const r=await storage('object/sign/'+MEDIA_BUCKET+'/'+b.id,'POST',{expiresIn:300});if(!r.ok)fail(503,'Playback file unavailable');const signed=await r.json();if(typeof signed.signedURL!=='string'||!signed.signedURL.startsWith('/object/sign/'+MEDIA_BUCKET+'/'))fail(503,'Invalid playback URL');return {url:url+'/storage/v1'+signed.signedURL,mime:rows[0].mime,bytes:rows[0].bytes}}

const CLOUD_ROOM='1ab89cb6-dab0-4c30-9ac1-38c386cfa031',CLOUD_SENDER='86a83b12-2fb7-4c8b-a4f9-991995314ac2';
const cloudActions=['normal','resume','next','clear','hold','cue','mute','sound','leaderboard','preview','preload'];
function cueConfig(a){const v=a.config||{};const config={duration:Number.isInteger(v.duration)&&v.duration>=0&&v.duration<=120?v.duration:undefined,graphic:typeof v.graphic==='string'&&(/^IMG_\d{4}(?:\(1\))?$/.test(v.graphic)||['rotate','uploaded'].includes(v.graphic))?v.graphic:undefined,sound:cues.includes(v.sound)||v.sound==='none'||typeof v.sound==='string'&&/^custom[a-z0-9]{12}$/.test(v.sound)?v.sound:undefined,videoKey:typeof v.videoKey==='string'&&/^custom[a-z0-9]{12}$/.test(v.videoKey)?v.videoKey:undefined,videoMode:['muted','av','audio'].includes(v.videoMode)?v.videoMode:undefined,animation:['default','confetti','logo','fireworks','cosmo','spotlights','pulse','grand','none'].includes(v.animation)?v.animation:undefined,lettering:['impact','shake','glow','slide','none'].includes(v.lettering)?v.lettering:undefined,title:typeof v.title==='string'?v.title.slice(0,42):undefined,subtitle:typeof v.subtitle==='string'?v.subtitle.slice(0,80):undefined,capture:typeof v.capture==='boolean'?v.capture:undefined,replay:typeof v.replay==='boolean'?v.replay:undefined,returnTo:v.returnTo==='billboard'?'billboard':'activity'};return config}
async function cloud(b){
 await rate('global',1800);
 if(b.op==='cloud_send'){
  await rate('cloud-send',90);
  const a=b.payload||{};
  if(!cloudActions.includes(a.action)||(['cue','sound','preview'].includes(a.action)&&!(cues.includes(a.key)||(typeof a.key==='string'&&/^custom[a-z0-9]{12}$/.test(a.key)))))fail(400,'Invalid cloud command');
  const config={...cueConfig(a),capture:false,replay:false,youtubeId:typeof a.config?.youtubeId==='string'&&/^[A-Za-z0-9_-]{11}$/.test(a.config.youtubeId)?a.config.youtubeId:undefined};const refs=Array.isArray(a.config?.mediaRefs)?a.config.mediaRefs.slice(0,2):[];config.mediaRefs=refs.filter(r=>r&&typeof r.key==='string'&&/^custom[a-z0-9]{12}$/.test(r.key)&&uuid.test(r.id)&&['audio','video'].includes(r.kind)).map(r=>({key:r.key,id:r.id,kind:r.kind}));
  const rows=await db('byu_stadium_messages','','POST',{session_id:CLOUD_ROOM,from_id:CLOUD_SENDER,to_role:'projector',kind:'command',payload:{action:a.action,key:a.key||null,value:!!a.value,config}});
  if(!rows[0]?.id)fail(503,'Command not saved');
  return {ok:true,id:rows[0].id};
 }
 if(b.op==='cloud_poll'){
  if(!['host','projector'].includes(b.role))fail(400,'Invalid cloud role');
  await rate('cloud-poll-'+b.role,600);
  const after=Number(b.after||0);if(!Number.isSafeInteger(after)||after<0)fail(400,'Invalid cursor');
  const isProjector=b.role==='projector';
  const q={session_id:'eq.'+CLOUD_ROOM,to_role:'eq.'+b.role,kind:'eq.'+(isProjector?'command':'reaction-status'),id:'gt.'+after,created_at:'gt.'+new Date(Date.now()-(isProjector?15000:20000)).toISOString(),order:'id.asc',limit:'100',select:'id,kind,payload,created_at'};
  return {messages:await db('byu_stadium_messages',qs(q))};
 }
 if(b.op==='cloud_ack'){
  await rate('cloud-ack',180);
  const ack=Number(b.ack||0);if(!Number.isSafeInteger(ack)||ack<0)fail(400,'Invalid acknowledgement');
  if(ack){const rows=await db('byu_stadium_messages',qs({session_id:'eq.'+CLOUD_ROOM,id:'eq.'+ack,kind:'eq.command',limit:'1',select:'id'}));if(!rows[0])fail(404,'Command expired')}
  await db('byu_stadium_messages','','POST',{session_id:CLOUD_ROOM,from_id:CLOUD_SENDER,to_role:'host',kind:'reaction-status',payload:{device:'cloud-projector',active:true,ack,error:ack&&typeof b.error==='string'?b.error.slice(0,160):undefined}});
  return {ok:true};
 }
 fail(400,'Invalid cloud request');
}
Deno.serve(async req=>{if(req.headers.get('Origin')&&req.headers.get('Origin')!==origin)return new Response('Forbidden',{status:403});if(req.method==='OPTIONS')return new Response(null,{status:204,headers});try{
if(req.method==='GET'){if(!url||!service)fail(503,'Stadium service not configured');await loadConfig();if(new URL(req.url).searchParams.get('media_status')==='1'){await ensureMediaBucket();return new Response(JSON.stringify({status:'ready',media:'private-cache'}),{headers})}return new Response(JSON.stringify({status:'ready',service:'byu-stadium'}),{headers})}if(req.method!=='POST')fail(405,'POST required');if(!url||!service)fail(503,'Stadium service not configured');await loadConfig();
const requestURL=new URL(req.url);if(requestURL.searchParams.get('op')==='media_upload'){const result=await mediaUpload(req,requestURL);return new Response(JSON.stringify(result),{headers})}if(Number(req.headers.get('content-length')||0)>70000)fail(413,'Message too large');const raw=await req.text();if(raw.length>70000)fail(413,'Message too large');const b=JSON.parse(raw);
let out;
if(b.op==='cloud_media_read'){out=await mediaRead(b)}else if(['cloud_send','cloud_poll','cloud_ack'].includes(b.op)){out=await cloud(b);}
else if(b.op==='open'){
 const uid=await networkOwner(b);await guard({role:'open',id:uid},12);let now=new Date().toISOString();
 await db('byu_stadium_sessions',qs({owner_id:'eq.'+uid,closed_at:'is.null',expires_at:'lte.'+now}),'PATCH',{closed_at:now});
 let rows=await db('byu_stadium_sessions',qs({owner_id:'eq.'+uid,closed_at:'is.null',expires_at:'gt.'+now,order:'created_at.desc',limit:'1'}));
 if(!rows[0]){try{rows=await db('byu_stadium_sessions','','POST',{owner_id:uid})}catch{rows=await db('byu_stadium_sessions',qs({owner_id:'eq.'+uid,closed_at:'is.null',expires_at:'gt.'+now,limit:'1'}))}}
 const s=rows[0];if(!s)fail(503,'Could not open stadium');const exp=Date.parse(s.expires_at);
 await db('byu_stadium_messages',qs({created_at:'lt.'+new Date(Date.now()-120000).toISOString()}),'DELETE');
 const role=['projector','reaction'].includes(b.role)?b.role:'host';
 out={sid:s.id,token:await issue(s.id,role,role==='host'?uid:role==='reaction'?uid:s.id,exp),invite:role==='reaction'?null:await issue(s.id,'invite',s.id,exp),projector:null,reaction:null};
}else if(b.op==='join'){
 const p=await verify(b.invite,['invite']);await guard(p,30);const s=await session(p.sid);out={sid:p.sid,member:crypto.randomUUID()};out.token=await issue(p.sid,'guest',out.member,Date.parse(s.expires_at));
}else{
 const p=await verify(b.token,['host','projector','guest','reaction']);await guard(p);const s=await session(p.sid);
 if(b.op==='session'){out={sid:p.sid,role:p.role,member:p.id,invite:p.role==='projector'||p.role==='host'?await issue(p.sid,'invite',p.sid,p.exp):null};}
 else if(b.op==='poll'){
 const after=Number(b.after||0);if(!Number.isSafeInteger(after)||after<0)fail(400,'Invalid cursor');
 const q={session_id:'eq.'+p.sid,to_role:'eq.'+p.role,id:'gt.'+after,created_at:'gt.'+new Date(Date.now()-120000).toISOString(),order:'id.asc',limit:'100',select:'id,from_id,kind,payload,created_at'};
 if(p.role==='guest'||p.role==='reaction')q.to_id='eq.'+p.id;
 const messages=await db('byu_stadium_messages',qs({...q,kind:'neq.chat'}));const chat=p.role==='reaction'?[]:await db('byu_stadium_messages',qs({session_id:'eq.'+p.sid,kind:'eq.chat',to_role:'eq.projector',created_at:'gt.'+new Date(Date.now()-120000).toISOString(),order:'id.desc',limit:'20',select:'id,payload'}));out={messages,chat:chat.reverse().map(x=>({id:x.id,...x.payload}))};
 }else if(b.op==='chat_send'){if(!['guest','host','projector'].includes(p.role))fail(403,'Chat unavailable');await rate('chat:'+p.id,12);const name=typeof b.name==='string'?b.name.trim().slice(0,20):'Cougar Fan',text=typeof b.text==='string'?b.text.trim():'';if(!text||text.length>180||!name)fail(400,'Enter a message up to 180 characters');await relay(p,'chat',{name,text},'projector');out={ok:true};}else if(b.op==='chat_clear'){if(p.role!=='host')fail(403,'Host only');await db('byu_stadium_messages',qs({session_id:'eq.'+p.sid,kind:'eq.chat'}),'DELETE');out={ok:true};}else if(b.op==='send'){
 const k=b.kind,a=b.payload||{};
 if(p.role==='host'&&k==='command'){
 if(!actions.includes(a.action)||(['cue','sound','preview'].includes(a.action)&&!(cues.includes(a.key)||(typeof a.key==='string'&&/^custom[a-z0-9]{12}$/.test(a.key)))))fail(400,'Invalid command');
 const config=cueConfig(a);await relay(p,k,{action:a.action,key:a.key||null,value:!!a.value,config},'projector');
 }else if(p.role==='guest'&&(k==='activity'||k==='leave')){
 const payload=k==='activity'?validateActivity(b,p):{id:a.id,member:p.id};const gameState=k==='activity'&&games.includes(payload.kind)?validateState(a.gameState):null;if(!uuid.test(payload.id))fail(400,'Invalid activity');
 await db('byu_stadium_messages','','POST',['host','projector'].map(to_role=>({session_id:p.sid,from_id:p.id,to_role,kind:k,payload:to_role==='projector'&&gameState?{...payload,gameState}:payload})));
 }else if(k==='reaction-status'&&['reaction','projector'].includes(p.role)){await relay(p,k,{active:!!a.active,device:p.role},'host');}else if(k==='signal'&&['guest','projector','reaction','host'].includes(p.role)){
 const description=a.description;if(!description||!['offer','answer'].includes(description.type)||typeof description.sdp!=='string'||description.sdp.length>60000)fail(400,'Invalid signal');
 if(a.media===true){if(p.role==='host'&&description.type==='offer')await relay(p,k,{description,media:true},'projector');else if(p.role==='projector'&&description.type==='answer')await relay(p,k,{description,media:true},'host');else fail(403,'Media transfer denied');}else if(['guest','reaction'].includes(p.role)&&description.type==='offer')await relay(p,k,{description,reaction:p.role==='reaction'},'projector');
 else if(p.role==='projector'&&description.type==='answer'&&uuid.test(a.target))await relay(p,k,{description},a.target===s.owner_id?'reaction':'guest',a.target);
 else fail(403,'Signal direction denied');
 }else fail(403,'Action not permitted');out={ok:true};
 }else if(b.op==='score'){
 if(p.role!=='guest')fail(403,'Guest only');const a=validateActivity(b,p);if(!(games.includes(a.kind)||a.kind==='Roar Cam')||!a.finished||a.score==null)fail(400,'Completed game required');
 const existing=await db('byu_stadium_scores',qs({session_id:'eq.'+p.sid,activity_id:'eq.'+a.id,limit:'1'}));if(!existing.length)await db('byu_stadium_scores','','POST',{session_id:p.sid,activity_id:a.id,guest_id:p.id,nickname:a.name,game:a.kind,duration:a.duration,score:a.score});else if(existing[0].guest_id!==p.id)fail(403,'Score owner mismatch');out={ok:true};
 }else if(b.op==='scores'){if(p.role==='reaction')fail(403,'Camera has no leaderboard access');
 const ids=await db('byu_stadium_sessions',qs({owner_id:'eq.'+s.owner_id,select:'id',order:'created_at.desc',limit:'100'}));const filter='in.('+ids.map(x=>x.id).join(',')+')';
 const fields='nickname,game,duration,score,created_at';
 out={today:await db('byu_stadium_scores',qs({session_id:'eq.'+p.sid,select:fields,order:'score.desc',limit:'100'})),all:await db('byu_stadium_scores',qs({session_id:filter,select:fields,order:'score.desc',limit:'100'}))};
 }else if(b.op==='close'&&p.role==='host'){await db('byu_stadium_sessions',qs({id:'eq.'+p.sid}),'PATCH',{closed_at:new Date().toISOString()});out={ok:true};}
 else fail(403,'Action not permitted');
 }
 return new Response(JSON.stringify(out),{headers});
}catch(e){return new Response(JSON.stringify({error:e.status?e.message:'Stadium request failed'}),{status:e.status||400,headers})}});
