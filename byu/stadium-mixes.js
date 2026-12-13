/* Projector-only sound mixes for game-day moments. Never reads or controls the game broadcast. */
(function(){
'use strict';
const STORE='byu-stadium-mix-assignments-v1';
const cues=[
 {wire:'custommixscoreboxx',kind:'touchdown',event:'touchdown',button:'Touchdown • Stadium mix',seconds:31,coach:{id:'2saVBNQgNUM',at:10.2,start:82,end:100},
  films:[{id:'RtRXvPgdI-A',start:0,end:12},{id:'UyIi4UzUpeM',start:0,end:13}],
  beds:[['scoring-boom',.20,.70,.20],['end-zone-roar',.60,.62,.22]],voiceAt:2.35},
 {wire:'custommixfieldgoal',kind:'field',event:'field',button:'Field Goal • Stadium mix',seconds:10,
  beds:[['scoring-boom',.28,.60,.18],['uprights-cheer',.65,.54,.16]],voiceAt:2.2},
 {wire:'custommixsackboxxx',kind:'sack',event:'sack',button:'Sack • Stadium mix',seconds:23,coach:{provider:'facebook',id:'946787274568073',at:1.65},
  beds:[['pads-hit',.10,.76,.23],['third-down-roar',.38,.64,.18]],voiceAt:1.65},
 {wire:'custommixtimeoutxx',kind:'timeout',event:'bigplay',button:'Crowd Timeout',seconds:32,
  title:'COUGAR NATION',subtitle:'TIMEOUT • THE CROWD TAKES OVER',
  films:[{id:'lyy7hgRYpc4',start:0,end:26}],beds:[],voiceAt:.62}
];
// Shipped stadium beds work on any projector, with no media import required.
const celebrationBeds=Object.freeze({
 touchdown:'touchdown-crowd-mix',picksix:'scoring-boom',first:'crowd-turn',defense:'short-yardage-stop',
 third:'third-down-roar',interception:'end-zone-roar',sack:'pads-hit',
 fumble:'crowd-turn',downs:'short-yardage-stop',blocked:'end-zone-roar',
 field:'uprights-cheer',bigplay:'end-zone-roar',fourth:'third-down-roar',
 victory:'victory-roar',penalty:'crowd-turn'
});
function defaultSound(event){
 const custom=typeof event==='string'&&/^custom[a-z0-9]{12}$/.test(event);
 const clip=Object.hasOwn(celebrationBeds,event)?celebrationBeds[event]:custom?'crowd-turn':null;
 return clip?'/byu/assets/pressbox/'+clip+'.mp3':null;
}
let current=null,coachFrame=null;
const clipID=s=>typeof s==='string'&&/^custom[a-z0-9]{12}$/.test(s);
const originals=()=>{try{return JSON.parse(localStorage.getItem(STORE)||'{}')||{}}catch{return {}}};
const latestFilm=new Map();
const timeoutBase=cues.find(c=>c.kind==='timeout');
// Encode the window in an allowed cue key, so all screens playing the same
// timeout receive the same timestamps even through the cloud relay.
const timeoutWindows=[18,94,207,328,473,626,782,915].map((start,i)=>({
 ...timeoutBase,wire:'custommixtimeoutx'+i,
 films:[{...timeoutBase.films[0],start,end:start+26}]
}));
let timeoutOrder=[],lastTimeout=null;
function timeoutWire(){
 if(!timeoutOrder.length){
  timeoutOrder=[...timeoutWindows];
  for(let i=timeoutOrder.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [timeoutOrder[i],timeoutOrder[j]]=[timeoutOrder[j],timeoutOrder[i]];
  }
  if(timeoutOrder[0]===lastTimeout)[timeoutOrder[0],timeoutOrder[1]]=[timeoutOrder[1],timeoutOrder[0]];
 }
 lastTimeout=timeoutOrder.shift();
 return lastTimeout.wire;
}
function byWire(key){return cues.find(c=>c.wire===key)||timeoutWindows.find(c=>c.wire===key)||null}
function variant(cue,value){
 const n=cue.films?.length||0;
 return n?cue.films[value===true&&n>1?1:0]:null;
}
function closeCoach(){coachFrame?.remove();coachFrame=null;}
function stop(){
 closeCoach();
 const cue=current;current=null;
 if(!cue)return;
 for(const t of cue.timers)clearTimeout(t);
 for(const a of cue.players)a.pause();
}
function showFacebookCoach(coach,parent){
 if(coach?.provider!=='facebook'||coach.id!=='946787274568073'||!parent)return;
 closeCoach();
 const source='https://www.facebook.com/reel/'+coach.id+'/';
 const src=new URL('https://www.facebook.com/plugins/video.php');
 src.search=new URLSearchParams({href:source,height:'476',width:'267',show_text:'false',t:'0'});
 const wrap=document.createElement('section');wrap.className='cue-split-media coach-reel';
 wrap.setAttribute('aria-label','Kalani Sitake’s original locker-room reel');
 const iframe=document.createElement('iframe'); iframe.src=src.href;
 iframe.title='Kalani Sitake locker-room speech';iframe.width='267';iframe.height='476';
 iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
 iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';
 const note=document.createElement('p');note.textContent='Press Play in the reel for sound. ';
 const original=document.createElement('a');original.href=source;original.textContent='Original on Facebook';
 original.target='_blank';original.rel='noopener noreferrer';
 note.append(original);wrap.append(iframe,note);parent.append(wrap);coachFrame=wrap;
}
function isPlaying(){
 return !!current?.players.some(a=>!a.paused&&!a.ended);
}
function launch(kind,sound,refs=[],coachRoll){
 stop();
 const setup=cues.find(x=>x.kind===kind);if(!setup)return;
 const cue={timers:[],players:[]};current=cue;
 const voice=clipID(sound);
 const layers=setup.beds.map(([path,at,normal,soft])=>{
  const audio=new Audio('/byu/assets/pressbox/'+path+'.mp3');
  audio.preload='auto';audio.volume=normal;cue.players.push(audio);
  cue.timers.push(setTimeout(()=>{if(current===cue)audio.play().catch(()=>{})},at*1000));
  return {audio,normal,soft};
 });
 if(voice){
   const voiceReady=Promise.resolve().then(()=>ByuAV.preparePlayback(refs)).then(()=>ByuMedia.soundboardURL(sound,false)).catch(()=>null);
   let spokenURL=null;voiceReady.then(url=>{spokenURL=url});
   cue.timers.push(setTimeout(()=>{
     if(current!==cue||!spokenURL)return; // No line after the intended beat.
     const player=new Audio(spokenURL);player.volume=.9;cue.players.push(player);
     const restore=()=>layers.forEach(({audio,normal})=>audio.volume=normal);
     player.addEventListener('ended',restore,{once:true});player.addEventListener('error',restore,{once:true});
     // Quick duck only once voice playback actually begins.
     player.play().then(()=>{if(current===cue)layers.forEach(({audio,soft})=>audio.volume=soft);else player.pause()}).catch(restore);
   },setup.voiceAt*1000));
 }
 if(!voice&&setup.coach&&typeof coachRoll==='function'){
   cue.timers.push(setTimeout(()=>{
     if(current!==cue)return;
     for(const {audio} of layers)audio.pause();
     void coachRoll(setup.coach).catch(()=>{});
   },setup.coach.at*1000));
 }
 cue.timers.push(setTimeout(()=>{if(current===cue)stop()},Math.max(setup.seconds+9,39)*1000));
}
function chooseFilm(cue){
 if((cue.films?.length||0)<2)return false;
 const prior=latestFilm.get(cue.kind),value=prior===undefined?Math.random()<.5:!prior;
 latestFilm.set(cue.kind,value);return value;
}
function command(cue){
 const profile=originals();
 const base=ByuCueSettings.get(cue.event);
 const sound=clipID(profile[cue.kind])?profile[cue.kind]:'none';
 return {action:'cue',key:cue.kind==='timeout'?timeoutWire():cue.wire,value:chooseFilm(cue),config:{...base,
  duration:cue.seconds,graphic:cue.kind==='timeout'?'rotate':base.graphic,
  title:cue.title||base.title,subtitle:cue.subtitle||base.subtitle,
  sound,videoKey:'',videoMode:'muted',capture:false,replay:false}};
}
function celebrationCommand(key,base){
 if(base.videoKey||base.youtubeId||base.graphic==='uploaded'||clipID(base.sound))return null;
 const cue=cues.find(c=>c.event===key&&['field','sack'].includes(c.kind));
 if(!cue)return null;
 const mix=command(cue);
 return {...mix,value:base.look==='alternate',config:{
  ...base,duration:ByuCueSettings.hasDuration(key)?base.duration:cue.seconds,sound:mix.config.sound
 }};
}
function celebrationTrack(key,base){
 if(clipID(base.sound)||key!=='touchdown')return base;
 const track=originals().touchdown;
 return clipID(track)?{...base,sound:track}:base;
}
function mount(){
 const root=document.getElementById('crowdTimeoutSlot');if(!root)return;
 const status=document.getElementById('stadiumMixStatus');
 const settings=document.getElementById('stadiumMixOptions');
 for(const cue of [timeoutBase]){
   const button=document.createElement('button');button.type='button';button.textContent=cue.button;
   button.dataset.stadiumMix=cue.kind;
   button.addEventListener('click',async()=>{
      status.textContent='Sending '+cue.button+' to the Jumbotron…';
      try{await ByuCloud.dispatch(command(cue));status.textContent='Sent '+cue.button+'. TV broadcast sound is unchanged.'}
      catch{status.textContent='Could not send '+cue.button+'. Check the Jumbotron connection.'}
   });
   root.append(button);
 }
 ByuAV.listMedia().then(items=>{
   for(const cue of cues){
     const field=document.createElement('label'), select=document.createElement('select');
     field.textContent=cue.kind==='timeout'?'Crowd Timeout soundtrack':cue.kind==='sack'?'Sack voice clip':cue.kind==='field'?'Field-goal soundtrack':'Touchdown voice clip';
     const fallback=cue.kind==='timeout'?'Live band sound in the source video':cue.kind==='touchdown'?'Scoring boom and crowd eruption':cue.kind==='field'?'Scoring boom and crowd only':'Center Street’s Kalani reel (press Play)';
     select.append(new Option(fallback,''));
     for(const item of items)if(item.kind==='audio'&&clipID(item.id))select.append(new Option(item.name,item.id));
     select.value=originals()[cue.kind]||'';
     if(select.selectedIndex<0)select.selectedIndex=0;
     select.addEventListener('change',()=>{
       const profile=originals();if(select.value)profile[cue.kind]=select.value;else delete profile[cue.kind];
       localStorage.setItem(STORE,JSON.stringify(profile));
       status.textContent='Stadium mix saved. Existing celebration settings were not changed.';
     });
     field.append(select);settings.append(field);
   }
 }).catch(()=>{status.textContent='Could not open the audio library on this device.'});
}
window.ByuStadiumMix={defaultSound,celebrationCommand,celebrationTrack,launch,stop,isPlaying,byWire,variant,mount,command,showFacebookCoach,closeCoach};
})();
