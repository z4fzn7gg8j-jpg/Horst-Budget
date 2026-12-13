/* Loopback fixture: no production relay or third-party livestream requests. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 try{
  const ctx=await b.newContext({viewport:{width:1440,height:810}});
  const url='http://127.0.0.1:8742',relay=url+'/fixture-cloud';
  const sent=[],acks=[],rows=[];
  let bucket=[],releaseFirst=null,holdFirst=true,pollHold=true;
  const next=()=>{
   for(const r of bucket.splice(0))rows.push(r);
  };
  await ctx.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
  await ctx.route('**/relay-config.js?*',r=>r.fulfill({contentType:'application/javascript',body:'window.BYU_RELAY_CONFIG={enabled:true,endpoint:'+JSON.stringify(relay)+',publishableKey:"fixture"};'}));
  await ctx.route(relay,async r=>{
   const req=r.request().postDataJSON();
   if(req.op==='cloud_poll')return r.fulfill({json:{messages:req.role==='projector'&&!pollHold?rows.filter(x=>x.id>req.after):[]}});
   if(req.op==='cloud_ack'){acks.push(req);return r.fulfill({json:{ok:true}});}
   if(req.op==='cloud_send'){
    const payload=req.payload,id=sent.length+1;sent.push(payload);
    if(holdFirst){holdFirst=false;await new Promise(resolve=>releaseFirst=resolve);}
    bucket.push({id,kind:'command',payload,created_at:new Date().toISOString()});next();
    return r.fulfill({json:{ok:true,id}});
   }
   return r.fulfill({json:{ok:true}});
  });
  const host=await ctx.newPage(),tv=await ctx.newPage();
  await tv.addInitScript(()=>{
   window.effectStarts=[];
   const play=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){
    if(this.src.includes('/pressbox/')&&this.src.endsWith('.mp3'))effectStarts.push(this.src);
    return play.call(this);
   };
  });
  await Promise.all([host.goto(url+'/byu/'),tv.goto(url+'/byu/projector/')]);
  await host.getByRole('button',{name:'BLOCKED KICK!',exact:true}).click();
  for(let i=0;i<20&&!releaseFirst;i++)await host.waitForTimeout(25);
  assert.ok(releaseFirst,'first network send should be held in flight');
  await host.getByRole('button',{name:'SACK!',exact:true}).click();
  await host.getByRole('button',{name:'Stop effects',exact:true}).click();
  releaseFirst();
  for(let i=0;i<35&&sent.length<2;i++)await host.waitForTimeout(100);
  assert.deepEqual(sent.map(x=>x.action+':'+(x.key||'')),['cue:blocked','normal:']);
  pollHold=false;
  for(let i=0;i<35&&!acks.some(x=>x.ack===2);i++)await tv.waitForTimeout(100);
  assert.ok(acks.some(x=>x.ack===2&&!x.error),'stop is received and acknowledged');
  assert.equal(acks.some(x=>x.ack===1),false,'discarded effect not reported as played');
  assert.deepEqual(await tv.evaluate(()=>effectStarts),[],'a reconnect sees the stop before old sounds can start');
  await host.getByRole('button',{name:'BLOCKED KICK!',exact:true}).click();
  await tv.waitForFunction(()=>effectStarts.some(src=>src.includes('big-play-bed')));
  await host.getByRole('button',{name:'Stop effects',exact:true}).click();
  await tv.waitForFunction(()=>[...document.querySelectorAll('#screen audio')].every(x=>x.paused));
  assert.equal(await tv.locator('.br-stage').count(),0);
  // Simulate a second reconnect with stale sound before, and intentional sound
  // after quiet kickoff. A later new celebration still reaches viewers.
  const seq=sent.length;
  pollHold=true;
  await host.getByRole('button',{name:'SACK!',exact:true}).click();
  await host.getByText('Game Modes',{exact:true}).click();
  await host.getByRole('button',{name:'Kickoff',exact:true}).click();
  for(let i=0;i<30&&sent.length<seq+2;i++)await host.waitForTimeout(100);
  assert.equal(sent.at(-1).key,'kickoff');
  pollHold=false;
  for(let i=0;i<40&&!acks.some(x=>x.ack===seq+2);i++)await tv.waitForTimeout(100);
  assert.ok(acks.some(x=>x.ack===seq+2&&!x.error));
  assert.equal(await tv.evaluate(()=>effectStarts.some(src=>src.includes('sack-stadium-bed'))),false);
  console.log('PASS: stale queued sends and reconnect batches suppressed, hard Stop and Kickoff, next intentional cue plays.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
