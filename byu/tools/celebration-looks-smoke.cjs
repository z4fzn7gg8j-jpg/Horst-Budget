/* Run against serve-rehearsal.py only. Requires local Playwright/Chromium. */
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'),path = require('node:path');
const site = new URL(process.env.REVIEW_SITE || 'http://127.0.0.1:8742');
assert.equal(site.protocol,'http:');
assert.ok(['127.0.0.1','localhost'].includes(site.hostname),'Never target a live site.');
const shots=process.env.REVIEW_SCREENSHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
async function main(){
 const browser=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const errors=[];
 try{
  const ctx=await browser.newContext({viewport:{width:1440,height:810},reducedMotion:'reduce'});
  await ctx.route('**/*',r=>new URL(r.request().url()).origin===site.origin?r.continue():r.abort('blockedbyclient'));
  const j=await ctx.newPage(),h=await ctx.newPage();
  for(const p of [j,h])p.on('pageerror',e=>errors.push(e.message));
  await Promise.all([j.goto(new URL('/byu/projector/',site).href),h.goto(new URL('/byu/settings/',site).href)]);
  await j.waitForSelector('#scene');
  await h.waitForSelector('.cue-card');
  const specs=await h.evaluate(()=>ByuBroadcast.keys.map(key=>({key,name:ByuBroadcast.alternateName(key),wire:ByuCueSettings.wireKey(key,'alternate')})));
  assert.equal(specs.length,14);
  assert.equal(new Set(specs.map(r=>r.name)).size,14);
  assert.equal(new Set(specs.map(r=>r.wire)).size,14);
  for(const r of specs) assert.match(r.wire,/^custom[a-z0-9]{12}$/);
  assert.equal(await h.evaluate(()=>ByuCueSettings.wireKey('touchdown','primary')),'touchdown');
  const layouts=new Set();
  async function cue(spec,alternate,graphic='rotate'){
   await j.evaluate(()=>window.lastLook=document.querySelector('.br-stage'));
   // Intentionally omit config.look to prove the receiver decodes the alias.
   await h.evaluate(([spec,alternate,graphic])=>ByuCloud.dispatch({action:'preview',key:alternate?spec.wire:spec.key,config:{graphic,sound:'none',animation:'none',lettering:'none'}}),[spec,alternate,graphic]);
   await j.waitForFunction(()=>{const el=document.querySelector('.br-stage');return el&&el!==lastLook},null,{timeout:3500});
   await j.locator('.br-image,.tm-photo').evaluate(async img=>{try{await img.decode()}catch{await img.decode()}});
   const data=await j.locator('.br-stage').evaluate(el=>{
    const title=el.querySelector('h1'),shot=el.querySelector('.br-image,.tm-photo');
    return {look:el.dataset.look,layout:el.dataset.composition,photo:shot.getAttribute('src'),width:shot.naturalWidth,size:getComputedStyle(title).fontSize,hero:el.querySelector('.br-hero image')?.getAttribute('href')||null};
   });
   assert.ok(data.width>0,spec.key+' missing image');
   assert.equal(data.look.startsWith('alt-'),alternate,spec.key);
   return data;
  }
  for(const spec of specs){
   const d=await cue(spec,true);
   layouts.add(d.layout);
   if(shots)await j.screenshot({path:path.join(shots,'alternate-'+spec.key+'.jpg'),type:'jpeg',quality:87});
  }
  assert.equal(layouts.size,14);
  const td=specs.find(x=>x.key==='touchdown');
  const original=await cue(td,false);
  assert.equal(original.look,'score','team touchdown has its own look; running Bear is reserved for his player cue');
  if(shots)await j.screenshot({path:path.join(shots,'original-touchdown.jpg'),type:'jpeg',quality:87});
  for(const {width,height} of [{width:390,height:844},{width:1024,height:768}]){
   await j.setViewportSize({width,height});
   for(const spec of specs){
    await cue(spec,true);
    const bounds=await j.locator('.br-stage').evaluate(el=>{
     const frame=el.getBoundingClientRect(),title=el.querySelector('h1').getBoundingClientRect();
     return {frame:[frame.left,frame.top,frame.right,frame.bottom],title:[title.left,title.top,title.right,title.bottom]};
    });
    assert.ok(bounds.title[0]>=bounds.frame[0]-1&&bounds.title[1]>=bounds.frame[1]-1&&bounds.title[2]<=bounds.frame[2]+1&&bounds.title[3]<=bounds.frame[3]+1,JSON.stringify({width,key:spec.key,bounds}));
   }
  }
  const assigned=await cue(td,true,'IMG_0834');
  assert.equal(assigned.photo,'/byu/assets/IMG_0834.webp');
  await j.setViewportSize({width:1440,height:810});

  // The user-visible Try/Save path is not just an internal renderer test.
  await h.evaluate(()=>localStorage.setItem('byu-cue-settings-v1',JSON.stringify({touchdown:{duration:17,sound:'none',graphic:'IMG_0834',animation:'none',lettering:'none',returnTo:'billboard',title:'TOUCHDOWN!',subtitle:'RISE AND SHOUT'}})));
  await h.reload();await h.waitForSelector('.cue-card');
  const before=await h.evaluate(()=>ByuCueSettings.get('touchdown'));
  const card=h.locator('.cue-card').filter({hasText:'TOUCHDOWN!'});
  await j.evaluate(()=>window.lastLook=document.querySelector('.br-stage'));
  await card.getByRole('button',{name:'Try alternate',exact:true}).click();
  await j.waitForFunction(()=>{const el=document.querySelector('.br-stage');return el?.dataset.look==='alt-touchdown'&&el!==lastLook});
  assert.equal((await h.evaluate(()=>ByuCueSettings.get('touchdown'))).look,'primary');
  await card.getByRole('button',{name:'Edit',exact:true}).click();
  await h.getByLabel('Celebration look').selectOption('alternate');
  assert.equal(await h.locator('#editGraphic').inputValue(),'IMG_0834');
  await h.getByRole('button',{name:'Save celebration',exact:true}).click();
  assert.deepEqual(await h.evaluate(()=>ByuCueSettings.get('touchdown')),{...before,look:'alternate'});
  await h.reload();await h.waitForSelector('.cue-card');
  assert.equal((await h.evaluate(()=>ByuCueSettings.get('touchdown'))).look,'alternate');
  const actualHost=await ctx.newPage();
  await actualHost.goto(new URL('/byu/?view=control',site).href);
  await j.evaluate(()=>window.lastLook=document.querySelector('.br-stage'));
  await actualHost.getByRole('button',{name:'TOUCHDOWN!',exact:true}).click();
  await j.waitForFunction(()=>{const el=document.querySelector('.br-stage');return el?.dataset.look==='alt-touchdown'&&el!==lastLook});
  await h.evaluate(()=>localStorage.setItem('byu-cue-settings-v1',JSON.stringify({touchdown:{look:'alternate',duration:27,sound:'customabcdefghijkl',videoKey:'custombcdefghijklm',videoMode:'muted',graphic:'IMG_0834',animation:'none',lettering:'none',returnTo:'billboard',title:'TOUCHDOWN!',subtitle:'RISE AND SHOUT'}})));
  await h.reload();await h.waitForSelector('.cue-card');
  const mediaBefore=await h.evaluate(()=>ByuCueSettings.get('touchdown'));
  await card.getByRole('button',{name:'Edit',exact:true}).click();
  await h.getByLabel('Celebration look').selectOption('primary');
  await h.getByRole('button',{name:'Save celebration',exact:true}).click();
  assert.deepEqual(await h.evaluate(()=>ByuCueSettings.get('touchdown')),{...mediaBefore,look:'primary'});
  await ctx.close();

  // Validate existing configured cloud path with intercepted loopback requests.
  // Strip config.look just as the deployed cueConfig allowlist does.
  const cloud=await browser.newContext({viewport:{width:1440,height:810},reducedMotion:'reduce'});
  const messages=[],acks=[];
  await cloud.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin!==site.origin)return route.abort();
   if(url.pathname==='/byu/relay-config.js')return route.fulfill({contentType:'application/javascript',body:'window.BYU_RELAY_CONFIG='+JSON.stringify({enabled:true,endpoint:new URL('/byu/mock-looks',site).href,publishableKey:'TEST_ONLY'})});
   if(url.pathname==='/byu/api/connect')return route.fulfill({status:403,json:{error:'Offline-only fixture'}});
   if(url.pathname==='/byu/mock-looks'){
    const req=route.request().postDataJSON();
    if(req.op==='cloud_send'){
     const {look,...config}=req.payload.config||{};
     const msg={id:messages.length+1,kind:'command',payload:{...req.payload,config}};
     messages.push(msg);return route.fulfill({json:{id:msg.id}});
    }
    if(req.op==='cloud_poll')return route.fulfill({json:{messages:req.role==='projector'?messages.filter(msg=>msg.id>req.after):[]}});
    if(req.op==='cloud_ack'){acks.push(req);return route.fulfill({json:{ok:true}})}
    return route.fulfill({status:403,json:{error:'Offline-only fixture'}});
   }
   return route.continue();
  });
  const cj=await cloud.newPage(),ch=await cloud.newPage();
  for(const p of [cj,ch])p.on('pageerror',e=>errors.push(e.message));
  await Promise.all([cj.goto(new URL('/byu/projector/',site).href),ch.goto(new URL('/byu/settings/',site).href)]);
  await cj.waitForSelector('#scene');
  await ch.waitForSelector('.cue-card');
  await ch.evaluate(()=>ByuCloud.dispatch({action:'cue',key:ByuCueSettings.wireKey('interception','alternate'),config:{look:'alternate',duration:4,sound:'none',capture:false,replay:false}}));
  await cj.waitForSelector('.br-stage[data-look="alt-interception"]',{timeout:3000});
  assert.equal(messages[0].payload.key,ByuWireKey(specs,'interception'));
  assert.equal(messages[0].payload.config.duration,4);
  await cj.waitForSelector('.br-alt',{state:'detached',timeout:6000});
  assert.ok(acks.some(a=>a.ack===messages[0].id&&!a.error));
  await cloud.close();
  assert.deepEqual(errors,[]);
  console.log('Celebration looks passed: 14 alternate layouts, original running Bear, TV/iPad/iPhone layout checks, photo override, editor preview/save, and compatible loopback relay.');
 }finally{await browser.close()}
}
function ByuWireKey(specs,k){return specs.find(s=>s.key===k).wire}
main().catch(e=>{console.error(e);process.exitCode=1});
