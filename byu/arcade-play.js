/* Local gameplay; only compact gameplay snapshots go to the director for joined guests. */
(function () {
  'use strict';
  const rules = window.ByuArcadeArt.rules;
  const titles = { run: 'Cosmo Run', dash: 'End Zone Dash', snake: 'Cougar Tail Chase', kick:'Field Goal Challenge' };
  const copy = {
    run: ['01 / SOUTH TUNNEL', 'Single hurdles build into doubles and fast, staggered runs. Clear each hurdle to bank 10 points.'],
    dash: ['02 / GOAL LINE', 'Five lines of defenders guard the end zone. Find the moving gaps. Sprint through an opening; tackles cost time.'],
    snake: ['03 / TRAINING GRID', 'Collect footballs and dodge red pockets. Green sideline tunnels take you across the court.'],
    kick:['04 / SPECIAL TEAMS','Tap once to lock your aim (allow for wind), then tap again to set power. Kicks get longer and tougher with each make.']
  };
  const keyboard = {run:'Keyboard: Space or Up Arrow to jump.',dash:'Keyboard: arrow keys to steer; Space to sprint.',snake:'Keyboard: arrow keys to turn.',kick:'Keyboard: Space to aim and kick.'};
  const arrows = { up: ['↑', 'Up'], down: ['↓', 'Down'], left: ['←', 'Left'], right: ['→', 'Right'] };
  const keymap = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', ' ': 'jump' };
  const movement = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const action = (key, content, label, css = '') => '<button type="button" class="' + css + '" data-game="' + key + '" aria-label="' + label + '">' + content + '</button>';

  // Same course seeds are local and intentionally never sent over the relay.
  function seeded(seed) {
    let value=seed>>>0;
    return ()=>{
      value=(Math.imul(1664525,value)+1013904223)>>>0;
      return value/4294967296;
    };
  }
  function mount(scene, mode, options = {}) {
    const practice=!options.update&&!options.relay&&new URLSearchParams(location.search).has('arcade');
    const seed=Math.floor(Math.random()*4294967296);
    let round, courseBest=null, attempt=0;
    function start(rematch=false) {
      round?.dispose();
      round=playRound(scene,mode,{...options,practice,attempt:++attempt,target:rematch?courseBest:null,
        random:seeded(seed),rematch:practice?score=>{courseBest=Math.max(courseBest??score,score);start(true)}:null});
    }
    start();
    return {dispose:()=>round?.dispose(),input:key=>round?.input(key)};
  }

  function playRound(scene, mode, options = {}) {
    if (!scene || !titles[mode]) return null;
    const [strap, instructions] = copy[mode];
    const random=options.random;
    const duration = [30, 60, 90].includes(Number(options.duration)) ? Number(options.duration) : 60;
    const pointerButtons = mode === 'kick' ? action('jump','LOCK AIM','Aim and kick','arcade-jump kick-action') : mode === 'run' ? action('jump', 'JUMP', 'Jump', 'arcade-jump') :
      '<div class="arcade-pad">' + Object.entries(arrows).map(([key, data]) => action(key, ...data, 'arcade-' + key)).join('') + '</div>' +
      (mode === 'dash' ? action('jump', 'SPRINT', 'Sprint', 'arcade-jump') : '');
    scene.innerHTML = '<section class="arcade-game" data-mode="' + mode + '">' +
      '<header class="arcade-chapter"><div class="arcade-kicker">' + strap + '</div><h2>' + titles[mode] + '</h2><span class="arcade-edition" aria-hidden="true">' +
      ({run:'SPEED / TIMING',dash:'AGILITY / BURST',snake:'CONTROL / VISION',kick:'ACCURACY / POWER'}[mode]) + '</span></header>' +
      '<p class="arcade-directions" id="arcadeDirections">' + instructions +
      '<span class="arcade-keyboard"> ' + keyboard[mode] + ' Escape to exit.</span></p>' +
      (options.relay ? '<p data-arcade-connection class="arcade-connection" role="status">' +
        (options.connected ? 'Stadium connected' : 'Reconnecting to TV. Keep playing on this phone.') + '</p>' : '') +
      '<div class="arcade-broadcast"><canvas id="board" width="1280" height="640" tabindex="0" aria-describedby="arcadeDirections" aria-label="' + titles[mode] + ' playing field"></canvas>' +
      '<div class="arcade-score" id="gameScore"><span>READY</span><strong>0</strong><span>' + duration + 's</span></div></div>' +
      (mode==='dash'?'<div class="arcade-energy"><label for="arcadeSprint">Sprint reserve</label><meter id="arcadeSprint" min="0" max="100" value="100">100%</meter><span id="arcadeSprintNote">READY</span></div>':'') +
      (options.practice?'<div class="arcade-film-room" aria-label="Practice round results"><strong>FILM ROOM</strong><span id="arcadeRunRecord">'+(Number.isFinite(options.target)?'Rematch '+(options.attempt-1)+' · Target '+options.target+' pts':'Practice · Results stay on this device')+'</span></div>':'') +
      '<div class="arcade-inputs" aria-label="Game controls">' + pointerButtons +
      '<div class="arcade-nav"><button type="button" data-rematch hidden>Rematch course</button><button type="button" data-again hidden>' + (options.practice?'New course':'Play again') + '</button><button type="button" id="arcadeExit">Exit</button></div></div>' +
      '<div class="arcade-announcement" aria-live="polite"></div></section>';

    const board = scene.querySelector('#board'), c = board.getContext('2d'), scoreLine = scene.querySelector('#gameScore');
    const meter=scene.querySelector('#arcadeSprint'), meterNote=scene.querySelector('#arcadeSprintNote');
    const record=scene.querySelector('#arcadeRunRecord'), rematch=scene.querySelector('[data-rematch]');
    const status = scene.querySelector('.arcade-announcement'), replay = scene.querySelector('[data-again]'), exit = scene.querySelector('#arcadeExit');
    const buttons = [...scene.querySelectorAll('[data-game]')], keys = new Set(), pointers = new Map(), deferred = [];
    const startAt = performance.now() + 1400, cutoff = startAt + duration * 1000;
    let tick = 0, frameId = 0, done = false, disposed = false, score = 0, streak = 0, bonus = 0;
    let py = 250, vy = 0, obstacleAt = 9, hurdleIndex=0, jumpUntil=-1, obstacles = [], dashX = 307, dashY = 285, sprintAt = 0, sprintEnds=0, hitAt = 0;
    let body = [[10, 7], [9, 7], [8, 7]], food = [19, 6], direction = [1, 0], turns = [], moveAt = 9;
    let lastTime = duration, lastScore = 0, trailPrevious = null, trailAt=0;
    let lanes = [320,390,310,245,315].map((x,i)=>({x:x+(random()-.5)*24,y:78+i*41,s:(i%2?-1:1)*(1.25+i*.12)}));
    let kick={phase:0,aim:0,power:0,distance:20,wind:0,flight:0,offset:0,result:0},kickAt=0,makes=0;
    const newKick=()=>{kick={phase:0,aim:0,power:0,distance:Math.min(62,20+makes*5),wind:makes===0?0:(random()-.5)*Math.min(.36,.12+makes*.045),flight:0,offset:0,result:0};kickAt=tick};
    const model = () => ({ mode, tick, px: 65, py, vy, obstacles: [...obstacles], dashX, dashY, lanes: lanes.map(l => ({ ...l })),
      body: body.map(p => [...p]), food: [...food], dir: [...direction],...(mode==='kick'?{kick:{...kick}}:{}) });
    function releaseAll() { keys.clear(); pointers.clear(); }
    function dispose() {
      if (disposed) return;
      disposed = true; cancelAnimationFrame(frameId); releaseAll();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', releaseAll);
      window.removeEventListener('pagehide', dispose);
      document.removeEventListener('visibilitychange', releaseAll);
    }
    function finish() {
      if (done || disposed) return;
      done = true;
      scene.querySelector('.arcade-game').dataset.finished='true';
      cancelAnimationFrame(frameId); releaseAll();
      const final = model(), best = options.end?.(final, score) ?? score;
      window.ByuArcadeArt.draw(c, final, 0, null, true, { score });
      scoreLine.children[0].textContent = 'BEST';
      scoreLine.children[1].textContent = String(best);
      scoreLine.children[2].textContent = 'FINAL';
      status.textContent = 'Final score: ' + score + '. Best: ' + best + '.';
      replay.hidden = !options.again;
      rematch.hidden = !options.rematch;
      if(record){
        const margin=Number.isFinite(options.target)?score-options.target:null;
        const progress=margin===null?'':margin===0?' · Matched course best':margin>0?' · Course best +'+margin:' · '+(-margin)+' to beat course best';
        record.textContent='Final '+score+' · Personal best '+best+progress;
      }
      if (!matchMedia('(pointer: coarse)').matches && (document.activeElement===board || buttons.includes(document.activeElement))) {
        (options.rematch?rematch:options.again?replay:exit).focus({preventScroll:true});
      }
      buttons.forEach(b => { b.disabled = true; });
    }
    function input(k) {
      if (done || disposed || !k) return;
      if (performance.now() < startAt) {
        if (deferred.length < 2 && !deferred.includes(k)) deferred.push(k);
        return;
      }
      if (mode === 'run' && (k === 'jump' || k === 'up')) {
        if(py>=250)vy=-13.6;
        else if(vy>0)jumpUntil=tick+5;
      }
      if (mode === 'dash') {
        if (k === 'jump' && tick >= sprintAt && tick >= hitAt) {
          sprintAt = tick + 145; // Recharge takes 3.6 seconds.
          sprintEnds = tick + 8;
        } else if (movement[k] && tick >= hitAt){moveDash(movement[k],3);if(collision())resetDash(true);}
      }
      if(mode==='kick'&&k==='jump'){
        if(kick.phase===0){kick.phase=1;kickAt=tick;kick.power=0}
        else if(kick.phase===1){const outcome=rules.kickOutcome(kick.aim,kick.power,kick.distance,kick.wind);kick.offset=outcome.offset;kick.result=outcome.good?1:outcome.short?2:3;kick.phase=2;kickAt=tick;kick.flight=0}
      }
      if (mode === 'snake' && movement[k] && turns.length < 2) {
        const d = movement[k], prev = turns[turns.length - 1] || direction;
        if (!(d[0] === -prev[0] && d[1] === -prev[1]) && !(d[0] === prev[0] && d[1] === prev[1])) turns.push(d);
      }
    }
    function onKey(e) {
      if (!board.isConnected || e.altKey || e.ctrlKey || e.metaKey || e.target?.matches('input, textarea, select, [contenteditable]')) return;
      if (e.key === 'Escape') { e.preventDefault(); exit.click(); return; }
      if (!keymap[e.key] || done || e.key === ' ' && e.target?.matches('button, a, [role="button"]')) return;
      const k = keymap[e.key]; e.preventDefault();
      if (!keys.has(k)) input(k);
      keys.add(k);
    }
    function onKeyUp(e) { if (keymap[e.key]) keys.delete(keymap[e.key]); }
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', releaseAll);
    window.addEventListener('pagehide', dispose);
    document.addEventListener('visibilitychange', releaseAll);
    buttons.forEach(b => {
      b.addEventListener('pointerdown', e => { if (done || e.button > 0) return; e.preventDefault(); b.setPointerCapture?.(e.pointerId); pointers.set(e.pointerId, b.dataset.game); input(b.dataset.game); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, e => pointers.delete(e.pointerId)));
      b.addEventListener('click', e => { if (e.detail === 0) input(b.dataset.game); });
    });
    board.addEventListener('click', () => { if (mode === 'run'||mode==='kick') input('jump'); });
    exit.onclick = () => { dispose(); options.exit?.(); };
    replay.onclick = () => { dispose(); options.again?.(); };
    rematch.onclick=()=>{ if(done&&options.rematch)options.rematch(score); };
    function moveDash(d, speed) { dashX = clamp(dashX + d[0] * speed, 33, 579); dashY = clamp(dashY + d[1] * speed, 30, 285); }
    function collision() {
      return rules.dashCollision(dashX,dashY,lanes,tick,score);
    }
    function resetDash(tackle) {
      if (tackle) { streak = 0; hitAt = tick + 32; status.textContent='Tackled! Find the next opening.'; }
      else { streak++; score += 6 + Math.min(6, streak - 1); status.textContent='Touchdown! Next drive.'; }
      sprintEnds=tick;dashY = 285; dashX = 307;
    }
    function update() {
      tick++;
      if (mode === 'run') {
        vy = Math.min(15, vy + .79); py = Math.min(250, py + vy); if (py === 250){vy=tick<=jumpUntil?-13.6:0;jumpUntil=-1;}
        if (tick >= obstacleAt) {
          obstacles.push(640); obstacleAt = tick + rules.runGap(tick,hurdleIndex++,random);
        }
        const speed = rules.speed(tick);
        obstacles = obstacles.map(x => {
          if (x >= 40 && x - speed < 40) bonus += 10;
          return x - speed;
        }).filter(x => x > -40);
        if (obstacles.some(x => x < 93 && x + 24 > 72 && py > 230)) { finish(); return; }
        score = Math.floor(tick / 6) + bonus;
      } else if (mode === 'dash') {
        lanes=lanes.map((l,i)=>rules.defender(l,i,tick,{x:dashX,y:dashY},score));
        if (tick >= hitAt) {
          const active = new Set([...keys, ...pointers.values()]);
          let x = Number(active.has('right')) - Number(active.has('left'));
          let y = Number(active.has('down')) - Number(active.has('up'));
          const sprinting=tick<sprintEnds;
          if(sprinting)y=-1;
          if(x||y){
            const ratio=x&&y ? .707106781 : 1,speed=sprinting?10.5:5.4;
            // Substeps keep a sprint from skipping collision in a tight gap.
            for(let i=0;i<3;i++){moveDash([x,y],speed*ratio/3);if(collision()){resetDash(true);return;}}
          }
          if (collision()) resetDash(true);
          else if (dashY < 53) resetDash(false);
        }
      } else if(mode==='kick'){
        const elapsed=tick-kickAt;
        if(kick.phase===0)kick.aim=Math.sin(elapsed*(.064+makes*.0035));
        else if(kick.phase===1)kick.power=(Math.sin(elapsed*(.055+makes*.0025)-Math.PI/2)+1)/2;
        else if(kick.phase===2){kick.flight=Math.min(1,elapsed/35);if(kick.flight===1){kick.phase=3;kickAt=tick;if(kick.result===1){makes++;score+=3;status.textContent='Field goal! '+score+' points.'}else status.textContent=kick.result===2?'Kick fell short. Try again.':'Missed wide. Try again.'}}
        else if(elapsed>=40)newKick();
      } else if (tick >= moveAt) {
        const hazard=rules.pocket(tick);
        if(rules.inside(hazard,food)&&body.length<430)food=rules.tailFood(body,tick,random);
        moveAt = tick + Math.max(3, 7 - Math.floor(score / 3) - Math.floor(tick / 700));
        direction = turns.shift() || direction;
        const head = rules.tailStep(body[0],direction,tick);
        const eat = head[0] === food[0] && head[1] === food[1];
        if (head[0] < 0 || head[0] >= 32 || head[1] < 0 || head[1] >= 14 ||
          body.slice(0, eat ? body.length : -1).some(p => p[0] === head[0] && p[1] === head[1]) || (hazard?.danger && rules.inside(hazard,head))) { finish(); return; }
        trailPrevious = {body: body.map(p => [...p])};trailAt=performance.now();body.unshift(head);
        if (eat) { score++; if (body.length === 448) { finish(); return; } food = rules.tailFood(body,tick,random); }
        else body.pop();
      }
    }
    let nextAt = startAt + 25, lastPublish = -Infinity, started = false;
    const first = model(); options.update?.(first, score, duration);
    window.ByuArcadeArt.draw(c, first, 0, null, false, { score, ready: 'SET' });
    function frame(now) {
      if (!board.isConnected) { dispose(); return; }
      if (done) return;
      if (now >= cutoff) { finish(); return; }
      const seconds = Math.min(duration, Math.ceil((cutoff - now) / 1000));
      if (now >= startAt && !started) {
        started = true; scoreLine.children[0].textContent = 'SCORE';
        status.textContent = 'Go!'; deferred.splice(0).forEach(input);
      }
      // Cap catch-up on a resumed tab, while keeping the actual round timer honest.
      nextAt = Math.max(nextAt, now - 125);
      while (now >= nextAt && started && !done) { nextAt += 25; update(); }
      if (done) return;
      const snapshot = model();
      window.ByuArcadeArt.draw(c, snapshot, 0, trailPrevious, false, { score, ready: !started ? 'SET' : '', trailBlend: clamp((now - trailAt) / 85, 0, 1) });
      if(meter){
        const charge=clamp(Math.round(100*(1-(sprintAt-tick)/145)),0,100);
        if(meter.value!==charge)meter.value=charge;
        const note=tick<sprintEnds?'BURST':charge===100?'READY':'RECHARGING';
        if(meterNote.textContent!==note)meterNote.textContent=note;
      }
      if(mode==='kick'){const b=buttons[0];if(b){b.textContent=kick.phase===0?'LOCK AIM':kick.phase===1?'KICK':kick.phase===2?'IN FLIGHT':'NEXT KICK';b.disabled=kick.phase>=2;}}
      if (score !== lastScore) { scoreLine.children[1].textContent = String(score); lastScore = score; }
      if (seconds !== lastTime) { scoreLine.children[2].textContent = seconds + 's'; lastTime = seconds; }
      if (now - lastPublish >= 100) { options.update?.(snapshot, score, seconds); lastPublish = now; }
      frameId = requestAnimationFrame(frame);
    }
    if (!matchMedia('(pointer: coarse)').matches) board.focus({preventScroll:true});
    frameId = requestAnimationFrame(frame);
    return { dispose, input };
  }
  window.ByuArcadePlay = { titles, mount, seeded };
})();
