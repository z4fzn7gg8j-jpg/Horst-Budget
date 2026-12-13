/* Opt-in jumbotron chant. The visual floor still works if sound is blocked. */
(() => {
  'use strict';
  const KEY = 'customyclapchantbx'; // Existing relay allows custom + 12 ASCII characters.
  const SOUND = '/byu/assets/pressbox/y-clap.mp3?v=repeat-rhythm-1';
  const GROUPS = [[0.38,0.96,1.54],[2.12,2.64,3.16],[3.68,4.145,4.61],[5.075,5.49,5.905],[6.32,6.69,7.06],[7.43,7.76,8.09],[8.425,8.72,9.015]];
  const BEATS = GROUPS.flat();
  const SHOUT = 9.58;
  const HOLD = 12;
  const config = Object.freeze({
    title:'Y-Clap', duration:HOLD, graphic:'rotate', sound:'none', animation:'none',
    lettering:'none', capture:false, replay:false, returnTo:'activity'
  });
  let audio, running = null, unlocking = false;

  function getAudio() {
    if (!audio) {
      audio = new Audio();
      audio.preload = 'auto';
      audio.playsInline = true;
      audio.volume = 0.74;
    }
    return audio;
  }

  function prepare() {
    if (running || unlocking) return;
    const player = getAudio();
    if (!player.src.endsWith(SOUND)) player.src = SOUND;
  }

  // Explicit Jumbotron operator gesture. Keep the same media element for
  // future remote cues so browser playback permission can carry over.
  async function unlock() {
    if (running || unlocking) return;
    unlocking = true;
    const player = getAudio();
    player.src = '/byu/unlock.mp4';
    try { await player.play(); }
    finally {
      unlocking = false;
      if (!running) {
        player.pause();
        prepare();
      }
    }
  }

  function stop() {
    const job = running;
    running = null;
    if (job) {
      cancelAnimationFrame(job.frame);
      clearTimeout(job.readyTimeout);
      job.ack();
    }
    if (!unlocking) audio?.pause();
  }

  function silence() {
    if (!running) return;
    const job = running;
    if (job.phase === 'audio') job.zero = performance.now() - getAudio().currentTime * 1000;
    job.phase = 'silent';
    audio?.pause();
    clearTimeout(job.readyTimeout);
    job.ack();
  }

  function label(tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function run(scene, {muted = false} = {}) {
    stop();
    if (!scene) return Promise.resolve();
    const player = getAudio();
    if (!player.src.endsWith(SOUND)) player.src = SOUND;

    const card = label('article', 'yclap-stage');
    const image = label('img', 'yclap-photo');
    image.src = '/byu/assets/pressbox/touchdown-stands.webp';
    image.alt = '';
    const header = label('header', 'yclap-header', 'HORST FAMILY STADIUM');
    const content = label('div', 'yclap-copy');
    const title = label('h1', 'yclap-title', 'Y-CLAP');
    const line = label('p', 'yclap-call', 'GET READY');
    const hint = label('p', 'yclap-hint', 'DRUM • DRUM • CLAP');
    const rhythm = label('div', 'yclap-rail');
    rhythm.setAttribute('aria-hidden', 'true');
    const pips = GROUPS.flatMap(group => {
      const bar = label('span','yclap-group');
      const items = group.map((_,index) => {
        const pip = label('i','yclap-pip');
        pip.dataset.hit = index === 2 ? 'clap' : 'drum';
        return pip;
      });
      bar.append(...items);
      rhythm.append(bar);
      return items;
    });
    content.append(title, line, hint);
    card.append(image, header, content, rhythm);
    scene.replaceChildren(card);

    let ack;
    const ready = new Promise(resolve => { ack = resolve; });
    const job = {zero:performance.now(), phase:muted?'silent':'waiting', frame:0, readyTimeout:0, ack};
    running = job;
    let lastBeat = -2, lastPhase = '';
    function update(time) {
      if (running !== job) return;
      if (!card.isConnected) { stop(); return; }
      if (job.phase === 'audio' && player.ended) {
        job.zero = time - player.currentTime * 1000;
        job.phase = 'silent';
      }
      const second = job.phase === 'audio' ? player.currentTime : job.phase === 'waiting' ? 0 : (time-job.zero)/1000;
      let beat = -1;
      while (beat + 1 < BEATS.length && second >= BEATS[beat+1]) beat++;
      const phase = second >= SHOUT ? 'shout' : beat >= 0 ? 'rhythm' : 'ready';
      const display = phase + ':' + (job.phase === 'silent' ? 'visual' : 'audio');
      if (display !== lastPhase) {
        card.dataset.phase = phase;
        line.textContent = {ready:'GET READY', rhythm:'CLAP THE BEAT', shout:'COUGARS!'}[phase];
        hint.textContent = {ready:'DRUM • DRUM • CLAP', rhythm:'DRUM • DRUM • CLAP', shout:'LET ’EM HEAR YOU'}[phase];
        lastPhase = display;
      }
      if (lastBeat !== beat) {
        pips.forEach((pip,i) => { pip.dataset.beat = i===beat?'now':i<beat?'past':'next'; });
        lastBeat = beat;
      }
      // End any lingering audio at the cue boundary, even if the Director
      // has not rendered the next activity yet.
      if (second >= HOLD) { stop(); return; }
      job.frame = requestAnimationFrame(update);
    }

    function fallback() {
      if (running !== job || job.phase !== 'waiting') return;
      player.pause();
      job.zero = performance.now();
      job.phase = 'silent';
      clearTimeout(job.readyTimeout);
      ack();
    }

    if (muted) ack();
    else {
      // Do not let blocked or unavailable audio stall the stadium show.
      job.readyTimeout = setTimeout(fallback, 650);
      player.currentTime = 0;
      player.play().then(() => {
        if (running !== job || job.phase !== 'waiting') return;
        job.phase = 'audio';
        clearTimeout(job.readyTimeout);
        ack();
      }).catch(fallback);
    }
    job.frame = requestAnimationFrame(update);
    return ready;
  }

  window.addEventListener('pagehide', stop);
  window.ByuYClap = {KEY, config, prepare, unlock, run, stop, silence};
})();
