/* Official source players. Selection is local to the host and never writes cue settings. */
(function(){
'use strict';
const sources=[
 {wire:'customrpltd01clipx',group:'td',cue:'touchdown',id:'RtRXvPgdI-A',label:'LJ Martin takes it in',publisher:'BYU Cougars',start:0,end:14},
 {wire:'customrpltd02clipx',group:'td',cue:'touchdown',id:'UyIi4UzUpeM',label:'Beck to Harline',publisher:'BYU Cougars',start:0,end:19},
 {wire:'customrplpk01clipx',group:'pick',cue:'interception',id:'aOeDq1nnP6k',label:'Evan Johnson’s interception',publisher:'Big 12 Conference',start:0,end:13,rate:.75},
 {wire:'customrplp601clipx',group:'six',cue:'interception',id:'zSHZ9NIE1hU',label:'Satuala to the house',publisher:'Big 12 Conference',start:0,end:16,rate:.75}
];
const byKey=new Map(sources.map(clip=>[clip.wire,Object.freeze(clip)]));
const lastClip=new Map(),lastLook=new Map();
const labels={td:'Touchdown replay',pick:'Picked Off replay',six:'Pick-Six replay'};
function fromWire(key){return byKey.get(key)||null}
function choose(group,random=Math.random){
 const pool=sources.filter(clip=>clip.group===group);
 if(!pool.length)return null;
 const available=pool.length>1?pool.filter(c=>c.wire!==lastClip.get(group)):pool;
 const clip=available[Math.floor(random()*available.length)];
 lastClip.set(group,clip.wire);
 const look=lastLook.has(group)?lastLook.get(group)==='alternate'?'primary':'alternate':random()<.5?'primary':'alternate';
 lastLook.set(group,look);
 return {clip,look};
}
function config(clip,look){
 const current=window.ByuCueSettings.get(clip.cue);
 const seconds=Math.ceil((clip.end-clip.start)/(clip.rate||1))+1;
 return {...current,look,duration:seconds,videoKey:'',videoMode:'muted',
   ...(clip.group==='six'?{title:'PICK SIX!',subtitle:'DEFENSE TO THE HOUSE'}:{})};
}
function mount(){
 const desk=document.getElementById('archiveReplayDesk');if(!desk)return;
 const state=document.getElementById('archiveReplayState');
 let latest=0;
 for(const [group,label] of Object.entries(labels)){
   if(!sources.some(clip=>clip.group===group))continue;
   const button=document.createElement('button');
   button.type='button';button.textContent=label;button.dataset.replayGroup=group;
   button.addEventListener('click',async()=>{
     const version=++latest,{clip,look}=choose(group);
     state.textContent='Sending '+clip.label+'…';
     try{
       await window.ByuCloud.dispatch({action:'cue',key:clip.wire,value:look==='alternate',config:config(clip,look)});
       if(version===latest)state.textContent='Sent: '+clip.label+' • '+clip.publisher;
     }catch{if(version===latest)state.textContent='Could not send the replay. Use the regular celebration or check the Jumbotron.'}
   });
   desk.append(button);
 }
}
window.ByuArchiveReplays={fromWire,choose,mount,config};
})();
