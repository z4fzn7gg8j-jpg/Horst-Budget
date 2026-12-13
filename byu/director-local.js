/* Stadium director; local preview fallback until the wireless service is activated. */
(function(){
const durations={first:5,third:10,defense:8,touchdown:25,field:10,fourth:45,interception:12,sack:10,fumble:12,downs:12,blocked:12,bigplay:12,penalty:6,victory:0};
const gameKinds={'Cosmo Run':'run','End Zone Dash':'dash','Cougar Tail Chase':'snake','Field Goal Challenge':'kick'};
const captureCues=new Set(['first','third','defense','touchdown','field','interception','sack','fumble','downs','blocked','bigplay','victory']);
const remote=!!window.ByuRelay?.configured();const transport=remote?null:new BroadcastChannel('horst-byu-director-local-v2');
const id=crypto.randomUUID(), activities=new Map();
let mediaCache=new Map(),gameCache=new Map(),deviceStatus=new Map();let manualPhase=false,mode='pregame',modeAudio='',quietProgramme=true,programmeHolding=false,current=null, hold=false, until=0, cuePending=false, cueReplay=null, leaderboard=false, sharedScores=null, guest=null, lastFrame=0, mute=false, projector=false, host=false, lastView='', statusTimer;
// Guest games remain available on their own screens. Only a host-directed
// guest window may interrupt the live board, and it never outlives its guest.
let guestWindow = null;
const liveBoardMode = () => ['kickoff','livegame','normal','stats'].includes(mode);
function permitGuest(now) {
 if (!liveBoardMode()) return true;
 if (!guestWindow || guestWindow.until <= now) { guestWindow = null; return false; }
 if (!guestWindow.activity) guestWindow.activity = current;
 if (guestWindow.activity && !activities.has(guestWindow.activity)) { guestWindow = null; return false; }
 if (guestWindow.activity) current = guestWindow.activity;
 return !!guestWindow.activity;
}
const continuingAudio=()=>!!(window.ByuSoundboard?.hasContinuingAudio()||window.ByuStadiumMix?.isPlaying());
const send=(m)=>remote?window.ByuRelay.send(m).catch(()=>{}):transport.postMessage({...m,source:id});
function choose(now){for(const [k,a] of activities)if(now-a.last>10000||a.finished&&now-a.finished>5000){activities.delete(k);gameCache.delete(k)}
if(current&&!activities.has(current))current=null;if(mode==='pregame'&&!window.ByuPregameDirector?.allowGuests(window.ByuGameCenter?.snapshot(),now))return null;if(liveBoardMode()&&!guestWindow)return null;if(musicFanCam&&!continuingAudio())musicFanCam=false;if(musicFanCam&&!hold&&now>=until){const cams=[...activities.values()].filter(a=>a.stream?.getVideoTracks().some(t=>t.readyState==='live')).sort((a,b)=>a.join-b.join);if(cams.length&&!cams.some(a=>a.id===current))current=cams[0].id}if(!current)current=[...activities.values()].sort((a,b)=>a.join-b.join)[0]?.id||null;
if(!permitGuest(now))return null;const selected=activities.get(current)||null;return !hold&&now>=until&&(!programmeHolding||(musicFanCam&&selected?.kind?.endsWith('Cam')))?selected:null}
function localDay(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function stats(){try{return JSON.parse(localStorage.getItem('byu-director-records')||'[]')}catch{return []}}
function saveScore(a){if(!a||!Number.isFinite(a.score)||!a.id)return;const rows=stats();if(rows.some(x=>x.id===a.id))return;rows.push({id:a.id,name:a.name,kind:a.kind,score:a.score,duration:a.duration,day:localDay()});localStorage.setItem('byu-director-records',JSON.stringify(scoreGames.flatMap(game=>rows.filter(r=>r.kind===game).sort((a,b)=>b.score-a.score).slice(0,3))))}
function textNode(tag,txt){let el=document.createElement(tag);el.textContent=txt;return el}
const scoreGames=['Cosmo Run','End Zone Dash','Cougar Tail Chase','Field Goal Challenge','Roar Cam','Call the Drive'];
function topByGame(rows,includeDrive=false){return scoreGames.filter(g=>includeDrive||g!=='Call the Drive').map(game=>({game,rows:(rows||[]).filter(r=>(r.game||r.kind)===game&&Number.isFinite(Number(r.score))).sort((a,b)=>Number(b.score)-Number(a.score)).slice(0,3)}))}
function renderHighScores(root,rows,includeDrive=false){const grid=document.createElement('div');grid.className='byu-high-scores';for(const group of topByGame(rows,includeDrive)){const section=document.createElement('section');section.append(textNode('h4',group.game));const list=document.createElement('ol');group.rows.forEach((row,i)=>{const li=document.createElement('li');li.append(textNode('span',(i+1)+'. '+String(row.nickname||row.name||'Cougar Fan')),textNode('b',String(row.score)));list.append(li)});if(!group.rows.length)list.append(textNode('li','No scores yet'));section.append(list);grid.append(section)}root.append(grid)}
window.ByuHighScores={topByGame,render:renderHighScores};
function showMode(){window.ByuMotion?.clear(document.getElementById('scene'));window.ByuMedia?.clearVisual();window.ByuModes?.render(quietProgramme&&programmeHolding?'livegame':mode,sharedScores?.all||stats(),activities.size);if(mode!=='pregame'&&!quietProgramme&&!continuingAudio()&&modeAudio!==mode){modeAudio=mode;window.byuModeAudio?.(mode==='normal'?'scoreboard':mode)}}function suspendMode(){window.ByuModes?.suspend();if(modeAudio){modeAudio='';window.byuStopSound?.()}}function render(){if(!projector)return;const live=window.ByuGameCenter?.snapshot();if(mode==='pregame'&&live?.score&&['in','post'].includes(live.kind)&&!live.error&&window.ByuPregameDirector?.mayGoLive()!==false&&(!manualPhase||live.kind==='in')){mode='kickoff';quietProgramme=true;programmeHolding=true;guestWindow=null;lastView='';}if(cuePending&&Number.isFinite(until)&&Date.now()>=until){window.ByuStadiumMix?.closeCoach();window.byuCancelCue?.();cuePending=false;until=0;lastView='';window.ByuSoundboard?.endVisual();window.ByuMedia?.clearVisual();const plan=cueReplay;cueReplay=null;musicFanCam=!liveBoardMode()&&plan?.returnTo!=='billboard'&&!!continuingAudio();if(liveBoardMode()||plan?.returnTo==='billboard'||programmeHolding&&!musicFanCam)hold=true;suspendMode();if(plan?.replay&&!liveBoardMode())window.ByuMedia?.replayAfter(plan.marker,Date.now()+18000)}window.ByuPregameDirector?.syncRibbon(live,mode==='pregame');
 let a=choose(Date.now()),scene=document.querySelector('#scene'),qr=document.querySelector('.joinQR');if(!scene)return;if(window.ByuMedia?.isPlaying()||window.ByuYouTube?.isPlaying()||window.ByuHouseIntro?.isPlaying()){suspendMode();if(qr)qr.hidden=true;return}if(leaderboard){suspendMode();if(qr)qr.hidden=true;if(lastView!=='leaderboard'){lastView='leaderboard';renderLeaderboard(scene)}return}
if(a){window.ByuMotion?.clear(scene);suspendMode();window.ByuMedia?.clearVisual();if(qr)qr.hidden=!(mode==='pregame'&&remote&&window.ByuRelay.qrReady());if(a.kind.endsWith('Cam')){const cams=[...activities.values()].filter(x=>x.kind.endsWith('Cam')&&x.stream?.getVideoTracks().some(t=>t.readyState==='live')).sort((x,y)=>x.join-y.join).slice(0,4);renderCameraGrid(scene,cams.length?cams:[a]);return}if(lastView!==a.id){window.byuStopSound?.();lastView=a.id;scene.replaceChildren();const game=gameKinds[a.kind],stage=game?document.createElement('section'):scene;if(game){stage.className='arcade-spectator';stage.dataset.mode=game;scene.append(stage)}const title=textNode('h2',a.kind.toUpperCase()+' • '+a.name);title.className='spectator-title';const img=document.createElement('img');img.className='spectator-frame';img.alt='Live activity preview';img.id='spectatorFrame';img.hidden=true;const sub=textNode('p',game?'Waiting for a live game frame…':'');sub.id='spectatorInfo';stage.append(title,img,sub)}
let img=document.querySelector('#spectatorFrame');if(a.gameState&&gameKinds[a.kind]===a.gameState.mode){let canvas=document.getElementById('spectatorGame');if(!canvas){canvas=document.createElement('canvas');canvas.id='spectatorGame';canvas.className='spectator-frame';canvas.width=1280;canvas.height=640;img?.replaceWith(canvas);window.ByuSpectator.mount(canvas)}window.ByuSpectator.update(canvas,a.gameState,a.gameAt,a.finished,a.score);img=null}else if(img)img.hidden=!(a.frame||a.stream);if(a.stream&&img&&img.tagName!=='VIDEO'){const v=document.createElement('video');v.id='spectatorFrame';v.className='spectator-frame';v.autoplay=true;v.playsInline=true;v.muted=true;v.defaultMuted=true;v.volume=0;img.replaceWith(v);img=v}if(img?.tagName==='VIDEO'&&a.stream){window.ByuCamFrames.showStream(img,a.stream)}else if(img?.tagName==='IMG'&&a.frame&&img.getAttribute('src')!==a.frame)img.src=a.frame;
const sub=document.querySelector('#spectatorInfo');const stalled=gameKinds[a.kind]&&!a.finished&&a.gameState&&Date.now()-(a.gameAt||0)>3600;if(sub)sub.textContent=stalled?'RECONNECTING TO LIVE PLAY • LAST FRAME':a.finished?'FINAL SCORE '+a.score:a.score==null?'WAITING FOR LIVE PLAY':(!a.gameState&&!a.frame&&!a.stream?'CONNECTING LIVE GAME • ':'')+'SCORE '+a.score+' • '+Math.max(0,Number(a.seconds)||0)+'s';
}else{if(qr)qr.hidden=cuePending||liveBoardMode()||(quietProgramme&&programmeHolding)||!!window.ByuMedia?.isPlaying()||(remote?!window.ByuRelay.qrReady():true);if(cuePending){if(lastView){lastView='';window.byuRestoreBillboard?.()}return}lastView='';showMode()}}
let cueCommandGeneration=0,musicFanCam=false;function command(m){
 const pregameOp=window.ByuPregameDirector?.decode(m);
 if(pregameOp){
  // Ride the existing validated host cue wire; no relay/schema change.
  cueCommandGeneration++;window.byuCancelCue?.();window.ByuHouseIntro?.stop();
  window.ByuSoundboard?.endVisual();window.ByuMedia?.clearVisual();window.ByuMedia?.stopReplay();
  mode='pregame';manualPhase=true;quietProgramme=true;programmeHolding=false;hold=false;
  cuePending=false;cueReplay=null;leaderboard=false;until=0;guestWindow=null;lastView='';
  window.ByuPregameDirector.command(pregameOp,window.ByuGameCenter?.snapshot());
  window.ByuModes?.reset();if(projector)render();return;
 }
 const mix=m.action==='cue'&&window.ByuStadiumMix?.byWire(m.key);if(mix)m={...m,key:mix.event,config:{...m.config,look:m.value===true&&['field','sack'].includes(mix.kind)?'alternate':m.config?.look}};const archivedReplay=m.action==='cue'&&window.ByuArchiveReplays?.fromWire(m.key);if(archivedReplay)m={...m,key:archivedReplay.cue,config:{...m.config,look:m.value===true?'alternate':'primary'}};const alternateCue=['cue','preview'].includes(m.action)&&window.ByuCueSettings.decodeLook(m.key);if(alternateCue)m={...m,key:alternateCue,config:{...m.config,look:'alternate'}};if(['normal','resume','next','clear','hold','cue','preview','leaderboard'].includes(m.action))guestWindow=null;const changesDisplay=['normal','resume','next','clear','hold','cue','preview','leaderboard'].includes(m.action);if(changesDisplay){window.ByuStadiumMix?.closeCoach();window.ByuHouseIntro?.stop();cueCommandGeneration++;musicFanCam=false;window.byuCancelCue?.()}const generation=cueCommandGeneration;const quietSwitch=m.action==='normal'||m.action==='cue'&&(m.key==='kickoff'||m.key==='stats'||m.value===true&&m.key==='scoreboard');if(m.action==='normal'||m.action==='cue'&&['pregame','kickoff','scoreboard','halftime','stats'].includes(m.key)){manualPhase=true;quietProgramme=quietSwitch;programmeHolding=quietSwitch&&(m.action==='normal'||m.key==='kickoff'||m.key==='stats')}if(m.action==='resume'||m.action==='next'){manualPhase=true;programmeHolding=false;if(liveBoardMode())guestWindow={activity:null,until:Date.now()+30000};}if(quietSwitch){window.ByuStadiumMix?.stop();window.ByuSoundboard?.stop();window.byuStopSound?.()}if(m.action==='sound'){window.ByuStadiumMix?.stop();window.ByuHouseIntro?.stop();mute=false;if(window.ByuYouTube?.valid(m.config?.youtubeId)){cueCommandGeneration++;window.byuCancelCue?.();window.byuStopSound?.();window.ByuMedia?.clearVisual();window.ByuMedia?.stopReplay();window.ByuMedia?.noise(false);cueReplay=null;cuePending=false;until=0;leaderboard=false;lastView=''}if(!window.ByuSoundboard)throw Error('Soundboard player missing; reload Jumbotron');return window.ByuSoundboard.receive(m)}if(['cue','preview'].includes(m.action)||(m.action==='mute'&&m.value)){window.ByuStadiumMix?.stop();window.ByuSoundboard?.stop()}else if(changesDisplay){window.ByuSoundboard?.endVisual()}if(changesDisplay)window.ByuMedia?.clearVisual();if(m.action==='mute'&&m.value)window.ByuHouseIntro?.stop();if(m.action==='cue'&&m.key===window.ByuHouseIntro?.KEY){suspendMode();window.ByuMedia?.stopReplay();window.ByuMedia?.noise(false);cueReplay=null;cuePending=false;until=0;leaderboard=false;lastView='';window.ByuHouseIntro.play();if(projector)render();return}if(m.action==='preview'){leaderboard=false;suspendMode();window.ByuMedia?.stopReplay();cueReplay=null;cuePending=true;hold=false;until=Infinity;lastView='';mute=false;return Promise.resolve(window.byuRemoteCue?.(m.key,m.config)).finally(()=>{if(cuePending&&generation===cueCommandGeneration)until=Date.now()+8000})}if(m.action==='record'){window.ByuMedia?.startManual();return}if(m.action==='rewind_record'){window.ByuMedia?.startManual(true);return}if(m.action==='rewind_save'){window.ByuMedia?.startManual(true,true);return}if(m.action==='record_stop'){window.ByuMedia?.stopManual();return}if(m.action==='replay'){window.ByuMedia?.replay().catch(()=>{});return}if(m.action==='noise'){window.ByuMedia?.noise(!!m.value);return}if(m.action!=='leaderboard')leaderboard=false;if(m.action==='normal'){mode='normal';suspendMode();cueReplay=null;window.ByuMedia?.stopReplay();window.ByuMedia?.noise(false);hold=true;until=0;cuePending=false;lastView='';}else if(m.action==='resume'){suspendMode();cueReplay=null;window.ByuMedia?.stopReplay();hold=false;until=0;cuePending=false;lastView='';}else if(m.action==='next'){cuePending=false;cueReplay=null;const a=activities.get(current);if(a){a.join=Date.now();current=null}hold=false;until=0}else if(m.action==='clear'){cuePending=false;cueReplay=null;activities.clear();current=null;hold=false;until=0}else if(m.action==='hold'){cuePending=false;cueReplay=null;hold=true;until=0}else if(m.action==='cue'){suspendMode();window.ByuMedia?.stopReplay();window.ByuMedia?.noise(false);const cfg=window.ByuCueSettings.normalize(m.key,m.config);if(['pregame','kickoff','scoreboard','halftime','stats'].includes(m.key)){mode=m.key;hold=m.key==='stats';cuePending=false;cueReplay=null;until=0;lastView='';leaderboard=false;window.ByuModes?.reset();if(m.key==='pregame'&&m.value===true)window.ByuHouseIntro?.play();if(projector)render();return}const marker=cfg.capture?window.ByuMedia?.mark(cfg.title||m.key.toUpperCase()):null;cueReplay={marker,replay:!!marker&&cfg.replay,returnTo:cfg.returnTo};leaderboard=false;lastView='';const configured=durations[m.key]!==undefined||window.ByuCueSettings.custom(m.key)?cfg.duration:undefined;const d=configured===0&&liveBoardMode()&&window.ByuGameCenter?.snapshot()?.kind==='in'?20:configured;if(d!==undefined){hold=false;until=d===0?Infinity:Date.now()+d*1000;cuePending=true}else if(['stop','scoreboard','pregame','kickoff','halftime','stats'].includes(m.key)){hold=true;until=0;cuePending=false}mute=false;if(projector&&(d!==undefined||remote||mix||archivedReplay||alternateCue==='victory'||m.key===window.ByuYClap?.KEY)){const filmTimed=!!archivedReplay||window.ByuYouTube?.valid(m.config?.youtubeId)||m.key===window.ByuYClap?.KEY;const remaining=d===0?Infinity:(d===undefined?Infinity:d*1000);if(cuePending&&filmTimed)until=Infinity;const result=window.byuRemoteCue?.(m.key,{...cfg,youtubeId:m.config?.youtubeId,mediaRefs:m.config?.mediaRefs,archivedReplay:archivedReplay||null,mixWire:mix?.wire,mixVariant:m.value===true});if(projector)render();return Promise.resolve(result).finally(()=>{if(filmTimed&&cuePending&&generation===cueCommandGeneration)until=Number.isFinite(remaining)?Date.now()+remaining:Infinity})}}else if(m.action==='leaderboard'){suspendMode();leaderboard=true;hold=true;cuePending=false;cueReplay=null;until=0;lastView=''}else if(m.action==='mute'){mute=!!m.value;if(mute)window.byuStopSound?.();else{modeAudio='';window.ByuMedia?.setVideoMuted(false)}}else if(m.action==='sound'&&!mute){window.byuPlaySound?.(m.key)}
if(projector)render()}
function receive(m){if(!m||typeof m!=='object'||m.source===id)return;if(m.type==='device-status'&&host){deviceStatus.set(m.device,{active:m.active,last:Date.now()});return}if(m.type==='reaction-stream'&&projector){window.ByuMedia?.armDedicated(m.stream);return}if(m.type==='reaction-ended'&&projector){window.ByuMedia?.disarm();return}if(m.type==='reaction-status'&&host){deviceStatus.set('reaction',{active:m.active,last:Date.now()});const el=document.getElementById('reactionStatus');if(el)el.textContent=m.active?'Reaction Cam armed.':'Reaction Cam standby.';return}if(m.type==='scores'){sharedScores=m.scores;if(leaderboard){lastView='';render()}window.byuRenderSharedScores?.(sharedScores);return}if(m.type==='game-state'){
 const fresh=window.ByuSpectator?.validate(m.state);
 if(!fresh||typeof m.activityId!=='string'||!/^[a-f0-9-]{36}$/i.test(m.activityId))return;
 const k=m.member+':'+m.activityId,item=activities.get(k),cached=gameCache.get(k),now=Date.now();
 if(item?.finished)return;
 if(cached&&cached.state.tick>fresh.tick)return;
 if(item&&gameKinds[item.kind]!==fresh.mode)return;
 if(gameCache.size>=64&&!cached)gameCache.delete(gameCache.keys().next().value);
 gameCache.set(k,{state:fresh,at:now});
 if(item&&(!item.gameState||item.gameState.tick<=fresh.tick)){
   item.gameState=fresh;item.gameAt=now;item.last=now;
   if(!item.finished&&Number.isFinite(m.score)&&m.score>=0&&m.score<=100000)item.score=m.score;
   if(!item.finished&&Number.isFinite(m.seconds)&&m.seconds>=0&&m.seconds<=90)item.seconds=m.seconds;
   if(projector&&current===k&&!cuePending){const canvas=document.getElementById('spectatorGame');if(!canvas)render();else window.ByuSpectator.update(canvas,fresh,now,item.finished,item.score)}
 }
 return
}if(m.type==='frame'||m.type==='stream'||m.type==='media-ended'){if(m.type==='stream')mediaCache.set(m.member,m.stream);if(m.type==='media-ended')mediaCache.delete(m.member);for(const a of activities.values())if(a.member===m.member){if(m.type==='frame')a.frame=m.frame;else if(m.type==='stream'){a.stream=m.stream}else{delete a.stream;delete a.frame;if(lastView===a.id)lastView=''}}render();return}if(m.type==='activity'&&(projector||host)){if(typeof m.id!=='string'||typeof m.name!=='string'||m.name.length>20||typeof m.kind!=='string')return;const queueId=remote?m.member+':'+m.id:m.id;const old=activities.get(queueId),cached=gameCache.get(queueId),now=Date.now();
const fresh=gameKinds[m.kind]===m.gameState?.mode?window.ByuSpectator?.validate(m.gameState):null;
const next={...old,...m,...(mediaCache.has(m.member)?{stream:mediaCache.get(m.member)}:{}),id:queueId,join:old?.join||now,last:now};
if(gameKinds[m.kind]){
  const choices=[fresh?{state:fresh,at:now}:null,cached?.state.mode===gameKinds[m.kind]?cached:null,old?.gameState?{state:old.gameState,at:old.gameAt}:null].filter(Boolean);
  choices.sort((a,b)=>b.state.tick-a.state.tick||b.at-a.at);
  next.gameState=choices[0]?.state;next.gameAt=choices[0]?.at;
  if(!m.finished&&fresh&&choices[0]?.state.tick>fresh.tick&&Number.isFinite(old?.score)){next.score=old.score;next.seconds=old.seconds}
}
activities.set(queueId,next);if(m.finished&&m.score!=null)saveScore(m);render();showQueue()}else if(m.type==='leave'){const queueId=remote?m.member+':'+m.id:m.id;activities.delete(queueId);gameCache.delete(queueId);if(current===queueId)current=null;render();showQueue()}else if(m.type==='command'&&projector){Promise.resolve().then(()=>command(m)).catch(error=>{
  if(/stopped|superseded/i.test(error.message))return;
  const status=document.getElementById('cloudControlStatus');
  if(status){status.hidden=false;status.textContent=error.message||'Jumbotron playback unavailable.'}
})}}if(remote)window.ByuRelay.subscribe(receive);else transport.onmessage=e=>receive(e.data);
function showQueue(){if(!host)return;const panel=document.getElementById('deviceDashboard');if(panel){const now=Date.now();panel.textContent=['projector','reaction'].map(k=>{const v=deviceStatus.get(k);return (k==='projector'?'Jumbotron':'Reaction Cam')+': '+((k==='projector'&&window.ByuCloud?.projectorReady())||v&&now-v.last<16000&&v.active?'ready':'standby')}).join(' • ')}const list=document.querySelector('#directorQueue');if(!list)return;choose(Date.now());list.replaceChildren();const sorted=[...activities.values()].sort((a,b)=>a.join-b.join);if(!sorted.length)list.append(textNode('p','No active guests on this browser.'));for(const a of sorted){const r=textNode('p',a.name+' · '+a.kind+' · '+(a.id===current?'On screen':'Waiting'));list.append(r)}}
function start(kind,name,duration,stream=null){leave();guest={id:crypto.randomUUID(),kind:String(kind),name:String(name||'Cougar Fan').slice(0,20),duration:Number(duration)||0,score:null,seconds:null};lastFrame=0;if(remote)window.ByuRelay.begin(guest,stream);else send({type:'activity',...guest});return guest.id}
function frame(canvas,score,seconds){if(!guest||Date.now()-lastFrame<180)return;lastFrame=Date.now();try{let frame=canvas.toDataURL('image/jpeg',.6);if(frame.length>250000)return;Object.assign(guest,{score,seconds});if(remote)window.ByuRelay.frame(guest,frame);else{guest.frame=frame;send({type:'activity',...guest})}}catch{}}
function updateScore(score,seconds,level=score){if(!guest||guest.kind!=='Roar Cam')return;guest.score=Math.max(0,Math.min(100,Math.round(score)||0));guest.seconds=Math.max(0,Math.min(15,Math.round(seconds)||0));guest.level=Math.max(0,Math.min(100,Math.round(level)||0));if(remote)window.ByuRelay.heartbeat(guest);else send({type:'activity',...guest})}
function gameState(state,score,seconds,force=false){if(!guest||!force&&Date.now()-lastFrame<100)return;lastFrame=Date.now();Object.assign(guest,{score,seconds:Math.max(0,seconds),gameState:state});if(!force){if(remote)window.ByuRelay.gameState(guest,state);else send({type:'activity',...guest})}}
function finish(score){if(!guest)return;guest.score=score;if(guest.kind==='Roar Cam'){guest.seconds=0;guest.level=score}guest.finished=Date.now();saveScore(guest);if(remote)window.ByuRelay.finish(guest);else send({type:'activity',...guest});guest=null}
function leave(){if(guest){if(remote)window.ByuRelay.leave(guest);else send({type:'leave',id:guest.id});guest=null}}
function hostCommand(action,extra={}){const msg={type:'command',action,...extra};if(host&&window.ByuCloud?.handles(action)){window.ByuCloud.send(msg).catch(()=>{});return}send(msg)}
function init(role){projector=role==='projector';host=role==='control';window.ByuCloud?.init(role,command);if(remote)window.ByuRelay.initialize(role);if(projector||host)statusTimer=setInterval(()=>{render();showQueue()},250);window.addEventListener('pagehide',leave)}
function renderCameraGrid(scene,cams){
  let grid=scene.querySelector('.fan-broadcast-grid');
  if(lastView!=='cam-grid'||!grid){
    if(!continuingAudio())window.byuStopSound?.();
    lastView='cam-grid';
    scene.replaceChildren();
    const title=textNode('h2','FAN CAM LIVE');
    title.className='spectator-title fan-cam-title';
    grid=document.createElement('div');
    grid.className='fan-grid fan-broadcast-grid';
    scene.append(title,grid);
  }
  const single=cams.length===1?cams[0]:null;
  const title=scene.querySelector('.fan-cam-title');
  const headline=single?single.kind.toUpperCase()+' • '+single.name:'FAN CAM LIVE';
  if(title.textContent!==headline)title.textContent=headline;
  grid.dataset.count=String(cams.length);
  grid.dataset.roar=String(single?.kind==='Roar Cam');
  const tiles=new Map(Array.from(grid.children,tile=>[tile.dataset.activity,tile]));
  cams.forEach((a,i)=>{
    let tile=tiles.get(a.id);
    tiles.delete(a.id);
    if(!tile){
      tile=document.createElement('div');
      tile.className='fan-tile';
      tile.dataset.activity=a.id;
      const video=document.createElement('video');
      tile.append(video,textNode('strong',''));
      window.ByuCamFrames.frame(video,a.kind);
      grid.append(tile);
    }
    // Layout and dimensions change with the count. The video element and
    // its video-only MediaStream stay mounted from solo through four-up.
    tile.style.order=String(i);
    const frame=tile.querySelector('.cam-bcast');
    frame.classList.toggle('cam-bcast-compact',!single);
    if(a.kind==='Roar Cam'){
      const energy=Math.max(0,Math.min(100,Number(a.level??a.score)||0))/100;
      frame.style.setProperty('--roar-energy',String(energy));
    }
    const video=tile.querySelector('video');
    const hasLive=a.stream?.getVideoTracks().some(track=>track.readyState==='live');
    if(hasLive)window.ByuCamFrames.showStream(video,a.stream);
    else window.ByuCamFrames.clearStream(video);
    const label=tile.querySelector(':scope > strong');
    label.hidden=!!single;
    const value=a.name+(a.kind==='Roar Cam'?' • '+(a.score||0)+'/100 • '+(a.finished?'FINAL':(a.seconds??15)+'s'):'');
    if(label.textContent!==value)label.textContent=value;
  });
  for(const tile of tiles.values()){
    window.ByuCamFrames.clearStream(tile.querySelector('video'));
    tile.remove();
  }
  renderSoloRoar(scene,single?.kind==='Roar Cam'?single:null);
}
function renderSoloRoar(scene,a){
  let hud=scene.querySelector('.fan-roar-hud');
  if(!a){hud?.remove();return}
  if(!hud){
    hud=document.createElement('div');
    hud.className='roar-game-hud fan-roar-hud';
    const timer=textNode('strong','15s');timer.id='spectatorRoarTime';
    const track=document.createElement('div');track.className='roar-game-track';
    const fill=document.createElement('div');fill.id='spectatorRoarFill';
    const peak=textNode('strong','PEAK ROAR: 0 / 100');peak.id='spectatorRoarPeak';
    track.append(fill);hud.append(timer,track,peak);scene.append(hud);
  }
  const level=Math.max(0,Math.min(100,Number(a.level??a.score)||0));
  const peak=Math.max(0,Math.min(100,Number(a.score)||0));
  hud.querySelector('#spectatorRoarFill').style.width=level+'%';
  hud.querySelector('#spectatorRoarTime').textContent=a.finished?'CHALLENGE COMPLETE':Math.max(0,Number(a.seconds??15)||0)+'s';
  hud.querySelector('#spectatorRoarPeak').textContent='PEAK ROAR: '+peak+' / 100';
}
function renderLeaderboard(scene){scene.replaceChildren();scene.append(textNode('h2','ALL-TIME HIGH SCORES'));renderHighScores(scene,sharedScores?.all||stats())}function pulse(){if(guest&&remote)window.ByuRelay.heartbeat(guest)}window.ByuDirector={init,start,frame,gameState,finish,updateScore,leave,pulse,hostCommand,cue:key=>{const base=window.ByuCueSettings.get(key),config=window.ByuStadiumMix?.celebrationTrack(key,base)||base;hostCommand('cue',window.ByuArchiveReplays?.defaultCommand(key,config)||window.ByuStadiumMix?.celebrationCommand(key,config)||{key:window.ByuCueSettings.wireKey(key,config.look),...(key==='pregame'?{value:true}:{}),config})},active:()=>projector&&!!choose(Date.now()),muted:()=>mute,celebrating:()=>projector&&cuePending,stats,localDay,sharedRecords:()=>sharedScores};
})();
