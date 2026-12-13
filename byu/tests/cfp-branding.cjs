/* Local-only regressions for the CFP asset and the first projector pregame slide. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const VECTOR='/byu/assets/pressbox/playoff/cfp-2026-dark.svg';
(async()=>{
 const url=process.env.CFP_TEST_URL||'http://127.0.0.1:8742';
 const browser=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM,args:['--no-sandbox']});
 try {
  for(const [width,height] of [[1180,640],[1024,620],[844,350],[390,700],[1920,1080]]){
    const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
    await ctx.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
    const p=await ctx.newPage();
    await p.goto(url+'/byu/?view=projector');
    const paths=await p.evaluate(async()=>{
      const badges=['opener','marquee','cue','cam'].map(pos=>ByuHouseIntro.playoffBadge(pos).querySelector('img'));
      const images=await Promise.all(badges.map(async i=>{await i.decode();return {location:new URL(i.src).pathname,aspect:i.naturalWidth/i.naturalHeight}}));
      const canvas=document.createElement('canvas');canvas.width=109;canvas.height=158;
      const paint=canvas.getContext('2d');paint.drawImage(badges[0],0,0);
      const pixels=paint.getImageData(0,0,109,158).data;
      const a=(x,y)=>pixels[4*(y*109+x)+3];
      let white=0,gold=0,clear=0;
      for(let i=0;i<pixels.length;i+=4){const [r,g,b]=pixels.slice(i,i+3);if(pixels[i+3]===0)clear++;if(pixels[i+3]>240&&r>245&&g>245&&b>245)white++;if(pixels[i+3]>240&&r>145&&g>95&&r-b>40)gold++;}
      return {images,corners:[a(0,0),a(108,0),a(0,157),a(108,157)],clear,white,gold,retired:[ByuHouseIntro.cleanPhoto('IMG_0829'),ByuHouseIntro.cleanPhoto('IMG_0830')]};
    });
    assert.ok(paths.images.every(i=>i.location===VECTOR&&Math.abs(i.aspect-109/158)<.01),JSON.stringify(paths));
    assert.deepEqual(paths.corners,[0,0,0,0]);
    assert.ok(paths.clear>8000&&paths.white>700&&paths.gold>500,JSON.stringify(paths));
    assert.deepEqual(paths.retired,['IMG_0821','IMG_0831']);
    await p.evaluate(()=>{ByuDirector.cue('pregame')});
    const slide=p.locator('.playoff-marquee');await slide.waitFor();
    const actual=await slide.evaluate(e=>{
      const h=e.querySelector('h1'),d=e.querySelector('.mode-dots');
      const rect=n=>n.getBoundingClientRect().toJSON();
      const row=n=>{const r=document.createRange();r.selectNodeContents(n);return [...r.getClientRects()].filter(x=>x.width>0).map(x=>x.toJSON());};
      return {label:h.getAttribute('aria-label'),scene:rect(document.getElementById('scene')),
          rows:[...h.querySelectorAll('span')].map(n=>[n.textContent,row(n)]),logo:rect(e.querySelector('.cfp-lockup')),dots:rect(d)};
    });
    assert.equal(actual.label,'PLAYOFF NIGHT');
    assert.deepEqual(actual.rows.map(([word,boxes])=>[word,boxes.length]),[['PLAYOFF',1],['NIGHT',1]]);
    assert.ok(actual.rows[0][1][0].top<actual.rows[1][1][0].top);
    assert.ok(actual.rows.every(([,b])=>b[0].right<=actual.scene.right+1 && !(b[0].top<actual.logo.bottom&&b[0].bottom>actual.logo.top&&b[0].right>actual.logo.left)),JSON.stringify(actual));
    assert.ok(actual.dots.bottom<=actual.scene.bottom+1,JSON.stringify(actual));
    const ribbonSafe=await p.locator('#screen .ribbon').evaluate(el=>{
      const button=document.getElementById('fullscreenButton').getBoundingClientRect();
      return [...el.querySelectorAll('span')].filter(n=>n.getBoundingClientRect().width).every(n=>n.getBoundingClientRect().right<=button.left);
    });
    assert.ok(ribbonSafe,'projector action must not overlap the ribbon text');
    if(process.env.CFP_TEST_SHOTS&&[1180,390,1920].includes(width))await p.screenshot({path:path.join(process.env.CFP_TEST_SHOTS,'CFP-Pregame-'+width+'.jpg'),quality:90});
    await ctx.close();
    console.log('PASS shared transparent CFP vector, photo aliases and Playoff Night '+width+'×'+height);
  }
  // Keep originals intact, and detect any accidental comeback of the three rendered JPEG lockups.
  const main=['house-intro.js','house-intro.css','game-day-modes.js','index.html'];
  for(const f of main)assert.doesNotMatch(fs.readFileSync(path.join(ROOT,f),'utf8'),/IMG_08(?:69|70|71)\.(?:jpeg|jpg)|logo-filters\.svg|playoff-marquee-matte/);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
