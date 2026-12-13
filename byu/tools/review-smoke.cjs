/* Local-only review fixture. Needs Playwright and a local Chromium binary.
   Start byu/tools/serve-rehearsal.py from repo root. It does NOT need a backend. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const site = new URL(process.env.REVIEW_SITE || 'http://127.0.0.1:8742');
const baseline = process.env.REVIEW_BASELINE ? new URL(process.env.REVIEW_BASELINE) : null;
const shots = process.env.REVIEW_SCREENSHOTS;
for (const address of [site, baseline].filter(Boolean)) {
  assert.equal(address.protocol, 'http:');
  assert.ok(['127.0.0.1','localhost'].includes(address.hostname), 'Run only against an isolated local static server.');
}
async function main(){
  if (shots) fs.mkdirSync(shots,{recursive:true});
  const browser = await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM || undefined,
    args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
  const errors = [];
  async function context(viewport, touch=false) {
    const ctx = await browser.newContext({viewport,hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
    // Route away from live API, relay, analytics, and third-party embeds.
    await ctx.route('**/*', route => {
      const url = new URL(route.request().url());
      if (![site.origin,baseline?.origin].includes(url.origin)) return route.abort('blockedbyclient');
      if (url.pathname === '/byu/relay-config.js') return route.fulfill({contentType:'text/javascript',body:'window.BYU_RELAY_CONFIG=Object.freeze({enabled:false});'});
      return route.continue();
    });
    ctx.on('page',page=>page.on('pageerror',error=>errors.push(error.message)));
    return ctx;
  }
  async function ss(page,file){if(shots)await page.screenshot({path:path.join(shots,file+'.png'),animations:'disabled', timeout:6000});}
  try {
    const ipad = await context({width:1024,height:768},true);
    const host = await ipad.newPage();
    if (baseline) {
      await host.goto(new URL('/byu/',baseline).href);
      await host.locator('.live-cues button').first().waitFor();
      await ss(host,'01-host-before-ipad');
    }
    await host.goto(new URL('/byu/',site).href);
    await host.getByRole('heading',{name:'Game Day',exact:true}).waitFor();
    assert.ok(await host.locator('.live-cues button').count() >= 3);
    await host.getByText('Game day modes',{exact:false}).first().click();
    await host.getByRole('button',{name:'Halftime',exact:true}).waitFor();
    await host.getByText('Game day modes',{exact:false}).first().click();
    await host.evaluate(() => scrollTo(0,0));
    await ss(host,'02-host-after-ipad');
    const localJumbo = await ipad.newPage();
    await localJumbo.goto(new URL('/byu/projector/',site).href);
    await localJumbo.locator('#stadiumChat').waitFor();
    await host.getByText('Live stadium chat',{exact:true}).first().click();
    await host.getByRole('textbox',{name:'Chat message'}).fill('Offline verification');
    await host.getByRole('button',{name:'Send',exact:true}).click();
    await host.getByText('Sent to local tabs only.').waitFor();
    await localJumbo.getByText('Offline verification',{exact:false}).waitFor();
    const cueEditor = await ipad.newPage();
    await cueEditor.goto(new URL('/byu/settings/',site).href);
    const touchCard = cueEditor.locator('.cue-card').filter({hasText:'TOUCHDOWN!'}).first();
    await touchCard.getByRole('button',{name:'Preview',exact:true}).click();
    await cueEditor.getByText('Preview sent to local jumbotron tabs.').waitFor();
    await localJumbo.locator('.br-stage').waitFor();
    await touchCard.getByRole('button',{name:'Edit',exact:true}).click();
    assert.equal(await cueEditor.locator('#editSound').inputValue(),'touchdown');
    const halt = await ipad.newPage();
    await halt.goto(new URL('/byu/',site).href);
    await halt.getByRole('button',{name:'Stop effects',exact:true}).click();
    await localJumbo.locator('.br-stage').waitFor({state:'detached'});
    const phone = await context({width:390,height:844},true);
    const guest = await phone.newPage();
    await guest.goto(new URL('/byu/join/',site).href);
    await guest.getByRole('heading',{name:'Cosmo Arcade',exact:true}).waitFor();
    assert.equal(await guest.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await ss(guest,'03-guest-iphone');
    await guest.getByRole('link',{name:'Explore the Stadium Archive'}).click();
    await guest.getByRole('heading',{name:'Below the Wasatch'}).waitFor();
    await guest.getByRole('button',{name:'Next photo'}).click();
    await guest.getByRole('heading',{name:'Inside the huddle'}).waitFor();
    assert.equal(await guest.getByRole('link',{name:'CC BY-SA 2.0'}).getAttribute('href'),'https://creativecommons.org/licenses/by-sa/2.0/');
    await guest.keyboard.press('ArrowLeft');
    await guest.getByRole('heading',{name:'Below the Wasatch'}).waitFor();
    assert.equal(await guest.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    const image = guest.locator('#archivePhoto');
    await image.evaluate(img=>img.decode());
    await ss(guest,'04-archive-iphone');
    assert.equal(await guest.locator('#archiveRail button').count(),13);
    await guest.getByRole('button',{name:'Cosmo on parade',exact:true}).click();
    await guest.getByRole('heading',{name:'Cosmo on parade'}).waitFor();
    assert.match(await guest.getByRole('link',{name:'Public domain',exact:true}).getAttribute('href'),/CosmoAtTheParade.jpg#Licensing$/);
    await guest.getByRole('button',{name:'Before the first note',exact:true}).click();
    await guest.getByRole('heading',{name:'Before the first note'}).waitFor();
    await image.evaluate(img=>img.decode());
    await guest.getByText('Sound check · original stadium cues').click();
    const audio = await guest.locator('audio').evaluateAll(async els => {
      const loaded=[];
      for(const el of els){
        await el.play(); await new Promise(resolve=>setTimeout(resolve,90));
        loaded.push({ duration:el.duration, currentTime:el.currentTime });
      }
      return {loaded,active:els.filter(x=>!x.paused).length};
    });
    assert.equal(audio.active,1);
    assert.ok(audio.loaded.every(x=>Number.isFinite(x.duration)&&x.currentTime>0));
    // Import takes an explicit click, is idempotent, and never changes cue selections.
    const av = await ipad.newPage();
    await av.goto(new URL('/byu/av/',site).href);
    const soundPack = av.getByRole('button',{name:'Add stadium celebration sounds'});
    await soundPack.click();
    await av.getByText('8 sounds saved on this browser. Nothing has been assigned.').waitFor();
    await soundPack.click();
    await av.waitForFunction(()=>ByuAV.catalog().length===8);
    await av.getByText('8 sounds saved on this browser. Nothing has been assigned.').waitFor();
    assert.equal(await av.evaluate(()=>ByuCueSettings.get('touchdown').sound),'touchdown');
    const media = await av.evaluate(async()=>{
      const chosen=ByuAV.catalog().find(x=>x.name.includes('End Zone Roar'));
      const open=indexedDB.open('horst-byu-av-library-v1',1);
      const db=await new Promise((resolve,reject)=>{open.onsuccess=()=>resolve(open.result);open.onerror=reject;});
      const fakeId='3452d0d5-f6d2-4b58-86a7-bc588db19332';
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('items','readwrite'), store=tx.objectStore('items'), lookup=store.get(chosen.id);
        lookup.onsuccess=()=>store.put({...lookup.result,cloudId:fakeId,cloudExpires:Date.now()+600000});
        tx.oncomplete=resolve;tx.onerror=reject;
      });
      db.close();
      const settings={action:'cue',key:'touchdown',config:{youtubeId:'abcdefghijk',sound:chosen.id,videoMode:'muted'}};
      return {chosen:chosen.id,muted:(await ByuAV.prepareCommand(settings)).config,
        audible:(await ByuAV.prepareCommand({...settings,config:{...settings.config,videoMode:'av'}})).config};
    });
    assert.equal(media.muted.sound,media.chosen);
    assert.equal(media.muted.mediaRefs.length,1);
    assert.equal(media.audible.sound,'none');
    assert.deepEqual(media.audible.mediaRefs,[]);
    const tv = await context({width:1920,height:1080});
    const jumbo = await tv.newPage();
    await jumbo.goto(new URL('/byu/projector/',site).href);
    await jumbo.locator('#screen').waitFor();
    assert.equal(await jumbo.locator('#screen').evaluate(el=>el.getBoundingClientRect().width),1920);
    const spoilerPolicy = await jumbo.evaluate(()=>{
      ByuModes.setFeed({at:Date.now(),score:{byu:'31',other:'28',opp:'IND',status:'4TH'},stats:[]});
      ByuModes.render('normal');
      const quiet=!document.querySelector('.mode-score');
      ByuModes.render('stats');
      const explicit=document.querySelector('.mode-score')?.textContent.includes('31');
      ByuModes.render('normal');
      return {quiet,explicit};
    });
    assert.deepEqual(spoilerPolicy,{quiet:true,explicit:true});
    await ss(jumbo,'05-jumbotron-tv-standby');
    assert.deepEqual(errors,[]);
    console.log('PASS: iPad host modules and offline chat delivery; iPhone guest and archive layout, controls, licensing and audio; opt-in sound pack and muted video music handoff; TV standby; no uncaught JS errors.');
  } finally { await browser.close(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
