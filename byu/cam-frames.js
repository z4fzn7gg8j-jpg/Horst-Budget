(function(){'use strict';
const themes={
 'Cougar Cam':{key:'cougar',title:'COUGAR CAM',tag:'RISE & SHOUT TOGETHER',segment:'01 / CROWD SHOT',lead:'COUGAR',end:'CAM',photo:'IMG_0818.webp',size:[900,506],crop:[112,15,498,491],outline:'310,23 322,25 321,35 310,50 300,63 287,82 283,95 295,103 299,116 311,126 318,136 322,151 327,166 329,179 318,186 338,197 350,205 361,210 367,220 370,226 369,239 355,237 338,230 313,226 292,250 287,270 302,281 315,276 334,277 354,284 375,300 363,274 361,244 360,221 352,199 342,181 342,165 350,145 367,136 383,133 396,139 420,132 448,129 474,132 506,142 525,153 549,148 564,147 575,155 579,170 572,190 559,201 548,207 547,227 543,259 536,285 529,302 526,320 526,340 521,359 541,368 558,378 567,395 574,413 574,434 568,453 575,465 580,487 587,505 278,505 277,488 276,470 270,448 254,442 225,433 205,417 185,402 163,380 145,357 132,332 126,304 127,277 135,249 144,227 159,201 173,182 188,166 203,151 210,135 221,115 234,100 245,92 261,80 265,69 282,51 299,36'},
 'Cosmo Dance Cam':{key:'dance',title:'COSMO DANCE CAM',tag:'THE FLOOR IS YOURS',segment:'02 / IN THE SPOTLIGHT',lead:'COSMO',end:'DANCE CAM',photo:'IMG_0815.webp',size:[908,1000],crop:[175,203,562,797],outline:'278,288 299,272 317,271 337,255 362,240 389,231 405,226 420,203 440,208 457,230 460,258 449,282 454,319 470,329 487,327 514,304 546,285 566,291 577,311 580,344 594,384 610,421 626,441 638,467 624,488 612,515 638,586 657,637 670,666 693,694 702,730 689,765 706,795 728,838 736,876 726,916 707,963 676,1000 533,1000 519,956 484,929 442,908 398,892 357,880 322,863 289,838 262,810 243,789 248,763 278,748 310,731 350,710 384,696 371,655 350,603 327,570 310,544 283,572 246,595 212,606 191,589 184,555 183,511 188,468 198,441 222,423 241,422 262,436 281,440 307,426 329,414 322,392 306,368 290,337 275,313 273,302',hole:'674,791 690,818 703,844 703,875 692,903 672,930 644,958 626,977 611,985 625,947 631,921 635,896 634,877 623,854 611,827 613,821 640,817 659,807'},
 'Cougar Kiss Cam':{key:'kiss',title:'KISS CAM',tag:'A MOMENT FOR TWO',segment:'03 / CROWD FAVORITES',lead:'KISS',end:'CAM',photo:'IMG_0817.webp',size:[447,447],crop:[8,22,425,437],outline:'44,105 55,91 71,82 96,75 112,73 135,61 161,56 184,53 210,53 229,54 244,45 258,40 272,42 271,53 277,55 270,69 268,86 255,101 256,121 259,143 262,166 264,191 274,190 286,193 301,201 297,173 287,150 279,127 278,103 286,88 298,77 323,73 348,68 364,70 373,83 380,102 377,123 380,136 392,154 402,177 408,199 415,223 416,246 410,270 401,287 390,304 379,325 370,340 358,349 358,446 24,446 31,420 39,402 53,382 56,364 47,346 45,330 53,303 65,286 82,270 94,263 98,251 99,234 94,207 87,184 83,159 73,147 64,138 54,134 47,123 42,113'},
 'Roar Cam':{key:'roar',title:'ROAR CAM',tag:'15-SECOND CHALLENGE',segment:'04 / SOUND CHECK',lead:'ROAR',end:'CAM',photo:'IMG_0820.webp',size:[1500,1000],crop:[430,60,733,940],outline:'440,204 455,176 477,172 487,184 562,82 580,74 593,86 587,99 504,198 516,223 532,235 554,267 584,309 618,350 652,398 690,418 713,371 705,352 706,333 725,317 761,314 798,319 834,329 856,317 880,326 893,343 885,367 879,390 897,421 921,408 947,374 979,325 1007,269 1033,229 1030,208 1041,184 1058,171 1080,179 982,91 960,85 952,68 966,61 983,69 1090,177 1116,172 1133,183 1140,205 1129,231 1133,273 1119,325 1100,376 1075,428 1045,469 1013,500 977,521 947,522 929,538 912,597 913,666 926,724 928,773 944,843 958,1000 663,1000 669,923 677,844 681,779 693,718 686,657 688,591 669,539 633,529 604,511 569,482 540,444 515,403 495,359 476,313 461,263'},
 'Cougar Flex Cam':{key:'flex',title:'FLEX CAM',tag:'SHOW YOUR STRENGTH',segment:'05 / SIDELINE FEATURE',lead:'FLEX',end:'CAM',photo:'IMG_0819.webp',size:[900,506],crop:[282,57,515,449],outline:'285,80 299,68 314,64 334,62 350,65 361,81 356,105 343,117 357,149 379,187 403,218 430,236 461,247 472,225 471,209 483,188 489,168 505,158 522,149 539,125 568,109 600,103 626,97 644,100 652,113 651,134 640,151 646,178 639,204 655,226 677,240 706,243 722,266 732,295 752,318 773,341 790,369 797,399 792,426 783,441 780,477 765,506 493,506 477,471 467,423 459,382 444,349 414,325 388,296 365,266 346,231 332,198 317,161 310,134 295,117 284,101'}
};

// Existing licensed archive photos, kept independent of the live picture.
const venues = {
  cougar: ['stadium-wasatch.webp','Pastelitodepapa','BYU_Football_Stadium.jpg','by/4.0'],
  dance: ['marching-band.webp','Ben P L','BYU_Marching_Band_half-time_(46029545984).jpg','by-sa/2.0'],
  kiss: ['halftime-cheer.webp','Ben P L','BYU_cheerleaders_half-time_(31812890057).jpg','by-sa/2.0'],
  roar: ['game-day-crowd.webp','Aehlert95','BYU_Stadium_on_Game_Day.jpg','by-sa/4.0'],
  flex: ['kstate-defense.webp','Ken Lund','BYU_vs._Kansas_State_(54011654112).jpg','by-sa/2.0']
};

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}

const NS = 'http://www.w3.org/2000/svg';
let count = 0;
function svg(tag, attrs) {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, String(value));
  return node;
}

