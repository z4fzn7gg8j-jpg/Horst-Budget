/* Local browser test with a mock relay and synthetic invitations. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM,args:['--no-sandbox']});
 try{
  const base='http://127.0.0.1:8742',url=base+'/fixture-relay';
  const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  let inviteAttempts=0,expiredAttempts=0,restoreAttempts=0;
  await ctx.addInitScript(()=>{
   Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('Clipboard blocked by browser'))}});
  });
  await ctx.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  await ctx.route('**/relay-config.js?*',r=>r.fulfill({contentType:'text/javascript',body:'window.BYU_RELAY_CONFIG={enabled:true,endpoint:'+JSON.stringify(url)+',publishableKey:"fixture"};'}));
  await ctx.route('**/api/connect',r=>r.fulfill({json:{token:'fixture-host',invite:'fixture-family'}}));
  await ctx.route(url,r=>{
   const req=r.request().postDataJSON();
   if(req.op==='join'){
    if(req.invite==='fixture-expired'){expiredAttempts++;return r.fulfill({status:410,json:{error:'Invitation expired. Ask for the current family link.'}})}
    assert.equal(req.invite,'fixture-family');
    if(++inviteAttempts===1)return r.fulfill({status:503,json:{error:'Temporary relay issue'}});
    return r.fulfill({json:{token:'fixture-guest'}});
   }
   if(req.op==='session'&&req.token==='fixture-guest'&&++restoreAttempts===1)return r.fulfill({status:503,json:{error:'Temporary restore issue'}});
   return r.fulfill({json:{messages:[],today:[],all:[]}});
  });
  const host=await ctx.newPage();
  await host.goto(base+'/byu/');
  await host.waitForFunction(()=>!!ByuRelay.guestInvite());
  await host.getByText('Share with family',{exact:true}).click();
  await host.getByRole('button',{name:'Copy guest invitation'}).click();
  const field=host.getByRole('textbox',{name:'Link to copy'});
  const invite=await field.inputValue();
  assert.equal(invite,base+'/byu/?view=guest#invite=fixture-family');
  const viewer=await ctx.newPage();
  await viewer.goto(invite);
  await viewer.getByText('Connecting to the stadium again. You can still play here.',{exact:true}).waitFor();
  assert.equal(new URL(viewer.url()).hash,'','removed even before retry');
  assert.equal(await viewer.evaluate(()=>sessionStorage.getItem('byu-stadium-session')),null);
  await viewer.getByText('Connected — your activity will join the Jumbotron queue.',{exact:true}).waitFor();
  assert.equal(inviteAttempts,2);
  const storage=await viewer.evaluate(()=>sessionStorage.getItem('byu-stadium-session'));
  assert.ok(storage.includes('fixture-guest')&&!storage.includes('fixture-family'));
  await viewer.reload();
  await viewer.getByText('Connected — your activity will join the Jumbotron queue.',{exact:true}).waitFor();
  assert.equal(restoreAttempts,2);
  assert.equal(inviteAttempts,2,'reload restores the guest session without using invitation again');
  await host.getByRole('button',{name:'Copy Jumbotron link'}).click();
  assert.equal(await field.inputValue(),base+'/byu/projector/','viewer link shares no invitation token');
  const expired=await ctx.newPage();
  await expired.goto(base+'/byu/?view=guest#invite=fixture-expired');
  await expired.getByText('Invitation expired. Ask for the current family link.',{exact:true}).waitFor();
  await expired.waitForTimeout(1400);
  assert.equal(expiredAttempts,1);
  assert.equal(new URL(expired.url()).hash,'');
  console.log('PASS: host link copied via fallback, guest retry and session restore, token removal, expired invite, separate free-view link.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
