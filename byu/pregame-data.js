/* Verified 2026 pregame snapshots and read-only ESPN matchup normalization. */
(function(){
'use strict';
const CFP_ID='401874295', BYU_ID='252', IU_ID='84';
const CFP_KICKOFF=Date.parse('2026-12-19T01:00:00Z');
const BYU_AS_OF='2026-11-29', IU_AS_OF='2026-12-05', VERIFIED_ON='2026-12-13';
const SOURCE=Object.freeze({
 byuStats:{id:'byu-statistics',label:'BYU Athletics 2026 season stats (PDF)',url:'https://storage.googleapis.com/byucougars-prod/2026/11/29/CLnJkQnFV0GZlH8fPA6UcSvgJbd4EQtJmq1GnfgM.pdf',asOf:BYU_AS_OF},
 byuRoster:{id:'byu-roster',label:'BYU Athletics 2026 roster',url:'https://byucougars.com/sports/football/roster/season/2026',asOf:VERIFIED_ON},
 byuPreview:{id:'byu-preview',label:'BYU Athletics CFP announcement',url:'https://byucougars.com/news/2026/12/06/no-8-byu-to-host-no-9-indiana-in-first-round-of-college-football-playoff',asOf:'2026-12-06'},
 indStats:{id:'indiana-statistics',label:'Indiana Athletics 2026 season stats',url:'https://iuhoosiers.com/sports/football/stats/2026',asOf:IU_AS_OF},
 indPreview:{id:'indiana-preview',label:'Indiana Athletics CFP game notes',url:'https://iuhoosiers.com/news/2026/12/12/football-gameday-at-byu-college-football-playoff-first-round',asOf:'2026-12-12'},
 bracket:{id:'cfp-bracket',label:'College Football Playoff official bracket',url:'https://collegefootballplayoff.com/documents/download/2026/12/7/2027_CFP_Bracket_Horizontal.pdf',asOf:'2026-12-06'},
 espn:{id:'espn-schedule',label:'ESPN BYU matchup',url:'https://www.espn.com/college-football/game/_/gameId/401874295',asOf:VERIFIED_ON}
});
const compactStats=values=>values.map(([label,value])=>({label,value:String(value)}));
const rows=[
 ['bear','Bear Bachmeier','47','Quarterback','offense','Dual-threat quarterback',[['Pass yards',2631],['Pass TD',17],['Rush TD',13]]],
 ['lj','LJ Martin','4','Running Back','offense','Leading rusher',[['Rush yards',655],['Yds per carry',6.6],['Rush TD',6]]],
 ['legend','Legend Glasker','1','Wide Receiver','offense','Leading receiver',[['Receptions',55],['Rec yards',896],['Rec TD',7]]],
 ['kasper','Kyler Kasper','3','Wide Receiver','offense','Receiving spotlight',[['Receptions',42],['Rec yards',621],['Rec TD',5]]],
 ['lyons','Walker Lyons','7','Tight End','offense','Tight end spotlight',[['Receptions',43],['Rec yards',526],['Rec TD',2]]],
 ['moa','Sione Moa','30','Running Back','offense','Rushing spotlight',[['Rush yards',152],['Carries',44],['Rush TD',3]]],
 ['satuala-int','Faletau Satuala','11','Safety','defense','Secondary spotlight',[['Tackles',61],['Takeaways','1 INT'],['INT return','59 YDS']]],
 ['prassas-int','Tommy Prassas','22','Safety','defense','Interception leader',[['Tackles',41],['Interceptions',2],['Pick-six',1]]],
 ['akana','Tausili Akana','13','Defensive End','defense','Team sack leader',[['Sacks',4.5],['Tackles for loss',8],['Interceptions',1]]],
 ['schoonover','Bodie Schoonover','48','Defensive End','defense','Pass rush spotlight',[['Sacks',4],['Tackles for loss',8],['Tackles',34]]],
 ['uluave','Cade Uluave','4','Linebacker','defense','Team tackle leader',[['Tackles',76],['Sacks',2.5],['Interceptions',1]]],
 ['devries','Cannon DeVries','32','Cornerback','special','Kick and punt returner',[['Kick return avg','28.1 YDS'],['Punt return avg','12.3 YDS'],['Long kick return','100 YDS / TD']]],
 ['dunn','Matthias Dunn','97','Kicker','special','Field goal spotlight',[['Field goals','12 / 15'],['Long FG','52 YDS'],['Extra points','45 / 45']]]
];
const frozen=v=>v&&typeof v==='object'&&!Object.isFrozen(v)?(Object.values(v).forEach(frozen),Object.freeze(v)):v;
const players=frozen(Object.fromEntries(rows.map(([id,name,number,position,group,roleLabel,stats])=>[id,{
 id,name,number,position,group,roleLabel,stats:compactStats(stats),asOf:BYU_AS_OF,sourceIds:['byu-statistics','byu-roster'],featured:true,confirmedStarter:null
}])));
const groups=frozen(Object.fromEntries(['offense','defense','special'].map(group=>[group,rows.filter(row=>row[4]===group).map(row=>row[0])])));
const imagePath=v=>typeof v==='string'&&/^\/byu\/assets\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:webp|jpe?g|png)$/i.test(v)?v:null;
function player(id){
 const featured=Object.hasOwn(players,id)?players[id]:null;if(!featured)return null;
 const photo=Object.values(window.ByuPlayerCelebrations?.players||{}).find(x=>x.id===id&&String(x.name??'').toLowerCase()===featured.name.toLowerCase()&&String(x.number)===featured.number);
 return {...featured,image:imagePath(photo?.image)};
}
const keys=frozen([
 {id:'third-down',title:'WIN THIRD DOWN',label:'PREGAME ANALYSIS',summary:'Manage early downs. BYU’s third-down offense faces an Indiana defense that has allowed conversions on only about three in ten attempts.',stats:compactStats([['BYU converts','51.6%'],['IND allows','30.1%']]),sourceIds:['byu-statistics','indiana-statistics']},
 {id:'run-defense',title:'SET THE EDGE',label:'PREGAME ANALYSIS',summary:'Make Indiana earn rushing yards. BYU allowed about 62 fewer rushing yards per game than Indiana averaged on offense; those averages came against different opponents.',stats:compactStats([['IND rush yards/game','176.6'],['BYU rush allowed/game','114.8']]),sourceIds:['byu-statistics','indiana-statistics']},
 {id:'red-zone',title:'FINISH WITH SIX',label:'PREGAME ANALYSIS',summary:'Match BYU’s red-zone touchdown rate against a defense that let opponents score touchdowns on 14 of 34 red-zone trips. The goal: touchdowns, not field-goal attempts.',stats:compactStats([['BYU red-zone TD','70.0%'],['IND allows red-zone TD','41.2%']]),sourceIds:['byu-statistics','indiana-statistics']}
]);
const teamStats=frozen([
 {label:'Points per game',home:'31.7',away:'31.9'},
 {label:'Points allowed per game',home:'18.7',away:'14.4'},
 {label:'Total yards per game',home:'398.1',away:'410.8'},
 {label:'Total yards allowed per game',home:'303.2',away:'291.5'}
]);
const clean=v=>typeof v==='string'&&v.trim()?v.trim().slice(0,120):null;
const nums=v=>/^\d{1,18}$/.test(String(v??''))?String(v):null;
const list=v=>Array.isArray(v)?v:[];
const timestamp=v=>{if(typeof v==='number')return Number.isFinite(v)&&v>0?v:null;const t=typeof v==='string'&&/T\d\d:\d\d/.test(v)?Date.parse(v):NaN;return Number.isFinite(t)&&t>0?t:null};
const safeRank=v=>{const n=Number(v);return Number.isInteger(n)&&n>0&&n<=25?n:null};
const safeRecord=v=>typeof v==='string'&&/^\d{1,2}-\d{1,2}(?:-\d{1,2})?$/.test(v.trim())?v.trim():null;
const logo=v=>typeof v==='string'&&/^https:\/\/a\.espncdn\.com\/[a-z0-9_./-]+\.(?:png|svg|webp)$/i.test(v)?v:null;
const cdn=id=>nums(id)?'https://a.espncdn.com/i/teamlogos/ncaa/500/'+id+'.png':null;
function bool(v){return v===true?true:v===false?false:null}
function team(c){
 if(!c)return null;
 const t=c.team||c,id=nums(t.id??c.id);
 if(!id)return null;
 const overall=list(c.records??c.record).find(r=>['total','overall'].includes(String(r.type??r.name).toLowerCase()))?.summary;
 return {id,name:clean(t.shortDisplayName||t.displayName||t.name||t.abbreviation||t.abbr),abbr:clean(t.abbreviation||t.abbr),logo:logo(t.logo)||logo(list(t.logos)[0]?.href)||cdn(id),
  record:safeRecord(overall)||safeRecord(c.record?.summary??c.record),rank:safeRank(c.curatedRank?.current??c.rank),rankType:'ESPN RANK'};
}
function fromEspn(event){
 const comp=event?.competitions?.[0],eventId=nums(event?.id);
 if(!comp||!eventId)return null;
 const teams=list(comp.competitors);
 const home=team(teams.find(t=>t.homeAway==='home')),away=team(teams.find(t=>t.homeAway==='away'));
 if(!home||!away||home.id!==BYU_ID&&away.id!==BYU_ID)return null;
 const venueObject=comp.venue??event.gameInfo?.venue;
 const venue=venueObject?{name:clean(venueObject.fullName??venueObject.name),city:clean(venueObject.address?.city),state:clean(venueObject.address?.state)}:null;
 const broadcasts=[...list(comp.geoBroadcasts),...list(comp.broadcasts)].filter(b=>!b.region||String(b.region).toLowerCase()==='us').filter(b=>!b.type||String(b.type.shortName??'TV').toUpperCase()==='TV');
 const national=b=>String(b.market?.type??b.market??'').toLowerCase()==='national'||b.isNational===true;
 const broadcast=b=>clean(b?.media?.shortName??list(b?.names)[0]);
 const network=broadcast(broadcasts.find(b=>national(b)&&broadcast(b)))||broadcast(broadcasts.find(broadcast))||clean(comp.broadcast);
 const timeValid=bool(comp.timeValid??event.timeValid);
 const kickoff=timeValid===false?null:timestamp(event.date??comp.date);
 const status=clean(comp.status?.type?.state??event.status?.type?.state);
 return {eventId,kickoff,timeValid,status,home,away,venue,network,scheduleSource:'ESPN',timezone:venue?.state==='UT'?'America/Denver':null};
}
const confirmed={
 eventId:CFP_ID,kickoff:CFP_KICKOFF,timeValid:true,status:'pre',
 home:{id:BYU_ID,name:'BYU',abbr:'BYU',logo:cdn(BYU_ID),rank:8,rankType:'CFP SEED',record:'10-2'},
 away:{id:IU_ID,name:'Indiana',abbr:'IND',logo:cdn(IU_ID),rank:9,rankType:'CFP SEED',record:'11-2'},
 venue:{name:'LaVell Edwards Stadium',city:'Provo',state:'UT'},network:'ESPN',scheduleSource:'Official CFP schedule',timezone:'America/Denver'
};
const difference=1000*60*60;
const fallbackWindow=t=>t>=CFP_KICKOFF-14*24*difference&&t<=CFP_KICKOFF+8*difference;
function matchup(input={},options={}){
 const feed=input||{};
 let live=fromEspn(feed)||feed.nextMatchup||null;
 if(live&&(live.status==='pre')&&feed.kind==='in')live={...live,status:'in'};
 if(!live&&feed.nextOpponent){
  const opp=team(feed.nextOpponent),kickoff=timestamp(feed.nextKickoff);
  if(opp&&opp.id!==BYU_ID){
   const exactIndiana=opp.id===IU_ID&&kickoff===CFP_KICKOFF;
   const byu={...confirmed.home,rank:null,rankType:null,record:null};
   live={eventId:exactIndiana?CFP_ID:null,kickoff,timeValid:null,status:'pre',home:exactIndiana?byu:null,away:exactIndiana?opp:null,byu,opponent:opp,venue:null,network:null,scheduleSource:'ESPN',timezone:null};
  }else if(feed.nextOpponent.id)return null;
 }
 if(!live){
  const eligible=!feed.eventId&&!feed.score&&(options.now??Date.now())>0&&fallbackWindow(options.now??Date.now());
  if(!eligible||options.allowVerifiedFallback===false)return null;
  live={...confirmed};
 }
 const isCFP=live.eventId===CFP_ID&&live.home?.id===BYU_ID&&live.away?.id===IU_ID;
 if(!isCFP)return {...live,byu:live.byu||(live.home?.id===BYU_ID?live.home:live.away?.id===BYU_ID?live.away:null),
  opponent:live.opponent||(live.home?.id===BYU_ID?live.away:live.away?.id===BYU_ID?live.home:null),keys:[],teamStats:[],sources:[]};
 const home={...confirmed.home,...live.home,name:live.home.name||confirmed.home.name,abbr:live.home.abbr||confirmed.home.abbr,logo:live.home.logo||confirmed.home.logo,rank:8,rankType:'CFP SEED',record:live.home.record||confirmed.home.record};
 const away={...confirmed.away,...live.away,name:live.away.name||confirmed.away.name,abbr:live.away.abbr||confirmed.away.abbr,logo:live.away.logo||confirmed.away.logo,rank:9,rankType:'CFP SEED',record:live.away.record||confirmed.away.record};
 const venue={name:live.venue?.name||confirmed.venue.name,city:live.venue?.city||confirmed.venue.city,state:live.venue?.state||confirmed.venue.state};
 return {...confirmed,...live,home,away,byu:home,opponent:away,venue,
  kickoff:live.timeValid===false?null:timestamp(live.kickoff)??CFP_KICKOFF,
  network:live.network||confirmed.network,timezone:live.timezone||(venue.state==='UT'?'America/Denver':null),
  label:'College Football Playoff • First Round',keys,teamStats,sources:Object.values(SOURCE),
  seasonAsOf:{home:BYU_AS_OF,away:IU_AS_OF}};
}
window.ByuPregameData=Object.freeze({SOURCE,players,groups,player,matchup,fromEspn});
})();
