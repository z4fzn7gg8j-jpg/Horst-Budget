/* Offline tests. Optional BYU_PREGAME_FIXTURES points to verified public
 * ESPN schedule.json, scoreboard.json and summary.json fetched for 401874295. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=path.resolve(__dirname,'..'),window={};
for(const file of ['player-celebrations.js','pregame-data.js']){
 vm.runInNewContext(fs.readFileSync(path.join(base,file),'utf8'),{window});
}
const API=window.ByuPregameData,options={now:Date.parse('2026-12-13T20:00:00Z')};
const copy=v=>JSON.parse(JSON.stringify(v));
const kickoff=Date.parse('2026-12-19T01:00:00Z');
const team=(id,name,abbr,rank,record,homeAway)=>({
 homeAway,team:{id,name,abbreviation:abbr,logos:[{href:'https://a.espncdn.com/i/teamlogos/ncaa/500/'+id+'.png'}]},
 curatedRank:{current:rank},records:record?[{type:'total',summary:record}]:[]
});
function fixture({id='401874295',date='2026-12-19T01:00:00Z',timeValid=true,state='pre',away='84'}={}){
 return {id,date,competitions:[{timeValid,status:{type:{state}},venue:{fullName:'LaVell Edwards Stadium',address:{city:'Provo',state:'UT'}},
  broadcasts:[{type:{shortName:'Radio'},media:{shortName:'BYU Radio'}},{market:'national',names:['ESPN']}],
  competitors:[team('252','BYU','BYU',8,'10-2','home'),team(away,away==='84'?'Indiana':'Colorado',away==='84'?'IND':'COLO',away==='84'?9:99,away==='84'?'11-2':null,'away')]}]};
}
assert.deepEqual(Object.values(API.groups).map(g=>g.length),[6,5,2]);
const players=Object.keys(API.players).map(API.player);
assert.equal(players.length,13);
assert.equal(new Set(players.map(p=>p.name)).size,13);
assert.ok(players.every(p=>p.featured&&p.confirmedStarter==null&&p.stats.length===3&&fs.existsSync(path.join(base,p.image.replace('/byu/','')))));
assert.equal(API.player('bear').stats[0].value,'2631');
assert.equal(API.player('schoonover').number,'48');
assert.equal(API.player('dunn').stats[0].value,'12 / 15');
assert.equal(API.player('constructor'),null);
assert.equal(API.player('unknown'),null);
window.ByuPlayerCelebrations={players:{bad:{id:'bear',name:'Not Bear',number:'47',image:'/byu/assets/IMG_0837.webp'}}};
assert.equal(API.player('bear').image,null);
window.ByuPlayerCelebrations={players:{bad:{id:'bear',name:'Bear Bachmeier',number:'47',image:'https://example.test/mismatch.webp'}}};
assert.equal(API.player('bear').image,null);
assert.ok(API.SOURCE.byuStats.url.endsWith('.pdf'));

const known=API.fromEspn(fixture());
assert.equal(known.kickoff,kickoff);
assert.equal(known.network,'ESPN');
assert.equal(known.status,'pre');
assert.equal(known.home.record,'10-2');
const exact=API.matchup({nextMatchup:known},options);
assert.equal(exact.away.record,'11-2');
assert.equal(exact.venue.name,'LaVell Edwards Stadium');
assert.equal(exact.home.rankType,'CFP SEED');
assert.equal(exact.keys.length,3);
assert.ok(exact.keys.every(k=>k.label==='PREGAME ANALYSIS'&&k.sourceIds.includes('indiana-statistics')));
assert.equal(exact.keys[0].stats[0].value,'51.6%');
assert.equal(exact.keys[2].stats[1].value,'41.2%');
assert.equal(API.matchup({nextMatchup:known,kind:'in'},options).status,'in');
assert.equal(API.matchup(fixture({timeValid:false}),options).kickoff,null);
assert.equal(API.matchup(fixture({date:'2026-12-19T02:30:00Z'}),options).kickoff,Date.parse('2026-12-19T02:30:00Z'));

const fallback=API.matchup({error:'ESPN offline'},options);
assert.equal(fallback.scheduleSource,'Official CFP schedule');
assert.equal(fallback.status,'pre');
assert.equal(API.matchup({score:{byu:0}},options),null);
assert.equal(API.matchup({}, {now:Date.parse('2026-12-20T22:00:00Z')}),null);
assert.equal(API.matchup({}, {...options,allowVerifiedFallback:false}),null);
const unknown=API.matchup(fixture({id:'401999999',away:'38'}),options);
assert.equal(unknown.away.rank,null);assert.equal(unknown.away.record,null);assert.equal(unknown.keys.length,0);
const legacy=API.matchup({nextKickoff:kickoff,nextOpponent:{id:'84',abbr:'IND',name:'Indiana'}},options);
assert.equal(legacy.keys.length,3);
const legacyUnknown=API.matchup({nextKickoff:kickoff,nextOpponent:{id:'38',abbr:'COLO',name:'Colorado'}},options);
assert.equal(legacyUnknown.keys.length,0);assert.equal(legacyUnknown.home,null);assert.equal(legacyUnknown.opponent.abbr,'COLO');
assert.equal(API.fromEspn({id:'22',competitions:[{competitors:[team('84','Indiana','IND',9,'11-2','home'),team('38','Colorado','COLO',null,null,'away')]}]}),null);

if(process.env.BYU_PREGAME_FIXTURES){
 for(const filename of ['schedule','scoreboard','summary']){
  const s=JSON.parse(fs.readFileSync(path.join(process.env.BYU_PREGAME_FIXTURES,filename+'.json'),'utf8'));
  const entry=s.events?.find(e=>e.id==='401874295')||{...s.header,gameInfo:s.gameInfo};
  const info=API.fromEspn(entry);
  assert.equal(info.eventId,'401874295');
  assert.equal(info.kickoff,kickoff);
  assert.equal(info.network,'ESPN');
  assert.equal(info.status,'pre');
  assert.equal(info.venue.city,'Provo');
  const match=API.matchup({nextMatchup:info},options);
  assert.deepEqual(copy([match.home.rank,match.home.record,match.away.rank,match.away.record]),[8,'10-2',9,'11-2']);
 }
 console.log('PASS: actual ESPN schedule, scoreboard and summary agree on upcoming CFP metadata.');
}
console.log('PASS: 13 verified featured-player rows and local assets; 3 labeled analysis keys; validated feed contracts, fallback and missing-data behavior.');