// Ease the vertices of the hand-traced masks without shrinking the subject
// or altering the source photography. SVG remains sharp at jumbotron scale.
function smoothOutline(outline) {
  const points = outline.split(' ').map(pair => pair.split(',').map(Number));
  const lerp = (a, b, t) => a.map((v, i) => Number((v + (b[i] - v) * t).toFixed(1))).join(',');
  return 'M' + lerp(points.at(-1), points[0], .82) + points.map((p, i) => {
    const prev = points[(i + points.length - 1) % points.length];
    const next = points[(i + 1) % points.length];
    return 'L' + lerp(prev, p, .82) + 'Q' + p.join(',') + ' ' + lerp(p, next, .18);
  }).join('') + 'Z';
}

function mascot(theme) {
  const id = 'cam-cut-' + (++count);
  const art = svg('svg', {viewBox:theme.crop.join(' '), class:'cam-bcast-cutout', preserveAspectRatio:'xMidYMax meet', 'aria-hidden':'true', focusable:'false'});
  const defs = svg('defs', {});
  const clip = svg('clipPath', {id, clipPathUnits:'userSpaceOnUse'});
  clip.append(svg('path', {d:smoothOutline(theme.outline)+(theme.hole?smoothOutline(theme.hole):''), 'clip-rule':'evenodd'}));
  defs.append(clip);
  const photo = svg('image', {href:'/byu/assets/' + theme.photo, x:0, y:0,
    width:theme.size[0], height:theme.size[1], 'clip-path':'url(#' + id + ')'});
  art.append(defs, photo);
  return art;
}

