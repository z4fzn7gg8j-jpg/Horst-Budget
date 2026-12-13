/* Actual controller, projector and guest entry points. Only ESPN GETs are fixture-replayed. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const local='http://localhost', root=path.resolve(__dirname,'../..'),out=process.env.PREGAME_SHOTS;
const k=Date.parse('2026-12-19T01:00:00Z'), base=k-4_000_000;
const logos=process.env.PREGAME_LOGOS;
const team=(id,abbreviation,location,record,rank,side)=>({id,homeAway:side,team:{id,abbreviation,displayName:location,shortDisplayName:location,logo:'https://a.espncdn.com/i/teamlogos/ncaa/500/'+id+'.png'},records:[{type:'total',summary:record}],curatedRank:{current:rank},score:'0'});
const synthetic={id:'401874295',date:new Date(k).toISOString(),competitions:[{id:'401874295',date:new Date(k).toISOString(),venue:{fullName:'LaVell Edwards Stadium',address:{city:'Provo',state:'UT'}},broadcasts:[{names:['ESPN']}],competitors:[team('252','BYU','BYU','10-2',8,'home'),team('84','IU','Indiana','11-2',9,'away')]}]};
let published=null;
if(process.env.PREGAME_ESPN_SCOREBOARD){const result=JSON.parse(fs.readFileSync(process.env.PREGAME_ESPN_SCOREBOARD,'utf8'));published=result.events.find(e=>e.id===synthetic.id);assert.ok(published,'Historical rehearsal source must contain exact fixture game');}
const event=()=>structuredClone(published||synthetic);
const status=(state='pre')=>({type:{state,name:state==='pre'?'STATUS_SCHEDULED':'STATUS_IN_PROGRESS',shortDetail:state==='pre'?'Scheduled':'9:21 - 1st'},period:state==='pre'?0:1,displayClock:state==='pre'?'0:00':'9:21'});
const contentType=f=>({'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.jpeg':'image/jpeg','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'}[path.extname(f)]||'application/octet-stream');
const desktop=[['projector',1920,1080],['desktop',1280,720],['ipad',1024,768],['small',820,420],['phone-landscape',844,390],['phone-portrait',390,844]];
const scenes=['welcome','matchup','keys','offense','defense','special','intro','tradition','history','fans','leaders','predictions','trivia','entrance','countdown','ready'];
const allKinds=[...scenes.map(k=>[k,0]),...['offense','defense','special','intro'].flatMap(k=>Array.from({length:({offense:6,defense:5,special:2,intro:13})[k]-1},(_,i)=>[k,i+1])),...Array.from({length:31},(_,i)=>['history',i+1]),...Array.from({length:5},(_,i)=>['tradition',i+1]),['keys',1],['keys',2],['runback',0],['runback',1],['runback',2]];
const kinds=process.env.PREGAME_FAST==='1'?allKinds.filter(([kind,index])=>(kind==='runback'||!index&&['welcome','matchup','keys','offense','intro','history','countdown','ready'].includes(kind))):allKinds;
(async()=>{
 const useWebKit=process.env.PREGAME_WEBKIT==='1';
 const browser=useWebKit?await webkit.launch():await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM||undefined,args:['--no-sandbox']});
 try{
 let live=false;
 const ctx=await browser.newContext({reducedMotion:'reduce',timezoneId:'America/Phoenix',hasTouch:useWebKit,isMobile:useWebKit});
 await ctx.addInitScript({content:'window.rehearsalWall='+base+';Date.now=()=>window.rehearsalWall;'});
 await ctx.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.hostname==='site.api.espn.com'||u.hostname==='sports.core.api.espn.com'){
   const e=event();
   e.status=e.competitions[0].status=status(live?'in':'pre');
   if(live){e.competitions[0].situation={possession:'252',downDistanceText:'1st & 10',possessionText:'BYU 25',isRedZone:false,homeTimeouts:3,awayTimeouts:3};}
   return route.fulfill({headers:{'access-control-allow-origin':'*'},json:u.pathname.endsWith('/summary')?{header:{id:e.id,competitions:e.competitions},boxscore:{teams:[],players:[]}}:{events:[e]}})
  }
  if(u.hostname==='a.espncdn.com'&&logos){
   const f=path.join(logos,path.basename(u.pathname));if(fs.existsSync(f))return route.fulfill({path:f,contentType:'image/png'});
  }
  if(u.origin!==local)return route.abort();
  if(u.pathname==='/byu/relay-config.js')return route.fulfill({contentType:'text/javascript',body:'window.BYU_RELAY_CONFIG=Object.freeze({enabled:false});'});
  const f=path.join(root,u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname);
  return u.pathname.startsWith('/byu/')&&fs.existsSync(f)&&fs.statSync(f).isFile()?route.fulfill({path:f,contentType:contentType(f)}):route.fulfill({status:404,body:''});
 });
 const page=await ctx.newPage(), errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
 await page.goto(local+'/byu/projector/');await page.waitForURL('**/?view=projector');
 await page.waitForFunction(()=>ByuGameCenter.snapshot()?.nextKickoff);
 assert.equal(await page.evaluate(()=>ByuGameCenter.snapshot().nextKickoff),k);
 const actualMatch=await page.evaluate(()=>ByuPregameData.matchup(ByuGameCenter.snapshot(),{now:Date.now()}));
 assert.equal(actualMatch.network,'ESPN');assert.match(actualMatch.venue?.name,/LaVell/);
 const pg=page.locator('#scene .pg-stage'),gc=page.locator('#scene .gc-board');
 async function expect(kind){await page.waitForFunction(k=>document.querySelector('#scene .pg-stage')?.dataset.kind===k,kind)}
 const clock=now=>page.evaluate(t=>{window.rehearsalWall=t},now);
 await expect('welcome');
 const ribbon=page.locator('#pregameRibbonClock');
 await ribbon.waitFor();
 assert.match(await ribbon.innerText(),/01:06:40/);
 await clock(base+14000);await expect('matchup');
 await page.waitForFunction(()=>document.querySelector('#pregameRibbonClock strong')?.textContent==='01:06:26');
 await clock(base+42000);await expect('fans');
 const guest=await ctx.newPage(),host=await ctx.newPage();
 for(const p of [guest,host])p.on('pageerror',e=>errors.push(e.message));
 await guest.goto(local+'/byu/?view=guest');
 await guest.getByText('Pregame Fan Huddle',{exact:true}).click();
 await guest.locator('input[name=byu]').fill('31');await guest.locator('input[name=opponent]').fill('28');
 await guest.getByRole('button',{name:'Save my prediction'}).click();
 await guest.getByText('Prediction saved on this device.').waitFor();
 await guest.getByRole('button',{name:'Draft for stadium chat'}).click();
 assert.equal(await guest.locator('#stadiumChat input').inputValue(),'My prediction: BYU 31, IU 28.');
 await guest.getByRole('button',{name:'Clay Brown',exact:true}).click();
 await guest.getByText(/Correct. Clay Brown/).waitFor();
 await guest.evaluate(()=>{window.qaChannel=new BroadcastChannel('horst-byu-director-local-v2');window.visitor=()=>qaChannel.postMessage({type:'activity',id:'guest-sim',name:'Review Guest',kind:'Cosmo Run',duration:60,score:9,seconds:54,source:'fixture'});visitor()});
 await page.locator('.arcade-spectator').waitFor();
 assert.equal(await ribbon.isVisible(),true,'keep kickoff clock visible through guest arcade');
 await clock(k-30*60000);await expect('matchup');await clock(k-30*60000+14000);await expect('keys');
 await clock(k-10*60000);await expect('intro');await clock(k-5*60000);await expect('entrance');
 await clock(k-60000);await expect('countdown');
 await clock(k-1000);await page.waitForFunction(()=>/00:01|0:01/.test(document.querySelector('.pg-stage')?.innerText||''));
 await clock(k);await expect('ready');assert.equal(await gc.count(),0,'scheduled kickoff alone is not live');assert.match(await ribbon.innerText(),/00:00/);
 await host.goto(local+'/byu/');
 await host.getByText('Pregame Director',{exact:true}).click();
 await host.getByRole('button',{name:'Indiana Rematch'}).click();await expect('runback');
 await page.waitForFunction(()=>/One point short/i.test(document.querySelector('.pg-stage')?.innerText||''));
 await clock(k+18000);await page.waitForFunction(()=>/62 YDS/i.test(document.querySelector('.pg-stage')?.innerText||''));
 await clock(k+36000);await page.waitForFunction(()=>/Time for the rematch/i.test(document.querySelector('.pg-stage')?.innerText||''));
 assert.match(await ribbon.innerText(),/00:00/);
 const companion=await ctx.newPage();await companion.setViewportSize({width:390,height:300});await companion.goto(local+'/byu/companion/');
 await companion.waitForFunction(()=>/Indiana/i.test(document.querySelector('#match')?.textContent||''));
 assert.equal(await companion.locator('iframe').count(),0);
 assert.equal(await companion.getByRole('link',{name:'Watch BYUtv Live'}).getAttribute('href'),'https://www.byutv.org/live');
 await companion.evaluate(t=>{window.rehearsalWall=t},k);await companion.waitForFunction(()=>document.querySelector('#clock')?.textContent==='00:00');
 assert.match(await companion.locator('#state').innerText(),/awaiting live play/i);
 assert.equal(await companion.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight),true);
 if(out){fs.mkdirSync(out,{recursive:true});await companion.evaluate(t=>{window.rehearsalWall=t},k-42000);await companion.waitForFunction(()=>document.querySelector('#clock')?.textContent==='00:42');await companion.screenshot({path:path.join(out,'companion.jpg'),type:'jpeg',quality:89});}
 await host.getByRole('button',{name:'BYU History Timeline'}).click();await expect('history');
 await page.locator('.pg-history-year[aria-current=step]').getByText('1953',{exact:true}).waitFor();
 await host.getByRole('button',{name:'Game Time',exact:true}).click();await expect('ready');
 await host.getByRole('button',{name:'Hold Current Presentation'}).click();
 await page.waitForFunction(()=>!ByuPregameDirector.mayGoLive());
 live=true;
 await page.evaluate(()=>ByuGameCenter.refresh());
 await page.waitForFunction(()=>ByuGameCenter.snapshot()?.kind==='in');
 await expect('ready');assert.equal(await gc.count(),0,'hold keeps board aligned to TV');
 await host.getByRole('button',{name:'Automatic Pregame'}).click();await gc.waitFor();await ribbon.waitFor({state:'hidden'});
 await host.getByRole('button',{name:'Game Time',exact:true}).click();await expect('ready');
 await host.getByRole('button',{name:'Go Live Now'}).click();await gc.waitFor();
 console.log('PASS real host, guest, and projector routes: timed panels, guest interruption limits, prediction/trivia, held TV-lag override and ESPN live handoff.');
 // Use the actual projector DOM but explicitly sweep every view and every photo.
 live=false;await page.evaluate(()=>ByuGameCenter.refresh());await clock(base);
 await host.getByRole('button',{name:'Start Pregame',exact:true}).first().click();await expect('welcome');
 if(out)fs.mkdirSync(out,{recursive:true});
 // Missing schedule must not fabricate a time or a kickoff.
 await page.evaluate(()=>{
  ByuPregameDirector.plan=()=>({kind:'matchup',remaining:null,round:0,phase:'arrival'});
  ByuPregame.render(document.getElementById('scene'),{error:'offline'},{
    now:Date.parse('2028-04-01T00:00:00Z'),
    plan:{kind:'matchup',remaining:null,round:0,phase:'arrival'},joinReady:false,
  });
  // Keep the isolated missing-data tree in place until the assertions below.
  const s=document.querySelector('#scene .pg-stage');s.dataset.missingTest=s.innerText;
 });
 const unknown=await pg.getAttribute('data-missing-test');
 assert.ok(unknown&&!/NaN|undefined|ESPN\s+\d{1,2}:|Invalid Date/i.test(unknown));

 for(const [kind,index] of kinds){
  for(const [id,w,h] of (useWebKit?desktop.filter(d=>['ipad','phone-landscape','phone-portrait'].includes(d[0])):desktop)){
   if(index&&id!=='projector'&&id!=='phone-landscape')continue;
   await page.setViewportSize({width:w,height:h});
   await page.evaluate(([kind,index])=>{
    const now=Date.now(), f=ByuGameCenter.snapshot(), sample={
     kind,phase:kind==='countdown'?'lastminute':kind==='ready'?'waiting':'arrival',
     round:index,playerIndex:index,remaining:kind==='countdown'?47:kind==='ready'?0:1315,
    };
    ByuPregameDirector.plan=()=>sample;
    ByuPregame.render(document.getElementById('scene'),f,{now,plan:sample,joinReady:false,leaderRows:[{kind:'Cosmo Run',name:'Rehearsal Guest',score:140}]});
   },[kind,index]);
   await expect(kind);
   const result=await pg.evaluate(async s=>{
    const images=[...s.querySelectorAll('img')];await Promise.allSettled(images.map(i=>i.decode()));
    const r=s.getBoundingClientRect(), violated=[];
    for(const e of s.querySelectorAll('h1,h2,h3,strong,.pg-clock')){
     if(!e.getClientRects().length)continue;
     const range=document.createRange();range.selectNodeContents(e);
     for(const q of range.getClientRects())if(q.width>1&&(q.top<r.top-3||q.bottom>r.bottom+3||q.left<r.left-3||q.right>r.right+3))violated.push(e.textContent);
    }
    return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,violated,scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],player:s.dataset.player,
     assets:images.filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)};
   });
   assert.deepEqual(result.violated,[],JSON.stringify({kind,index,id,result}));
   assert.deepEqual(result.assets,[],JSON.stringify({kind,index,id,result}));
   assert.ok(result.left>=0&&result.top>=0&&result.right<=w+1&&result.bottom<=h+1&&result.scroll[0]<=w+1&&result.scroll[1]<=h+1,JSON.stringify({kind,index,id,result}));
   if(kind==='history')assert.equal(await pg.locator('.pg-history-year[aria-current=step]').count(),1);
   if(['offense','defense','special','intro'].includes(kind))assert.ok(result.player,JSON.stringify({kind,index,id,result}));
   if(out)await page.screenshot({path:path.join(out,[id,kind,index].join('-')+'.jpg'),type:'jpeg',quality:86,animations:'disabled'});
  }
  console.log('PASS layout '+kind+' #'+(index+1));
 }
 // Reusable media library uses the official iframe only when chosen.
 const archive=await ctx.newPage();archive.on('pageerror',e=>errors.push(e.message));
 await archive.goto(local+'/byu/pregame/');
 const cards=archive.locator('#archive article');assert.equal(await cards.count(),39);
 assert.deepEqual(await archive.evaluate(async()=>Promise.all([...document.querySelectorAll('#archive img')].map(i=>{i.loading='eager';return i.decode().then(()=>null,()=>i.src)})).then(a=>a.filter(Boolean))),[]);
 await archive.getByRole('button',{name:'Bowl & CFP heartbreaks'}).click();
 assert.equal(await archive.locator('#archive article:visible').count(),6);
 await archive.getByRole('button',{name:'All stories'}).click();
 const years=await archive.evaluate(()=>Object.values(ByuPregameArchive).filter(a=>a.kind==='history').map(a=>Number(a.year)));
 assert.equal(years.length,32);assert.deepEqual(years,[...years].sort((a,b)=>a-b));
 const film=archive.locator('#beck-to-harline');
 assert.equal(await archive.locator('iframe').count(),0);
 await film.getByRole('button',{name:'Load official highlight'}).click();
 assert.match(await film.locator('iframe').getAttribute('src'),/^https:\/\/www\.youtube-nocookie\.com\/embed\/UyIi4UzUpeM\?playsinline=1$/);
 assert.equal(await film.getByText('Watch on YouTube').getAttribute('href'),'https://www.youtube.com/watch?v=UyIi4UzUpeM');
 console.log('PASS archive: 39 credited cards, all photo files decode, official player requires a deliberate click.');
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
