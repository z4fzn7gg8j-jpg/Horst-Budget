/* Start serve-rehearsal.py first. Requires Playwright and Chromium.
   All requests outside the isolated local origin are blocked. */
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const site = new URL(process.env.REVIEW_SITE || 'http://127.0.0.1:8742');
assert.equal(site.protocol,'http:');
assert.ok(['127.0.0.1','localhost'].includes(site.hostname));
const shots = process.env.REVIEW_SCREENSHOTS;
if(shots) fs.mkdirSync(shots,{recursive:true});
const KEY='customyclapchantbx';
const CLAP='/byu/assets/pressbox/y-clap.mp3';
const CLAP_ASSET=CLAP+'?v=repeat-rhythm-1';

async function main(){
 const browser = await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const errors=[];
 try {
  async function run({cloud=false,blocked=false,mobile=false}={}){
   const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1600,height:900},reducedMotion:mobile?'reduce':'no-preference'});
   const commands=[], acknowledgments=[];
   await ctx.addInitScript(()=>{
    const original=window.Audio;
    window.testPlayers=[];
    window.Audio=function(...args){const player=new original(...args);window.testPlayers.push(player);return player};
    window.Audio.prototype=original.prototype;
   });
   await ctx.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==site.origin)return route.abort();
    if(url.pathname==='/byu/relay-config.js'){
     const config={enabled:cloud,endpoint:new URL('/byu/mock-relay',site).href,publishableKey:'OFFLINE_ONLY'};
     return route.fulfill({contentType:'application/javascript',body:'window.BYU_RELAY_CONFIG='+JSON.stringify(config)});
    }
    if(url.pathname==='/byu/mock-relay'){
     const q=route.request().postDataJSON();
     if(q.op==='cloud_send'){
      const entry={id:commands.length+1,kind:'command',payload:q.payload};
      commands.push(entry);
      return route.fulfill({json:{id:entry.id}});
     }
     if(q.op==='cloud_poll')return route.fulfill({json:{messages:q.role==='projector'?commands.filter(m=>m.id>q.after):[]}});
     if(q.op==='cloud_ack'){
      acknowledgments.push(q);
      return route.fulfill({json:{ok:true}});
     }
     return route.fulfill({status:403,json:{error:'Disabled in test'}});
    }
    if(url.pathname==='/byu/api/connect')return route.fulfill({status:403,json:{error:'Disabled in test'}});
    if(url.pathname===CLAP&&blocked)return route.abort();
    return route.continue();
   });
   const jumbo=await ctx.newPage(),host=await ctx.newPage();
   for(const page of [jumbo,host])page.on('pageerror',error=>errors.push(error.message));
   await Promise.all([jumbo.goto(new URL('/byu/projector/',site).href),host.goto(new URL('/byu/?view=control',site).href)]);
   await jumbo.waitForSelector('#scene');
   assert.equal(await jumbo.locator('.yclap-stage').count(),0,'no idle visuals');
   assert.equal(await jumbo.evaluate(clap=>testPlayers.filter(p=>p.src.endsWith(clap)).every(p=>p.paused),CLAP_ASSET),true,'no idle audio');
   await host.getByRole('button',{name:'Y-Clap',exact:true}).click();
   await jumbo.waitForSelector('.yclap-stage[data-phase="ready"]',{timeout:3000});
   await jumbo.waitForSelector('.yclap-stage[data-phase="rhythm"]',{timeout:5500});
   if(!blocked){
    const measured=await jumbo.evaluate(clap=>{const player=testPlayers.find(p=>p.src.endsWith(clap));return {playing:!player.paused,time:player.currentTime}},CLAP_ASSET);
    assert.ok(measured.playing&&measured.time>=.38&&measured.time<2.12,'clap phase follows MP3 clock');
   }
   assert.deepEqual(await jumbo.locator('.yclap-group').evaluateAll(rows=>rows.map(row=>[...row.children].map(el=>el.dataset.hit))),Array.from({length:7},()=>['drum','drum','clap']));
   assert.equal(await jumbo.locator('.yclap-hint').textContent(),'DRUM • DRUM • CLAP');
   if(shots&&!blocked&&!cloud)await jumbo.screenshot({path:path.join(shots,'Y-Clap - Follow the beat.jpg'),type:'jpeg',quality:89});
   await jumbo.waitForSelector('.yclap-stage[data-phase="shout"]',{timeout:11500});
   assert.equal(await jumbo.locator('.yclap-call').textContent(),'COUGARS!');
   if(!blocked){
    const measured=await jumbo.evaluate(clap=>testPlayers.find(p=>p.src.endsWith(clap)).currentTime,CLAP_ASSET);
    assert.ok(measured>=9.58&&measured<10.8,'shout follows MP3 clock');
   }
   if(mobile) assert.equal(await jumbo.locator('.yclap-call').evaluate(el=>getComputedStyle(el).animationName),'none');
   if(cloud){
    const first=commands[0];
    assert.equal(first.payload.key,KEY);
    assert.equal(first.payload.config.sound,'none');
    assert.ok(acknowledgments.some(a=>a.ack===first.id&&!a.error),'configured cloud cue acknowledged locally');
    await host.getByRole('button',{name:'Normal billboard',exact:true}).click();
   }else if(blocked){
    await jumbo.waitForSelector('.yclap-stage',{state:'detached',timeout:5000}); // natural expiry
   }else{
    if(shots)await jumbo.screenshot({path:path.join(shots,'Y-Clap - Cougars.jpg'),type:'jpeg',quality:89});
    await host.getByRole('button',{name:'Stop effects',exact:true}).click();
   }
   await jumbo.waitForSelector('.yclap-stage',{state:'detached',timeout:3500});
   assert.equal(await jumbo.evaluate(clap=>testPlayers.filter(p=>p.src.endsWith(clap)).every(p=>p.paused),CLAP_ASSET),true);
   await jumbo.reload();
   await jumbo.waitForSelector('#scene');
   assert.equal(await jumbo.locator('.yclap-stage').count(),0,'reload does not replay opt-in audio');
   await ctx.close();
  }
  await Promise.all([run(),run({cloud:true}),run({blocked:true,mobile:true})]);
  assert.deepEqual(errors,[]);
  console.log('Y-Clap passed: local and configured relay (mock), audio clock, silent fallback/expiry, stop, reduced motion, and no idle or reload playback.');
 }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1});
