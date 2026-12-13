/* Wall-clock programme; the scoreboard alone confirms actual kickoff. */
(function(){
'use strict';
const MIN=60000, SLOT=14000, INTRO=5500;
const wire='HFS PGM: ';
const actions=new Set(['start','auto','next','hold','intro','entrance','countdown','ready','history','runback']);
const phases={
 arrival:['welcome','matchup','tradition','fans','history','trivia','leaders','matchup','fans','predictions'],
 build:['matchup','keys','offense','defense','predictions','offense','special','defense','keys','offense','matchup','defense','special'],
 introductions:['intro','matchup','history','entrance'],
 closing:['entrance','matchup','history','offense','defense','special'],
 };
const rematch={
 arrival:['welcome','matchup','tradition','fans','runback','history','trivia','leaders','runback','matchup','fans','predictions'],
 build:['matchup','keys','runback','offense','defense','runback','predictions','keys','special','offense','defense','runback','matchup','keys'],
 introductions:['intro','matchup','runback','entrance','runback','history'],
 closing:['entrance','matchup','runback','offense','runback','defense','special','matchup'],
};
function isIndiana(feed,now=Date.now()){
 const id=feed?.nextMatchup?.eventId||window.ByuPregameData?.matchup(feed,{now})?.eventId;
 return String(id||'')==='401874295';
}
const flag=x=>Number.isFinite(x)&&x>0;
function scheduled(feed,now){
 const direct=feed?.nextKickoff;
 return flag(direct)?direct:window.ByuPregameData?.matchup(feed,{now})?.kickoff;
}
function phase(feed,now){
 const kickoff=scheduled(feed,now);
 if(!flag(kickoff))return 'arrival';
 const ms=kickoff-now;
 return ms<=0?'waiting':ms<=MIN?'lastminute':ms<=5*MIN?'closing':ms<=10*MIN?'introductions':ms<=30*MIN?'build':'arrival';
}
function countdown(feed,now){const kickoff=scheduled(feed,now);return flag(kickoff)?Math.max(0,Math.ceil((kickoff-now)/1000)):null}
function anchor(feed,now,started,current){
 const offsets={build:30,introductions:10,closing:5,arrival:null};
 const kickoff=scheduled(feed,now);
 return offsets[current]&&flag(kickoff)?Math.min(now,Math.max(started,kickoff-offsets[current]*MIN)):Math.min(now,started);
}
function roundAt(order,kind,index){
 const full=Math.floor(index/order.length),last=index%order.length;
 return full*order.filter(x=>x===kind).length+order.slice(0,last).filter(x=>x===kind).length;
}
function create(){
 let started=null,offset=0,pinned=null,force=null,programPhase=null,serial=0;
 function plan(feed,now=Date.now()){
  if(started==null)started=now;
  const current=phase(feed,now),remaining=countdown(feed,now);
  if(current!==programPhase){programPhase=current;offset=0}
  const shape=(kind,round=0,playerIndex=round)=>({kind,remaining,round,phase:current,playerIndex,held:!!pinned,revision:serial});
  if(pinned)return {...pinned,remaining,phase:current,held:true,revision:serial};
  if(force&&force.until<now)force=null;
  if(force){
   if(force.kind==='runback')return shape('runback',Math.floor((now-force.start)/18000));
   if(force.kind==='history')return shape('history',Math.max(0,Math.floor((now-force.start)/10500)));
   if(force.kind==='intro')return shape('intro',force.index+Math.max(0,Math.floor((now-force.start)/INTRO)));
   return shape(force.kind==='countdown'&&remaining===0?'ready':force.kind,force.index);
  }
  if(current==='waiting')return shape('ready');
  if(current==='lastminute')return shape('countdown');
  const order=(isIndiana(feed,now)?rematch:phases)[current],elapsed=Math.max(0,now-anchor(feed,now,started,current));
  if(current==='introductions'&&offset===0&&elapsed<13*INTRO)return shape('intro',Math.floor(elapsed/INTRO));
  // The introductory runway covers all 13 featured athletes, not a starter claim.
  const playlist=current==='introductions'?order.slice(1):order;
  const offsetElapsed=current==='introductions'?Math.max(0,elapsed-13*INTRO):elapsed;
  const index=Math.floor(offsetElapsed/SLOT)+offset+(current==='introductions'&&offset>0?-1:0);
  const kind=playlist[index%playlist.length]||'matchup';
  return shape(kind,roundAt(playlist,kind,index));
 }
 function command(action,feed,now=Date.now()){
  if(!actions.has(action)||(action==='runback'&&!isIndiana(feed,now)))return false;
  const shown=plan(feed,now);serial++;
  if(action==='start'||action==='auto'){
   if(action==='start')started=now;
   force=null;pinned=null;offset=0;
  }else if(action==='hold'){pinned=pinned?null:shown}
  else if(action==='next'){pinned=null;force=null;offset++}
  else{
   const previous=force?.kind===action?force.index+1:0;
   pinned=null;
   const historyCount=Object.values(window.ByuPregameArchive||{}).filter(x=>x.kind==='history').length;
   const span={intro:13*INTRO-1,entrance:19000,countdown:Infinity,ready:Infinity,history:Math.max(1,historyCount)*10500-1,runback:54000-1}[action];
   force={kind:action,start:now,until:now+span,index:previous};
  }
  return true;
 }
 function mayGoLive(now=Date.now()){return !pinned&&!(force&&(force.kind==='countdown'||force.kind==='ready')&&force.until>=now)}
 function allowGuests(feed,now=Date.now()){const p=plan(feed,now);return p.phase==='arrival'&&!p.held&&!force&&p.kind==='fans'}
 return {plan,command,mayGoLive,allowGuests};
}
const state=create();
function decode(command){if(command?.action!=='cue'||command.key!=='pregame'||typeof command.config?.title!=='string'||!command.config.title.startsWith(wire))return null;const action=command.config.title.slice(wire.length);return actions.has(action)?action:null}
function encode(action){return actions.has(action)?{action:'cue',key:'pregame',config:{title:wire+action,sound:'none',capture:false,replay:false}}:null}
function syncRibbon(feed,active,now=Date.now()){
 const ribbon=document.querySelector('#screen > .ribbon');if(!ribbon)return;
 let clock=ribbon.querySelector('#pregameRibbonClock');
 if(!active){if(clock)clock.hidden=true;return}
 if(!clock){
  clock=document.createElement('span');clock.id='pregameRibbonClock';clock.className='pg-ribbon-clock';
  const label=document.createElement('small'),time=document.createElement('strong');clock.append(label,time);ribbon.append(clock);
 }
 const sec=countdown(feed,now);clock.hidden=false;
 const label=sec==null?'KICKOFF':sec===0?'AT SCHEDULED KICKOFF':'KICKOFF IN';
 const value=sec==null?'TBD':window.ByuPregame?.format(sec)||String(sec);
 if(clock.firstElementChild.textContent!==label)clock.firstElementChild.textContent=label;
 if(clock.lastElementChild.textContent!==value)clock.lastElementChild.textContent=value;
}
window.ByuPregameDirector={...state,create,phase,countdown,scheduled,isIndiana,decode,encode,syncRibbon};
})();