// Position the photo against the actual aperture edge, not a guessed video
// ratio. The subject can cross the border, but only within its outer rail.
function setPopout(wrap,stage,hero,title,theme) {
  const side=['kiss','dance','flex'].includes(theme.key)?'right':'left';
  const update=()=>{
    const box=wrap.getBoundingClientRect(), feed=stage.getBoundingClientRect(), text=title.getBoundingClientRect();
    const room=side==='left'?feed.left-box.left:box.right-feed.right;
    if(wrap.classList.contains('cam-bcast-compact')||box.width<255||room<31||feed.height<62){
      delete wrap.dataset.popout;return;
    }
    const peek=Math.min(34,Math.max(3,feed.width*.074));
    const lower=['flex','roar'].includes(theme.key);
    const minTop=lower?Math.max(box.top+3,feed.top-10):Math.max(box.top+4,text.bottom+3,feed.top-10);
    const maxBottom=lower?Math.min(text.top+3,feed.bottom+8):Math.min(box.bottom-2,feed.bottom+15);
    const maxHeight=maxBottom-minTop;
    const ratio=theme.crop[2]/theme.crop[3];
    const width=Math.floor(Math.min(350,box.width*.48,room+peek-4,maxHeight*ratio));
    if(width<25){delete wrap.dataset.popout;return;}
    const height=width/ratio, cross=Math.min(peek,width*.24);
    const left=side==='left'?feed.left+cross-width:feed.right-cross;
    const y=maxBottom-height;
    wrap.dataset.popout=side;
    hero.style.setProperty('--mascot-left',left-box.left+'px');
    hero.style.setProperty('--mascot-top',y-box.top+'px');
    hero.style.setProperty('--mascot-width',width+'px');
    hero.style.setProperty('--mascot-height',height+'px');
  };
  const observer=new ResizeObserver(update);
  for(const target of [wrap,stage,title])observer.observe(target);
  const classes=new MutationObserver(update);
  classes.observe(wrap,{attributes:true,attributeFilter:['class','data-portrait']});
  // Weakly held DOM observer targets are released when the tile leaves.
  wrap.refreshPopout=update;
  update();
}

function fit(media, wrap) {
  const video = media.tagName === 'VIDEO';
  const sync = () => {
    const w = video ? media.videoWidth : media.naturalWidth;
    const h = video ? media.videoHeight : media.naturalHeight;
    if (w > 0 && h > 0) {
      wrap.style.setProperty('--cam-ratio', String(w / h));
      wrap.dataset.portrait = String(w < h);
    }
    const tracks = video ? media.srcObject?.getVideoTracks?.() : null;
    const liveTrack = !tracks || tracks.some(track => track.readyState === 'live' && !track.muted);
    wrap.dataset.ready = String(Boolean(w > 0 && h > 0 && (!video || (media.readyState >= 2 && liveTrack))));
    wrap.refreshPopout?.();
  };
  for (const event of ['loadedmetadata','loadeddata','resize','load','playing','waiting','emptied','ended','error']) {
    media.addEventListener(event, sync);
  }
  wrap.refreshCamera = sync;
  sync();
}

function silence(video) {
  video.autoplay = true;
  video.playsInline = true;
  video.defaultMuted = true;
  video.muted = true;
  video.volume = 0;
}

function showStream(video, stream) {
  if (!video || !stream) return;
  silence(video);
  // Use a fresh video-only MediaStream; mic audio cannot enter this surface
  // even if a sender accidentally includes it in the source stream.
  if (video.cameraSource !== stream) {
    video.cameraSource = stream;
    video.srcObject = new MediaStream(stream.getVideoTracks());
    video.play().catch(() => {});
  }
  video.closest('.cam-bcast')?.refreshCamera();
}

function clearStream(video) {
  if (!video) return;
  if (video.cameraSource || video.srcObject) {
    video.cameraSource = null;
    video.pause();
    video.srcObject = null;
  }
  video.closest('.cam-bcast')?.refreshCamera();
}

