/* Projector QR rail, countdown, and no live BYUtv UI or requests. */
const {chromium}=require('playwright'), assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),origin='http://localhost',out=process.env.PREGAME_QR_SHOTS;
const iso='2026-12-19T01:00:00Z', id='401874295';
const st=s=>({type:{state:s,shortDetail:s==='in'?'8:00 - 1st':'Scheduled'},displayClock:s==='in'?'8:00':'0:00',period:s==='in'?1:0});
const fixture=(kind)=>({id,date:iso,status:st(kind),competitions:[{id,date:iso,status:st(kind),competitors:[{homeAway:'home',team:{id:'252',abbreviation:'BYU',shortDisplayName:'BYU'},score:'0'},{homeAway:'away',team:{id:'84',abbreviation:'IU',shortDisplayName:'Indiana'},score:'0'}],broadcasts:[{names:['ESPN']}],venue:{fullName:'LaVell Edwards Stadium',address:{city:'Provo',state:'UT'}}}]});
const stub=`(() => {const handlers=[],bus=new BroadcastChannel('pregame-qr-fixture');bus.onmessage=e=>handlers.forEach(fn=>fn(e.data));window.testPress=m=>bus.postMessage({type:'command',...m});
window.BYU_RELAY_CONFIG={enabled:false};window.ByuRelay=new Proxy({}, {get:(_,k)=> k==='configured'||k==='ready'?()=>true:k==='qrReady'?()=>!window.inviteOffline:k==='subscribe'?fn=>{handlers.push(fn)}:k==='send'?m=>{bus.postMessage(m);return Promise.resolve()}:k==='initialize'?()=>{const target=document.querySelector('.joinQR img');if(target&&typeof qrcode==='function'){const qr=qrcode(0,'M');qr.addData('https://horstbudget.netlify.app/byu/join/');qr.make();target.src=qr.createDataURL(6,12)}}:()=>Promise.resolve()});})();`;
const mime=f=>({'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png'}[path.extname(f)]||'application/octet-stream');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM||undefined,args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({reducedMotion:'reduce'});
  let play=false, loads=0;
  await ctx.addInitScript(()=>{Date.now=()=>Date.parse('2026-12-18T23:57:00Z')+(window.testSeconds||0)*1000});
  await ctx.route('**/*',r=>{
   const u=new URL(r.request().url()),e=fixture(play?'in':'pre');
   if(u.hostname==='site.api.espn.com'||u.hostname==='sports.core.api.espn.com')return r.fulfill({headers:{'access-control-allow-origin':'*'},json:u.pathname.endsWith('/summary')?{header:{id,competitions:e.competitions},boxscore:{teams:[],players:[]}}:{events:[e]}});
   if(u.href==='https://www.byutv.org/live'){loads++;return r.abort()}
   if(u.origin!==origin)return r.abort();
   if(u.pathname==='/byu/relay-client.js')return r.fulfill({contentType:'text/javascript',body:stub});
   if(u.pathname==='/byu/relay-config.js')return r.fulfill({contentType:'text/javascript',body:'window.BYU_RELAY_CONFIG={enabled:false};'});
   const f=path.join(root,u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname);
   return u.pathname.startsWith('/byu/')&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f,contentType:mime(f)}):r.fulfill({status:404,body:''});
  });
  const tv=await ctx.newPage(),errors=[];tv.on('pageerror',e=>errors.push(e.message));
  await tv.goto(origin+'/byu/?view=projector');await tv.waitForSelector('.pg-stage');
  await tv.waitForFunction(()=>ByuGameCenter.snapshot()?.nextMatchup?.eventId==='401874295');
  const pg=tv.locator('.pg-stage'), qr=tv.locator('.joinQR');
  await qr.waitFor();await qr.getByText('Open your phone’s camera and tap the link.').waitFor();
  await qr.getByText(/Score predictions/).waitFor();await qr.getByText(/Cosmo Arcade/).waitFor();
  assert.ok(await qr.locator('img').evaluate(async el=>{await el.decode();return el.naturalWidth>0}));
  const host=await ctx.newPage();await host.goto(origin+'/byu/');
  await host.getByText('Pregame Director',{exact:true}).click();
  assert.equal(await host.getByText(/BYUtv Mini Player|Watch BYUtv Live/).count(),0);
  const measure=()=>tv.evaluate(()=>{
   const get=s=>{const el=document.querySelector(s);if(!el||el.hidden)return null;const x=el.getBoundingClientRect();return [x.left,x.top,x.right,x.bottom]};
   const stage=document.querySelector('.pg-stage'), p=stage?.getBoundingClientRect(), clipped=[];
   for(const b of stage?.querySelectorAll('h2,h3,.pg-clock,strong')||[]){const r=document.createRange();r.selectNodeContents(b);for(const t of r.getClientRects())if(t.width>0&&(t.left<p.left-2||t.right>p.right+2||t.top<p.top-3||t.bottom>p.bottom+3))clipped.push(b.innerText)}
   return {slide:get('#scene'),qr:get('.joinQR'),code:get('.guest-code'),copy:get('.qr-copy'),timer:get('#pregameRibbonClock'),fullscreen:get('#fullscreenTools'),clipped,viewport:[innerWidth,innerHeight],doc:[document.documentElement.scrollWidth,document.documentElement.scrollHeight]};
  });
  const intersects=(a,b)=>a&&b&&a[0]<b[2]-2&&a[2]>b[0]+2&&a[1]<b[3]-2&&a[3]>b[1]+2;
  if(out)fs.mkdirSync(out,{recursive:true});
  for(const [w,h] of [[1920,1080],[1280,720],[1024,768],[844,390],[390,844]]){
   await tv.setViewportSize({width:w,height:h});
   for(const action of ['start','runback','intro','countdown']){
    await host.evaluate(a=>testPress(ByuPregameDirector.encode(a)),action);
    await tv.waitForFunction(k=>document.querySelector('.pg-stage')?.dataset.kind===k,action==='start'?'welcome':action);
    const v=await measure();
    assert.ok(v.slide&&v.qr&&v.code&&v.copy&&v.timer,JSON.stringify(v));
    assert.ok(!intersects(v.timer,v.fullscreen),JSON.stringify(v));
    assert.ok(!intersects(v.slide,v.qr)&&!intersects(v.code,v.copy),JSON.stringify(v));
    assert.ok([v.code,v.copy].every(b=>b[0]>=v.qr[0]&&b[1]>=v.qr[1]&&b[2]<=v.qr[2]&&b[3]<=v.qr[3]),JSON.stringify(v));
    assert.deepEqual(v.clipped,[],JSON.stringify({w,h,action,v}));
    assert.ok(v.doc[0]<=w+1&&v.doc[1]<=h+1,JSON.stringify(v));
    if(out&&action==='runback'){await pg.locator('.pg-background').evaluate(x=>x.decode());await tv.screenshot({path:path.join(out,`pregame-qr-${w}x${h}.jpg`),type:'jpeg',quality:85});}
   }
   console.log('PASS slides, countdown and QR coexist at',w+'×'+h);
  }
  await tv.setViewportSize({width:1920,height:1080});
  const rail=await measure();
  await tv.evaluate(()=>{window.inviteOffline=true});
  await qr.waitFor({state:'hidden'});const full=await measure();
  assert.ok(full.slide[2]-full.slide[0]>rail.slide[2]-rail.slide[0]+100,JSON.stringify({rail,full}));
  await tv.evaluate(()=>{window.inviteOffline=false});
  await qr.waitFor();
  await host.evaluate(()=>testPress(ByuPregameDirector.encode('auto')));
  await pg.waitFor();
  play=true;await tv.evaluate(()=>ByuGameCenter.refresh());
  await tv.waitForSelector('#scene .gc-board');
  assert.equal(await qr.isVisible(),false);
  assert.equal(loads,0);assert.deepEqual(errors,[]);
  console.log('PASS no BYUtv requests; invalid QR frees the rail; live game handoff intact.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
