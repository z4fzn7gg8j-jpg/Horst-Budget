/* Run from repository root: CHROMIUM=/path/to/chromium node byu/tests/arcade-rematch.cjs */
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),base='https://localhost';
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  let apiCalls=0,errors=[];
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin!==base)return route.abort();
   if(u.pathname==='/relay'||u.pathname.startsWith('/byu/api')){apiCalls++;return route.abort()}
   if(u.pathname==='/byu/relay-config.js')return route.fulfill({contentType:'text/javascript',body:"window.BYU_RELAY_CONFIG={enabled:true,endpoint:'/relay',publishableKey:'test-only'};"});
   const file=path.resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
   if(!file.startsWith(path.join(root,'byu')+path.sep)||!fs.existsSync(file))return route.abort();
   return route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install();await page.goto(base+'/byu/?arcade=1');
  const seeds=await page.evaluate(()=>{
   const values=seed=>{const random=ByuArcadePlay.seeded(seed);return Array.from({length:16},random)};
   return [values(123),values(123),values(456)];
  });
  assert.deepEqual(seeds[0],seeds[1]);assert.notDeepEqual(seeds[0],seeds[2]);
  for(const name of ['Cosmo Run','End Zone Dash','Cougar Tail Chase']){
   await page.getByRole('button',{name,exact:true}).tap();
   const game=page.locator('.arcade-game'),mode=await game.getAttribute('data-mode');
   const rematch=page.getByRole('button',{name:'Rematch course'});
   assert.equal(await rematch.count(),0);
   if(mode==='dash'){
    // Collect the real first painted defensive position on both seeded launches.
    await page.evaluate(()=>{
     const draw=ByuArcadeArt.draw;
     ByuArcadeArt.draw=(ctx,state,...args)=>{if(!state.tick&&state.mode==='dash')window.testLanes=state.lanes.map(l=>l.x);return draw(ctx,state,...args)}
    });
    await page.clock.runFor(120);
   }
   const first=mode==='dash'?await page.evaluate(()=>window.testLanes):null;
   await page.clock.fastForward(62000);
   await rematch.waitFor();
   assert.match(await page.locator('#arcadeRunRecord').textContent(),/Final \d+ · Personal best \d+/);
   assert.ok(await page.getByRole('button',{name:'New course',exact:true}).isVisible());
   assert.ok(await rematch.evaluate(b=>b.getBoundingClientRect().height>=44));
   await rematch.tap();
   assert.match(await page.locator('#arcadeRunRecord').textContent(),/Rematch 1 · Target \d+ pts/);
   if(mode==='dash')assert.deepEqual(await page.evaluate(()=>window.testLanes),first);
   await page.clock.fastForward(62000);
   await rematch.waitFor();
   assert.match(await page.locator('#arcadeRunRecord').textContent(),/Matched course best|to beat course best|Course best \+\d+/);
   if(process.env.ARCADE_REMATCH_SHOT&&mode==='dash')await page.screenshot({path:process.env.ARCADE_REMATCH_SHOT});
   await page.locator('#arcadeExit').tap();
   await page.getByRole('heading',{name:'Cosmo Arcade'}).waitFor();
  }
  await page.evaluate(()=>{
   const draw=ByuArcadeArt.draw;
   ByuArcadeArt.draw=(c,s,...args)=>{
    if(s.mode==='snake')window.testTail={body:s.body,tick:s.tick};
    return draw(c,s,...args);
   };
  });
  await page.getByRole('button',{name:'Cougar Tail Chase',exact:true}).tap();
  async function reach(x,y){
   for(let i=0;i<220;i++){
    if(await page.evaluate(([x,y])=>window.testTail?.body[0].join()===x+','+y,[x,y]))return;
    await page.clock.runFor(37);
   }
   throw new Error('Did not reach tail location '+x+','+y+'; state='+JSON.stringify(await page.evaluate(()=>window.testTail)));
  }
  await reach(24,7);await page.locator('[data-game="up"]').tap();
  await reach(24,3);await page.locator('[data-game="left"]').tap();
  await reach(10,3);await page.locator('[data-game="down"]').tap();
  await reach(10,7);await page.locator('[data-game="left"]').tap();
  await reach(31,7);
  assert.equal(await page.evaluate(()=>window.testTail.body[1].join()),'0,7','played through a real active sideline tunnel');
  if(process.env.ARCADE_TUNNEL_SHOT)await page.screenshot({path:process.env.ARCADE_TUNNEL_SHOT});
  await page.locator('#arcadeExit').tap();
  assert.equal(apiCalls,0,'ranked relay untouched by local practice or rematches');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);
  console.log('PASS: all three instant local rematches, seeded course, personal-best comparison, touch layout, actual sideline tunnel crossing, and zero relay calls.');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
