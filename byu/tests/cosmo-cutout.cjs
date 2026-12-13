/* From repo root: CHROMIUM=/path/to/chromium node byu/tests/cosmo-cutout.cjs */
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),base='https://cosmo.test';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const errs=[];page.on('pageerror',e=>errs.push(e.message));
  await page.route('**/*',async (r)=>{
   const u=new URL(r.request().url()), file=path.resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
   if(u.origin!==base||!file.startsWith(path.join(root,'byu')+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
   return r.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
  });
  await page.clock.install();
  await page.goto(base+'/byu/?arcade=1');
  const launcher=page.getByRole('button',{name:'Cosmo Run',exact:true});
  assert.match(await launcher.evaluate(b=>getComputedStyle(b,'::after').maskImage),/cosmo-run-mask\.svg/);
  const fractions=await page.evaluate(async()=>{
   const [original,mask]=await Promise.all(['cosmo-run-supplied.png','cosmo-run-mask.svg'].map(async src=>{
    const im=new Image();im.src='/byu/assets/pressbox/'+src;await im.decode();return im;
   }));
   const c=document.createElement('canvas');c.width=335;c.height=938;
   const ctx=c.getContext('2d');ctx.drawImage(original,0,0);ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);
   const p=(x,y)=>[...ctx.getImageData(x,y,1,1).data];
   return [p(12,100),p(211,403),p(189,603),p(200,805),p(74,296)];
  });
  assert.equal(fractions[0][3],0,'paper is transparent');
  for (const i of [1,2]) assert.ok(fractions[i].every(x=>x>230),'white lettering and pants stay opaque and white');
  assert.equal(fractions[3][3],0,'between the legs is transparent');
  assert.equal(fractions[4][3],0,'the raised arm gap is transparent');
  if(process.env.COSMO_SHOTS)await launcher.screenshot({path:path.join(process.env.COSMO_SHOTS,'Cosmo Run - arcade poster.png')});
  await launcher.tap();
  const board=page.locator('#board');
  await board.waitFor();
  await page.clock.pauseAt(new Date(Date.now()+3000));
  await page.evaluate(()=>ByuArcadeArt.draw(document.querySelector('#board').getContext('2d'),{mode:'run',tick:375,py:219,vy:-2,obstacles:[207,462]},0,null,false,{score:6}));
  assert.equal(await board.evaluate(el=>{
   const c=el.getContext('2d'), px=c.getImageData(118,226,90,290).data;
   let gold=0;
   for(let i=0;i<px.length;i+=4)if(px[i]>132&&px[i]<230&&px[i+1]>86&&px[i+1]<175&&px[i+2]>53&&px[i+2]<128)gold++;
   return gold>300;
  }),true,'real game surface paints a mascot silhouette');
  if(process.env.COSMO_SHOTS)await board.screenshot({path:path.join(process.env.COSMO_SHOTS,'Cosmo Run - gameplay.png')});
  assert.deepEqual(errs,[]);
  console.log('PASS: poster mask, clean exterior and interior whites, and supplied Cosmo drawn in-game.');
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
