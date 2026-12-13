/* Stadium broadcast art direction. Keep media playback and Director timing separate. */
(() => {
  'use strict';
  const cover = '/byu/assets/';
  const photoFile=id=>cover+(window.ByuHouseIntro?.cleanPhoto?.(id)||id)+'.webp';
  const art = {
    touchdown:    ['strike',   'OFFENSE / SCORING PLAY',   '+6',   'IMG_0837', '74% 40%', 'END ZONE'],
    first:        ['chains',   'OFFENSE / MOVE THE CHAINS','1ST',  'IMG_0834', '65% 39%', 'NEW SERIES'],
    defense:      ['wall',     'DEFENSE / MAKE NOISE',    'D',    'IMG_0831', '55% 40%', 'PROTECT THIS HOUSE'],
    third:        ['pressure', 'DEFENSE / THIRD DOWN',    '03',   'IMG_0817', '64% 40%', 'GET LOUD'],
    interception: ['pick',     'DEFENSE / TAKEAWAY',       'INT',  'IMG_0831', '56% 44%', 'POSSESSION CHANGE'],
    sack:         ['impact',   'DEFENSE / BACKFIELD',     '−',    'IMG_0831', '67% 48%', 'POCKET COLLAPSE'],
    fumble:       ['scramble', 'DEFENSE / LOOSE BALL',    'REC',  'IMG_0835', '50% 59%', 'RECOVERED'],
    downs:        ['lockdown', 'DEFENSE / FOURTH DOWN',   'STOP', 'IMG_0835', '62% 52%', 'POSSESSION CHANGE'],
    blocked:      ['block',    'SPECIAL TEAMS / BLOCK',   'X',    'IMG_0832', '65% 54%', 'KICK DENIED'],
    bigplay:      ['spot',     'COUGAR FOOTBALL / LIVE',  '!',    'IMG_0820', '50% 44%', 'MOMENTUM SHIFT'],
    field:        ['uprights', 'SPECIAL TEAMS / SCORING', '+3',   'IMG_0836', '60% 56%', 'THROUGH THE UPRIGHTS'],
    fourth:       ['night',    'LAVELL EDWARDS / PROVO',   'IV',   'IMG_0821', '50% 45%', 'THE FINAL FRAME'],
    victory:      ['final',    'COUGAR FOOTBALL / FINAL', 'W',    'IMG_0819', '60% 55%', 'RISE & SHOUT'],
    penalty:      ['flag',     'OFFICIALS / PENALTY',      'FLAG', 'IMG_0840', '62% 38%', 'PLAY UNDER REVIEW'],
    custom:       ['spot',     'HORST FAMILY STADIUM',    'Y',    'IMG_0820', '50% 44%', 'COUGAR FOOTBALL']
  };
  const guides = {
    strike: '<path d="M1 90L82 10 M13 100L100 14 M38 100L100 39 M-8 99L22 71"/>',
    chains: '<path d="M18 0L6 100 M37 0L30 100 M60 0V100 M80 0L88 100 M0 60H100 M0 78H100 M0 95H100"/><path class="br-hl" d="M0 72H100"/>',
    wall: '<path d="M20 100V23L50 5l30 18v77M30 100V30l20-12 20 12v70M40 100V38l10-6 10 6v62"/>',
    pressure: '<path d="M0 50h37l5-18 8 37 8-30 5 11h37"/><path d="M50 0v19m0 62v19M15 50a35 35 0 1 0 70 0a35 35 0 1 0-70 0"/>',
    pick: '<path class="br-hl" d="M8 87Q34 57 60 38L89 12m-16 2l16-2-3 16"/><path d="M8 87Q53 80 66 65Q75 55 60 38l-7 14m7-14l12 8"/>',
    impact: '<path d="M50 51L6 8m44 43L74 0M50 51l50-15M50 51l40 49M50 51l-22 49M50 51L0 58M47 49l-5 3m13-2l7 4"/><circle cx="50" cy="51" r="21"/><circle cx="50" cy="51" r="31"/>',
    scramble: '<path d="M5 78Q27 63 34 64T46 46T66 38L93 20"/><ellipse cx="68" cy="29" rx="8" ry="4" transform="rotate(-32 68 29)"/><circle cx="45" cy="48" r="7"/><circle cx="45" cy="48" r="14"/>',
    lockdown: '<path d="M0 0l23 24 9 30v46M100 0L77 24l-9 30v46M10 0l19 21 11 32v47M90 0L71 21 60 53v47"/><path class="br-hl" d="M40 46h20"/>',
    block: '<path d="M0 87Q34 28 65 45l28 17m-11-3l11 3-4-12"/><path class="br-hl" d="M54 36l18 18M72 36L54 54"/>',
    spot: '<path d="M10 0l34 100m46-100L56 100M1 0l41 100m57-100L58 100"/>',
    uprights: '<path class="br-hl" d="M32 9v50h36V9M50 60v39"/><path d="M5 68Q34 14 48 20T83 43"/>',
    night: '<path d="M0 77h100M0 82h100M6 100l28-16M94 100L66 84M1 61l13-4 17 6 11-20 12 11 9-17 19 27 18-10"/>',
    final: '<path d="M50 83L11 48m39 35L26 19m24 64L48 5m2 78l24-64M50 83l37-35"/><ellipse cx="50" cy="82" rx="38" ry="11"/>',
    flag: '<path d="M20 91l20-79m-1 7q13-10 39 1L67 49q-25-10-36-2M5 69h90"/>'
  };

  // The alternate is an editorial package, not a filter over the default shot.
  const alternates = {
    touchdown:    ['End Zone Edition', 'cover', 'pressbox/byu-vs-texas-entrance', '50% 59%', 'SCORING DRIVE', '06', 'FIELD STUDY'],
    first:        ['Chain Crew', 'measure', 'pressbox/kstate-action', '61% 50%', 'NEW SET OF DOWNS', '1ST', 'MOVE THE CHAINS'],
    defense:      ['Hold the Line', 'gate', 'pressbox/kstate-defense', '48% 52%', 'DEFENSIVE STAND', 'D', 'HOLD THE LINE'],
    third:        ['The Noise Deck', 'noise', 'pressbox/touchdown-stands', '62% 63%', 'THE STUDENT SECTION', '03', 'ON YOUR FEET'],
    interception: ['Momentum Flip', 'reverse', 'IMG_0835', '50% 52%', 'TAKEAWAY / NEW POSSESSION', '↶', 'COUGAR BALL'],
    sack:         ['Pocket Collapse', 'impact-cut', 'IMG_0831', '39% 43%', 'BACKFIELD PRESSURE', '−', 'POCKET COLLAPSE'],
    fumble:       ['Ball Found', 'tracking', 'celebration-archive/archive-quarterback', '45% 53%', 'TURNOVER RECOVERED', 'REC', 'POSSESSION CHANGE'],
    downs:        ['Closed for Business', 'lockout', 'pressbox/texas-huddle', '57% 62%', 'FOURTH DOWN STOP', '×', 'THE DRIVE ENDS HERE'],
    blocked:      ['Flight Denied', 'airspace', 'IMG_0836', '58% 49%', 'SPECIAL TEAMS / BLOCK', 'X', 'FLIGHT DENIED'],
    bigplay:      ['The Highlight', 'highlight', 'IMG_0818', '56% 48%', 'THE HIGHLIGHT', '!', 'MOMENTUM SHIFT'],
    field:        ['Straight Through', 'upright-view', 'IMG_0832', '52% 65%', 'POINTS ON THE BOARD', '+3', 'THROUGH THE UPRIGHTS'],
    fourth:       ['Last Light', 'last-light', 'pressbox/stadium-wasatch', '61% 51%', 'THE FINAL QUARTER', 'IV', 'FINISH STRONG'],
    victory:      ['The Victory Edition', 'field-rush', 'celebration-archive/2009-rivalry-field-rush', '61% 51%', 'FINAL WHISTLE', 'W', 'LAVELL EDWARDS STADIUM'],
    penalty:      ['Official Notice', 'official', 'IMG_0839', '57% 32%', 'OFFICIALS / PENALTY', '!', 'FLAG ON THE PLAY']
  };
  const photoCredit = {
    'pressbox/byu-vs-texas-entrance':'Ken Lund / CC BY-SA 2.0',
    'pressbox/kstate-action':'Ken Lund / CC BY-SA 2.0',
    'pressbox/kstate-defense':'Ken Lund / CC BY-SA 2.0',
    'pressbox/touchdown-stands':'Dalee Despain / CC BY-SA 4.0',
    'pressbox/texas-huddle':'Ken Lund / CC BY-SA 2.0',
    'pressbox/stadium-wasatch':'Pastelitodepapa / CC BY 4.0',
    'celebration-archive/archive-quarterback':'Ken Lund / CC BY-SA 2.0',
    'celebration-archive/2009-rivalry-field-rush':'qbac07 / CC BY 2.0'
  };
  const alternateName = event => alternates[event]?.[0] || '';

  const playoffCues=new Set(['touchdown','interception','sack','field','fourth','bigplay','victory']);
  function addPlayoffBadge(frame,event){
    if(!playoffCues.has(event))return;
    const badge=window.ByuHouseIntro?.playoffBadge('cue');
    if(badge)frame.append(badge);
  }
  function renderAlternate(root, options, preset){
    const [name, layout, chosen, focus, kicker, token, tag] = alternates[options.event];
    const [shape,,,fallback] = preset;
    const explicit = /^IMG_\d{4}(?:\(1\))?$/.test(options.graphic || '');
    const frame = node('article', 'br-stage br-alt');
    frame.dataset.look = 'alt-' + options.event;
    frame.dataset.composition = layout;
    frame.dataset.motion = options.animation === 'none' ? 'static' : 'live';
    frame.setAttribute('aria-label', name + ' celebration look');
    const image = node('img', 'br-image br-alt-image');
    if(!explicit)image.addEventListener('error',()=>{image.src=photoFile(fallback)},{once:true});
    image.src=photoFile(explicit?options.graphic:chosen);
    image.alt='';
    image.style.objectPosition=explicit?'center':focus;
    const diagram = node('div', 'br-alt-diagram');
    diagram.setAttribute('aria-hidden','true');
    diagram.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">'+guides[shape]+'</svg>';
    const id = node('span','br-alt-token',token);
    id.setAttribute('aria-hidden','true');
    const flag = node('div','br-alt-signature');
    const mark = node('img','br-alt-mark');
    mark.src=cover+'IMG_0806.webp';
    mark.alt='BYU';
    flag.append(mark,node('span','br-alt-edition',name));
    const copy=node('div','br-alt-copy');
    const title=node('h1','br-title br-alt-title',options.title);
    title.dataset.long=options.title.length>=18?'yes':'no';
    if(options.lettering==='none')title.style.animation='none';
    copy.append(node('span','br-alt-kicker',kicker),title,node('p','br-alt-subtitle',options.subtitle));
    const foot=node('div','br-alt-foot');
    const credit=node('span','br-alt-credit',!explicit&&photoCredit[chosen]?photoCredit[chosen]:'HORST FAMILY STADIUM');
    const caption=node('span','',layout==='field-rush'&&!explicit?'ARCHIVE PHOTO • BYU–UTAH, 2009':tag);
    foot.append(caption,credit);
    image.addEventListener('error',()=>{caption.textContent=tag;credit.textContent='HORST FAMILY STADIUM'},{once:true});
    foot.setAttribute('aria-hidden','true');
    frame.append(image,diagram,id,flag,copy,foot);
    addPlayoffBadge(frame,options.event);
    root.replaceChildren(frame);
    return true;
  }

  function node(tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  const photoArchive = {
    touchdown: 'touchdown-stands', defense: 'texas-huddle', sack: 'tunnel-at-dusk',
    bigplay: 'cosmo-fire', fourth: 'game-day-crowd', victory: 'touchdown-stands'
  };
  const cosmoOutline = '285,80 299,68 314,64 334,62 350,65 361,81 356,105 343,117 357,149 379,187 403,218 430,236 461,247 472,225 471,209 483,188 489,168 505,158 522,149 539,125 568,109 600,103 626,97 644,100 652,113 651,134 640,151 646,178 639,204 655,226 678,236 709,248 727,265 732,295 752,318 773,341 790,369 797,399 792,426 783,441 780,477 765,506 493,506 477,471 467,423 459,382 444,349 414,325 388,296 365,266 346,231 332,198 317,161 310,134 295,117 284,101';
  const playerLooks={bear:['47','BEAR BACHMEIER'],lj:['4','LJ MARTIN'],legend:['1','LEGEND GLASKER'],satuala:['11','FALETAU SATUALA'],prassas:['','TOMMY PRASSAS']};
  function render(root, {event, title, subtitle, graphic, animation, lettering, look, player, archived}){
    if(!root)return false;
    const family=archived?.family||(archived?.group==='six'?'picksix':event);
    const named=archived?.player&&window.ByuPlayerCelebrations?.render(archived.wire, {animation,lettering});
    if(named){
      named.classList.add('br-stage');
      named.dataset.player=archived.player;
      if(!named.querySelector('.cfp-lockup-cue'))addPlayoffBadge(named,event);
      root.replaceChildren(named);return true;
    }
    const team=(look!=='alternate'||family!==event)&&window.ByuTeamCelebrations?.render(family,{title,subtitle,graphic,animation,lettering,look});
    if(team){
      addPlayoffBadge(team,event);
      root.replaceChildren(team);return true;
    }
    const preset = art[event] || (/^custom[a-z0-9]{12}$/.test(event) ? art.custom : null);
    if (!root || !preset) return false;
    if (look === 'alternate' && alternates[event]) return renderAlternate(root,{event,title,subtitle,graphic,animation,lettering},preset);
    const [shape, kicker, token, stockPhoto, anchor, note] = preset;
    const explicit = /^IMG_\d{4}(?:\(1\))?$/.test(graphic || '');
    const card = node('article', 'br-stage');
    card.dataset.look = shape;
    if (playerLooks[player])card.dataset.player=player;
    card.dataset.motion = animation === 'none' ? 'static' : 'live';
    const archive = !explicit && photoArchive[event];
    const image = node('img', 'br-image');
    if (archive) image.addEventListener('error', () => { image.src = photoFile(stockPhoto); }, {once: true});
    image.src = photoFile(explicit ? graphic : archive ? 'pressbox/' + archive : stockPhoto);
    image.alt = '';
    image.style.objectPosition = explicit ? 'center' : anchor;
    const hero = !explicit && (!player||player==='bear') && ['touchdown','victory'].includes(event) && node('div', 'br-hero');
    if (hero) {
      hero.setAttribute('aria-hidden', 'true');
      if (event === 'victory') {
        hero.innerHTML = '<svg viewBox="282 57 515 449" preserveAspectRatio="xMidYMax meet" focusable="false"><defs><clipPath id="br-victory-hero"><polygon points="' + cosmoOutline + '"/></clipPath></defs><image href="' + cover + 'IMG_0819.webp" width="900" height="506" clip-path="url(#br-victory-hero)"/></svg>';
      } else {
        // Hand-traced silhouette in source coordinates; the original remains untouched.
        const outline = 'M386 106Q387 66 419 47L454 34Q480 31 512 59L526 82 534 119 543 154Q566 168 579 180L595 220 619 269Q644 258 667 272L684 292Q699 303 706 335L713 362 697 374 667 382 643 370 630 357 590 353 575 428 581 461Q595 480 619 491L650 530 692 568Q707 588 716 624L722 647Q733 664 730 692L738 733Q746 751 750 784L751 818 751 853 763 882 768 902 789 923 813 951Q821 963 807 976L772 979 736 970 709 970 697 945 706 909 705 879 694 849 682 804Q665 770 669 730L667 702 654 668 637 641 601 623 567 608 532 590Q539 621 537 645L548 698 542 740 540 777Q538 797 523 807L494 817Q464 813 420 784L378 768 370 774 354 770 339 783 320 797Q302 805 290 790L283 768Q284 747 301 722L325 695 328 667 338 655 350 660 365 653 375 660 383 676 395 681 396 691 406 705 433 717 422 672 399 610 379 570 380 530 385 493 377 461 370 415 368 380 364 349 356 328Q340 344 326 359L282 385 268 382 260 361 255 345 244 335 242 318 246 301 255 302 263 314 277 314 290 321 305 310 327 293 336 266 342 238 366 214 397 194 416 182 404 168 382 173 371 165 402 161 388 143 389 128 377 129 375 124 389 119Z';
        hero.innerHTML = '<svg viewBox="237 25 585 975" preserveAspectRatio="xMidYMax meet" focusable="false"><defs><clipPath id="br-touchdown-hero"><path d="' + outline + '"/></clipPath></defs><image href="' + cover + 'IMG_0837.webp" width="1000" height="1000" clip-path="url(#br-touchdown-hero)"/></svg>';
      }
    }
    const haze = node('div', 'br-haze');
    const diagram = node('div', 'br-diagram');
    diagram.setAttribute('aria-hidden', 'true');
    diagram.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">' + guides[shape] + '</svg>';
    const emblem = node('span', 'br-token', token);
    emblem.setAttribute('aria-hidden', 'true');
    const mark = node('img', 'br-mark');
    mark.src = cover + 'IMG_0806.webp';
    mark.alt = 'BYU';
    const text = node('div', 'br-copy');
    const headline = node('h1', 'br-title', title);
    if (lettering === 'none') headline.style.animation = 'none';
    if (title.length >= 18) headline.dataset.long = 'true';
    text.append(node('span', 'br-kicker', kicker), headline, node('p', 'br-subtitle', subtitle));
    const foot = node('div', 'br-foot');
    foot.append(node('span', 'br-note', note), node('span', 'br-site', 'HORST FAMILY STADIUM'));
    foot.setAttribute('aria-hidden', 'true');
    card.append(image, haze, diagram, emblem);
    if (hero) card.append(hero);
    if (playerLooks[player]&&player!=='bear'){
      const [number,name]=playerLooks[player];
      const identity=node('div','br-player-identity');
      if(number)identity.append(node('span','br-player-number',number));
      identity.append(node('small','br-player-name',name));card.append(identity);
    }
    card.append(mark, text, foot);
    addPlayoffBadge(card,event);
    root.replaceChildren(card);
    return true;
  }

  window.ByuBroadcast = {render, alternateName, keys: Object.keys(art).filter(k => k !== 'custom')};
})();
