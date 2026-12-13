/* Loopback only: host tap, two same-mode Jumbotrons, guest interruption and emergency audio stop. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin='http://127.0.0.1:8742';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
  try {
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];
    context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const host=await context.newPage(), jumbo=await context.newPage(), family=await context.newPage();
    await Promise.all([host.goto(origin+'/byu/'),jumbo.goto(origin+'/byu/projector/'),family.goto(origin+'/byu/projector/')]);
    await jumbo.setViewportSize({width:1920,height:1080});
    await family.setViewportSize({width:1024,height:768});
    const snap=()=>jumbo.evaluate(()=>({quietCalls:window.bgCalls,stops:window.audioStops}));
    for(const p of [jumbo,family]) await p.evaluate(()=>{
      window.bgCalls=0;window.audioStops=0;
      window.byuModeAudio=()=>window.bgCalls++;
      const stop=ByuSoundboard.stop;
      ByuSoundboard.stop=(...args)=>{window.audioStops++;return stop(...args)};
    });
    const live=host.getByRole('button',{name:'Kickoff',exact:true});
    assert.equal(await host.getByRole('button',{name:'Back to the game'}).count(),0);
    assert.equal(await host.getByRole('button',{name:'TV timeout'}).count(),0);
    await host.getByText('Game Modes',{exact:true}).click();
    await host.locator('#crowdTimeoutSlot').getByRole('button',{name:'Commercial',exact:true}).waitFor();
    assert.equal(await host.getByRole('button',{name:'Scoreboard',exact:true}).count(),0);
    const showScoreboard=()=>host.evaluate(()=>ByuDirector.cue('scoreboard'));
    for(const btn of [live,host.getByRole('button',{name:'Commercial',exact:true})]) assert.ok((await btn.boundingBox()).height>=44);
    assert.equal(await host.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await host.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('No clipboard in test')}}})});
    await host.getByText('Share with family',{exact:true}).click();
    await host.getByRole('button',{name:'Copy Jumbotron link',exact:true}).click();
    const shared=await host.getByRole('textbox',{name:'Link to copy'}).inputValue();
    assert.equal(shared,origin+'/byu/projector/');
    assert.equal(new URL(shared).hash,'');
    await host.getByRole('button',{name:'Copy guest invitation',exact:true}).click();
    await host.getByText(/No guest invitation yet/).waitFor();
    await host.getByText('Share with family',{exact:true}).click();
    await live.click();
    for(const p of [jumbo,family]) await p.locator('[data-mode=livegame]').waitFor();
    await host.evaluate(()=>{
      window.testGuest=new BroadcastChannel('horst-byu-director-local-v2');
      window.sendTestGuest=()=>window.testGuest.postMessage({type:'activity',id:'5a15f82e-8cfa-4d4f-a54a-623baa064dc4',kind:'Cosmo Run',name:'Practice Guest'});
    });
    await host.evaluate(()=>sendTestGuest());
    await jumbo.waitForTimeout(500);
    for(const p of [jumbo,family]) assert.equal(await p.getByText(/Cosmo Run • Practice Guest/i).count(),0);
    assert.equal((await snap()).quietCalls,0);
    await showScoreboard();
    for(const p of [jumbo,family]) await p.getByText(/COSMO RUN • Practice Guest/i).waitFor();
    await live.click();
    for(const p of [jumbo,family]) await p.locator('[data-mode=livegame]').waitFor();
    await host.evaluate(()=>window.testGuest.postMessage({type:'leave',id:'5a15f82e-8cfa-4d4f-a54a-623baa064dc4'}));
    await showScoreboard();
    for(const p of [jumbo,family]) await p.getByRole('heading',{name:'CALL THE DRIVE',exact:true}).waitFor();
    await host.getByRole('button',{name:'Stop effects',exact:true}).click();
    for(const p of [jumbo,family]) await p.locator('[data-mode=livegame]').waitFor();
    const stats=await snap();
    assert.ok(stats.quietCalls<=1);
    assert.ok(stats.stops>=5,JSON.stringify(stats));
    assert.deepEqual(errors,[]);
    if(process.env.REVIEW_SCREENSHOTS){
      await host.screenshot({path:process.env.REVIEW_SCREENSHOTS+'/host-game-night-iphone.png'});
      await showScoreboard();
      await jumbo.getByRole('heading',{name:'CALL THE DRIVE',exact:true}).waitFor();
      await jumbo.screenshot({path:process.env.REVIEW_SCREENSHOTS+'/jumbotron-timeout-tv.png',animations:'disabled'});
    }
    console.log('PASS: iPhone host, one shared Jumbotron on TV and iPad, quiet live-game, retained guest queue, scoreboard and Call the Drive slide, hard audio stop.');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
