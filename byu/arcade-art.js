/* Broadcast art for the arcade. The 640×320 coordinates match the spectator protocol. */
(function () {
  'use strict';
  const W = 640, H = 320, ice = '#d6e7f3', royal = '#003da5', warm = '#ffd297';
  const titles = { run: 'COSMO RUN', dash: 'END ZONE DASH', snake: 'COUGAR TAIL CHASE', kick:'FIELD GOAL CHALLENGE' };
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const speed = t => 5 + Math.min(5.4, t / 330);
  const runGap = (t, n, random = Math.random) => {
    if (t < 380) return 73 + Math.floor(random() * 16);
    const cadence = t < 840 ? [16, 72] : [18, 48, 15, 61];
    return cadence[n % cadence.length] + Math.floor(random() * (cadence[n % cadence.length] < 23 ? 2 : 13));
  };
  // Five full-width defensive formations. Each row has one visible, moving opening.
  const dashZone=(t,score)=>Math.min(5,1+Math.floor(t/480)+Math.floor(score/24));
  const fronts=[
    {name:'FIRST DRIVE',call:'Find the gap in each line',gap:132,pace:1.25},
    {name:'TIGHT COVERAGE',call:'Cut between the lines',gap:113,pace:1.65},
    {name:'PRESSURE FRONT',call:'Time your sprint',gap:96,pace:2.0},
    {name:'GOAL-LINE STAND',call:'Stay patient, then burst',gap:85,pace:2.45},
    {name:'ELITE DEFENSE',call:'Every step counts',gap:74,pace:2.9}
  ];
  const dashFront=(t,score)=>fronts[dashZone(t,score)-1];
  const dashGap=(t,score)=>dashFront(t,score).gap;
  function defender(lane,i,t,player,score){
    const front=dashFront(t,score), half=front.gap/2;
    let x=lane.x+lane.s, dir=Math.sign(lane.s)||1;
    const lo=34+half+20,hi=606-half-20;
    if(x<=lo){x=lo;dir=1}if(x>=hi){x=hi;dir=-1}
    const motion=dir*(front.pace+(i%3)*.22);
    return {x,y:67+46*i,s:motion};
  }
  function dashCollision(x,y,lanes,t,score){
    const center=x+13,half=dashGap(t,score)/2;
    return lanes.some(l=>y+22>l.y-2&&y+2<l.y+22&&(center-11<l.x-half||center+11>l.x+half));
  }
  const dashRead=()=>false;
  // Timed aim and power: crosswind shifts the ball; longer kicks need more power.
  function kickTarget(distance){return Math.min(.96,.37+(distance-20)*.016);}
  function kickOutcome(aim,power,distance,wind){
    const target=kickTarget(distance),offset=aim+wind*(distance/45);
    const accuracy=Math.max(.095,.21-(distance-20)*.0022);
    const good=power>=target-.105&&Math.abs(offset)<=accuracy;
    return {good,offset,short:power<target-.105,accuracy,target};
  }
  const gateRows=[7,3,10,5];
  function tailGate(t){
    if(t<164)return null;
    const beat=(t-164)%333, cycle=Math.floor((t-164)/333);
    if(beat>=250)return null;
    return {row:gateRows[cycle%gateRows.length],open:beat>=84};
  }
  function tailStep(head,velocity,t){
    let x=head[0]+velocity[0],y=head[1]+velocity[1];
    const gate=tailGate(t);
    if((x<0||x>31)&&gate?.open&&y===gate.row)x=(x+32)%32;
    return [x,y];
  }

  const pockets = [
    {x:18,y:5,w:3,h:4},{x:6,y:3,w:4,h:3},{x:24,y:8,w:3,h:4},{x:12,y:8,w:4,h:3},
    {x:21,y:2,w:3,h:3},{x:4,y:8,w:3,h:3},{x:11,y:3,w:4,h:3},{x:25,y:4,w:3,h:4}
  ];
  function pocket(t) {
    if (t < 280) return null;
    const wave = Math.floor((t - 280) / 320);
    const time = (t - 280) % 320;
    if (time >= 263) return null;  // Breathing room between waves.
    return { ...pockets[wave % pockets.length], danger:time >= 100, warning:time < 100 };
  }
  const inside = (p, q) => !!p && q[0]>=p.x && q[0]<p.x+p.w && q[1]>=p.y && q[1]<p.y+p.h;
  function tailFood(body, t, random = Math.random) {
    const used = new Set(body.map(p => p[1] * 32 + p[0]));
    const current = pocket(t), upcoming = pocket(t + 77), head = body[0];
    const candidates = [], preferred = [];
    for(let k=0;k<448;k++){
      const p=[k%32,Math.floor(k/32)];
      if(used.has(k)||inside(current,p)||inside(upcoming,p))continue;
      candidates.push(p);
      const distance=Math.abs(head[0]-p[0])+Math.abs(head[1]-p[1]);
      if(distance>=5&&distance<=23)preferred.push(p);
    }
    const pool=preferred.length?preferred:candidates;
    if(pool.length)return pool[Math.floor(random()*pool.length)];
    // Even a nearly full board must remain solvable after the next wave.
    for(let k=0;k<448;k++)if(!used.has(k))return [k%32,Math.floor(k/32)];
    return [...head];
  }
  const rules = {speed,runGap,defender,dashZone,dashFront,dashRead,dashGap,dashCollision,kickTarget,kickOutcome,tailGate,tailStep,pocket,inside,tailFood};

  const asset = name => { const im = new Image(); im.src = '/byu/assets/' + name + '.webp'; return im; };
  const cosmo=asset('IMG_0819'), tunnel=asset('pressbox/tunnel-at-dusk'), wasatch=asset('pressbox/stadium-wasatch'), teamY=asset('IMG_0806');
  const northStands=asset('pressbox/touchdown-stands'), smokeRunout=asset('pressbox/byu-vs-texas-entrance');
  const runStages=[
    {start:0,board:'SOUTH TUNNEL',label:'WARMUP',headline:'OUT OF THE TUNNEL',prompt:'Find your timing on the single hurdles.',accent:'#b5dbff'},
    {start:380,board:'UNDER THE LIGHTS',label:'DOUBLE HURDLES',headline:'UNDER THE LIGHTS',prompt:'Two close hurdles. Clear them in one jump.',accent:'#ffd284'},
    {start:840,board:'NORTH END ZONE',label:'STAGGERED FLIGHT',headline:'NORTH END ZONE',prompt:'Read the spacing. The cadence just changed.',accent:'#ffbaa0'}
  ];

  const runPhoto = new Image(), runMask = new Image();
  runPhoto.src = '/byu/assets/pressbox/cosmo-run-supplied.png';
  runMask.src = '/byu/assets/pressbox/cosmo-run-mask.svg';
  let runCutout;
  // The Wasatch plate is by Pastelitodepapa, CC BY 4.0; see pressbox/CREDITS.md.
  // That photo is proportionally cropped in the canvas and sits behind an original course overlay.
  const ready = im => im.complete && im.naturalWidth > 0;
  const sceneCache = new Map();
  const font = (size, weight) => weight + ' ' + size + 'px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';

  function box(c, x, y, w, h, color) { c.fillStyle = color; c.fillRect(x, y, w, h); }
  function type(c, words, x, y, size, color = ice, align = 'left', weight = 900) {
    c.fillStyle = color; c.textAlign = align; c.font = font(size, weight); c.fillText(words, x, y); c.textAlign = 'left';
  }
  function line(c, x, y, ax, ay, color, weight = 1) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(ax, ay); c.strokeStyle = color; c.lineWidth = weight; c.stroke();
  }
  function shape(c, p, paint) {
    c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath(); c.fillStyle = paint; c.fill();
  }
  function ell(c, x, y, rx, ry, paint, rotation = 0) {
    c.beginPath(); c.ellipse(x, y, rx, ry, rotation, 0, 2 * Math.PI); c.fillStyle = paint; c.fill();
  }
  const fade = (c, x, y, ax, ay, stops) => {
    const g = c.createLinearGradient(x, y, ax, ay); stops.forEach(([p, v]) => g.addColorStop(p, v)); return g;
  };
  function texture(c, y, h, tint, count) {
    // Deterministic speckle, generated once per arena rather than on every frame.
    let seed = 210235; c.fillStyle = tint;
    for (let i = 0; i < count; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; const x = seed % W;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      c.fillRect(x, y + seed % h, (seed & 3) ? 1 : 2, 1);
    }
  }
  function vignette(c, y, h) {
    const g = c.createRadialGradient(W * .5, y + h * .48, 85, W * .5, y + h * .48, 331);
    g.addColorStop(0, '#0000'); g.addColorStop(1, '#000a'); box(c, 0, y, W, h, g);
  }
  function cover(c,im,x,y,w,h,ax=.5,ay=.5) {
    if(!ready(im))return;
    const ratio=Math.max(w/im.naturalWidth,h/im.naturalHeight), sourceW=w/ratio,sourceH=h/ratio;
    c.drawImage(im,(im.naturalWidth-sourceW)*ax,(im.naturalHeight-sourceH)*ay,sourceW,sourceH,x,y,w,h);
  }
  function trackLetter(c,value,x,y,size,fill){
    c.save();c.translate(x,y);c.transform(1,0,-.18,1,0,0);
    type(c,value,0,0,size,fill,'center',900);c.restore();
  }
  function halo(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#0000');
    box(c,x-r,y-r,r*2,r*2,g);
  }
  function backdrop(mode,stage=0) {
    const photo=stage===1?northStands:stage===2?smokeRunout:tunnel;
    const key=mode+stage+Number(ready(photo))+Number(ready(wasatch))+Number(ready(teamY));
    if(sceneCache.has(key))return sceneCache.get(key);
    const board=document.createElement('canvas');board.width=W;board.height=H;const c=board.getContext('2d');
    if(mode==='run'&&stage>0){
      // These are display treatments, not game-state changes. The track stays at y=280.
      box(c,0,0,W,H,stage===1?'#081423':'#191d2c');
      cover(c,photo,0,28,W,254,.51,.57);
      box(c,0,28,W,253,fade(c,0,37,0,283,stage===1?
        [[0,'#0612223b'],[.47,'#0b1d2622'],[1,'#081525d9']]:
        [[0,'#12162b60'],[.45,'#2d244531'],[1,'#171222e7']]));
      const rail=stage===1?'#c5e5f1a5':'#ffe4c8a8';
      for(const side of [-1,1]){
        const x=side<0?0:W,inner=x-side*126;
        shape(c,[[x,220],[inner,241],[inner-side*58,280],[x,280]],stage===1?'#1b303ade':'#30283ede');
        line(c,x,220,inner,240,rail,1.3);
        for(let i=0;i<6;i++){
          const at=x-side*i*20,y=221+i*3;
          line(c,at,y,at,y+22,'#06111cb8',3.5);
          line(c,at+1,y,at+1,y+22,rail,.52);
        }
      }
      if(stage===1){
        halo(c,119,124,139,'#9bd2ff24');halo(c,573,97,168,'#ccf4ff25');
        trackLetter(c,'COUGAR FOOTBALL',320,242,27,'#d6f0ff91');
      }else{
        halo(c,500,168,181,'#efbbff36');halo(c,289,100,150,'#ffe0b85b');
        for(const i of [0,1,2]){
          const x=357+i*46;
          shape(c,[[x,279],[x+7,279],[x+9,226],[x+7,251],[x+4,220]],
            i%2?'#ffe6af33':'#eac6ff37');
        }
        trackLetter(c,'DEFEND THE NORTH',320,242,28,'#ffead9a6');
      }
      box(c,0,280,W,40,fade(c,0,280,0,320,stage===1?[[0,'#42644d'],[.2,'#324e38'],[1,'#101e19']]:[[0,'#5b5360'],[.2,'#463d48'],[1,'#1c1826']]));
      texture(c,280,40,stage===1?'#d9eea52b':'#e6cded2b',5200);
      line(c,0,281,W,281,rail,1.4);
      type(c,stage===1?'PHOTO: DALEE DESPAIN · CC BY-SA 4.0 · CROPPED':'PHOTO: KEN LUND · CC BY-SA 2.0 · CROPPED',630,315,7.3,'#fff9','right',700);
    }else if(mode==='run'){
      // Start beneath the concrete south tunnel with the night crowd visible beyond it.
      box(c,0,0,W,H,'#0b1624');
      cover(c,tunnel,0,27,W,253,.68,.62);
      box(c,0,32,W,250,fade(c,0,32,0,283,[[0,'#00091024'],[.7,'#060d1520'],[1,'#080d18c9']]));
      shape(c,[[0,26],[190,26],[237,98],[198,266],[0,282]],fade(c,12,27,236,208,[[0,'#060d1a'],[.64,'#142539'],[1,'#17273ac2']]));
      shape(c,[[0,26],[640,26],[640,45],[222,95],[0,55]],'#080d17');
      for(let i=0;i<7;i++){
        const x=i*91;
        line(c,x,52+x*.032,x+30,55+x*.032,'#42618458',3);
      }
      line(c,4,70,196,111,'#8bacce47');line(c,193,111,168,257,'#7696ad58',1.5);
      line(c,0,254,197,264,'#314759',4);line(c,0,252,197,261,'#89abcd85');
      for(let i=0;i<5;i++){
        const x=22+i*34,y=120+i*6;halo(c,x,y,28,'#699add41');
        line(c,x-8,y,x+9,y+3,'#ceedf2a2',2);
      }
      type(c,'GATE 01',22,147,12,'#e0eef4','left',800);
      trackLetter(c,'RISE & SHOUT',99,172,24,'#d0e8ff77');
      type(c,'TEAM ENTRANCE',22,191,9,'#9ebdd59a','left',750);
      box(c,0,280,W,40,fade(c,0,280,0,320,[[0,'#32404b'],[.18,'#202f38'],[1,'#0b151b']]));
      texture(c,280,40,'#9ec7ce25',3100);
      line(c,0,281,W,281,'#c9e5df65',1.5);
      line(c,0,290,W,290,'#64787a82',.7);
    }else if(mode==='dash'){
      // A reverse-angle broadcast field: floodlit grass, personnel on the
      // sideline, pylons, press lanes, hash marks and hand-painted end zone.
      box(c,0,0,W,H,'#0b1214');
      box(c,22,34,596,286,fade(c,0,40,640,320,[[0,'#34433d'],[.33,'#364941'],[1,'#14252b']]));
      box(c,32,35,576,274,fade(c,45,60,600,300,[[0,'#316e47'],[.48,'#37774b'],[1,'#1e4e39']]));
      box(c,32,35,576,36,fade(c,32,35,608,72,[[0,'#0a4eac'],[.5,'#063076'],[1,'#063782']]));
      c.save();c.beginPath();c.rect(33,35,573,274);c.clip();
      for(let x=33;x<609;x+=6)box(c,x,35,3,274,x%12===3?'#e0f9ce12':'#12281116');
      for(let i=0;i<9;i++){
        const y=71+i*28;
        if(i%2)box(c,34,y,573,28,'#101e1614');
        line(c,33,y,608,y,'#edf8d8aa',i===0?2:1.1);
        for(let j=1;j<=4;j++){
          for(const x of [35,182,452,601])line(c,x,y+j*5.6,x+5,y+j*5.6,'#edf8d889');
        }
        if(i<8&&i%2===0)for(const [x,sign] of [[58,1],[582,-1]]){
          c.save();c.translate(x,y+18);c.rotate(sign*Math.PI/2);type(c,String(10+i*5),0,0,14,'#dfead0e0','center',800);c.restore();
          shape(c,[[x+sign*14,y+14],[x+sign*18,y+11],[x+sign*18,y+17]],'#dfead0b2');
        }
      }
      texture(c,35,274,'#ebffda21',8500);c.restore();
      if(ready(teamY)){c.globalAlpha=.22;c.drawImage(teamY,278,171,84,55);c.globalAlpha=1}
      trackLetter(c,'B Y U   C O U G A R S',320,62,27,'#effaff');
      line(c,33,35,33,309,'#e3f3da',2);line(c,607,35,607,309,'#e3f3da',2);
      line(c,33,309,607,309,'#e3f3da',2);
      for(const x of [34,602]){box(c,x,65,4,8,'#f5a85a');line(c,x+1,65,x+1,71,'#ffd891')}
      for(let i=0;i<17;i++){
        const y=90+i*12,clrA=i%4===0?'#ecd093':'#d4ebfa',clrB=i%4===2?'#dbc282':'#af5772';
        ell(c,15+(i%3)*3,y,4,2.6,clrA);ell(c,624+(i%3)*3,y+2,4,2.6,clrB);
        line(c,15+(i%3)*3,y+2,17+(i%3)*3,y+5,'#010a10',.9);
      }
      halo(c,180,156,218,'#ecffe51c');halo(c,515,110,180,'#d3eaff24');vignette(c,34,286);
    }else{
      // Stadium grounds at blue hour, seen through a physical training-court overlay.
      box(c,0,34,W,286,'#0c1824');cover(c,wasatch,0,34,W,286,.5,.40);
      box(c,0,34,W,286,fade(c,0,35,W,320,[[0,'#071b2bbb'],[.52,'#0f2d3ac7'],[1,'#0d1725e3']]));
      c.save();c.beginPath();c.rect(0,40,W,280);c.clip();
      for(let y=40;y<=H;y+=20){
        if((y-40)%40===0)box(c,0,y,W,20,'#a9dded0b');
        line(c,0,y,W,y,(y-40)%80===0?'#bfe5f652':'#bfe5f62b',(y-40)%80===0?1:.6);
      }
      for(let x=0;x<=W;x+=20)line(c,x,40,x,320,x%160===0?'#b9e3ff71':'#b9e3ff25',x%160===0?1:.6);
      for(let y=50;y<320;y+=20)for(let x=10;x<W;x+=20)if((x+y)%80===60)line(c,x-1.5,y,x+1.5,y,'#e7ffff6a');
      for(const x of [12,625]){
        line(c,x,55,x,304,'#bde5f66d',1.1);
        line(c,x,55,x+(x<100?30:-30),55,'#bde5f6b0',1.4);
        line(c,x,304,x+(x<100?30:-30),304,'#bde5f6b0',1.4);
      }
      trackLetter(c,'WASATCH',320,194,90,'#d7f2f242');
      type(c,'NIGHT TRAINING GROUNDS',320,218,13,'#bfeafa9f','center',850);
      for(let i=0;i<4;i++)type(c,String(i+1).padStart(2,'0'),i*160+21,62,10,'#c9e9f791','left',800);
      c.restore();
      type(c,'PHOTO: PASTELITODEPAPA · CC BY 4.0 · CROPPED',625,313,6.8,'#deedfba2','right',700);
    }
    sceneCache.set(key,board);return board;
  }

  function football(c, x, y, size, t) {
    c.save(); c.translate(x, y); c.rotate(-.5 + .22 * Math.sin(t / 9));
    ell(c, 0, 0, size, size * .56, '#813e23');
    ell(c, -size * .05, -size * .1, size * .88, size * .42, '#a85935');
    line(c, -size * .40, -.5, size * .36, -.5, '#fff5dd', 1.25);
    for (let i = -2; i < 3; i++) line(c, i * size * .128, -2, i * size * .128, 1.5, '#fff5dd', .8);
    c.restore();
  }
  function mascot(c, x, y, size, t, turn = false) {
    c.save(); c.translate(x, y);
    c.scale(size / 58, size / 58); if (turn) c.scale(-1, 1);
    if (ready(cosmo)) {
      // Show a tight portrait of the existing mascot photo. Source file remains unchanged.
      c.beginPath();
      [[-21, -25], [-15, -29], [-8, -23], [7, -28], [15, -30], [25, -23], [23, -12], [24, 1],
       [26, 7], [27, 21], [21, 27], [-23, 27], [-28, 20], [-26, 5], [-22, 0]].forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b));
      c.closePath(); c.save(); c.clip();
      c.drawImage(cosmo, 463, 89, 191, 232, -29, -31, 58, 59);
      c.restore();
    } else {
      ell(c, 0, -5, 20, 21, '#d6a264');
      type(c, '00', 0, 17, 17, '#e9f7ff', 'center');
    }
    c.restore();
  }
  function runMascot(c, footY, t, airborne) {
    if (!runCutout && ready(runPhoto) && ready(runMask)) {
      runCutout = document.createElement('canvas');
      runCutout.width = runPhoto.naturalWidth;
      runCutout.height = runPhoto.naturalHeight;
      const cut = runCutout.getContext('2d');
      cut.drawImage(runPhoto, 0, 0);
      cut.globalCompositeOperation = 'destination-in';
      cut.drawImage(runMask, 0, 0);
    }
    if (!runCutout) {
      mascot(c, 82, footY - 33, 52, t);
      return;
    }
    const phase = t * .28, h = 104, w = h * runCutout.width / runCutout.height;
    // Anchor the action illustration by its boots; motion affects the whole
    // silhouette, not the original pixels or the runner's collision rules.
    c.save();
    c.translate(82, footY - (airborne > .06 ? 0 : Math.abs(Math.sin(phase)) * 3));
    c.rotate(airborne > .06 ? .12 - airborne * .18 : .035 + Math.sin(phase) * .043);
    c.shadowColor = '#aad7fd72'; c.shadowBlur = 5;
    c.drawImage(runCutout, -w * .62, -h, w, h);
    c.restore();
  }
  function athlete(c,x,y,t,defender,heading=0){
    c.save();c.translate(x,y);
    const phase=Math.sin(t*.45+(defender?x*.11:0))*4.4;
    ell(c,0,8,18,7,'#00130fa0');
    c.rotate(heading);c.lineCap='round';
    const color=defender?'#9a214a':'#0061b8',edge=defender?'#f58b9a':'#a9dcff';
    const jersey=fade(c,-12,-6,12,11,[[0,edge],[.28,color],[1,defender?'#3d1229':'#0a2240']]);
    const shell=fade(c,-5,-13,7,3,[[0,defender?'#f5839a':'#fff'],[.45,defender?'#8f1a40':'#dbe9f4'],[1,defender?'#4d172f':'#849db1']]);
    for(const side of [-1,1]){
      line(c,side*6,5,side*8,11+phase*side,defender?'#c5b8c2':'#e5e9ed',4.3);
      line(c,side*8-1.6,12+phase*side,side*8+1.8,12+phase*side,'#0a1a20',3.2);
      line(c,side*11,0,side*15,5-phase*side,'#87634d',4.3);
      line(c,side*12,0,side*14,4-phase*side,'#ccab83',2);
    }
    shape(c,[[-14,-1],[-10,-6],[10,-6],[14,-1],[11,5],[7,7],[-7,7],[-11,5]],jersey);
    ell(c,-9.5,-1,4,3.4,jersey,-.5);ell(c,9.5,-1,4,3.4,jersey,.5);
    for(const side of [-1,1]){
      line(c,side*9,-2,side*13,1,edge,1.1);
      line(c,side*8,0,side*12,2,'#e7edf5a0',.8);
    }
    ell(c,0,-3,8.2,8.7,'#04111a');
    ell(c,0,-4,7.75,8.35,shell);
    line(c,-4.5,-9,-2.8,-10,'#fff9',1.1);
    line(c,0,-10.8,0,2.5,defender?'#f2d2d7':'#08488e',1.7);
    c.beginPath();c.moveTo(-5,-10);c.quadraticCurveTo(0,-14.2,5,-10);c.strokeStyle='#09212c';c.lineWidth=1.35;c.stroke();
    c.beginPath();c.moveTo(-4,-9);c.quadraticCurveTo(0,-12,4,-9);c.strokeStyle='#a9c4cc';c.lineWidth=.65;c.stroke();
    if(!defender)football(c,10,5,5.2,t);
    c.restore();
  }
  const lerp = (p, v, fraction) => Number.isFinite(p) ? p + (v - p) * fraction : v;
  function draw(c, s, dt = 0, previous = null, finished = false, hud = {}) {
    if (!c || !s || !titles[s.mode]) return;
    const t = s.tick + dt, blend = Math.min(1, dt / 3);
    c.save();
    c.setTransform(c.canvas.width / W, 0, 0, c.canvas.height / H, 0, 0);
    const runStage=s.mode==='run'?(s.tick<runStages[1].start?0:s.tick<runStages[2].start?1:2):0;
    const elapsedStage=s.mode==='run'?t-runStages[runStage].start:0;
    const scenery=runStage?clamp(elapsedStage/28,0,1):1;
    if(s.mode==='run'&&runStage&&scenery<1){
      c.drawImage(backdrop('run',runStage-1),0,0);
      c.globalAlpha=scenery*scenery*(3-2*scenery);
      c.drawImage(backdrop('run',runStage),0,0);
      c.globalAlpha=1;
    }else {if(s.mode!=='kick')c.drawImage(backdrop(s.mode,runStage),0,0);}
    if (s.mode === 'run') {
      const pace = speed(t), distance=t<1782?5*t+t*t/660:5*1782+1782*1782/660+(t-1782)*10.4;
      for (let x = -(distance % 70); x < W; x += 70) {
        box(c,x,299,37,2,'#edf9ef91');
        box(c,x+12,305,1,7,'#edf9ef48');
        box(c,x+22,305,1,7,'#edf9ef48');
      }
      for(let i=0;i<14;i++){
        const x=(W+(i*67-distance*.31)%W)%W,y=48+(i*103)%157;
        ell(c,x,y,i%4===0?1.1:.65,.7,'#d7f0ff64');
      }
      for (const at of s.obstacles) {
        const x = at - pace * dt;
        const twin=s.obstacles.some(k=>k!==at&&Math.abs(k-at)<pace*22);
        const edge=twin?'#ffcd73':'#fff1c6';
        ell(c,x+14,284,18,3.4,'#000b');
        shape(c,[[x,282],[x+7,258],[x+10,258],[x+7,282]],'#c0d0d7');
        shape(c,[[x+20,258],[x+25,258],[x+28,282],[x+23,282]],'#8a9ca8');
        box(c,x+3,259,22,9,twin?'#d68a45':'#2e72b1');
        box(c,x+4,260,20,1,edge);
        for(let k=0;k<3;k++)shape(c,[[x+5+k*6,267],[x+7+k*6,267],[x+11+k*6,261],[x+9+k*6,261]],'#fff0d3bb');
        line(c,x+1,282,x+8,282,'#ebedf0',2.6);line(c,x+22,282,x+29,282,'#c0ccd2',2.6);
      }
      const y = Math.min(250, Math.max(0, s.py + s.vy * dt + .4 * dt * dt));
      const airborne = (250 - y) / 80;
      const stage=runStages[runStage];
      type(c,stage.label,620,57,11,stage.accent,'right',800);
      if(runStage>0&&!finished&&!hud.ready&&elapsedStage<112){
        // Silent in-world lower-third, high enough never to cover the jumping line.
        const f=clamp(elapsedStage/12,0,1),out=clamp((112-elapsedStage)/18,0,1);
        c.save();c.globalAlpha=Math.min(f,out);c.translate((1-f)*48,0);
        shape(c,[[353,78],[640,78],[640,143],[332,143]],'#031220e8');
        line(c,353,78,640,78,stage.accent,1.2);
        type(c,'STAGE 0'+(runStage+1),369,96,11,stage.accent,'left',800);
        trackLetter(c,stage.headline,491,119,23,'#ffffff');
        type(c,stage.prompt,369,135,10,'#d5e6f2','left',750);
        c.restore();
      }
      for(let n=0;n<3;n++){
        line(c,18+n*13,44,27+n*13,44,n<=runStage?stage.accent:'#b3cbe240',1.4);
      }
      for(let i=0;i<9;i++){
        const drift=(i*7+t*2.8)%30, px=69-drift, py=285-(i*5+t*.7)%11;
        ell(c,px,py,.6+(i%4)*.25,.8,'#b9d9bf5e')
      }
      ell(c, 81, 286, 24 - Math.max(0, airborne * 8), 4, '#000b');
      runMascot(c, y + 32, t, airborne);
      if (airborne > .1) {
        for (let i = 0; i < 5; i++) {
          const offset = (t * 1.3 + i * 9) % 34;
          line(c, 54 - offset, y + 21 + i * 3, 61 - offset, y + 21 + i * 3, '#caeaff45');
        }
      }
    } else if (s.mode === 'dash') {
      const score=Number(hud.score)||0, front=dashFront(s.tick,score);
      box(c,33,303,574,17,fade(c,0,303,0,320,[[0,'#07161122'],[1,'#06130ef2']]));
      type(c,front.name,605,316,10,warm,'right',850);
      type(c,front.call,319,316,10,'#d8f3df','center',750);
      c.save();c.shadowColor='#c7e4ff';c.shadowBlur=10;line(c,33,69,607,69,'#daedff86',1.5);c.restore();
      const half=dashGap(s.tick,score)/2;
      for(const l of s.lanes){
        const gap=clamp(l.x+l.s*dt,34+half+20,606-half-20),a=gap-half,b=gap+half;
        // The connected shoulder-to-shoulder lines are solid; the green opening is playable.
        for(const [left,right] of [[33,a],[b,607]]){
          box(c,left,l.y+2,Math.max(0,right-left),19,'#751a3dcc');
          line(c,left,l.y+1,right,l.y+1,'#f58b9aaa',1);
          const count=Math.max(1,Math.ceil((right-left)/30));
          for(let j=0;j<count;j++){const x=left+(right-left)*(j+.5)/count;c.save();c.beginPath();c.rect(left,l.y-6,right-left,35);c.clip();athlete(c,x,l.y+11,t,true,0);c.restore()}
        }
        box(c,a,l.y+1,b-a,21,'#a7ffe41c');line(c,a,l.y-2,a,l.y+25,'#b0ffe0',1.5);line(c,b,l.y-2,b,l.y+25,'#b0ffe0',1.5);
      }
      const px = Math.abs((previous?.dashY ?? s.dashY) - s.dashY) > 60 ? s.dashX : lerp(previous?.dashX, s.dashX, blend);
      const py = Math.abs((previous?.dashY ?? s.dashY) - s.dashY) > 60 ? s.dashY : lerp(previous?.dashY, s.dashY, blend);
      ell(c, px + 13, py + 12, 21, 16, '#c3eaff39');
      const yards = Math.max(0,Math.min(50,Math.round((285-py)/4.65)));
      type(c,String(yards).padStart(2,'0')+' YDS',39,316,10,'#edf8ff','left',800);
      athlete(c, px + 13, py + 12, t, false);
    } else if(s.mode==='kick'){
      const k=s.kick;
      // Behind-the-kicker field view; upright geometry reflects the current distance.
      box(c,0,34,W,286,fade(c,0,34,0,320,[[0,'#0a2039'],[.35,'#132f43'],[1,'#175b38']]));
      box(c,0,42,W,58,'#101c2c');for(let j=0;j<64;j++){let x=j*10;box(c,x,53+(j%3)*8,7,5,j%4?'#547596':'#b3dbfc')}
      shape(c,[[160,99],[480,99],[640,320],[0,320]],'#236b46');
      for(let j=0;j<6;j++){const y=105+j*j*7.9,x=160-(y-99)*.72;line(c,x,y,640-x,y,'#ccebdd72',1.4)}
      line(c,320,105,320,320,'#d8f4e140',1);
      const upright=clamp(86-(k.distance-20)*.8,48,86);
      line(c,320,104,320,82,'#f5cd6c',5);line(c,320-upright,82,320+upright,82,'#ffe195',4);
      for(const x of [320-upright,320+upright])line(c,x,83,x,39,'#ffe195',4);
      type(c,k.distance+' YARD FIELD GOAL',320,121,15,'#f5f8ff','center');
      type(c,'WIND '+(k.wind<0?'← ':'→ ')+Math.round(Math.abs(k.wind)*45)+' MPH',320,143,11,warm,'center',800);
      const flight=k.phase===2?clamp(k.flight,0,1):k.phase===3?1:0;
      const bx=320+k.offset*upright*4*flight,by=247-184*flight-Math.sin(flight*Math.PI)*65;
      if(k.phase>=2)football(c,bx,by,Math.max(4,11-flight*6),t);else football(c,320,247,11,t);
      if(k.phase===0||k.phase===1){
        const isAim=k.phase===0,v=isAim?(k.aim+1)/2:k.power;
        box(c,110,268,420,17,'#071622');const target=isAim?clamp((1-k.wind*k.distance/45)/2,0,1):kickTarget(k.distance);
        const half=kickOutcome(k.aim,k.power,k.distance,k.wind).accuracy/2;
        const low=clamp(isAim?target-half:target-.105,0,1),high=clamp(isAim?target+half:1,0,1);
        box(c,110+420*low,268,420*(high-low),'#79cc92');
        box(c,110+420*clamp(v,0,1)-3,265,6,23,'#fff');
        type(c,isAim?'TAP TO LOCK AIM':'TAP TO LOCK POWER',320,307,15,'#ffffff','center');
      }else type(c,k.phase===2?'KICK IS IN THE AIR':k.result===1?'IT’S GOOD!':k.result===2?'SHORT':'NO GOOD',320,300,23,k.result===1?'#b9ffcf':warm,'center');
    } else {
      const center = p => [p[0] * 20 + 10, p[1] * 20 + 50];
      const trailBlend = Number.isFinite(hud.trailBlend) ? hud.trailBlend : blend;
      const segment = (p, i) => {
        const before=previous?.body?.[i];
        return center(before&&Math.abs(before[0]-p[0])<27?[lerp(before[0],p[0],trailBlend),lerp(before[1],p[1],trailBlend)]:p);
      };
      const gate=tailGate(s.tick);
      if(gate){
        const gateY=50+gate.row*20, edge=gate.open?'#81eacb':'#ffe0a4';
        const bracket=gate.open?'OPEN':'SOON';
        for(const dir of [-1,1]){
          const x=dir<0?0:W;
          halo(c,x,gateY,32,gate.open?'#62f8d25c':'#ffe2a944');
          box(c,dir<0?0:W-19,gateY-10,19,20,gate.open?'#1d5c5aa8':'#59462eaa');
          for(const y of [gateY-10,gateY+10])line(c,x,y,x-dir*20,y,edge,1.5);
          line(c,x-dir*3,gateY-8,x-dir*3,gateY+8,edge,1.7);
          type(c,bracket,x-dir*22,gateY+3,9,edge,dir<0?'left':'right',900);
        }
        box(c,241,42,158,18,'#081d2adc');
        type(c,gate.open?'SIDELINE TUNNELS OPEN':'SIDELINE TUNNELS ARMING',320,54,10,edge,'center',900);
      }
      const current=pocket(s.tick);
      if(current){
        const {x:gX,y:gY,w:gW,h:gH,danger}=current, x=gX*20,y=gY*20+40,w=gW*20,h=gH*20;
        const glow=danger?'#ff6e69':'#ffd181';
        c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
        box(c,x,y,w,h,danger?'#9e243f69':'#81501c65');
        for(let i=-h;i<w;i+=9)line(c,x+i,y+h,x+i+h,y,danger?'#ff88886b':'#ffd18162',1.5);
        c.restore();
        c.strokeStyle=glow;c.lineWidth=1.5;c.strokeRect(x+1,y+1,w-2,h-2);
        type(c,danger?'NO ENTRY':'CLEAR ZONE',x+w/2,y+h/2+3,9,'#fff5df','center',900);
      }
      const [fx, fy] = center(s.food);
      const pulse=11+Math.sin(t/9)*2;
      ell(c, fx, fy, pulse+3, pulse+3, '#ffbb4d2b');
      ell(c, fx, fy, pulse+1, pulse+1, '#ffbb4d5b');
      football(c, fx, fy, 7.4, t);
      for (let i = s.body.length - 1; i > 0; i--) {
        const [x, y] = segment(s.body[i], i), [a, b] = segment(s.body[i - 1], i - 1);
        c.lineCap = 'round';
        const drawTrail=(sx,sy,ex,ey)=>{
          line(c,sx,sy+2,ex,ey+2,'#030d1ae5',15);
          line(c,sx,sy,ex,ey,'#074681',12);
          line(c,sx,sy,ex,ey,'#518fae',8);
          line(c,sx,sy-2,ex,ey-2,'#d2f4ff',1.4);
        };
        if(Math.abs(s.body[i][0]-s.body[i-1][0])===31){
          // Logical adjacency through the tunnel, not a line across the whole pitch.
          drawTrail(x,y,x<320?-3:W+3,y);drawTrail(a,b,a<320?-3:W+3,b);
        }else drawTrail(x,y,a,b);
        if(i>1)ell(c,x,y,2.8,2.8,'#b5e5f1');
        c.lineCap = 'butt';
      }
      const [x, y] = segment(s.body[0], 0);
      c.save();c.shadowColor='#bbfaff';c.shadowBlur=8;ell(c,x,y,9.2,9.2,'#137cac');c.restore();
      mascot(c,x,y,20,t,s.body[1]?.[0]>s.body[0][0]);
    }
    const style={run:['#071222','#163254',runStages[runStage].accent,runStages[runStage].board],dash:['#08151b','#174b47','#aeeed1','GOAL-LINE FEED'],snake:['#0b1826','#254651','#d1ecf3','WASATCH LAB'],kick:['#091a2a','#234b74','#f5ce79','SPECIAL TEAMS']}[s.mode];
    box(c,0,0,W,34,style[0]);
    shape(c,[[0,0],[153,0],[128,34],[0,34]],style[1]);
    shape(c,[[534,0],[640,0],[640,34],[512,34]],style[1]);
    line(c,0,33,W,33,style[2]+'9b');
    type(c,style[3],11,21,11,style[2],'left',850);
    type(c,titles[s.mode],161,25,22,'#f1f8ff');
    const phase=s.mode==='run'?(runStage+1):s.mode==='dash'?dashZone(s.tick,Number(hud.score)||0):Math.min(9,1+Math.floor(s.tick/280));
    type(c,finished?'FINAL':'LV '+phase+(Number.isFinite(hud.score)?'  /  '+hud.score+' PTS':''),628,22,12,warm,'right',800);
    if (finished || hud.ready) {
      box(c, 0, 37, W, 283, '#050c1dcc');
      line(c, 232, 121, 408, 121, '#a8bcc97d');
      const big = finished && Number.isFinite(hud.score) ? String(hud.score).padStart(2, '0') : hud.ready || 'FINAL';
      type(c, big, 320, 195, 63, '#f5fbff', 'center');
      type(c, finished ? 'FINAL SCORE' : (hud.ready === 'SET' ? 'GAME STARTS IN A MOMENT' : 'GET READY'), 320, 223, 13, warm, 'center', 700);
    }
    c.restore();
  }
  window.ByuArcadeArt = { draw, titles, rules };
})();
