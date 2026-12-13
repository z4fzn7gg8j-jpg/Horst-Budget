/* A one-tap presentation control for the TV, projector, and family browsers. */
(() => {
  'use strict';
  const root = document.documentElement;
  let lock, pending, active = true, fullscreenPending = false, started=false;
  const isVisible = () => active && document.visibilityState === 'visible';
  async function keepAwake() {
    if (lock || pending || !navigator.wakeLock || !isVisible()) return;
    try {
      pending = navigator.wakeLock.request('screen');
      const handle = await pending;
      if (!isVisible()) {
        await handle.release();
        return;
      }
      lock = handle;
      handle.addEventListener('release', () => { if (lock === handle) lock = null; }, {once:true});
    } catch {
      // Low battery, an inactive document, or an unsupported browser is OK.
    } finally {
      pending = null;
    }
  }
  function attach() {
    const screen = document.getElementById('screen');
    const tools = document.getElementById('fullscreenTools');
    const button = document.getElementById('fullscreenButton');
    if (!screen || !button || !tools) return;
    const presenting = () => screen.classList.contains('projector-presentation');
    const fullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
    function sync() {
      tools.hidden = fullscreen();
      button.textContent = presenting() ? 'Exit presentation' : started ? 'Fullscreen' : 'Start Game Day';
      button.setAttribute('aria-pressed', String(presenting() || fullscreen()));
    }
    function exitPresentation() {
      screen.classList.remove('projector-presentation');
      sync();
    }
    button.addEventListener('click', async () => {
      if (presenting()) return exitPresentation();
      if (fullscreenPending) return;
      // Do both while handling the click; iOS may deny playback after an await.
      window.ByuSoundboard?.unlock()?.then(result=>{started=!!result?.audioReady;sync()}).catch(()=>{});
      window.ByuYClap?.unlock()?.catch(() => {});
      keepAwake();
      fullscreenPending = true;
      try {
        if (root.requestFullscreen && document.fullscreenEnabled !== false) {
          await root.requestFullscreen();
        } else if (root.webkitRequestFullscreen && document.webkitFullscreenEnabled !== false) {
          const result = root.webkitRequestFullscreen();
          if (result?.then) await result;
          // Some prefixed implementations return nothing, including on denial.
          else await new Promise(resolve => setTimeout(resolve, 400));
        }
        if (!fullscreen()) screen.classList.add('projector-presentation');
      } catch {
        screen.classList.add('projector-presentation');
      } finally {
        fullscreenPending = false;
        sync();
      }
    });
    for (const ev of ['fullscreenchange','webkitfullscreenchange']) {
      document.addEventListener(ev, () => {
        if (fullscreen()) exitPresentation();
        else sync();
        keepAwake();
      });
    }
    for (const ev of ['fullscreenerror','webkitfullscreenerror']) {
      document.addEventListener(ev, () => {
        if (!fullscreen()) screen.classList.add('projector-presentation');
        sync();
      });
    }
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && presenting() && !e.defaultPrevented) exitPresentation();
    });
    document.addEventListener('visibilitychange', keepAwake);
    window.addEventListener('pageshow', () => { active = true; keepAwake(); });
    window.addEventListener('pagehide', () => {
      active = false;
      const handle = lock;
      lock = null;
      handle?.release().catch(() => {});
    });
    sync();
    keepAwake();
  }
  window.ByuProjectorDisplay = { attach };
})();
