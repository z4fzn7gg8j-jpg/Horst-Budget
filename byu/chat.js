(function () {
  'use strict';
  let panel, messages, role = '', rows = [], signature = '', localChannel = null;
  function node(tag, text, cls) {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  function update() {
    if (!panel) return;
    if (role === 'projector') {
      const screen = document.getElementById('screen');
      panel.hidden = !!window.ByuDirector?.celebrating() ||
        !!screen?.querySelector('.youtube-jumbotron,.soundboard-video:not([hidden]),.cue-video-full') ||
        !!window.ByuMedia?.isPlaying();
    }
    const next = JSON.stringify(rows);
    if (next === signature) return;
    signature = next;
    messages.replaceChildren();
    if (!rows.length) messages.append(node('span', 'No recent messages. Rise & shout!'));
    for (const msg of rows.slice(role === 'projector' ? -3 : -12)) {
      const line = node('div', null, 'chat-line');
      line.append(node('strong', String(msg.name).slice(0, 20) + ': '),
        document.createTextNode(String(msg.text).slice(0, 180)));
      messages.append(line);
    }
    messages.scrollTop = messages.scrollHeight;
  }
  function receive(msg) {
    if (msg.type === 'chat-list') {
      rows = Array.isArray(msg.messages) ? msg.messages.slice(-24) : [];
      update();
    } else if (localChannel && msg.type === 'cheer' && typeof msg.name === 'string' && typeof msg.text === 'string') {
      rows = [...rows, {name: msg.name.slice(0, 20), text: msg.text.slice(0, 180)}].slice(-24);
      update();
    } else if (localChannel && msg.type === 'clear') {
      rows = [];
      update();
    }
  }
  function setup(view) {
    role = view;
    if (!['control', 'projector', 'guest', 'camera'].includes(role)) return;
    const offline = !window.ByuRelay?.configured();
    if (offline && 'BroadcastChannel' in window) {
      // Rehearsal only: tab-local, memory-only, never reads or writes the cloud session.
      localChannel = new BroadcastChannel('horst-byu-offline-chat-v1');
      localChannel.onmessage = e => receive(e.data || {});
      window.addEventListener('pagehide', () => {localChannel?.close(); localChannel = null;});
    } else if (!offline) window.ByuRelay.subscribe(receive);

    panel = node('section', null, role === 'projector' ? 'stadium-chat jumbo-chat' : 'stadium-chat device-chat');
    panel.id = 'stadiumChat';
    const heading = node('strong', offline ? 'LOCAL STADIUM CHAT' : 'LIVE STADIUM CHAT', 'chat-heading');
    messages = node('div', null, 'chat-messages');
    messages.setAttribute('aria-live', 'polite');
    if (role === 'projector') {
      panel.append(heading, messages);
      document.getElementById('screen')?.append(panel);
    } else {
      const details = node('details');
      details.append(node('summary', 'Live stadium chat'), heading, messages);
      const form = node('form');
      const input = node('input');
      input.maxLength = 180;
      input.placeholder = 'Send a cheer…';
      input.setAttribute('aria-label', 'Chat message');
      const button = node('button', 'Send');
      button.type = 'submit';
      const status = node('small', offline ? 'Rehearsal: messages stay in open stadium tabs on this browser.' :
        'Messages appear on the Jumbotron and guest devices.');
      status.setAttribute('role', 'status');
      form.append(input, button);
      form.onsubmit = async e => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        const name = role === 'control' ? 'Stadium Host' : sessionStorage.getItem('byu-guest-name') || 'Cougar Fan';
        button.disabled = true;
        try {
          if (offline) {
            if (!localChannel) throw Error('Local chat is not available on this browser.');
            const msg = {type:'cheer', name, text};
            localChannel.postMessage(msg);
            receive(msg);
          } else await window.ByuRelay.chat(name, text);
          input.value = '';
          status.textContent = offline ? 'Sent to local tabs only.' : 'Message sent.';
        } catch (err) { status.textContent = err.message; }
        finally { button.disabled = false; }
      };
      details.append(form, status);
      if (role === 'control') {
        const clear = node('button', 'Clear chat');
        clear.type = 'button';
        clear.onclick = async () => {
          if (!confirm('Clear recent stadium chat?')) return;
          try {
            if (offline) localChannel?.postMessage({type:'clear'});
            else await window.ByuRelay.clearChat();
            rows = [];
            update();
          } catch (err) { status.textContent = err.message; }
        };
        details.append(clear);
      }
      panel.append(details);
      document.body.append(panel);
    }
    update();
    if (role === 'projector') setInterval(update, 150);
  }
  window.ByuChat = {setup};
})();
