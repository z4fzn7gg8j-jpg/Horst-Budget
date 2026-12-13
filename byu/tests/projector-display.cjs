/* Serve with byu/tools/serve-rehearsal.py; does not touch the remote relay. */
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const base = 'http://127.0.0.1:8742';
(async () => {
  const browser = await chromium.launch({executablePath: process.env.REVIEW_CHROMIUM, args:['--no-sandbox']});
  try {
    for (const path of ['native', 'missing', 'denied']) {
      const ctx = await browser.newContext({viewport:path === 'native' ? {width:1600,height:900} : {width:393,height:852},hasTouch:path!=='native'});
      await ctx.route('**/*', r => r.request().url().startsWith(base+'/') ? r.continue() : r.abort());
      await ctx.addInitScript(path => {
        window.projectorLocks = 0;
        window.projectorReleases = 0;
        Object.defineProperty(navigator, 'wakeLock', {value:{
          request: async () => {
            window.projectorLocks++;
            const token = new EventTarget();
            token.release = async () => {
              window.projectorReleases++;
              token.dispatchEvent(new Event('release'));
            };
            return token;
          }
        }});
        if (path === 'missing') {
          Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined});
          Object.defineProperty(Element.prototype,'webkitRequestFullscreen',{value:undefined});
        } else if (path === 'denied') {
          Object.defineProperty(Element.prototype,'requestFullscreen',{value:() => Promise.reject(new DOMException('Denied'))});
        }
      },path);
      const host = await ctx.newPage(), tv = await ctx.newPage();
      await Promise.all([host.goto(base+'/byu/'),tv.goto(base+'/byu/projector/')]);
      await tv.waitForFunction(() => projectorLocks === 1);
      await tv.evaluate(() => {
        window.primed = 0;
        const unlock = ByuSoundboard.unlock;
        ByuSoundboard.unlock = (...args) => {window.primed++; return unlock(...args);};
      });
      await tv.getByRole('button',{name:'Fullscreen',exact:true}).click();
      await tv.waitForFunction(() => primed === 1);
      if(path === 'native'){
        await tv.waitForFunction(() => !!document.fullscreenElement);
        assert.equal(await tv.locator('#fullscreenTools').isVisible(),false);
      } else {
        await tv.getByRole('button',{name:'Exit presentation'}).waitFor();
        assert.equal(await tv.locator('#screen').evaluate(el=>el.getBoundingClientRect().height),852);
      }
      // The same one-tap cue still arrives from the host while in either mode.
      await host.getByRole('button',{name:'BLOCKED KICK!',exact:true}).click();
      await tv.locator('.br-stage').waitFor();
      assert.match(await tv.locator('.br-stage').textContent(),/BLOCKED/i);
      if (path === 'denied' && process.env.PROJECTOR_REVIEW_SHOT) {
        await tv.screenshot({path:process.env.PROJECTOR_REVIEW_SHOT,type:'jpeg',quality:88,animations:'disabled'});
      }
      if(path === 'native'){
        await tv.evaluate(() => document.exitFullscreen());
      } else if(path === 'missing'){
        await tv.keyboard.press('Escape');
      } else {
        await tv.getByRole('button',{name:'Exit presentation'}).click();
      }
      await tv.getByRole('button',{name:'Fullscreen',exact:true}).waitFor();
      await tv.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
      await tv.waitForFunction(() => projectorReleases === 1);
      await tv.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
      await tv.waitForFunction(() => projectorLocks === 2);
      assert.equal(await tv.evaluate(() => primed),1,'leaving presentation does not replay the audio unlock');
      await ctx.close();
    }
    console.log('PASS native fullscreen, missing/denied fallback, one-tap audio priming, host cue, wake-lock restore and exit.');
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
