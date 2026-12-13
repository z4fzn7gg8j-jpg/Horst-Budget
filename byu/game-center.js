/* BYU game center: data is read-only, sourced from ESPN, never from manual scores. */
(function(){
'use strict';
const API='https://site.api.espn.com/apis/site/v2/sports/football/college-football/';
const isBYU=x=>String(x?.team?.id)==='252'||x?.team?.abbreviation==='BYU';
const num=x=>x==null||x===''?null:Number.isFinite(Number(x))?Number(x):null;
const str=x=>x==null?'':String(x);
const safeArray=x=>Array.isArray(x)?x:[];
const tstamp=()=>Date.now();
const stateOf=e=>e?.status?.type?.state||e?.competitions?.[0]?.status?.type?.state||'';
const gameDate=e=>Date.parse(e?.date||e?.competitions?.[0]?.date||'');
function selectGame(events,now=tstamp()){
 const games=safeArray(events).filter(e=>/^\d+$/.test(str(e.id))&&safeArray(e.competitions?.[0]?.competitors).some(isBYU));
 const ordered=games.slice().sort((a,b)=>gameDate(a)-gameDate(b));
 const live=ordered.filter(e=>stateOf(e)==='in').at(-1);
 const recent=ordered.filter(e=>stateOf(e)==='post'&&now-gameDate(e)>=0&&now-gameDate(e)<12*3600000).at(-1);
 const next=ordered.find(e=>stateOf(e)==='pre'&&gameDate(e)>=now-6*3600000);
 return {game:live||recent||null,next:next||null};
}
const norm=v=>str(v).toLowerCase().replace(/[^a-z0-9]/g,'');
const numericId=x=>/^\d+$/.test(str(x))?str(x):'';
const fieldYards=x=>{const n=num(x);return n!=null&&Number.isInteger(n)&&n>=0&&n<=100?n:null};
const timeoutCount=x=>{const n=num(x?.timeoutsRemaining?.current??x?.timeoutsRemaining??x?.current??x);return n!=null&&Number.isInteger(n)&&n>=0&&n<=3?n:null};
const teamOf=(c)=>({id:numericId(c?.team?.id),abbr:str(c?.team?.abbreviation||'OPP'),name:str(c?.team?.shortDisplayName||c?.team?.displayName||c?.team?.abbreviation||'Opponent'),score:num(c?.score?.value??c?.score?.displayValue??c?.score),logo:'https://a.espncdn.com/i/teamlogos/ncaa/500/'+(numericId(c?.team?.id)||'0')+'.png',timeouts:timeoutCount(c?.timeouts)});
function teamId(x){
 return numericId(x?.team?.id??x?.id??x)||numericId(str(x?.$ref??x?.team?.$ref).match(/\/teams\/(\d+)(?:[/?]|$)/)?.[1]);
}
function clockSeconds(value){const m=/^(\d{1,2}):(\d{2})$/.exec(str(value));return m&&+m[2]<60?+m[1]*60 + +m[2]:null}
function fieldLocation(text,possession,byu,opp){
 if(possession!==byu.id&&possession!==opp.id)return null;
 const clean=str(text).trim();
 if(/^(?:at )?50(?:-yard line)?$/i.test(clean))return 50;
 const m=/^(?:at )?([A-Z0-9]{2,7})\s*(\d{1,2})$/i.exec(clean);
 const yards=m?fieldYards(m[2]):null;
 if(yards==null||yards>50)return null;
 const owner=[byu,opp].find(t=>t.abbr.toUpperCase()===m[1].toUpperCase());
 return owner?owner.id===possession?yards:100-yards:null;
}
function parseDrive(d,active){
 const id=teamId(d?.team);if(!d||!id)return null;
 return {id:numericId(d.id),teamId:id,active,plays:num(d.offensivePlays??d.numberOfPlays),yards:num(d.yards??d.netYards),elapsed:str(d.timeElapsed?.displayValue??d.elapsed?.displayValue??d.elapsed),result:str(d.displayResult||d.shortDisplayResult||d.result),description:str(d.description),start:str(d.start?.text),end:str(d.end?.text)};
}
function timeoutOf(last,period,clock,byu,opp){
 const text=str(last?.text||last?.description).trim();
 if(!/timeout/i.test(str(last?.type?.text))&&!/^timeout\b|^(?:official|media|tv) timeout\b/i.test(text))return null;
 const calledAt=clockSeconds(last?.clock?.displayValue??(typeof last?.clock==='string'?last.clock:null)??text.match(/(?:clock|at)\s+(\d{1,2}:\d{2})/i)?.[1]);
 const currentAt=clockSeconds(clock), calledPeriod=num(last?.period?.number??last?.period);
 // Do not keep showing an old stoppage once the scheduled clock or quarter changes.
 if(calledAt==null||currentAt==null||calledAt!==currentAt||calledPeriod!=null&&calledPeriod!==period)return null;
 const reported=teamId(last?.team);const match=/^timeout[, ]+([A-Z0-9]{2,7})\b/i.exec(text)?.[1]?.toUpperCase();
 const one=[byu,opp].find(t=>t.id===reported||t.abbr.toUpperCase()===match);
 const official=/\b(?:official|media|tv|television) timeout\b|^timeout[, ]+(?:official|media|tv|television)\b/i.test(text);
 return one||official?{teamId:one?.id||'',official:!one&&official}:null;
}
function parseGame(e,summary={},now=tstamp(),core={}){
 const comp=e?.competitions?.[0],teams=safeArray(comp?.competitors),b=teams.find(isBYU),o=teams.find(x=>x!==b);
 if(!b||!o)return null;
 const byu=teamOf(b),opp=teamOf(o),oppId=opp.id;
 if(!byu.id||!oppId||byu.id===oppId)return null;
 const periods=Math.max(safeArray(b.linescores).length,safeArray(o.linescores).length);
 const lines=Array.from({length:periods},(_,i)=>({label:i<4?'Q'+(i+1):'OT'+(i-3),byu:num(b.linescores?.[i]?.value??b.linescores?.[i]?.displayValue),other:num(o.linescores?.[i]?.value??o.linescores?.[i]?.displayValue)}));
 const st=comp.status||e.status||{},kind=st.type?.state||stateOf(e);
 const siteSituation=summary.situation||summary.header?.competitions?.[0]?.situation||{};
 const situation={...core,...siteSituation,...(comp.situation||{})};
 const period=num(st.period),clock=str(st.displayClock),detail=str(st.type?.shortDetail||st.type?.detail||'');
 const status=kind==='post'?'FINAL':kind==='pre'?'UPCOMING':/halftime/i.test(detail)?'HALFTIME':/end of/i.test(detail)?detail:period>4?'OT '+(period-4):period>0?'Q'+period:detail||'IN PROGRESS';
 const live=kind==='in'&&!/halftime|end of/i.test(detail);
 const haveStatus=kind==='in'||kind==='post';
 function getTimeouts(team,side){
  if(!haveStatus||team.timeouts!=null)return team.timeouts;
  return side==='home'?timeoutCount(situation.homeTimeouts):side==='away'?timeoutCount(situation.awayTimeouts):null;
 }
 byu.timeouts=getTimeouts(byu,b.homeAway);opp.timeouts=getTimeouts(opp,o.homeAway);
 const current=summary.drives?.current,previous=safeArray(summary.drives?.previous);
 const currentRecord=current&&!Array.isArray(current)?current:Array.isArray(current)?current.at(-1):null;
 const lastRecord=previous.at(-1);
 const scoringDrive=parseDrive(previous.findLast(d=>d.isScore===true&&/^(TD|FG)$/i.test(str(d.result))),false);
 const summaryPlay=safeArray(currentRecord?.plays).at(-1)??safeArray(lastRecord?.plays).at(-1);
 const sbLast=comp.situation?.lastPlay??siteSituation.lastPlay;
 const last=sbLast&&(sbLast.text||sbLast.description)?sbLast:summaryPlay??{};
 const reportedPossession=teamId(situation.possession);
 const possession=live&&[byu.id,oppId].includes(reportedPossession)?reportedPossession:'';
 const field=live?str(situation.possessionText||situation.yardLineText):'';
 const down=live?str(situation.downDistanceText||situation.shortDownDistanceText):'';
 // ESPN's bare yardLine axis can switch. Use its possession-qualified field text
 // or an explicit yards-to-end-zone field rather than guessing direction.
 const toEndzone=fieldYards(situation.yardsToEndzone);
 const ballSpot=live?(fieldLocation(field,possession,byu,opp)??fieldLocation(down.match(/\bat\s+(.+)$/i)?.[1],possession,byu,opp)??(possession&&toEndzone!=null?100-toEndzone:null)):null;
 const toGo=live?(fieldYards(situation.distance)??fieldYards(down.match(/^\s*[1-4](?:st|nd|rd|th)\s*&\s*(\d+)(?:\s|$)/i)?.[1])):null;
 const redZone=live?(typeof situation.isRedZone==='boolean'?situation.isRedZone:ballSpot!=null?ballSpot>=80&&ballSpot<100:null):null;
 const lastPlay=str(last.text||last.description);
 const timeout=live?timeoutOf({...last,period:last.period??(sbLast===last?period:null)},period,clock,byu,opp):null;
 const drive=live&&currentRecord&&possession&&teamId(currentRecord.team)===possession?parseDrive(currentRecord,true):kind==='post'?parseDrive(lastRecord,false):null;
 const statDefs=[['TOTAL YARDS',['totalYards']],['PASS YARDS',['netPassingYards','passingYards']],['RUSH YARDS',['rushingYards']],['FIRST DOWNS',['firstDowns']],['3RD DOWN',['thirdDownEff','thirdDownEfficiency']],['4TH DOWN',['fourthDownEff','fourthDownEfficiency']],['TURNOVERS',['turnovers']],['SACKS',['sacks','defensiveSacks']],['POSSESSION',['possessionTime']],['PENALTIES',['totalPenaltiesYards','penaltiesYards']],['RED ZONE',['redZoneEff','redZoneEfficiency','redZoneScoringPct']]];
 const box=safeArray(summary.boxscore?.teams),bb=box.find(isBYU),oo=box.find(x=>x!==bb&&str(x.team?.id)===opp.id);
 const value=(team,keys)=>{const v=safeArray(team?.statistics).find(s=>keys.includes(s.name));return v?.displayValue??v?.value??null};
 const stats=statDefs.map(([label,keys])=>({label,byu:value(bb,keys),other:value(oo,keys)})).filter(s=>s.byu!=null&&s.other!=null).map(s=>({...s,byu:str(s.byu),other:str(s.other)}));
 const players=safeArray(summary.boxscore?.players).find(isBYU),groups=safeArray(players?.statistics);
 const findGroup=names=>names.map(name=>groups.find(g=>norm(g.name||g.label||g.displayName)===name)).find(Boolean);
 const playerData=a=>({name:str(a?.displayName||a?.shortName),playerId:numericId(a?.id),number:/^\d{1,2}$/.test(str(a?.jersey))?str(a.jersey):null});
 function leader(names,labels,category,unit){
  const g=findGroup(names);if(!g)return null;
  const keys=safeArray(g.keys?.length?g.keys:g.labels).map(norm);
  const idx=labels.map(norm).map(k=>keys.indexOf(k)).find(i=>i>=0);if(idx==null)return null;
  const statDetails=({PASSING:[['completions/passingAttempts','C/ATT'],['passingTouchdowns','PASS TD']],
    RUSHING:[['rushingAttempts','CARRIES'],['rushingTouchdowns','RUSH TD']],
    RECEIVING:[['receptions','REC'],['receivingTouchdowns','REC TD']],
    TACKLES:[['soloTackles','SOLO TKL'],['tacklesForLoss','TFL']],
    SACKS:[['tacklesForLoss','TFL'],['hurries','QB HUR']],
    INTERCEPTIONS:[['interceptionYards','RETURN YDS'],['interceptionTouchdowns','RETURN TD']]})[category]||[];
  const facts=a=>statDetails.flatMap(([key,label])=>{
   const value=str(a.stats?.[keys.indexOf(norm(key))]);
   return /^-?\d+(?:\.\d+|\/\d+)?$/.test(value)?[value+' '+label]:[];
  });
  const rows=safeArray(g.athletes).map(a=>({...playerData(a.athlete),v:num(a.stats?.[idx]),facts:facts(a)})).filter(a=>a.name&&a.v!=null).sort((a,b)=>b.v-a.v);
  if(!rows.length||rows[0].v<=0)return null;
  const {v,...player}=rows[0];if(!player.facts.length)delete player.facts;return {category,...player,value:v+' '+unit};
 }
 const leaders=[
 leader(['passing'],['YDS','passingYards'],'PASSING','YDS'),
 leader(['rushing'],['YDS','rushingYards'],'RUSHING','YDS'),
 leader(['receiving'],['YDS','receivingYards'],'RECEIVING','YDS'),
 leader(['defensive','defense'],['TOT','totalTackles','tackles'],'TACKLES','TKL'),
 leader(['defensive','defense'],['SACKS','SACK','sacks'],'SACKS','SACK'),
 leader(['interceptions','defensiveinterceptions','defensive','defense'],['INT','interceptions'],'INTERCEPTIONS','INT'),
 leader(['defensive','defense'],['TFL','tacklesForLoss'],'TACKLES FOR LOSS','TFL'),
 leader(['defensive','defense'],['PD','passesDefended'],'PASSES DEFENDED','PD'),
 leader(['defensive','defense'],['HUR','hurries'],'QB HURRIES','HUR')
 ].filter(Boolean);
 // ESPN summaries also expose named leader groups, useful when the player box score has not arrived.
 const leadTeam=safeArray(summary.leaders).find(isBYU)||safeArray(comp.leaders).find(isBYU);
 for(const g of safeArray(leadTeam?.leaders)){
  const category=({passingYards:'PASSING',rushingYards:'RUSHING',receivingYards:'RECEIVING',tackles:'TACKLES',sacks:'SACKS',interceptions:'INTERCEPTIONS'})[g.name];const l=safeArray(g.leaders)[0];
  if(category&&l?.athlete?.displayName&&l.displayValue&&!leaders.some(x=>x.category===category))leaders.push({category,...playerData(l.athlete),value:str(l.displayValue)});
 }
 if(!stats.some(x=>x.label==='SACKS')){
  const sacks=t=>{const group=safeArray(t?.statistics).find(g=>['defensive','defense'].includes(norm(g.name||g.label)));
   const i=safeArray(group?.keys).map(norm).indexOf('sacks');const athletes=safeArray(group?.athletes);
   if(i<0||!athletes.length)return null;
   const values=athletes.map(a=>num(a.stats?.[i]));
   return values.every(x=>x!=null&&x>=0)?values.reduce((x,y)=>x+y,0):null};
  const ls=sacks(players),rs=sacks(safeArray(summary.boxscore?.players).find(x=>teamId(x.team)===oppId));
  if(ls!=null&&rs!=null)stats.push({label:'SACKS',byu:str(ls),other:str(rs)});
 }
 return {at:now,eventId:str(e.id),kind,status,clock:live&&period<=4?clock:'',period,score:{byu:byu.score==null?'—':str(byu.score),other:opp.score==null?'—':str(opp.score),opp:opp.abbr,status:detail},byu,opp,stats,leaders,lines,
  possession,down,field,lastPlay,ballSpot,toGo,redZone,timeout,drive,scoringDrive,nextKickoff:null};
}
let feed=null,schedule=null,scheduleAt=0,inflight=false,started=false,lastError='',lastGood=null;
const CORE='https://sports.core.api.espn.com/v2/sports/football/leagues/college-football/events/';
async function get(path,base=API,limit=10000){
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),limit);
 try{const r=await fetch(base+path,{cache:'no-store',signal:c.signal});if(!r.ok)throw Error('ESPN HTTP '+r.status);return await r.json()}finally{clearTimeout(timer)}
}
function dateKey(d){return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')}
function wantCore(game){
 if(stateOf(game)!=='in')return false;
 const comp=game.competitions?.[0],s=comp?.situation;
 const teamCount=safeArray(comp?.competitors).every(c=>timeoutCount(c?.timeouts)!=null);
 return !s||typeof s.isRedZone!=='boolean'||!teamCount&&(timeoutCount(s.homeTimeouts)==null||timeoutCount(s.awayTimeouts)==null);
}
async function refresh(){
 if(inflight)return;inflight=true;const now=tstamp();
 try{
  const lo=new Date(now),hi=new Date(now);lo.setDate(lo.getDate()-1);hi.setDate(hi.getDate()+1);
  let sbError=false,game=null,next=null,hasSchedule=false;
  try{
   ({game,next}=selectGame((await get('scoreboard?groups=80&limit=300&dates='+dateKey(lo)+'-'+dateKey(hi))).events,now));
  }catch{sbError=true}
  if(!game&&(!next||now-scheduleAt>600000)){
   // A failed scoreboard must not erase the separately available schedule.
   // While the previous poll showed a live game, do not trust a cached pregame
   // state over it if the live scoreboard is temporarily unreachable.
   if(!schedule||now-scheduleAt>600000||sbError){try{
    const data=await get('teams/252/schedule');
    if(!Array.isArray(data.events))throw Error('ESPN schedule missing events');
    schedule=data.events;scheduleAt=now;
   }catch{}}
   hasSchedule=!!schedule&&now-scheduleAt<=600000;
   const pick=hasSchedule?selectGame(schedule,now):{};
   game=game||pick.game;next=next||pick.next;
  }
  if(game){
   const id=numericId(game.id),competition=numericId(game.competitions?.[0]?.id)||id;
   const [summaryResult,core]=await Promise.all([
    get('summary?event='+id).then(data=>({data,ok:!!(data.boxscore||data.drives||data.header)&&(!data.header?.id||String(data.header.id)===id)}),()=>({data:{},ok:false})),
    wantCore(game)?get(id+'/competitions/'+competition+'/situation',CORE,4500).catch(()=>({})):Promise.resolve({})
   ]);
   const ok=summaryResult.ok;
   const fresh=parseGame(game,ok?summaryResult.data:{},now,core);if(!fresh)throw Error('Game missing team data');
   if(!ok&&lastGood?.eventId===fresh.eventId){
    fresh.stats=lastGood.stats;fresh.leaders=lastGood.leaders;fresh.statsAt=lastGood.statsAt;
   }else fresh.statsAt=ok?now:null;
   fresh.statsUnavailable=!ok;fresh.error=sbError?'ESPN scoreboard delayed':'';
   // A held pregame production can keep using the same verified schedule when
   // ESPN has already gone live but the local television is still behind.
   const match=window.ByuPregameData?.fromEspn(game)||((lastGood?.nextMatchup?.eventId===fresh.eventId)?lastGood.nextMatchup:null);
   if(match&&Number.isFinite(match.kickoff)){fresh.nextMatchup=match;fresh.nextKickoff=match.kickoff;fresh.nextOpponent=match.opponent||(match.home?.id===fresh.byu.id?match.away:match.home)}

   feed=fresh;lastGood=fresh;
  }else if(sbError&&(lastGood?.score||!hasSchedule)){
   throw Error('ESPN scoreboard unavailable');
  }else{
   const opponent=next?.competitions?.[0]?.competitors?.find(c=>!isBYU(c));
   feed={at:now,nextKickoff:next?gameDate(next):null,nextOpponent:opponent?teamOf(opponent):null,nextMatchup:next?window.ByuPregameData?.fromEspn(next)||null:null,kind:'idle'};
   lastGood=feed;
  }
  lastError=sbError?'ESPN scoreboard delayed':'';
 }catch(e){lastError='ESPN feed unavailable';feed=lastGood?{...lastGood,error:lastError}:null}
 finally{inflight=false;window.byuModeFeed=feed;window.ByuModes?.setFeed(feed);const host=document.getElementById('gameCenterHost');if(host)render(host,true)}
}
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n}
function teamCard(team,poss){
 const root=el('div','gc-team');const logo=el('img','gc-logo');logo.src=team.logo;logo.alt='';logo.addEventListener('error',()=>logo.remove(),{once:true});
 root.append(logo,el('span','gc-abbr',team.abbr),el('strong','gc-points',team.score==null?'—':team.score));
 if(poss)root.append(el('span','gc-ball','● POSSESSION'));
 return root;
}
/* Clock ticks never restart the lower panel; meaningful events do. */
const PANEL_MS=19000;
const OFF=['PASSING','RUSHING','RECEIVING'],DEF=['TACKLES','SACKS','INTERCEPTIONS'];
const VIEW_LABEL={offense:'COUGAR OFFENSE',defense:'COUGAR DEFENSE',comparison:'TALE OF THE TAPE',drive:'DRIVE TRACKER',critical:'MONEY DOWN',redzone:'RED ZONE',spotlight:'COUGAR SPOTLIGHT',quarter:'END OF QUARTER',halftime:'HALFTIME REPORT',final:'FINAL SCORE',timeout:'TIMEOUT'};
function phaseStatus(f){return [f?.status,f?.score?.status].filter(Boolean).join(' ')}
function gameFocus(f){
 if(!f?.score)return 'comparison';
 if(f.kind==='post')return 'final';
 if(/halftime/i.test(phaseStatus(f)))return 'halftime';
 if(/end of|end q|quarter break/i.test(phaseStatus(f)))return 'quarter';
 if(f.timeout)return 'timeout';
 if(/^(3rd|4th)\b/i.test(f.down||''))return 'critical';
 if(f.redZone===true)return 'redzone';
 if(f.possession&&f.possession===f.byu?.id)return 'offense';
 if(f.possession&&f.possession===f.opp?.id)return 'defense';
 return 'comparison';
}
function viewPlan(f,previous,now){
 const focus=gameFocus(f);
 if(!f?.score)return {id:'',signature:'',anchor:now,view:'comparison'};
 const situation=['critical','redzone','timeout'].includes(focus)?[focus,f.down,focus==='timeout'?f.timeout?.teamId:''].join('/') :focus;
 const signature=[f.eventId,f.kind,f.status,f.score.byu,f.score.other,f.possession,situation].join('|');
 const anchor=previous?.signature===signature?previous.anchor:now;
 const preferred=f.possession&&f.possession===f.opp?.id?'defense':'offense';
 const inProgress=f.kind==='in';
 const normal=[preferred,'comparison','spotlight',preferred==='offense'?'defense':'offense','drive'];
 const rotation=['quarter','halftime','final','timeout','critical','redzone'].includes(focus)?[focus]:[focus,...normal];
 const views=[...new Set(rotation)].filter(v=>v!=='spotlight'||(f.leaders||[]).length).filter(v=>v!=='drive'||inProgress&&(f.down||f.lastPlay||f.field||f.drive));
 const index=Math.floor(Math.max(0,now-anchor)/PANEL_MS);
 return {id:f.eventId,signature,anchor,view:views[index%views.length]||focus,index};
}
const images={
 offense:'/byu/assets/pressbox/kstate-action.webp',defense:'/byu/assets/pressbox/kstate-defense.webp',
 comparison:'/byu/assets/pregame-archive/game-night.webp',drive:'/byu/assets/IMG_0832.webp',critical:'/byu/assets/pressbox/kstate-action.webp',
 redzone:'/byu/assets/pressbox/byu-vs-texas-entrance.webp',spotlight:'/byu/assets/pressbox/stadium-wasatch.webp',timeout:'/byu/assets/pressbox/texas-huddle.webp',
 quarter:'/byu/assets/IMG_0821.webp',halftime:'/byu/assets/pressbox/band-at-lavell.webp',
 final:'/byu/assets/pressbox/stadium-wasatch.webp',victory:'/byu/assets/celebration-archive/2009-rivalry-field-rush.webp'
};
const normalizeName=v=>str(v).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
function featuredPlayer(f,categories){
 const defensive=!!f.possession&&f.possession===f.opp?.id;
 const leaders=f.leaders||[],order=categories||(defensive?DEF.concat(OFF):OFF.concat(DEF));
 const matched=order.map(c=>leaders.find(l=>l.category===c)).filter(Boolean);
 const catalog=Object.values(window.ByuPlayerCelebrations?.players||{});
 const find=l=>catalog.find(p=>normalizeName(p.name)===normalizeName(l.name));
 const l=matched.find(l=>find(l)?.image)||matched[0]||(categories?null:leaders[0]);
 return l?{leader:l,asset:find(l)}:null;
}
const gcDom=new WeakMap();
let presentation=null;
function brandAsset(team){return team?.abbr==='BYU'?'/byu/assets/IMG_0806.webp':team?.logo}
function club(team,side){
 const box=el('div','gc-club gc-club-'+side);const logo=el('img','gc-logo');
 logo.alt='';logo.decoding='async';logo.addEventListener('error',()=>{logo.hidden=true});
 const meta=el('div','gc-club-meta');const name=el('span','gc-club-name');const score=el('strong','gc-points');const abbr=el('span','gc-abbr');const possession=el('span','gc-possession','BALL');
 meta.append(name,abbr);box.append(logo,meta,score,possession);
 return {box,logo,score,name,abbr,possession};
}
function bug(){
 const box=el('div','gc-score-bug');const home=club(null,'byu'),away=club(null,'opp');
 const stamp=el('div','gc-clock');const period=el('strong','gc-clock-period'),clock=el('span','gc-clock-read');
 const situation=el('div','gc-score-situation'),down=el('b'),field=el('span');situation.hidden=true;situation.append(down,field);
 stamp.append(period,clock);box.append(home.box,stamp,away.box,situation);
 return {box,home,away,period,clock,situation,down,field};
}
function pulse(e,cls){e.classList.remove(cls);void e.offsetWidth;e.classList.add(cls)}
function clubUpdate(c,team,poss,animate){
 const src=brandAsset(team);
 if(src&&c.logo.getAttribute('src')!==src){c.logo.hidden=false;c.logo.src=src}
 if(!src)c.logo.hidden=true;
 const val=team?.score??'—';
 if(c.score.textContent!==str(val)&&animate)pulse(c.score,'gc-point-change');
 c.score.textContent=val;
 c.abbr.textContent=team?.abbr||'—';c.name.textContent=team?.abbr===team?.name?'':team?.name||'';
 if(c.box.dataset.possession==='false'&&poss&&animate)pulse(c.box,'gc-possession-change');
 c.box.dataset.possession=String(poss);c.possession.hidden=!poss;
}
function panel(title,kicker,cls=''){
 const p=el('section','gc-block '+cls);
 p.append(el('small','gc-kicker',kicker),el('h3','gc-section-heading',title));
 return p;
}
function statRows(f,labels,limit,cls=''){
 const p=el('div','gc-stat-lines '+cls), stats=f.stats||[];
 for(const s of labels.map(label=>stats.find(row=>row.label===label)).filter(Boolean).slice(0,limit)){
  const row=el('div','gc-match-row');
  row.append(el('b','gc-home-value',s.byu),el('span','gc-match-label',s.label),el('b','gc-away-value',s.other));
  const a=num(s.byu),b=num(s.other);
  if(a!=null&&b!=null&&a>=0&&b>=0&&a+b>0&&s.label!=='TURNOVERS'&&s.label!=='PENALTIES'){
   const bar=el('div','gc-match-bar');bar.style.setProperty('--share',(100*a/(a+b))+'%');row.append(bar)
  }
  p.append(row)
 }
 if(!p.children.length)p.append(el('p','gc-empty','Team stats pending'));
 return p;
}
function leaderRows(f,cats,limit=3){
 const p=el('ul','gc-leader-list'),leaders=f.leaders||[];
 for(const l of cats.map(c=>leaders.find(k=>k.category===c)).filter(Boolean).slice(0,limit)){
  const row=el('li','gc-person');const who=el('div','gc-person-copy');
  who.append(el('small','',l.category),el('strong','',l.name));row.append(who,el('b','gc-person-value',l.value));p.append(row)
 }
 if(!p.children.length){const li=el('li','gc-empty','Player stats pending');p.append(li)}
 return p;
}
function ds(f){return f.drive&&(f.drive.teamId&&f.possession?f.drive.teamId===f.possession:true)?f.drive:null}
function driveFacts(f){
 const d=ds(f), facts=[];
 if(d?.plays!=null)facts.push(String(d.plays)+' plays');
 if(d?.yards!=null)facts.push(String(d.yards)+' yds');
 if(d?.elapsed)facts.push(d.elapsed);
 return facts.join('  /  ');
}
function onField(f){
 const field=el('div','gc-field-graphic');
 const spot=num(f.ballSpot), distance=num(f.toGo);
 if(spot!=null&&spot>=0&&spot<=100){
  const ball=el('i','gc-field-ball');ball.style.setProperty('--spot',spot+'%');ball.setAttribute('aria-label','Ball location');field.append(ball);
  if(distance!=null&&distance>0&&spot+distance<=100){const line=el('i','gc-field-first');line.style.setProperty('--spot',(spot+distance)+'%');line.setAttribute('aria-label','Line to gain');field.append(line)}
 }else {field.classList.add('gc-no-spot');field.append(el('span','gc-field-unavailable','Ball spot pending'))}
 return field;
}
function addLatest(p,f){
 if(f.lastPlay)p.append(el('small','gc-kicker gc-play-label','LAST REPORTED PLAY'),el('p','gc-play-copy',f.lastPlay));
}
function playPanel(f,view){
 const owner=f.possession===f.byu.id?f.byu.abbr:f.possession===f.opp.id?f.opp.abbr:'';
 const p=panel(view==='redzone'?'RED ZONE':view==='critical'?'CRITICAL DOWN':'THE DRIVE',[owner?owner+' POSSESSION':'LIVE SITUATION',view==='critical'&&f.redZone===true?'RED ZONE':''].filter(Boolean).join('  •  '),'gc-play-panel');
 if(f.down)p.append(el('b','gc-down-hero',f.down));
 if(f.field||driveFacts(f))p.append(el('div','gc-drive-caption',[f.field,driveFacts(f)].filter(Boolean).join('  •  ')));
 p.append(onField(f));
 addLatest(p,f);
 return p;
}
function periodPanel(f){
 const p=panel('SCORING BY PERIOD',f.byu.abbr+'  /  '+f.opp.abbr,'gc-period-panel'),lines=f.lines||[];
 if(!lines.length){p.append(el('p','gc-empty','Period scoring pending'));return p}
 const periods=lines.slice(-6),g=el('div','gc-period-table');
 g.style.setProperty('--periods',periods.length);
 g.append(el('span','','TEAM'),...periods.map(q=>el('span','',q.label)),el('strong','',f.byu.abbr),...periods.map(q=>el('b','',q.byu??'—')),el('strong','',f.opp.abbr),...periods.map(q=>el('b','',q.other??'—')));
 p.append(g);
 if(lines.length>6)p.append(el('small','gc-kicker','LATEST SIX PERIODS'));
 return p;
}
const ATTACK=['PASS YARDS','RUSH YARDS','TOTAL YARDS','FIRST DOWNS','3RD DOWN'];
const STOP=['TOTAL YARDS','SACKS','TURNOVERS','3RD DOWN','POSSESSION'];
const BALANCE=['TOTAL YARDS','FIRST DOWNS','TURNOVERS','3RD DOWN','POSSESSION','PENALTIES'];
function grandArt(p,src){
 const art=el('img','gc-stage-photo');art.src=src;art.alt='';art.decoding='async';
 art.addEventListener('error',()=>art.remove(),{once:true});p.append(art)
}
function landscape(state,f,view,density){
 const stage=el('article','gc-stage');stage.dataset.view=view;
 const win=view==='final'&&num(f.byu?.score)!=null&&num(f.opp?.score)!=null&&Number(f.byu.score)>Number(f.opp.score);
 if(win)stage.dataset.win='true';
 grandArt(stage,images[win?'victory':view]||images.comparison);
 const top=el('div','gc-stage-top');top.append(el('span','gc-brand','HORST FAMILY STADIUM'),el('span','gc-stage-caption',state.compact?'LIVE GAME CENTER':'DATA BY ESPN'));stage.append(top);
 const content=el('div','gc-composition');stage.append(content);
 const count=density==='short'?2:density==='compact'?3:4;
 if(view==='offense'||view==='defense'){
  const def=view==='defense';
  const a=panel(def?'COUGAR DEFENSE':'COUGAR OFFENSE',def?'PRESSURE REPORT':'LIVE DRIVE REPORT','gc-attack-hero');
  a.append(leaderRows(f,def?DEF:OFF,3));
  const star=featuredPlayer(f,def?DEF:OFF);
  if(star?.asset?.image){const inset=el('img','gc-side-player');inset.src=star.asset.image;inset.alt=star.leader.name;inset.decoding='async';inset.addEventListener('error',()=>inset.remove(),{once:true});a.append(inset);a.classList.add('gc-has-player')}
  const b=panel(def?'OPPONENT PRODUCTION':'OFFENSIVE PRODUCTION',f.byu.abbr+'  /  '+f.opp.abbr,'gc-matchup');b.append(statRows(f,def?STOP:ATTACK,count));
  const drive=driveFacts(f);
  if(drive)b.append(el('small','gc-caption-roll','THIS DRIVE  •  '+drive));
  content.append(a,b);
  if(f.lastPlay){
   const ribbon=el('div','gc-reported');ribbon.append(el('b','','LAST PLAY'),el('span','',f.lastPlay));stage.append(ribbon);stage.classList.add('gc-has-reported')
  }
 }else if(['critical','redzone','drive'].includes(view)){
  const p=playPanel(f,view);
  const b=panel(view==='redzone'?'FINISH THE DRIVE':'CONVERSION REPORT',f.byu.abbr+'  /  '+f.opp.abbr,'gc-matchup');
  b.append(statRows(f,view==='redzone'?['RED ZONE','RUSH YARDS','TURNOVERS']:['3RD DOWN','4TH DOWN','FIRST DOWNS','TURNOVERS'],count));content.append(p,b);
 }else if(view==='spotlight'){
  const featured=featuredPlayer(f),p=el('section','gc-spot-copy');
  p.append(el('small','gc-kicker','COUGAR SPOTLIGHT'));
  if(featured){
   const {leader,asset}=featured;
   if(asset?.image){
    // Use the original verified vector crop where one exists; other supplied
    // action photos retain their original composition under a soft edge blend.
    const crop=['rush-goal','collapse'].includes(asset.layout)?window.ByuPlayerCelebrations.render(asset.key,{animation:'none'})?.querySelector('.pc-player-image img')?.style.clipPath:'';
    const photo=el('img','gc-player-photo');photo.src=asset.image;photo.alt=leader.name;photo.decoding='async';
    if(crop){
     const wrap=el('div','gc-player-cutout');
     photo.style.clipPath=crop;wrap.dataset.layout=asset.layout;wrap.append(photo);content.append(wrap);
    }else content.append(photo);
    photo.addEventListener('error',()=>(photo.closest('.gc-player-cutout')||photo).remove(),{once:true});
   }
   const jersey=leader.number??asset?.number;
   if(jersey!=null&&/^\d{1,2}$/.test(str(jersey)))p.append(el('small','gc-jersey','NO. '+jersey));
   p.append(el('h2','gc-player-name',leader.name),el('b','gc-spot-stat',leader.value),el('span','gc-spot-category',leader.category+' · THIS GAME'));
   if(leader.facts?.length&&density!=='short')p.append(el('p','gc-spot-facts',leader.facts.join('  /  ')));
  }else p.append(el('h2','gc-player-name','Cougar leaders'),el('p','gc-empty','Player stats pending'));
  content.append(p);
 }else if(view==='timeout'){
  const name=f.timeout?.official?'OFFICIAL TIMEOUT':f.timeout?.teamId===f.byu.id?f.byu.name+' timeout':f.timeout?.teamId===f.opp.id?f.opp.name+' timeout':'Timeout';
  const a=panel('TIMEOUT','PLAY STOPPAGE','gc-timeout-panel');
  a.append(el('div','gc-timeout-name',name));
  if(!f.statsUnavailable&&f.byu.timeouts!=null&&f.opp.timeouts!=null)a.append(el('p','gc-drive-caption',f.byu.abbr+' '+f.byu.timeouts+' / '+f.opp.abbr+' '+f.opp.timeouts+' TIMEOUTS LEFT'));
  const b=panel('THE GAME SO FAR',f.byu.abbr+'  /  '+f.opp.abbr,'gc-matchup');b.append(statRows(f,BALANCE,count));content.append(a,b);
 }else if(['quarter','halftime','final'].includes(view)){
  const t=panel(win?'COUGARS WIN':view==='final'?'FINAL SCORE':view==='halftime'?'HALFTIME':'END OF QUARTER',win?'HORST FAMILY STADIUM':f.status,'gc-phase-title');
  t.append(periodPanel(f));
  const scoring=f.scoringDrive, team=scoring?.teamId===f.byu.id?f.byu.abbr:scoring?.teamId===f.opp.id?f.opp.abbr:'';
  if(density==='full'&&team&&scoring.result&&scoring.plays!=null&&scoring.yards!=null){
   t.append(el('p','gc-drive-caption','LAST SCORING DRIVE  •  '+team+'  •  '+scoring.plays+' plays / '+scoring.yards+' yds'));
  }
  const b=panel('GAME TOTALS',f.byu.abbr+' / '+f.opp.abbr,'gc-phase-stats');
  const leaders=f.leaders||[],categories=[OFF.find(c=>leaders.some(l=>l.category===c)),DEF.find(c=>leaders.some(l=>l.category===c))].filter(Boolean);
  b.append(statRows(f,BALANCE,density==='short'?1:density==='compact'?2:3),leaderRows(f,categories,2));
  content.append(t,b);
 }else{
  const a=panel('TALE OF THE TAPE',f.byu.abbr+'  /  '+f.opp.abbr,'gc-comparison');
  a.append(statRows(f,BALANCE,count));
  const b=panel('COUGAR LEADERS','THIS GAME','gc-matchup');b.append(leaderRows(f,f.possession===f.opp.id?DEF:OFF,3));
  content.append(a,b);
 }
 return stage;
}
function setText(n,text){if(n.textContent!==str(text))n.textContent=text}
function freshBoard(root,compact){
 const board=el('section','gc-board'+(compact?' gc-compact':''));board.setAttribute('aria-label','BYU live game center');
 const scoreboard=bug(), region=el('div','gc-region'), foot=el('div','gc-foot');
 const source=el('span','gc-source'),mode=el('span','gc-auto-label');foot.append(source,mode);
 board.append(scoreboard.box,region,foot);root.replaceChildren(board);
 const state={board,scoreboard,region,source,mode,compact,view:'',contentKey:'',eventId:''};gcDom.set(root,state);return state;
}
function render(root,compact=false){
 if(!root)return;
 const stale=!!feed?.score&&tstamp()-feed.at>45000;
 const w=root.clientWidth||1280,h=root.clientHeight||720;
 const density=w<610?(h<530?'short':'compact'):h<375?'short':h<560?'compact':'full';
 if(!compact)presentation=viewPlan(feed,presentation,tstamp());
 let state=gcDom.get(root);
 if(!state||state.compact!==compact||state.board.parentNode!==root)state=freshBoard(root,compact);
 const {board,scoreboard,region}=state;
 const live=feed?.kind==='in', view=compact?'comparison':presentation.view;
 const animate=state.eventId&&state.eventId===feed?.eventId;
 board.dataset.density=density;board.dataset.view=view;board.dataset.orientation=w>=h?'landscape':'portrait';board.dataset.health=stale||lastError?'delayed':'ok';
 setText(state.source,stale||lastError?'ESPN · DATA DELAYED':feed?.statsUnavailable?'ESPN · STATS DELAYED':'ESPN · '+(live?'LIVE DATA':feed?.kind==='post'?'FINAL RESULT':'GAME DATA'));
 setText(state.mode,feed?.score&&!compact?VIEW_LABEL[view]+'  /  AUTO VIEW':'HORST FAMILY STADIUM');
 if(!feed?.score){
  scoreboard.box.hidden=true;state.eventId='';
  const key=JSON.stringify([lastError,feed?.nextOpponent?.name,feed?.nextKickoff]);
  if(state.contentKey!==key){
   const waiting=el('section','gc-stage gc-wait');grandArt(waiting,images.comparison);
   const copy=el('div','gc-wait-copy');
   copy.append(el('small','gc-kicker','BYU LIVE GAME CENTER'),el('h2','',lastError?'Game data temporarily unavailable':feed?.nextOpponent?'BYU vs '+feed.nextOpponent.name:'Waiting for kickoff'),el('p','',feed?.nextKickoff?'Scheduled kickoff · '+new Date(feed.nextKickoff).toLocaleString([], {dateStyle:'medium',timeStyle:'short'}):lastError?'Automatically retrying ESPN.':'Live game details appear automatically when BYU plays.'));
   waiting.append(copy);region.replaceChildren(waiting);state.contentKey=key;
  }
  return;
 }
 scoreboard.box.hidden=false;
 clubUpdate(scoreboard.home,feed.byu,live&&feed.possession===feed.byu.id,animate);
 clubUpdate(scoreboard.away,feed.opp,live&&feed.possession===feed.opp.id,animate);
 setText(scoreboard.period,feed.status);
 setText(scoreboard.clock,feed.clock||(feed.kind==='post'?'GAME OVER':''));
 scoreboard.clock.hidden=!scoreboard.clock.textContent;
 scoreboard.situation.hidden=compact||!live||['critical','redzone','drive','timeout','quarter','halftime'].includes(view)||!(feed.down||feed.field);
 if(!scoreboard.situation.hidden){setText(scoreboard.down,feed.down);setText(scoreboard.field,/\bat\s/i.test(feed.down)?'':feed.field);}
 if(compact){
  const drive=live?[feed.down,feed.field].filter(Boolean).join('   •   '):'';
  if(state.contentKey!==drive){state.contentKey=drive;region.replaceChildren();if(drive)region.append(el('p','gc-mini-drive',drive))}
  state.eventId=feed.eventId;return;
 }
 const key=JSON.stringify([view,density,feed.status,feed.possession,feed.byu?.score,feed.opp?.score,feed.byu?.timeouts,feed.opp?.timeouts,(feed.stats||[]),feed.leaders,feed.lines,feed.down,feed.field,feed.lastPlay,feed.drive,feed.scoringDrive,feed.ballSpot,feed.toGo,feed.timeout]);
 if(state.contentKey!==key){
  const stage=landscape(state,feed,view,density);
  stage.dataset.enter=String(state.view!==view);
  region.replaceChildren(stage);
  state.contentKey=key;state.view=view;
 }
 state.eventId=feed.eventId;
}
function start(){if(started)return;started=true;refresh();setInterval(refresh,20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})}
window.ByuGameCenter={start,refresh,render,selectGame,parseGame,gameFocus,viewPlan,snapshot:()=>feed};
})();
