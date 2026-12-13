/* Review every team/player graphic offline, plus actual one-tap host dispatch. */
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright');
const url='http://127.0.0.1:8742';
(async()=>{
const browser=await chromium.launch({executablePath:process.env.REVIEW_CHROMIUM,args:['--no-sandbox']});
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:810},reducedMotion:'reduce'});
 await ctx.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
 const host=await ctx.newPage(),tv=await ctx.newPage(),errors=[];
 for(const page of [host,tv])page.on('pageerror',e=>errors.push(e.message));
 await Promise.all([host.goto(url+'/byu/'),tv.goto(url+'/byu/?view=projector')]);
 await tv.locator('#scene').waitFor();
 const entries=await host.evaluate(()=>{
   const agg=ByuBroadcast.keys.flatMap(key=>['primary','alternate'].map(look=>{
     const e=ByuCueSettings.definition(key,events);return {id:key+'-'+look,event:key,title:e[0],subtitle:e[1],look};
   }));
   const extras=[['pick-six','PICK SIX!',ByuArchiveReplays.pickSix().key],['return-spark','RETURN SPARK',ByuArchiveReplays.returnSpark().key]];
   const more=extras.map(([id,title,wire])=>({id,event:ByuArchiveReplays.fromWire(wire).cue,title,look:'primary',wire}));
   const named=ByuArchiveReplays.playerCues.map(c=>({id:'player-'+c.player,event:c.cue,title:c.title,look:'primary',wire:c.wire,player:c.player,label:c.button}));
   return [...agg,...more,...named];
 });
 assert.equal(entries.length,46);
 const art=await ctx.newPage();
 const inherited=await tv.locator('style').first().textContent();
 const css=['celebration-broadcast','celebration-alternates','team-celebrations','player-celebrations','house-intro'];
 const js=['house-intro','player-celebrations','team-celebrations','celebration-broadcast','archive-replays'];
 await art.setContent('<!doctype html><base href="'+url+'/"><style>'+inherited+'</style>'+
   css.map(n=>'<link rel="stylesheet" href="/byu/'+n+'.css">').join('')+
   '<div id="screen"><div class="jumbotron-content"><div class="event" id="scene"></div></div></div>'+
   js.map(n=>'<script src="/byu/'+n+'.js"></script>').join(''));
 const layouts=new Set(),shots=process.env.REVIEW_SCREENSHOTS;
 if(shots)fs.mkdirSync(shots,{recursive:true});
 for(const [width,height] of [[1440,810],[1180,670],[390,750],[560,570]]){
   await art.setViewportSize({width,height});
   for(const e of entries){
     const result=await art.evaluate(async e=>{
       const scene=document.getElementById('scene');
       const archived=e.wire?ByuArchiveReplays.fromWire(e.wire):null;
       ByuBroadcast.render(scene,{...e,archived,animation:'none',lettering:'none',graphic:'rotate'});
       const root=scene.querySelector('.br-stage');
       await Promise.all([...root.querySelectorAll('img')].map(i=>i.decode()));
       const head=root.querySelector('h1,h2'),title=head.textContent;
       const b=root.getBoundingClientRect();
       const range=document.createRange();range.selectNodeContents(head);
       const text=[...range.getClientRects()].filter(x=>x.width>1);
       const inside=text.every(r=>r.left>=b.left-2&&r.top>=b.top-3&&r.right<=b.right+2&&r.bottom<=b.bottom+3);
       return {title,inside,edges:text.map(r=>[Math.floor(r.x),Math.floor(r.y),Math.ceil(r.right),Math.ceil(r.bottom)]),bounds:[b.x,b.y,b.right,b.bottom],layout:root.dataset.layout||root.dataset.family||root.dataset.composition||root.dataset.look,logos:root.querySelectorAll('.cfp-lockup').length,photo:root.querySelector('.pc-player-image img')?.alt||'',name:root.querySelector('.pc-name')?.textContent||''};
     },e);
     assert.ok(result.title&&result.inside,JSON.stringify({width,e,result}));
     assert.ok(result.logos<=1,e.id+' displays duplicate CFP logos');
     if(e.player){
       assert.ok(result.name,e.id+' has no athlete name');
       const expectedPhotos={bear:'Bear Bachmeier',legend:'Legend Glasker',kasper:'Kyler Kasper',lyons:'Walker Lyons',prassas:'Tommy Prassas','prassas-int':'Tommy Prassas',lj:'LJ Martin',moa:'Sione Moa',satuala:'Faletau Satuala','satuala-int':'Faletau Satuala',akana:'Tausili Akana',schoonover:'Bodie Schoonover',uluave:'Cade Uluave','uluave-int':'Cade Uluave',devries:'Cannon DeVries',dunn:'Matthias Dunn'};
       assert.equal(result.photo,expectedPhotos[e.player]||'',e.id+' wrong or missing athlete photo');
       if(width===1440)layouts.add(result.layout);
     }
     if(shots&&(width===1440||(width===390&&e.player)))await art.screenshot({path:path.join(shots,(width===390?'phone-':'')+e.id+'.jpg'),type:'jpeg',quality:87});
   }
   console.log('PASS '+entries.length+' designs at '+width+'×'+height);
 }
 assert.equal(layouts.size,16); await art.close();
 // The same registered wires work through the actual controller, not just render().
 for(const e of entries.filter(x=>x.player)){
   await host.locator('[data-player-cue="'+e.player+'"]').click();
   await tv.locator('.br-stage[data-player="'+e.player+'"]').waitFor({timeout:4500});
 }
 await host.getByRole('button',{name:'Return Spark',exact:true}).click();
 await tv.locator('.tm-stage[data-family="sideline"]').waitFor({timeout:4500});
 await host.getByRole('button',{name:'Pick-Six',exact:true}).click();
 await tv.locator('.tm-stage[data-family="housecall"]').waitFor({timeout:4500});
 assert.deepEqual(errors,[]);
 console.log('PASS all 16 player buttons plus standalone Pick-Six and Return Spark');
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
