/* No network by default. Optionally verify the real ESPN BYU/UCF final:
 * curl -fsS 'https://site.api.espn.com/apis/site/v2/sports/football/college-football/summary?event=401856835' -o /tmp/byu-ucf-final.json
 * BYU_COMPLETED_SUMMARY=/tmp/byu-ucf-final.json node byu/tests/game-center-data.cjs
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const now=Date.parse('2026-12-19T02:00:00Z');
const clone=v=>JSON.parse(JSON.stringify(v));
const type=state=>({state,shortDetail:state==='in'?'3rd Quarter':state==='post'?'Final/2OT':'Scheduled'});
const competitor=(id,abbreviation,homeAway,score)=>({team:{id,abbreviation,displayName:abbreviation},homeAway,score,linescores:[{displayValue:'7'},{displayValue:'10'}]});
const byu=competitor('252','BYU','home','17'),opp=competitor('84','IND','away','14');
const nextPlay={id:'p2',type:{text:'Timeout'},clock:{displayValue:'5:21'},period:{number:3},text:'Timeout IND, clock 05:21'};
const game={id:'401874295',date:'2026-12-19T01:00:00Z',competitions:[{id:'401874295',status:{type:type('in'),displayClock:'05:21',period:3},competitors:[opp,byu],situation:{possession:'252',isRedZone:true,downDistanceText:'3rd & 8 at IND 14',possessionText:'IND 14',distance:8,lastPlay:nextPlay}}]};
const stat=(name,displayValue)=>({name,displayValue});
const player=(id,displayName,jersey,stats)=>({athlete:{id,displayName,jersey},stats});
const stats=(name,keys,athletes)=>({name,keys,athletes});
const makeSummary=()=>({header:{id:game.id},boxscore:{
 teams:[{team:{id:'84'},statistics:[stat('totalPenaltiesYards','4-30'),stat('totalYards','191')]},{team:{id:'252'},statistics:[stat('totalPenaltiesYards','0-0'),stat('totalYards','228')]}],
 players:[{team:{id:'252'},statistics:[stats('defensive',['totalTackles','sacks'],[player('4954453','Cade Uluave','4',['8','0.5']),player('123','Akana','13',['4','1.5'])]),stats('interceptions',['interceptions'],[player('333','Tommy Prassas','22',['1'])])]},
 {team:{id:'84'},statistics:[stats('defensive',['sacks'],[player('444','Defender','44',['0'])])]}]
},drives:{current:{id:'9',team:{id:'252'},offensivePlays:6,yards:61,timeElapsed:{displayValue:'2:04'},start:{text:'BYU 25'},end:{text:'IND 14'},description:'6 plays, 61 yards',plays:[nextPlay]}}});
const summary=makeSummary();
const core={homeTimeouts:3,awayTimeouts:0,down:3,distance:8,isRedZone:true,yardLine:14};
function init(fetch){
 const window={};
 class FixedDate extends Date {static now(){return now}}
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game-center.js'),'utf8'),{window,Date:FixedDate,fetch,AbortController,setTimeout,clearTimeout,document:{getElementById:()=>null}});
 return window.ByuGameCenter;
}
(async()=>{
 const api=init();
 const f=api.parseGame(game,summary,now,core);
 assert.equal(f.score.byu,'17');assert.equal(f.score.other,'14');assert.equal(f.ballSpot,86);assert.equal(f.toGo,8);assert.equal(f.redZone,true);
 assert.equal(f.byu.timeouts,3);assert.equal(f.opp.timeouts,0);
 assert.deepEqual(clone(f.timeout),{teamId:'84',official:false});
 assert.deepEqual(clone(f.drive),{id:'9',teamId:'252',active:true,plays:6,yards:61,elapsed:'2:04',result:'',description:'6 plays, 61 yards',start:'BYU 25',end:'IND 14'});
 assert.deepEqual(clone(f.stats.find(s=>s.label==='PENALTIES')),{label:'PENALTIES',byu:'0-0',other:'4-30'});
 assert.deepEqual(clone(f.stats.find(s=>s.label==='SACKS')),{label:'SACKS',byu:'2',other:'0'});
 assert.equal(f.stats.some(s=>s.label==='RED ZONE'),false);
 assert.deepEqual(clone(f.leaders.find(s=>s.category==='TACKLES')),{category:'TACKLES',name:'Cade Uluave',playerId:'4954453',number:'4',value:'8 TKL'});
 assert.equal(f.leaders.find(s=>s.category==='INTERCEPTIONS').name,'Tommy Prassas');

 const uncertain=clone(game),unknown=uncertain.competitions[0];delete unknown.situation.possession;delete unknown.situation.isRedZone;delete unknown.situation.distance;unknown.situation.downDistanceText='3rd & Goal';
 const u=api.parseGame(uncertain,{},now,{yardLine:14});
 assert.equal(u.ballSpot,null);assert.equal(u.redZone,null);assert.equal(u.toGo,null);assert.equal(u.drive,null);
 const other=clone(game),os=other.competitions[0].situation;os.possession='84'; delete os.isRedZone;
 assert.equal(api.parseGame(other,summary).ballSpot,14);
 assert.equal(api.parseGame(other,summary).drive,null);
 os.possessionText='50';assert.equal(api.parseGame(other,summary).ballSpot,50);
 os.possessionText='';os.downDistanceText='4th & 1';os.yardsToEndzone=18;assert.equal(api.parseGame(other,summary).ballSpot,82);assert.equal(api.parseGame(other,summary).redZone,true);
 os.yardsToEndzone=0;assert.equal(api.parseGame(other,summary).redZone,false);
 os.lastPlay={...nextPlay,text:'Media Timeout, clock 05:21'};assert.deepEqual(clone(api.parseGame(other,summary).timeout),{teamId:'',official:true});
 other.competitions[0].status.displayClock='5:20';assert.equal(api.parseGame(other,summary).timeout,null);
 other.competitions[0].status.type.shortDetail='Halftime';const halftime=api.parseGame(other,summary);
 assert.equal(halftime.status,'HALFTIME');assert.equal(halftime.timeout,null);assert.equal(halftime.possession,'');

 let phase='starting';const calls=[];
 const ok=data=>({ok:true,json:async()=>data});
 const fake=async url=>{
  calls.push(url);
  if(url.includes('scoreboard'))return phase==='outage'?{ok:false,status:503}:ok({events:phase==='schedule'?[]:[game]});
  if(url.includes('/schedule'))return phase==='outage'?{ok:false,status:503}:ok({events:[{...game,competitions:[{...game.competitions[0],status:{type:type('pre')}}]}]});
  if(url.includes('/situation'))return ok(core);
  if(url.includes('summary?'))return phase==='noStats'?{ok:false,status:503}:ok(summary);
  throw Error('unexpected API URL');
 };
 const polling=init(fake);await polling.refresh();
 assert.equal(polling.snapshot().opp.timeouts,0);assert.equal(polling.snapshot().statsUnavailable,false);
 phase='noStats';await polling.refresh();assert.equal(polling.snapshot().statsUnavailable,true);
 assert.equal(polling.snapshot().stats.find(s=>s.label==='PENALTIES').other,'4-30');assert.equal(polling.snapshot().drive,null);
 phase='outage';await polling.refresh();assert.equal(polling.snapshot().score.byu,'17');assert.equal(polling.snapshot().error,'ESPN feed unavailable');
 phase='schedule';const p2=init(fake);await p2.refresh();assert.equal(p2.snapshot().nextOpponent.abbr,'IND');assert.equal(p2.snapshot().kind,'idle');
 assert.ok(calls.some(url=>url.includes('sports.core.api.espn.com')&&url.endsWith('/401874295/situation')));

 if(process.env.BYU_COMPLETED_SUMMARY){
  const actual=JSON.parse(fs.readFileSync(process.env.BYU_COMPLETED_SUMMARY,'utf8')),x=api.parseGame(actual.header,actual,now);
  assert.equal(x.eventId,'401856835');assert.equal(x.status,'FINAL');
  assert.equal(x.score.byu,'31');assert.equal(x.score.other,'39');assert.equal(x.lines.at(-1).label,'OT2');
  assert.equal(x.leaders.find(s=>s.category==='RECEIVING').name,'Kyler Kasper');
  assert.equal(x.leaders.find(s=>s.category==='TACKLES').number,'4');
  assert.equal(x.stats.find(s=>s.label==='PENALTIES').byu,'5-46');
  assert.equal(x.stats.find(s=>s.label==='4TH DOWN')?.label,'4TH DOWN');
  assert.ok(x.scoringDrive?.result&&x.leaders.find(s=>s.category==='RECEIVING').facts?.length);
  assert.equal(x.drive.plays,6);assert.equal(x.drive.yards,21);assert.equal(x.drive.active,false);
  assert.equal(x.timeout,null);assert.equal(x.redZone,null);
  console.log('PASS: actual ESPN BYU–UCF final, team and player box scores, six periods, final drive and missing live-only fields.');
 }
 console.log('PASS: live situation, team/official timeouts, ball and first-down markers, red-zone guardrails, team/player data, summary and scoreboard outage recovery.');
})().catch(e=>{console.error(e);process.exitCode=1});