function frame(media, kind, compact = false) {
  if (!media?.parentNode) return null;
  const existing = media.closest('.byu-cam-frame');
  if (existing) return existing;
  const theme = themes[kind] || themes['Cougar Cam'];
  const wrap = el('div', 'byu-cam-frame cam-bcast cam-bcast-' + theme.key + (compact ? ' cam-bcast-compact' : ''));
  wrap.dataset.cameraKind = kind;
  if (media.tagName === 'VIDEO') silence(media);
  const stage = el('div', 'cam-bcast-aperture');
  const title = el('div', 'cam-bcast-type');
  const segment = el('span','cam-bcast-segment',theme.segment);
  const name = el('div','cam-bcast-name');
  name.append(el('b','',theme.lead),el('b','',theme.end));
  title.append(segment, name, el('span','cam-bcast-tag',theme.tag));
  const hero = el('div','cam-bcast-hero');
  hero.setAttribute('aria-hidden','true');
  hero.append(mascot(theme));
  const atmosphere = el('div','cam-bcast-atmosphere');
  atmosphere.setAttribute('aria-hidden','true');
  const [plate,credit,source,license] = venues[theme.key];
  const venue=el('div','cam-bcast-venue');
  venue.style.setProperty('--venue-photo','url("/byu/assets/pressbox/' + plate + '")');
  const take=el('div','cam-bcast-take');
  atmosphere.append(venue,take);
  const effects=el('div','cam-bcast-sidefx');
  effects.append(el('i',''),el('i',''),el('i',''));
  atmosphere.append(effects);
  if (theme.key === 'kiss') {
    const rose = svg('svg',{viewBox:'0 0 120 170',class:'cam-bcast-rose',focusable:'false'});
    rose.append(svg('path',{d:'M62 156 C55 118 69 105 60 72 M62 117 C41 119 22 111 17 92 C33 90 47 98 57 110 M60 102 C76 84 91 83 103 91 C92 107 78 114 64 112 M60 73 C45 74 30 58 32 43 C34 29 46 24 60 31 C72 18 88 26 91 40 C96 53 78 72 60 73 Z M33 42 C47 35 56 43 59 52 C64 39 80 34 89 41 M43 62 C57 55 71 58 79 64',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round'}));
    atmosphere.append(rose);
  }
  const status = el('div','cam-bcast-status');
  const light = el('i','cam-bcast-tally');
  light.setAttribute('aria-hidden','true');
  status.append(light,el('span','cam-bcast-on',media.id==='cam'?'PREVIEW':'ON AIR'),el('span','cam-bcast-off','STANDBY'));
  const lens=el('div','cam-bcast-lens');
  lens.setAttribute('aria-hidden','true');
  const playoff=window.ByuHouseIntro?.playoffBadge('cam');
  if(playoff)status.append(playoff);
  const caption = el('div','cam-bcast-credit');
  const author = el('a','',credit);
  author.href='https://commons.wikimedia.org/wiki/File:' + source;
  author.setAttribute('aria-label','Stage photo by ' + credit + ' (original photo)');
  const terms=el('a','',license.startsWith('by-sa')?'CC BY-SA '+license.split('/')[1]:'CC BY 4.0');
  terms.href='https://creativecommons.org/licenses/' + license + '/';
  for (const link of [author,terms]) { link.target='_blank'; link.rel='noopener noreferrer'; }
  caption.append(author,' · ',terms);
  status.append(caption);
  const waiting = el('div','cam-bcast-waiting',media.id==='cam'?'CAMERA OFF':'WAITING FOR LIVE PICTURE');
  const parent = media.parentNode;
  parent.insertBefore(wrap, media);
  stage.append(media,lens,waiting);
  wrap.append(atmosphere, stage, hero, title, status);
  setPopout(wrap,stage,hero,title,theme);
  fit(media,wrap);
  return wrap;
}

window.ByuCamFrames = {frame, showStream, clearStream, themes};
})();
