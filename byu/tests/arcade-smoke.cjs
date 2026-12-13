/* Run from repo root with Playwright + Chromium installed:
   CHROMIUM=/path/to/chromium ARCADE_SCREENSHOTS=/tmp/arcade-preview node byu/tests/arcade-smoke.cjs
   All HTTP calls are intercepted; neither Netlify nor Supabase is contacted.
*/
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = 'https://localhost';
const posts = [];
const queue = [];
const cloud = [];
const scores = [];
let guestPaused=false,holdScore=false,withoutDirect=false;
const members = new Set();
const guests = new Map();
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.json':'application/json','.mp4':'video/mp4','.svg':'image/svg+xml'};
const respond = (route, json) => route.fulfill({status:200,json});
const pub = (kind, payload, to, from_id) => queue.push({id:queue.length+1,kind,payload,from_id,to,created_at:new Date().toISOString()});
const errors=[];
const pngs=process.env.ARCADE_SCREENSHOTS;
const save=(page,name)=>pngs?page.screenshot({path:path.join(pngs,name+'.png')}):Promise.resolve();

async function routes(ctx){
 await ctx.route('**/*',async route=>{
  const req=route.request(), url = new URL(req.url());
  if(url.origin!==base)return route.abort();
  if(url.pathname==='/relay'){
   const b = req.postDataJSON(), g=guests.get(b.token);
   posts.push({op:b.op,kind:b.kind,game:b.payload?.kind,state:!!b.payload?.gameState});
   if(g&&(guestPaused||b.op==='score'&&holdScore))return route.fulfill({status:503,json:{error:'Test network unavailable'}});

   if(b.op==='join'){
    const member=require('node:crypto').randomUUID();members.add(member);const token='guest-'+member;guests.set(token,member);
    return respond(route,{sid:'projector',member,token})
   }
   if(b.op==='poll')return respond(route,{messages:queue.filter(r=>r.id>b.after&&r.to===(g||b.token)),chat:[]});
   if(b.op==='cloud_poll')return respond(route,{messages:b.role==='projector'?cloud.filter(r=>r.id>b.after):[]});
   if(b.op==='cloud_send'){
    const id=cloud.length+1;
    cloud.push({id,kind:'command',payload:b.payload,created_at:new Date().toISOString()});
    return respond(route,{id});
   }
   if(b.op==='scores')return respond(route,{today:scores,all:scores});
   if(b.op==='score'){scores.push({nickname:b.payload.name,game:b.payload.kind,duration:b.payload.duration,score:b.payload.score});return respond(route,{ok:true})}
   if(b.op==='send'){
    if(g&&['activity','leave'].includes(b.kind))pub(b.kind,{...b.payload,member:g},'projector',g);
    if(g&&b.kind==='signal'&&!withoutDirect)pub(b.kind,{description:b.payload.description},'projector',g);
    if(b.token==='projector'&&b.kind==='signal'&&members.has(b.payload.target))pub(b.kind,{description:b.payload.description},b.payload.target,'projector');
    return respond(route,{ok:true})
   }
   return respond(route,{ok:true})
  }
  if(url.pathname==='/byu/api/connect')return respond(route,{sid:'projector',token:req.postDataJSON().role,invite:'invitation'});
  if(url.pathname==='/byu/relay-config.js')return route.fulfill({status:200,contentType:'text/javascript',body:"window.BYU_RELAY_CONFIG={enabled:true,endpoint:'/relay',publishableKey:'test-only'}"});
  if(!url.pathname.startsWith('/byu/'))return route.abort();
  const file=path.resolve('.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(path.resolve('byu')+path.sep)||!fs.existsSync(file))return route.abort();
  return route.fulfill({status:200,path:file,contentType:mime[path.extname(file)]||'application/octet-stream'})
 })
 ctx.on('page', page=>page.on('pageerror',error=>errors.push(error.message)));
}
async function main(browser, engine){
 const phone=await browser.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true});
 await routes(phone);
 const tv=await browser.newContext({viewport:{width:1920,height:1080}});
 await routes(tv);
 const desktop=await tv.newPage();
 const ipad=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
 await routes(ipad);
 const practice=await phone.newPage(), guest=await phone.newPage(), projector=await tv.newPage(), tablet=await ipad.newPage();
 await practice.goto(base+'/byu/?view=projector&arcade=1');
 assert.equal(await practice.locator('h2').textContent(),'Cosmo Arcade');
 for(const [label, selector] of [['Cosmo Run','.arcade-jump'],['End Zone Dash','.arcade-left'],['Cougar Tail Chase','.arcade-up']]){
  await practice.getByRole('button',{name:label,exact:true}).click();
  await practice.locator('#gameScore').getByText('SCORE').waitFor();
  await practice.locator(selector).tap();
  assert.equal(await practice.locator('#board').getAttribute('width'),'1280');
  const sizes=await practice.evaluate(()=>[document.documentElement.clientWidth,document.documentElement.scrollWidth]);
  assert.ok(sizes[1]<=sizes[0], 'phone overflows horizontally');
  await save(practice,'arcade-phone-'+label.toLowerCase().replaceAll(' ','-'));
  await practice.locator('#arcadeExit').click();
 }
 await desktop.goto(base+'/byu/?arcade=1');
 await desktop.getByRole('button',{name:'Cosmo Run',exact:true}).click();
 assert.equal(await desktop.evaluate(()=>document.activeElement.id),'board');
 await desktop.keyboard.press('ArrowUp');
 await desktop.keyboard.press('Escape');
 assert.equal(await desktop.locator('h2').textContent(),'Cosmo Arcade');
 await desktop.close();
 assert.equal(posts.length,0,'practice must not contact the relay');
 await tablet.goto(base+'/byu/?arcade=1');
 await tablet.getByRole('button',{name:'End Zone Dash'}).tap();
 await tablet.locator('#gameScore').getByText('SCORE').waitFor();
 assert.equal(await tablet.locator('#arcadeSprint').evaluate(m=>String(m.value)), '100');
 await tablet.getByRole('button',{name:'Sprint',exact:true}).tap();
 await tablet.waitForFunction(()=>document.querySelector('#arcadeSprint')?.value<100);
 await tablet.getByText('RECHARGING',{exact:true}).waitFor();
 await save(tablet,'arcade-ipad-dash');
 await tablet.close();
 const oldId=require('node:crypto').randomUUID(),oldMember=require('node:crypto').randomUUID();
 pub('activity',{id:oldId,kind:'Cosmo Run',name:'GhostRound',member:oldMember,score:99,seconds:6,gameState:{mode:'run',tick:81,py:250,vy:0,obstacles:[]}},'projector',oldMember);
 queue.at(-1).created_at=new Date(Date.now()-80000).toISOString();
 await projector.goto(base+'/byu/?view=projector');
 await projector.waitForFunction(()=>window.ByuRelay.ready());
 assert.equal(await projector.getByText('GhostRound').count(),0);

 await guest.goto(base+'/byu/?view=guest#invite=invitation');
 await guest.waitForFunction(()=>window.ByuRelay.ready());
 await guest.locator('#guestName').fill('CougarTest');
 await guest.getByRole('button',{name:'Cosmo Run',exact:true}).click();
 await projector.locator('#spectatorGame').waitFor({timeout:9000});
 await projector.waitForFunction(()=>document.querySelector('#spectatorInfo')?.textContent.startsWith('SCORE'), {timeout:9000});
 const canvas=projector.locator('#spectatorGame');
 const pixel=await canvas.evaluate(c=>Array.from(c.getContext('2d').getImageData(480,175,1,1).data));
 assert.equal(pixel[3],255,'jumbotron canvas has rendered content');
 assert.ok(posts.some(p=>p.state&&p.game==='Cosmo Run'),'state reaches relay fallback');
 // Simulate an interrupted score write while keeping the local game and final result visible.
 holdScore=true;
 await guest.getByRole('button',{name:'Play again'}).waitFor({timeout:10000});
 await projector.getByText(/FINAL SCORE/).waitFor({timeout:9000});
 assert.equal(scores.length,0);
 assert.match(await guest.locator('[data-arcade-connection]').textContent(),/Score saved on this phone/);
 holdScore=false;
 await guest.getByText('Score saved to stadium leaderboard.').waitFor({timeout:9000});
 assert.equal(scores.at(-1)?.game,'Cosmo Run');
 assert.equal(scores.length,1,'retry produces only one score');
 await save(projector,'arcade-tv-final');
 await guest.getByRole('button',{name:'Play again'}).click();
 await guest.locator('#gameScore').getByText('SCORE').waitFor();
 await guest.locator('#arcadeExit').click();
 withoutDirect=true;
 await guest.getByRole('button',{name:'End Zone Dash',exact:true}).click();
 await projector.getByText(/END ZONE DASH • CougarTest/).waitFor({timeout:9000});
 await projector.locator('#spectatorGame').waitFor();
 await projector.waitForFunction(()=>/ • (?:[1-5]?[0-9])s$/.test(document.querySelector('#spectatorInfo')?.textContent||''));
 await save(projector,'arcade-tv-live-dash');
 guestPaused=true;
 await guest.getByText('Reconnecting to TV. Keep playing on this phone.').waitFor({timeout:9000});
 await projector.getByText('RECONNECTING TO LIVE PLAY • LAST FRAME').waitFor({timeout:9000});
 guestPaused=false;
 await guest.getByText('Stadium connected',{exact:true}).waitFor({timeout:9000});
 await projector.waitForFunction(()=>/^SCORE/.test(document.querySelector('#spectatorInfo')?.textContent||''));
 await projector.reload();
 await projector.getByText(/END ZONE DASH • CougarTest/).waitFor({timeout:9000});
 await projector.locator('#spectatorGame').waitFor();
 assert.equal(await projector.getByText('GhostRound').count(),0);
 const host=await ipad.newPage();
 await host.goto(base+'/byu/?view=control');
 await host.getByText('Game Modes',{exact:true}).click();
 const gameButton=host.getByRole('button',{name:'Kickoff',exact:true});
 await gameButton.tap();
 await projector.locator('#spectatorGame').waitFor({state:'detached'});
 await projector.locator('#scene').getByText('RISE & SHOUT',{exact:true}).waitFor();
 await projector.locator('.joinQR').waitFor({state:'hidden'});
 const seconds=Number((await guest.locator('#gameScore span').last().textContent()).replace('s',''));
 await guest.waitForFunction(before=>Number(document.querySelector('#gameScore span:last-child')?.textContent?.replace('s',''))<=before-2,seconds);
 assert.equal(await projector.locator('#spectatorGame').count(),0,'guest snapshots must not interrupt Kickoff');
 assert.equal(await guest.locator('#board').count(),1,'quiet TV must not close gameplay on the phone');
 await host.evaluate(()=>ByuDirector.cue('scoreboard'));
 await projector.getByText(/END ZONE DASH • CougarTest/).waitFor({timeout:9000});
 await projector.locator('#spectatorGame').waitFor();
 const tvSeconds=await projector.locator('#spectatorInfo').textContent();
 assert.match(tvSeconds,/^SCORE /);
 assert.ok(Number(tvSeconds.match(/(\d+)s$/)[1])<=seconds-1,'TV resumed a current snapshot, not a stale game');
 assert.deepEqual(cloud.slice(-2).map(x=>[x.payload.action,x.payload.key??null,x.payload.value]),[['cue','kickoff',true],['cue','scoreboard',undefined]]);
 await save(projector,'arcade-tv-after-timeout');
 await guest.locator('#arcadeExit').click();
 await projector.locator('#spectatorGame').waitFor({state:'detached'});
 await projector.locator('.joinQR').waitFor({state:'visible'});
 await gameButton.tap();
 await projector.locator('.joinQR').waitFor({state:'hidden'});
 const tabletGuest=await ipad.newPage();
 await tabletGuest.goto(base+'/byu/?view=guest#invite=invitation');
 await tabletGuest.waitForFunction(()=>window.ByuRelay.ready());
 await tabletGuest.locator('#guestName').fill('TabletCoug');
 await tabletGuest.getByRole('button',{name:'End Zone Dash',exact:true}).tap();
 await tabletGuest.locator('#gameScore').getByText('SCORE').waitFor();
 assert.equal(await projector.locator('#spectatorGame').count(),0,'new iPad round stays off the TV during the live game');
 await host.evaluate(()=>ByuDirector.cue('scoreboard'));
 await projector.getByText(/END ZONE DASH • TabletCoug/).waitFor({timeout:9000});
 await projector.locator('#spectatorGame').waitFor();
 await tabletGuest.locator('#arcadeExit').tap();
 await projector.locator('#spectatorGame').waitFor({state:'detached'});
 await guest.getByRole('button',{name:'Cougar Tail Chase',exact:true}).click();
 await projector.getByText(/COUGAR TAIL CHASE • CougarTest/).waitFor({timeout:9000});
 await projector.locator('#spectatorGame').waitFor();
 await guest.locator('#arcadeExit').click();
 assert.deepEqual(errors,[]);
 await phone.close();await tv.close();await ipad.close();
 console.log(engine+': passed phone practice (all 3), isolated iPad practice, mocked guest-to-projector live snapshots (all 3), final and retry, leaderboard retry, stale history ignored, loss/reconnect/reload with direct channel blocked, keyboard Escape, phone and iPad gameplay during Kickoff and Scoreboard, no live network');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{await main(browser,'Chromium')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
