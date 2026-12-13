/* Uses only the offline stadium rehearsal server. */
const assert = require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM,
    args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  try{
    const ctx=await browser.newContext({viewport:{width:1600,height:900}});
    const url='http://127.0.0.1:8742';
    await ctx.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
    await ctx.addInitScript(()=>{
      if(location.search.includes('look=archive')){
        localStorage.setItem('byu-cue-settings-v1',JSON.stringify({victory:{look:'alternate'}}));
      }
    });
    const host=await ctx.newPage(),tv=await ctx.newPage();
    await host.goto(url+'/byu/?look=archive');
    await tv.goto(url+'/byu/projector/');
    const victory=host.getByRole('button',{name:'COUGARS WIN!',exact:true});
    const frame=tv.locator('.br-alt[data-composition=field-rush]');
    await victory.click();
    await frame.waitFor();
    await frame.locator('.br-alt-image').evaluate(img=>img.decode());
    await tv.waitForFunction(()=>[...document.querySelectorAll('#screen audio')].some(a=>!a.paused&&a.src.includes('victory')));
    assert.match(await frame.locator('img.br-alt-image').getAttribute('src'),/2009-rivalry-field-rush\.webp/);
    assert.match(await frame.locator('.br-alt-foot').innerText(),/2009.*qbac07/is);
    assert.equal(await tv.locator('.replay-lane,.youtube-jumbotron').count(),0);
    assert.equal(await host.evaluate(()=>ByuArchiveReplays.defaultCommand('victory',{...ByuCueSettings.get('victory'),look:'primary'}).key),'customrplwin1clipx');
    assert.equal(await host.evaluate(()=>ByuArchiveReplays.defaultCommand('victory',{...ByuCueSettings.get('victory'),youtubeId:'Icd83RPhMQk'})),null);
    await tv.waitForTimeout(800);
    for(const [suffix,width,height] of [['projector',1600,900],['phone',393,852]]){
      await tv.setViewportSize({width,height});
      const bounds=await frame.evaluate(el=>{
        const frame=el.getBoundingClientRect(),headline=el.querySelector('h1').getBoundingClientRect(),credit=el.querySelector('.br-alt-credit').getBoundingClientRect();
        return {fits:headline.left>=frame.left&&headline.right<=frame.right&&headline.bottom<=frame.bottom,credit:credit.width};
      });
      assert.ok(bounds.fits&&bounds.credit>0,suffix+' headline and credit');
      if(process.env.VICTORY_REVIEW_DIR)await tv.screenshot({type:'jpeg',quality:87,path:process.env.VICTORY_REVIEW_DIR+'/Victory Edition - '+suffix+'.jpg'});
    }
    await host.getByRole('button',{name:'Stop effects',exact:true}).click();
    await frame.waitFor({state:'detached'});
    const page=await ctx.newPage();
    await page.goto(url+'/byu/celebration-looks-credits.html');
    await page.getByText(/Postgame \(2009\)/).waitFor();
    console.log('PASS: one-tap photo-led Victory, stadium audio, real credits, legacy video, explicit assignment, Stop and phone/TV layouts.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
