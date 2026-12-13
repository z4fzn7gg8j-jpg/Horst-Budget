/* Official source players. Selection is local to the host and never writes cue settings. */
(function(){
'use strict';
// These existing source windows are candidates; exact spoken words need an audio review.
const radio=[
 {wire:'customrpltd05clipx',group:'td',cue:'touchdown',audioTrack:'2446567947',label:'Bear Bachmeier 22-yard touchdown',visualPlayer:'bear',start:7,end:13,verified:false},
 {wire:'customrpltd06clipx',group:'td',cue:'touchdown',audioTrack:'2446560876',label:'LJ Martin touchdown',visualPlayer:'lj',artwork:true,start:7,end:13,verified:false},
 {wire:'customrpltd07clipx',group:'td',cue:'touchdown',audioTrack:'2446514724',label:'Legend Glasker 77-yard touchdown',visualPlayer:'legend',start:7,end:13,verified:false},
 {wire:'customrplpk02clipx',group:'pick',cue:'interception',audioTrack:'2446574598',label:'Tommy Prassas pick-six',start:7,end:13,verified:false}
];
const sources=[
 {wire:'customrpltd03clipx',group:'td',cue:'touchdown',id:'Icd83RPhMQk',label:'Chase Roberts toe-tap touchdown',photo:'cougars-take-the-field',photoCredit:'Ken Lund · CC BY-SA 2.0',publisher:'BYU Cougars',audioCredit:'Greg Wrubell · BYU radio',start:19,end:28},
 {wire:'customrpltd04clipx',group:'td',cue:'touchdown',id:'Icd83RPhMQk',label:'Jaren Hall catches the double-pass touchdown',photo:'cougars-take-the-field',photoCredit:'Ken Lund · CC BY-SA 2.0',publisher:'BYU Cougars',audioCredit:'Greg Wrubell · BYU radio',start:39,end:48},
 {wire:'customrpltd01clipx',group:'td',cue:'touchdown',id:'RtRXvPgdI-A',label:'LJ Martin takes it in',photo:'kstate-action',photoCredit:'Ken Lund · CC BY-SA 2.0',publisher:'BYU Cougars',start:0,end:14},
 {wire:'customrpltd02clipx',group:'td',cue:'touchdown',id:'UyIi4UzUpeM',label:'Beck to Harline',photo:'stadium-wasatch',photoCredit:'Pastelitodepapa · CC BY 4.0',publisher:'BYU Cougars',start:0,end:19},
 {wire:'customrplpk01clipx',group:'pick',cue:'interception',id:'aOeDq1nnP6k',label:'Evan Johnson’s interception',photo:'kstate-defense',photoCredit:'Ken Lund · CC BY-SA 2.0',publisher:'Big 12 Conference',start:0,end:13,rate:.75},
 {wire:'customrplwin1clipx',group:'win',cue:'victory',id:'UjQ1sCA7B0k',label:'BYU celebrates the Pop-Tarts Bowl win',photo:'game-day-crowd',photoCredit:'Aehlert95 · CC BY-SA 4.0',publisher:'Big 12 Conference',start:0,end:20},
 {wire:'customrplp601clipx',group:'six',cue:'interception',id:'zSHZ9NIE1hU',label:'Satuala to the house',photo:'kstate-defense',photoCredit:'Ken Lund · CC BY-SA 2.0',publisher:'Big 12 Conference',start:0,end:16,rate:.75}
];
const legacyPlayers=[
 {...radio[0],wire:'customhero01clipxx',player:'bear',button:'Bear Touchdown',title:'BEAR TOUCHDOWN!',subtitle:'BEAR BACHMEIER / QUARTERBACK',number:'47'},
 {...radio[1],wire:'customhero02clipxx',player:'lj',button:'LJ Touchdown',title:'LJ TOUCHDOWN!',subtitle:'LJ MARTIN / RUNNING BACK',number:'4',artwork:true},
 {...radio[2],wire:'customhero03clipxx',player:'legend',button:'Legend Glasker Touchdown',title:'GLASKER TOUCHDOWN!',subtitle:'LEGEND GLASKER',number:'1'},
 {wire:'customhero04clipxx',player:'satuala',group:'six',cue:'interception',button:'Satuala Pick-Six',title:'SATUALA PICK-SIX!',subtitle:'FALETAU SATUALA / SAFETY',number:'11',start:0,end:0},
 {...radio[3],wire:'customhero05clipxx',player:'prassas',group:'six',button:'Prassas Pick-Six',title:'PRASSAS PICK-SIX!',subtitle:'TOMMY PRASSAS / SAFETY',start:7,end:13,verified:false}
];
const returnCue={wire:'customreturn01cuex',group:'return',cue:'bigplay',family:'return',start:0,end:0};
const cuesByCategory={'rush':['td','touchdown'],'receive':['td','touchdown'],'interception':['takeaway','interception'],'pick-six':['six','interception'],'sack':['sack','sack'],'return':['return','bigplay'],'field-goal':['field','field']};
const playerCues=window.ByuPlayerCelebrations?Object.entries(ByuPlayerCelebrations.players).map(([wire,p])=>{
 const legacy=legacyPlayers.find(c=>c.wire===wire);
 const [group,cue]=cuesByCategory[p.category];
 return {...legacy,wire,player:p.id,group,cue,button:p.label,title:p.title,subtitle:p.tag,number:p.number,start:legacy?.start??0,end:legacy?.end??0};
}):legacyPlayers;
const byKey=new Map([...sources,...radio,...playerCues,returnCue].map(clip=>[clip.wire,Object.freeze(clip)]));
for(const c of playerCues)byKey.set(c.wire.slice(0,-1),byKey.get(c.wire));
const lastClip=new Map();
function fromWire(key){return byKey.get(key)||null}
function choose(group,random=Math.random){
 const calls=radio.filter(clip=>clip.group===group);
 const pool=calls.length?calls:sources.filter(clip=>clip.group===group);
 if(!pool.length)return null;
 const available=pool.length>1?pool.filter(c=>c.wire!==lastClip.get(group)):pool;
 const clip=group==='td'&&!lastClip.has(group)?available[0]:available[Math.floor(random()*available.length)];
 lastClip.set(group,clip.wire);
 return clip;
}
function defaultCommand(key,current){
 const group={touchdown:'td',victory:'win'}[key];
 if(!group||current.videoKey||current.youtubeId||current.graphic==='uploaded'||(/^custom[a-z0-9]{12}$/.test(current.sound||'')))return null;
 // Victory Edition is deliberately photo-led; explicitly assigned video still plays.
 if(key==='victory'&&current.look==='alternate')return null;
 const clip=choose(group);
 if(!clip)return null;
 const replayDuration=Math.ceil((clip.end-clip.start)/(clip.rate||1))+1;
 return {key:clip.wire,value:current.look==='alternate',config:{...current,videoMode:'av',
   duration:window.ByuCueSettings.hasDuration(key)||!current.duration?current.duration:Math.max(current.duration,replayDuration)}};
}
function pickSix(){
 const clip=choose('six'),current=window.ByuCueSettings.get('interception');
 const seconds=Math.max(18,Math.ceil((clip.end-clip.start)/(clip.rate||1))+1);
 return {action:'cue',key:clip.wire,value:current.look==='alternate',config:{
   ...current,duration:seconds,videoMode:'av',videoKey:'',
   title:'PICK SIX!',subtitle:'DEFENSE TO THE HOUSE'
 }};
}
function returnSpark(){
 const base=window.ByuCueSettings.get('bigplay');
 return {action:'cue',key:returnCue.wire,value:false,config:{...base,look:'primary',duration:18,graphic:'rotate',videoKey:'',youtubeId:null,sound:'none',title:'RETURN SPARK',subtitle:'FIND THE LANE'}};
}
function playerCommand(player){
 const clip=playerCues.find(c=>c.player===player);
 if(!clip)return null;
 const current=window.ByuCueSettings.get(clip.cue);
 return {action:'cue',key:clip.wire,value:false,config:{...current,look:'primary',duration:current.duration||18,
  graphic:'rotate',videoKey:'',youtubeId:null,sound:'none',title:clip.title,subtitle:clip.subtitle}};
}
let liveRadio=null,radioApi=null;
function stopRadio(){
 const r=liveRadio;liveRadio=null;
 if(!r)return;
 clearTimeout(r.deadline);clearTimeout(r.end);r.settle?.(false);
 try{r.player?.pause()}catch{}
 r.frame.remove();
}
function finishRadio(r,keepArt){
 if(liveRadio!==r)return;
 if(!keepArt){stopRadio();return}
 r.finished=true;
 clearTimeout(r.deadline);clearTimeout(r.end);
 try{r.player?.pause()}catch{}
}
function loadRadioAPI(){
 if(window.SC?.Widget)return Promise.resolve();
 if(!radioApi)radioApi=new Promise((resolve,reject)=>{
  const tag=document.createElement('script');
  tag.src='https://w.soundcloud.com/player/api.js';
  tag.onload=()=>window.SC?.Widget?resolve():reject(Error('SoundCloud player unavailable'));
  tag.onerror=()=>{tag.remove();reject(Error('SoundCloud player unavailable'))};
  document.head.append(tag);
 }).catch(e=>{radioApi=null;throw e});
 return radioApi;
}
const MAX_CALL_SECONDS=6;
function callWindow(clip){const start=Number(clip.start),end=Math.min(Number(clip.end),start+MAX_CALL_SECONDS);return Number.isFinite(start)&&Number.isFinite(end)&&start>=0&&end>start?{start,end}:null}
function playRadio(clip,stage){
 stopRadio();
 const range=clip&&callWindow(clip);
 if(!clip?.audioTrack||!stage||!range)return Promise.resolve(false);
 const frame=document.createElement('iframe');
 frame.className='touchdown-radio-player radio-call-compact';frame.allow='autoplay; encrypted-media';
 frame.title=clip.label+' · BYU Sports Network radio';
 frame.referrerPolicy='strict-origin-when-cross-origin';
 const params=new URLSearchParams({url:'https://api.soundcloud.com/tracks/'+clip.audioTrack,
  visual:'false',auto_play:'false',show_artwork:'false',show_comments:'false',
  show_playcount:'false',show_user:'true',buying:'false',sharing:'false',download:'false'});
 frame.src='https://w.soundcloud.com/player/?'+params;
 stage.append(frame);
 let settle;const result=new Promise(resolve=>{settle=resolve});const r={frame,player:null,deadline:null,end:null,settle,audible:false};liveRadio=r;
 r.deadline=setTimeout(()=>{if(liveRadio===r)stopRadio()},5000);
 loadRadioAPI().then(()=>{
  if(liveRadio!==r)return;
  const player=r.player=window.SC.Widget(frame),event=window.SC.Widget.Events;
  player.bind(event.ERROR,()=>{if(liveRadio===r)stopRadio()});
  player.bind(event.READY,()=>{
   if(liveRadio!==r)return;
   player.setVolume(0);player.seekTo(range.start*1000);player.play();
  });
  player.bind(event.PLAY,()=>{
   if(liveRadio!==r)return;
   if(r.finished){r.player?.pause();return}
   // Wait for a confirmed position before making any audio audible.
   // PLAY alone does not establish that the asynchronous seek succeeded.
   player.getPosition(position=>progress(position));
  });
  function progress(currentPosition){
   if(liveRadio!==r||r.finished||!Number.isFinite(currentPosition))return;
   if(currentPosition>=range.end*1000){stopRadio();return}
   if(currentPosition<range.start*1000-100){if(r.audible)stopRadio();return}
   if(!r.audible){
    r.audible=true;player.setVolume(100);r.settle(true);clearTimeout(r.deadline);
    r.end=setTimeout(()=>stopRadio(),Math.min(MAX_CALL_SECONDS*1000,Math.max(0,range.end*1000-currentPosition)));
   }
  }
  player.bind(event.PLAY_PROGRESS,({currentPosition})=>progress(currentPosition));
  player.bind(event.FINISH,()=>stopRadio());
 }).catch(()=>{if(liveRadio===r)stopRadio()});
 return result;
}
window.ByuArchiveReplays={fromWire,defaultCommand,pickSix,returnSpark,playerCommand,playerCues,callWindow,playRadio,stopRadio,clearRadioArt:()=>{if(liveRadio?.finished)stopRadio()}};
})();
