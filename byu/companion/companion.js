(() => {
'use strict';
const put=(id,value)=>{const n=document.getElementById(id);if(n.textContent!==value)n.textContent=value};
function tick(){
 const feed=window.ByuGameCenter.snapshot(),now=Date.now();
 const meta=window.ByuPregameData.matchup(feed,{now}),opponent=meta?.opponent?.name||feed?.nextOpponent?.name||feed?.opp?.name;
 put('match',opponent?'BYU vs. '+opponent:'BYU Football');
 if(feed?.score&&['in','post'].includes(feed.kind)&&!feed.error){
  put('state',feed.kind==='post'?'Final score':'Live game · ESPN');put('clock',feed.score.byu+' – '+feed.score.other);
  put('details',[feed.status,feed.clock].filter(Boolean).join(' · '));return;
 }
 const sec=window.ByuPregameDirector.countdown(feed,now);
 const hours=Math.floor((sec||0)/3600),min=Math.floor((sec||0)%3600/60),s=(sec||0)%60;
 const p=n=>String(n).padStart(2,'0');
 const clock=sec==null?'TBD':sec>=86400?Math.floor(sec/86400)+'D '+p(hours%24)+'H':(hours?hours+':':'')+p(min)+':'+p(s);
 put('clock',clock);
 put('state',sec===0?'Scheduled kickoff · awaiting live play':'Time to scheduled kickoff');
 const time=meta?.kickoff?new Intl.DateTimeFormat(undefined,{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(meta.kickoff):'Schedule not confirmed';
 put('details',[time,meta?.network].filter(Boolean).join(' · '));
}
window.ByuGameCenter.start();tick();setInterval(tick,250);
})();
