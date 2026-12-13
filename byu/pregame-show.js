/* Silent, projector-only pregame presentation. The director owns timing. */
(function(){
'use strict';
const A='/byu/assets/',S=A+'pressbox/',DURATION=14000;
const defaultOrder=['welcome','matchup','keys','offense','defense','special','tradition','history','fans','leaders','predictions','trivia','intro','entrance'];
const groups={offense:['bear','lj','legend','kasper','lyons','moa'],defense:['satuala-int','prassas-int','akana','schoonover','uluave'],special:['devries','dunn']};
const positions={bear:'QUARTERBACK',lj:'RUNNING BACK',legend:'WIDE RECEIVER',kasper:'WIDE RECEIVER',lyons:'TIGHT END',moa:'RUNNING BACK','satuala-int':'SAFETY','prassas-int':'SAFETY',akana:'PASS RUSH',schoonover:'PASS RUSH',uluave:'LINEBACKER',devries:'RETURN SPECIALIST',dunn:'KICKER'};
const back={welcome:'/byu/assets/pregame-archive/game-night.webp',matchup:'/byu/assets/pregame-archive/lavell.webp',keys:'kstate-action',offense:'cougars-take-the-field',defense:'kstate-defense',special:'band-at-lavell',tradition:'band-close',history:'texas-huddle',fans:'game-day-crowd',leaders:'/byu/assets/pregame-archive/cosmo-dance.webp',predictions:'IMG_0821',trivia:'marching-band',intro:'cougars-take-the-field',entrance:'cougars-take-the-field',countdown:'/byu/assets/pregame-archive/game-night.webp',ready:'cougars-take-the-field'};
const names={welcome:'WELCOME',matchup:'KICKOFF GUIDE',keys:'PREGAME ANALYSIS',offense:'OFFENSE',defense:'DEFENSE',special:'SPECIAL TEAMS',tradition:'TRADITIONS',history:'HISTORY',fans:'FAN ZONE',leaders:'ARCADE LEADERS',predictions:'FAN PREDICTIONS',trivia:'COUGAR TRIVIA',intro:'STADIUM INTRO',entrance:'TEAM ENTRANCE',countdown:'COUNTDOWN',ready:'SCHEDULED KICKOFF',runback:'INDIANA REMATCH'};
const archiveCopy={
 tradition:[{title:'RISE & SHOUT',copy:'When the Cougars take the field, the fight song belongs to everybody.',tag:'COUGAR TRADITIONS',src:'band-close'},{title:'THE ROC',copy:'BYU’s student section brings the roar to LaVell Edwards Stadium.',tag:'THE ROC',src:'game-day-crowd'},{title:'POWER OF THE WASATCH',copy:'Cougar Marching Band · LaVell Edwards Stadium.',tag:'COUGAR TRADITIONS',src:'band-at-lavell'}],
 history:[{title:'THE 1984 CHAMPIONS',copy:'BYU finished 13–0 in 1984, beating Michigan in the Holiday Bowl to cap its national championship season.',tag:'THE COUGAR ARCHIVES',src:'texas-huddle'},{title:'LAVELL EDWARDS STADIUM',copy:'The stadium was renamed for Coach Edwards in 2000.',tag:'PROVO, UTAH',src:'stadium-wasatch'}],
 intro:[{title:'UNDER THE WASATCH',copy:'Provo, Utah',tag:'HORST FAMILY STADIUM',src:'stadium-wasatch'},{title:'POWER OF THE WASATCH',copy:'The Cougar Marching Band',tag:'STADIUM INTRO',src:'band-at-lavell'},{title:'RISE & SHOUT',copy:'Here come the Cougars',tag:'STADIUM INTRO',src:'cougars-take-the-field'}]
};
function plan(feed,now,started){
 const kickoff=Number(feed?.nextKickoff),valid=Number.isFinite(kickoff)&&kickoff>0,remaining=valid?Math.max(0,Math.ceil((kickoff-now)/1000)):null;
 if(valid&&remaining===0)return {kind:'ready',remaining,round:0};
 if(valid&&remaining<=60)return {kind:'countdown',remaining,round:0};
 const slot=Math.floor(Math.max(0,now-started)/DURATION);
 return {kind:defaultOrder[slot%defaultOrder.length],remaining,round:Math.floor(slot/defaultOrder.length)};
}
function format(sec){
 if(sec==null||!Number.isFinite(sec))return 'TBD';
 if(sec>=86400)return Math.floor(sec/86400)+'D '+String(Math.floor(sec%86400/3600)).padStart(2,'0')+'H';
 const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;
 return (h?String(h).padStart(2,'0')+':':'')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
function img(src,cls,alt=''){const n=el('img',cls);if(src)n.src=src;n.alt=alt;n.decoding='async';n.addEventListener('error',()=>n.remove(),{once:true});return n}
function photo(id){return id?.startsWith('/')?id:/^IMG_/.test(id||'')?A+id+'.webp':S+(id||'stadium-wasatch')+'.webp'}
function headline(root,kicker,title,sub,cls=''){
 const n=el('div','pg-copy '+cls);
 if(kicker)n.append(el('p','pg-kicker',kicker));n.append(el('h2','pg-title',title));
 if(sub)n.append(el('p','pg-sub',sub));root.append(n);return n;
}
function matchup(feed,now){
 const m=window.ByuPregameData?.matchup(feed,{now});
 if(m)return m;
 return {home:{name:'BYU Cougars',abbr:'BYU',logo:A+'IMG_0806.webp'},away:feed?.nextOpponent,kickoff:feed?.nextKickoff,venue:null,network:null,keys:[]};
}
function renderTime(kickoff){
 if(!Number.isFinite(Number(kickoff))||Number(kickoff)<=0)return null;
 const d=new Date(Number(kickoff)),opts={timeZone:'America/Denver'};
 return new Intl.DateTimeFormat('en-US',{...opts,weekday:'short',month:'short',day:'numeric'}).format(d)+' · '+new Intl.DateTimeFormat('en-US',{...opts,hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(d);
}
function facts(parent,rows,limit=4,cls=''){
 const list=el('dl','pg-facts '+cls);
 (rows||[]).filter(v=>v&&v.label&&v.value!=null&&v.value!=='').slice(0,limit).forEach(v=>{
  const box=el('div','pg-fact');box.append(el('dt','',v.label),el('dd','',v.value));list.append(box)
 });
 if(list.childElementCount)parent.append(list);
 return list;
}
function timing(parent,id,sec,desc){
 const timer=el('div','pg-timer '+(id||''));
 timer.append(el('small','pg-kicker',desc||'SCHEDULED KICKOFF IN'),el('strong','pg-clock',format(sec)));parent.append(timer);return timer
}
const allowedLogo=/^(?:\/byu\/assets\/|https:\/\/a\.espncdn\.com\/)/;
function club(team,side){
 const lane=el('section','pg-club pg-club-'+side),name=team?.name||team?.abbr||'Opponent TBD';
 const localY=team?.id==='252'||team?.abbr==='BYU';
 const url=localY?A+'IMG_0806.webp':team?.logo;
 const mark=el('div','pg-logo-stage');
 const backup=team?.abbr?el('span','pg-logo-type',team.abbr):null;
 if(backup)mark.append(backup);
 if(url&&allowedLogo.test(url)){
  const asset=img(url,'pg-match-logo','');asset.hidden=true;
  asset.addEventListener('load',()=>{asset.hidden=false;if(backup)backup.hidden=true},{once:true});mark.append(asset);
 }
 lane.append(mark);
 const meta=el('div','pg-team-info');const brief=[team?.rank!=null?'NO. '+team.rank:null,team?.record].filter(Boolean).join('   /   ');
 if(brief)meta.append(el('span','pg-kicker',brief));
 meta.append(el('h3','pg-team-name',name));lane.append(meta);return lane
}
function teamsScene(main,m){
 const rail=el('div','pg-match-rail');rail.append(club(m.byu||m.home,'byu'),el('span','pg-versus','VS'),club(m.opponent||m.away,'opp'));main.append(rail);
 const v=m.venue,vName=[v?.name,[v?.city,v?.state].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
 facts(main,[{label:'KICKOFF',value:renderTime(m.kickoff)},{label:'WATCH',value:m.network},{label:'LOCATION',value:vName}],4,'pg-match-details')
}
function keyScene(main,m,round){
 const values=m.keys||[],v=values.length?values[round%values.length]:null;
 const a=headline(main,v?.label||'PREGAME ANALYSIS',v?.title||'KEYS TO THE GAME',v?.summary||'Opponent comparisons appear when verified matchup data is available.','pg-key-copy');
 if(v){const col=el('div','pg-tactical');col.append(el('b','pg-key-number',String(round%values.length+1).padStart(2,'0')));
 facts(col,v.stats,4,'pg-key-stats');main.append(col)}
 else a.append(el('p','pg-note','No matchup statistics are shown without a verified source.'));
}
function athlete(slug){
 const a=window.ByuPregameData?.player(slug),p=Object.values(window.ByuPlayerCelebrations?.players||{}).find(x=>x.id===slug);
 if(!a&&!p)return null;
 return {...p,...a,id:slug,name:a?.name||p?.name,number:a?.number??p?.number,image:a?.image||p?.image,asset:p};
}
function playerSlide(stage,main,kind,index){
 const roster=window.ByuPregameData?.groups||groups;
 const order=kind==='intro'?Object.keys(groups).flatMap(group=>(roster[group]||groups[group]).map(id=>[id,group])):(roster[kind]||groups[kind]).map(id=>[id,kind]);
 const [id,unit]=order[((index%order.length)+order.length)%order.length],p=athlete(id);
 stage.dataset.unit=unit;
 const lane=kind==='intro'?'FEATURED PLAYER INTRODUCTION':kind==='offense'?'OFFENSIVE SPOTLIGHT':kind==='defense'?'DEFENSIVE SPOTLIGHT':'SPECIAL TEAMS SPOTLIGHT';
 if(!p){headline(main,lane,'COUGAR FOOTBALL','Player profile unavailable');return}
 stage.dataset.player=id;
 if(p.image){
  const frame=el('div','pg-player-frame');const person=img(p.image,'pg-player',p.name);
  const layout=p.asset?.layout;
  const crop=['rush-goal','collapse'].includes(layout)?window.ByuPlayerCelebrations.render(p.asset.key,{animation:'none'})?.querySelector('.pc-player-image img')?.style.clipPath:'';
  if(crop){stage.dataset.cutout=layout;person.style.clipPath=crop}
  person.addEventListener('error',()=>frame.remove(),{once:true});frame.append(person);main.append(frame)
 }
 if(p.number!=null)main.append(el('b','pg-number',p.number));
 const a=headline(main,lane,p.name,p.position||positions[id]||'BYU FOOTBALL','pg-player-copy');
 if(p.number!=null)a.prepend(el('span','pg-jersey','NO. '+p.number));
 facts(a,p.stats,3,'pg-player-facts');
 a.append(el('p','pg-note',p.roleLabel||'FEATURED COUGAR · NOT A STARTING LINEUP'));
}
function archive(kind,round){
 const catalog=window.ByuPregameArchive||{};
 const picks=Object.values(catalog).filter(v=>v.kind===kind);
 const deck=picks.length?picks:archiveCopy[kind];
 if(!deck?.length)return null;
 return deck[((round%deck.length)+deck.length)%deck.length];
}
function archivalCaption(copy,story){
 if(story?.slug&&/^[a-z0-9-]+$/.test(story.slug)){
  const link=el('a','pg-film-link','FILM ROOM  ↗');link.href='/byu/pregame/#'+story.slug;link.target='_blank';link.rel='noopener';copy.append(link)
 }
}
function timeline(main,kind,story,round){
 if(kind==='entrance'){
  const copy=headline(main,story?.kicker||story?.tag||'FROM THE TUNNEL',story?.title||'HERE COME THE COUGARS',story?.copy||'RISE & SHOUT','pg-cinematic');archivalCaption(copy,story);return;
 }
 if(kind==='tradition'||kind==='history'){
  const label=story?.kicker||story?.tag||(kind==='history'?'THE COUGAR ARCHIVES':'POWER OF THE WASATCH');
  const copy=headline(main,label,story?.title||'COUGAR NATION',story?.copy||'LaVell Edwards Stadium','pg-editorial');
  if(kind==='history'){
   const timeline=Object.values(window.ByuPregameArchive||{}).filter(item=>item.kind==='history');
   const index=timeline.findIndex(item=>item.slug===story?.slug);
   const nearby=timeline.slice(Math.max(0,Math.min(index-1,timeline.length-3)),Math.max(0,Math.min(index-1,timeline.length-3))+3);
   const years=el('ol','pg-history-strip');years.setAttribute('aria-label','Cougar Football: Highs and heartbreaks');
   for(const item of nearby){
    const cell=el('li','pg-history-year',item.year);cell.dataset.tone=item.tone;
    if(item.slug===story?.slug)cell.setAttribute('aria-current','step');
    years.append(cell);
   }
   copy.prepend(years,el('p','pg-history-label','COUGAR FOOTBALL · HIGHS & HEARTBREAKS'));
  }
  archivalCaption(copy,story);
 }
}
function arcade(main,rows){
 const p=headline(main,'COSMO ARCADE','SCOREBOARD',null,'pg-leaders-copy');const blocks=window.ByuHighScores?.topByGame(rows||[],true)||[];
 const leaders=blocks.flatMap(x=>(x.rows||[]).slice(0,1).map(r=>({name:r.nickname||r.name||'Cougar Fan',score:r.score,game:x.game}))).slice(0,4);
 const rank=el('ol','pg-leaderboard');
 for(const row of leaders){const li=el('li','');const n=el('div','');n.append(el('small','pg-kicker',row.game),el('b','',row.name));li.append(n,el('strong','',row.score));rank.append(li)}
 if(rank.childElementCount)main.append(rank);else p.append(el('p','pg-note','No arcade scores yet. Set the first mark in Cosmo Arcade.'));
}
const trivia=[
 {question:'WHO CAUGHT THE 2006 WALK-OFF?',copy:'The Cougars trailed Utah with one play left. Name the BYU receiver.',answer:'JONNY HARLINE',detail:'John Beck found him as time expired. BYU won 33–31.'},
 {question:'WHO DID BYU BEAT IN THE 1984 HOLIDAY BOWL?',copy:'It was the final win in a 13–0 season.',answer:'MICHIGAN',detail:'BYU defeated Michigan 24–17 to finish undefeated.'}
];
function community(main,kind,round,options,m){
 if(kind==='leaders'){arcade(main,options.leaderRows);return}
 if(kind==='fans'){
  headline(main,'COUGAR NATION','JOIN THE ROAR',options.joinReady?'Scan the stadium QR to join Fan Cam or play in Cosmo Arcade.':'Fan Cam and Cosmo Arcade open when the stadium connects.','pg-community');
  if(Number(options.queued)>0)main.append(el('span','pg-live-count',options.queued+' IN THE QUEUE'));
 }else if(kind==='predictions'){
  const a=headline(main,'FAN PREDICTIONS','CALL YOUR SCORE',m.away?.abbr?'BYU vs '+m.away.abbr:'Who’s taking this one?','pg-community');
  a.append(el('p','pg-note','Pick your score in the Pregame Fan Huddle. Share it only if you want.'));
 }else if(kind==='trivia'){
  const published=window.ByuFanPregame?.trivia;
  const deck=Array.isArray(published)&&published.length?published:trivia;
  const q=deck[Math.floor(round/2)%deck.length],reveal=round%2===1;
  const answer=Number.isInteger(q.answer)?q.choices[q.answer]:q.answer;
  const hint=q.choices?.map((s,i)=>String.fromCharCode(65+i)+' · '+s).join('  /  ')||q.copy;
  headline(main,reveal?'COUGAR TRIVIA · ANSWER':'COUGAR TRIVIA',reveal?answer:q.question,reveal?(q.fact||q.detail):hint,'pg-community');
 }
}
const indianaNotes=[
 {kicker:'1979 · THE ONLY PRIOR MEETING', title:'One point short', copy:'Lee Corso’s Hoosiers spoiled BYU’s 11–0 season in the Holiday Bowl.', art:'/byu/assets/pregame-archive/indiana-1979.webp', figures:[['INDIANA','38'],['BYU','37']], link:'/byu/pregame/#indiana-1979'},
 {kicker:'THE FOURTH-QUARTER SWING', title:'The return that changed it', copy:'BYU led 37–31. Tim Wilbur’s punt return put Indiana ahead for good.', art:'/byu/assets/pregame-archive/indiana-1979.webp', figures:[['PUNT RETURN','62 YDS'],['BYU FINAL RECORD','11–1']], link:'https://byucougars.com/byu-bowl-games-6'},
 {kicker:'2026 · CFP FIRST ROUND', title:'Time for the rematch', copy:'One prior meeting. A different stage: BYU’s first CFP game, at LaVell, against the defending national champions.', art:'/byu/assets/pregame-archive/game-night.webp', figures:[['BYU SEED','#8'],['INDIANA SEED','#9']], link:'https://byucougars.com/news/2026/12/06/no-8-byu-to-host-no-9-indiana-in-first-round-of-college-football-playoff'},
];
function runback(main,chapter){
 const a=headline(main,chapter.kicker,chapter.title,chapter.copy,'pg-runback-copy');
 const source=el('a','pg-film-link','THE STORY  ↗');source.href=chapter.link;source.target='_blank';source.rel='noopener';a.append(source);
 facts(main,chapter.figures.map(([label,value])=>({label,value})),2,'pg-runback-score');
}
let active=new WeakMap();
function render(root,feed,options={}){
 if(!root)return;const now=options.now??Date.now();
 const prev=active.get(root),started=options.restart||!prev?now:prev.started;
 const m=matchup(feed,now),p=options.plan||plan({...feed,nextKickoff:m.kickoff??feed?.nextKickoff},now,started),k=names[p.kind]?p.kind:'welcome',round=Number.isFinite(p.round)?Math.max(0,Math.floor(p.round)):0;
 const chapter=k==='runback'&&window.ByuPregameDirector?.isIndiana(feed,now)?indianaNotes[round%3]:null;
 const story=k==='intro'?null:archive(k,round),leaderKey=k==='leaders'?options.leaderRows:null,joinKey=k==='fans'?[options.joinReady,options.queued]:null;
 const key=JSON.stringify([k,round,p.playerIndex,p.phase,m.eventId,m.home,m.away,m.kickoff,m.venue,m.network,k==='keys'?m.keys:null,leaderKey,joinKey,!!feed?.error,story?.image,chapter?.art]);
 let stage=prev?.stage;
 if(!stage||stage.parentNode!==root||prev.key!==key){
  stage=el('article','pg-stage');stage.dataset.kind=k;stage.dataset.phase=p.phase||'pregame';stage.dataset.beat=String(round);stage.setAttribute('aria-label','BYU pregame: '+names[k]);
  const portraitStory=k==='history'&&['national-title','edwards-1972','young-1983','detmer-heisman','beck-to-harline','uab-2021','sitake-2015','alamo-2024','cosmo-art-2026'].includes(story?.slug);
  if(portraitStory)stage.dataset.archivePortrait=story.slug;
  if(story?.tone)stage.dataset.storyTone=story.tone;
  const bg=img(chapter?.art||(portraitStory?photo('/byu/assets/pregame-archive/lavell.webp'):story?.image||photo(story?.src||back[k])),'pg-background',portraitStory?'':story?.photoAlt||'');
  bg.addEventListener('error',()=>stage.prepend(img(photo(back[k]),'pg-background')),{once:true});stage.append(bg,el('div','pg-wash'));
  const top=el('div','pg-top');
  top.append(img(A+'IMG_0806.webp','pg-y','BYU'),el('span','pg-wordmark','HORST FAMILY STADIUM'),el('b','pg-scene-name',k==='matchup'&&m.label?m.label:names[k]));stage.append(top);
  const main=el('div','pg-main');stage.append(main);
  if(portraitStory)main.append(img(story.image,'pg-archive-portrait',story.photoAlt||story.caption));
  if(k==='welcome'){
   headline(main,'WELCOME TO HORST FAMILY STADIUM','RISE & SHOUT','COUGAR FOOTBALL','pg-welcome-copy');
   if(p.remaining!=null)timing(main,'pg-welcome-timer',p.remaining);
   if(p.remaining==null&&m.away?.name)main.append(el('p','pg-note','NEXT MATCHUP · '+m.away.name));
  }else if(k==='matchup')teamsScene(main,m);
  else if(k==='keys')keyScene(main,m,round);
  else if(k==='runback'){if(chapter)runback(main,chapter);else teamsScene(main,m);}
  else if(groups[k]||k==='intro')playerSlide(stage,main,k,Number.isFinite(p.playerIndex)?Math.floor(p.playerIndex):round);
  else if(['tradition','history','entrance'].includes(k))timeline(main,k,story,round);
  else if(['leaders','fans','predictions','trivia'].includes(k))community(main,k,round,options,{...m,away:m.opponent||m.away});
  else if(k==='countdown'){
   const athletePhoto=athlete('bear')?.image;
   if(athletePhoto)stage.append(img(athletePhoto,'pg-final-player','Bear Bachmeier'));
   headline(main,p.remaining!=null&&p.remaining<=60?'FINAL MINUTE':'SCHEDULED KICKOFF','MAKE SOME NOISE',null,'pg-countdown-copy');
   timing(main,'pg-hero-timer',p.remaining);
  }
  else headline(main,p.remaining===0?'SCHEDULED KICKOFF':'HOST CUE','GAME TIME','Waiting for ESPN to confirm the game is underway.','pg-ready-copy');
  const foot=el('footer','pg-foot');
  foot.append(el('span','pg-source',feed?.error?'SCHEDULE DATA DELAYED':m.kickoff?(m.scheduleSource||'ESPN SCHEDULE'):'HORST FAMILY STADIUM'));
  if(p.remaining!=null&&!root.closest('#screen')&&!['countdown','ready','welcome'].includes(k))timing(foot,'pg-footer-timer',p.remaining,'KICKOFF IN');
  foot.append(el('span','pg-foot-note',k==='ready'?'LIVE FEED PENDING': k==='entrance'?'PREGAME PRESENTATION':(m.opponent||m.away)?.abbr?'BYU  /  '+(m.opponent||m.away).abbr:'COUGAR FOOTBALL'));
  stage.append(foot);root.replaceChildren(stage);
 }else stage.querySelectorAll('.pg-clock').forEach(clock=>{const value=format(p.remaining);if(clock.textContent!==value)clock.textContent=value});
 if(k==='countdown')stage.dataset.countdown=p.remaining==null?'pending':p.remaining<=10?'ten':p.remaining<=30?'thirty':'minute';
 active.set(root,{started,stage,key});
}
function reset(root){if(root)active.delete(root);else active=new WeakMap()}
window.ByuPregame={render,reset,plan,format};
})();
