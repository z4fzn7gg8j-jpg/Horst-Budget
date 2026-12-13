/* Official source players. Selection is local to the host and never writes cue settings. */
(function(){
'use strict';
const sources=[
 {wire:'customrpltd01clipx',group:'td',cue:'touchdown',id:'RtRXvPgdI-A',label:'LJ Martin takes it in',publisher:'BYU Cougars',start:0,end:14},
 {wire:'customrpltd02clipx',group:'td',cue:'touchdown',id:'UyIi4UzUpeM',label:'Beck to Harline',publisher:'BYU Cougars',start:0,end:19},
 {wire:'customrplpk01clipx',group:'pick',cue:'interception',id:'aOeDq1nnP6k',label:'Evan Johnson’s interception',publisher:'Big 12 Conference',start:0,end:13,rate:.75},
 {wire:'customrplwin1clipx',group:'win',cue:'victory',id:'UjQ1sCA7B0k',label:'BYU celebrates the Pop-Tarts Bowl win',publisher:'Big 12 Conference',start:0,end:20},
 {wire:'customrplp601clipx',group:'six',cue:'interception',id:'zSHZ9NIE1hU',label:'Satuala to the house',publisher:'Big 12 Conference',start:0,end:16,rate:.75}
];
const byKey=new Map(sources.map(clip=>[clip.wire,Object.freeze(clip)]));
const lastClip=new Map();
function fromWire(key){return byKey.get(key)||null}
function choose(group,random=Math.random){
 const pool=sources.filter(clip=>clip.group===group);
 if(!pool.length)return null;
 const available=pool.length>1?pool.filter(c=>c.wire!==lastClip.get(group)):pool;
 const clip=available[Math.floor(random()*available.length)];
 lastClip.set(group,clip.wire);
 return clip;
}
function defaultCommand(key,current){
 const group={touchdown:'td',interception:'pick',victory:'win'}[key];
 if(!group||current.videoKey||current.youtubeId||current.graphic==='uploaded')return null;
 const clip=choose(group);
 const replayDuration=Math.ceil((clip.end-clip.start)/(clip.rate||1))+1;
 return {key:clip.wire,value:current.look==='alternate',config:{...current,videoMode:'muted',
   duration:window.ByuCueSettings.hasDuration(key)||!current.duration?current.duration:Math.max(current.duration,replayDuration)}};
}
function pickSix(){
 const clip=choose('six'),current=window.ByuCueSettings.get('interception');
 const seconds=Math.ceil((clip.end-clip.start)/(clip.rate||1))+1;
 return {action:'cue',key:clip.wire,value:current.look==='alternate',config:{
   ...current,duration:seconds,videoMode:'muted',videoKey:'',
   title:'PICK SIX!',subtitle:'DEFENSE TO THE HOUSE'
 }};
}
window.ByuArchiveReplays={fromWire,defaultCommand,pickSix};
})();
