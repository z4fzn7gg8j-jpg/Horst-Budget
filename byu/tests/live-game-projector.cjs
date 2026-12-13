/* Rehearse the actual projector route with a simulated ESPN feed and local director. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'../..');
const output=process.env.REVIEW_SCREENSHOTS;
const origin='http://localhost';
const date='2026-12-19T01:00:00Z';
const byu={id:'252',abbreviation:'BYU',shortDisplayName:'BYU',logos:[{href:'https://a.espncdn.com/i/teamlogos/ncaa/500/252.png'}]};
const iu={id:'84',abbreviation:'IU',shortDisplayName:'Indiana',logos:[{href:'https://a.espncdn.com/i/teamlogos/ncaa/500/84.png'}]};
const eventId='401874295';
function fixtures(kind) {
 const post=kind==='final', upcoming=kind==='upcoming', isBreak=kind==='halftime'||kind==='period';
 const defense=kind==='defense'||kind==='defensive-spotlight'; const team=defense?iu:byu;
 const opp=defense?byu:iu;
 const down=kind==='critical'?4:kind==='distance-missing'?3:2, distance=down===4?3:7;
 const zone=kind==='red-zone'; const end=zone?12:63;
 const possessionText=(zone?opp.abbreviation:team.abbreviation)+' '+(zone?12:37);
 const play={id:'560',text:'LJ Martin runs off left tackle for eight yards. The Cougars move the chains.',start:{yardLine:37,yardsToEndzone:end+8,distance:distance+8,down},end:{yardLine:45,yardsToEndzone:end,down,distance}};
 const situation={down,distance,yardLine:zone?88:37,yardsToEndzone:kind==='distance-missing'?undefined:end,isRedZone:zone,downDistanceText:down===4?'4th & 3':down===3?'3rd & 7':'2nd & 7',possessionText, possession:team.id,lastPlay:play};
 const score=post?[31,28]:kind==='score-update'?[24,14]:[17,14];
 const teams=[byu,iu].map((t,i)=>({team:t,id:t.id,score:String(score[i]),homeAway:i?'away':'home',timeouts:i?2:3,linescores:(post?(i?[7,7,7,7]:[10,7,7,7]):(i?[0,7,7]:[7,10,0])).map(value=>({value}))}));
 const status={period:post?4:kind==='halftime'?2:3,displayClock:post||isBreak?'0:00':'6:42',type:{state:post?'post':upcoming?'pre':'in',completed:post,name:post?'STATUS_FINAL':kind==='halftime'?'STATUS_HALFTIME':kind==='period'?'STATUS_END_PERIOD':'STATUS_IN_PROGRESS',shortDetail:post?'Final':kind==='halftime'?'Halftime':kind==='period'?'End of 3rd':'6:42 - 3rd'}};
 if(kind==='timeout')situation.lastPlay={id:'t1',type:{text:'Timeout'},text:'Timeout Indiana.',team:iu,clock:{displayValue:'6:42'},period:{number:3}};
 if(kind==='timeout'){status.type.name='STATUS_TIMEOUT';status.type.shortDetail='Timeout Indiana';}
 const competition={competitors:teams,status,date,...(!isBreak&&!post&&!upcoming?{situation}:{})};
 const event={id:eventId,date,status,competitions:[competition]};
 const stat=(name,displayValue)=>({name,displayValue});
 const statSets=[
  ['totalYards',346,275],['netPassingYards',214,176],['rushingYards',132,99],['firstDowns',18,13],
  ['thirdDownEff','5-9','3-10'],['fourthDownEff','1-2','0-1'],['turnovers',0,1],['possessionTime','21:40','17:20'],
  ['totalPenaltiesYards','3-25','5-42'],['redZoneEff','3-4','1-2'],['sacks',2,1]];
 const athlete=(displayName,jersey,stats,id)=>({athlete:{displayName,jersey,id:String(id)},stats:stats.map(String)});
 const category=(name,keys,labels,athletes)=>({name,keys,labels,athletes});
 const groups=[
  category('passing',['completions/passingAttempts','passingYards','passingTouchdowns','interceptions'],['C/ATT','YDS','TD','INT'],[athlete('Bear Bachmeier','47',['17/25',214,2,0],1)]),
  category('rushing',['rushingAttempts','rushingYards','rushingTouchdowns'],['CAR','YDS','TD'],[athlete('LJ Martin','4',[18,112,1],2)]),
  category('receiving',['receptions','receivingYards','receivingTouchdowns'],['REC','YDS','TD'],[athlete('Kyler Kasper','3',[5,89,1],3)]),
  category('defensive',['totalTackles','soloTackles','sacks','tacklesForLoss'],['TOT','SOLO','SACKS','TFL'],[athlete('Cade Uluave','4',[9,5,.5,1],4),athlete('Tausili Akana','13',[4,2,1.5,2],5),...(kind==='defensive-spotlight'?[athlete('Bodie Schoonover','48',[11,6,2,3],7)]:[])]),
  category('interceptions',['interceptions','interceptionYards','interceptionTouchdowns'],['INT','YDS','TD'],[athlete('Tommy Prassas','22',[1,11,0],6)])
 ];
 const summary={header:{competitions:[competition]}, boxscore:{teams:[byu,iu].map((team,i)=>({team,statistics:statSets.map(([k,...values])=>stat(k,String(values[i])))})),players:[{team:byu,statistics:groups}]},drives:{current:{team,plays:[play],offensivePlays:6,yards:43,timeElapsed:{displayValue:'3:18'},description:'6 plays, 43 yards, 3:18'},previous:[]},scoringPlays:[]};
 return {event, summary};
}
const type=file=>({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'}[path.extname(file)]||'application/octet-stream');
const allDimensions=[['projector',1920,1080],['desktop',1280,720],['ipad-landscape',1024,768],['small-landscape',820,420],['iphone-landscape',844,390],['iphone-portrait',390,844],['ipad-portrait',820,1180]];
const dimensions=process.env.REVIEW_QUICK==='1'?allDimensions.filter(([d])=>d.includes('iphone')||d==='ipad-landscape'):allDimensions;
const scenarios=[
 ['offense','offense',0],
 ['defense','defense',0],
 ['critical','critical',0],
 ['red-zone','redzone',0],
 ['offense','spotlight',39000],
 ['defensive-spotlight','spotlight',39000],
 ['offense','comparison',20000],
 ['offense','drive',77000],
 ['timeout','timeout',0],
 ['halftime','halftime',0],
 ['period','quarter',0],
 ['final','final',0],
 ['upcoming','comparison',0]
];
(async()=>{
 const logoDir=process.env.REVIEW_TEAM_LOGOS;
 const browser=process.env.REVIEW_ENGINE==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM||undefined,args:['--no-sandbox']});
 try{
 let data=fixtures('offense'), delayed=false;
 const ctx=await browser.newContext({reducedMotion:'reduce',timezoneId:'America/Phoenix',hasTouch:process.env.REVIEW_ENGINE==='webkit',isMobile:process.env.REVIEW_ENGINE==='webkit'});
 await ctx.addInitScript(() => {const real=Date.now;window.reviewClock=()=>real();Date.now=()=>new Date('2026-12-19T02:51:00Z').getTime()+window.reviewClock()-window.reviewStarted+(window.reviewOffset||0);window.reviewStarted=real();});
 await ctx.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.hostname==='site.api.espn.com'){
     if(delayed)return route.fulfill({status:503,headers:{'access-control-allow-origin':'*'},body:'unavailable'});
     return route.fulfill({json:u.pathname.endsWith('/summary')?data.summary:{events:[data.event]},headers:{'access-control-allow-origin':'*'}});
   }
   if(u.hostname==='a.espncdn.com'&&logoDir){const png=path.join(logoDir,path.basename(u.pathname));if(fs.existsSync(png))return route.fulfill({path:png,contentType:'image/png'});}
   if(u.origin!==origin)return route.abort();
   if(u.pathname==='/byu/relay-config.js')return route.fulfill({contentType:'text/javascript',body:'window.BYU_RELAY_CONFIG=Object.freeze({enabled:false});'});
   const file=path.join(root,u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname);
   if(!u.pathname.startsWith('/byu/')||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
   return route.fulfill({path:file,contentType:type(file)});
 });
 const page=await ctx.newPage(), errors=[];
 page.setDefaultTimeout(12000);
 page.on('pageerror',e=>errors.push(e.message));
 const screen=page.locator('#scene .gc-board');
 async function go(p=page) {
   await p.goto(origin+'/byu/projector/');
   await p.waitForURL('**/?view=projector');
   await p.waitForFunction(()=>ByuGameCenter.snapshot()?.eventId||ByuGameCenter.snapshot()?.nextOpponent);
   if(data.event.status.type.state==='pre') await p.evaluate(()=>{ const control=new BroadcastChannel('horst-byu-director-local-v2');control.postMessage({type:'command',action:'cue',key:'kickoff',config:{sound:'none'},source:'fixture'});control.close(); });
 }
 const within=async p=>p.locator('#scene .gc-board').evaluate(async b=>{
   await document.fonts.ready;
   await Promise.allSettled([...b.querySelectorAll('img')].map(i=>i.decode()));
   const r=b.getBoundingClientRect();
   const spill=[];
   for(const n of b.querySelectorAll('h2,h3,h4,strong, b, .gc-abbr')){
     const css=getComputedStyle(n);if(css.visibility!=='visible'||css.display==='none'||!n.getClientRects().length)continue;
     const range=document.createRange();range.selectNodeContents(n);
     const stage=n.closest('.gc-stage')?.getBoundingClientRect()||r;
     for(const q of range.getClientRects())if(q.width>1 && (q.left<r.left-2||q.right>r.right+2||q.top<Math.max(r.top,stage.top)-2||q.bottom>Math.min(r.bottom,stage.bottom)+2))spill.push(n.textContent);
   }
   return {visible:r.width>0&&r.height>0,r:[r.left,r.top,r.right,r.bottom],vw:innerWidth,vh:innerHeight,document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],spill,
     logos:[...b.querySelectorAll('.gc-logo')].map(img=>[img.naturalWidth, getComputedStyle(img).objectFit])};
 });
 if(output)fs.mkdirSync(output,{recursive:true});
 for(const [scenario,view,offset] of scenarios){
  data=fixtures(scenario);
  await go();
  await screen.waitFor({timeout:7000}).catch(e=>{throw Error(scenario+' '+e.message)});
  if(offset){await page.evaluate(n=>{window.reviewOffset=n},offset);await page.waitForTimeout(300);}
  for(const [label,w,h] of dimensions){
   await page.setViewportSize({width:w,height:h});
   if(scenario!=='upcoming')await page.evaluate(()=>ByuGameCenter.render(document.getElementById('scene')));
   if(process.env.REVIEW_CHECK_VIEWS==='1'&&scenario==='critical'){
     assert.equal(await screen.locator('.gc-field-ball').count(),1,'paint an actual ball marker');
     assert.equal(await screen.locator('.gc-field-first').count(),1,'paint an actual first-down marker');
   }
   if(process.env.REVIEW_CHECK_VIEWS==='1'&&view==='spotlight'){
     assert.ok(await screen.locator('.gc-player-photo').count(),'verified leader has a real action or cutout photo');
     if(scenario==='defensive-spotlight')assert.ok(await screen.locator('.gc-player-cutout img').count(),'use the true verified player cutout over the stadium');
   }
   const observed=await screen.getAttribute('data-view');
   if(process.env.REVIEW_CHECK_VIEWS==='1'&&scenario!=='upcoming')assert.equal(observed,view,scenario+' @ '+label);
   const result=await within(page);
   assert.ok(result.visible&&result.r[0]>=-1&&result.r[1]>=-1&&result.r[2]<=w+1&&result.r[3]<=h+1,JSON.stringify({label,scenario,view,observed,result}));
   assert.ok(result.document[0]<=w+1&&result.document[1]<=h+1,JSON.stringify({label,scenario,view,result}));
   assert.deepEqual(result.spill,[],JSON.stringify({label,scenario,view,result}));
   if(logoDir&&scenario!=='upcoming')assert.ok(result.logos.length===2&&result.logos.every(([px,fit])=>px>0&&fit==='contain'),JSON.stringify({label,scenario,result}));
   if(output)await page.screenshot({path:path.join(output,label+'-'+view+'-'+scenario+'.jpg'),type:'jpeg',quality:86,animations:'disabled'});
  }
  console.log('PASS '+scenario+' / '+view+' at '+dimensions.map(([_,w,h])=>w+'×'+h).join(', '));
 }
 await page.setViewportSize({width:1280,height:720});
 data=fixtures('offense');await go();await screen.waitFor();
 const host=await ctx.newPage();await host.goto(origin+'/byu/');
 await host.waitForSelector('#gameCenterHost .gc-board');
 const send=(action,extra)=>host.evaluate(([a,x])=>ByuDirector.hostCommand(a,x),[action,extra]);
 await host.evaluate(()=>{window.testGuest=new BroadcastChannel('horst-byu-director-local-v2');window.mockActivity=kind=>testGuest.postMessage({type:'activity',id:'test-live-guest',source:'simulated-guest',name:'Test guest',kind,score:0,seconds:12,duration:15});mockActivity('Cosmo Run')});
 await page.waitForTimeout(450);
 assert.equal(await screen.count(),1,'Guest must not steal live board');
 await send('next',{});await page.waitForSelector('.arcade-spectator');
 await page.evaluate(()=>window.reviewOffset=31000);
 await screen.waitFor();
 await send('cue',{key:'first',config:{duration:1,sound:'none',capture:false,replay:false,returnTo:'activity'}});
 await screen.waitFor({state:'detached'});
 await screen.waitFor();
 data=fixtures('score-update');await page.evaluate(()=>ByuGameCenter.refresh());
 await page.waitForFunction(()=>ByuGameCenter.snapshot()?.score?.byu==='24'&&document.querySelector('#scene .gc-club-byu .gc-points')?.textContent==='24');
 assert.equal(await screen.count(),1,'Score change must never trigger a celebration');
 delayed=true;await page.evaluate(()=>ByuGameCenter.refresh());
 await page.waitForFunction(()=>ByuGameCenter.snapshot()?.error&&document.querySelector('#scene .gc-board')?.dataset.health==='delayed');
 assert.equal(await screen.count(),1);
 assert.match(await screen.innerText(),/24/,'Retain real last-known score when feed fails');
 assert.match(await screen.innerText(),/delay|retry|last known|stale/i);
 assert.deepEqual(errors,[]);
 console.log('PASS actual projector and host entry points: guest hold and timed override, manual cue returns to live board, ESPN score change does not fire cue, delayed feed retains last known score.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
