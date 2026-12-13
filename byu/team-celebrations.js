/* Artwork for team cues only. Named players use their own package. */
(() => {
 'use strict';
 const p='/byu/assets/';
 const themes={
  touchdown:{className:'score',label:'SCORING DRIVE',title:'TOUCHDOWN',token:'+6',photo:'pressbox/touchdown-stands',alt:'pressbox/byu-vs-texas-entrance',line:'THE END ZONE BELONGS TO BYU'},
  interception:{className:'turnover',label:'TAKEAWAY / NEW POSSESSION',title:'INTERCEPTION',token:'INT',photo:'pressbox/kstate-defense',alt:'pressbox/texas-huddle',line:'COUGAR FOOTBALL'},
  picksix:{className:'housecall',label:'DEFENSE TO THE HOUSE',title:'PICK SIX',token:'+6',photo:'pressbox/cougars-take-the-field',alt:'pressbox/byu-vs-texas-entrance',line:'TAKEAWAY. TOUCHDOWN.'},
  sack:{className:'collapse',label:'BACKFIELD DISRUPTION',title:'SACK',token:'QB',photo:'pressbox/kstate-defense',alt:'pressbox/tunnel-at-dusk',line:'POCKET COLLAPSED'},
  field:{className:'precision',label:'SPECIAL TEAMS / SCORING',title:'KICK IS GOOD',token:'+3',photo:'pressbox/stadium-wasatch',alt:'pressbox/game-day-crowd',line:'THREE ON THE BOARD'},
  bigplay:{className:'momentum',label:'MOMENTUM SHIFT',title:'BIG PLAY',token:'↑',photo:'pressbox/cosmo-fire',alt:'pressbox/cougars-take-the-field',line:'THE GAME JUST CHANGED'},
  return:{className:'sideline',label:'SPECIAL TEAMS / RETURN',title:'RETURN SPARK',token:'FIELD FLIP',photo:'pressbox/byu-vs-texas-entrance',alt:'pressbox/cougars-take-the-field',line:'FIND THE LANE'}
 };
 const diagrams={
  score:'<path d="M4 2L47 30 23 32 72 68 48 68 98 98"/><path d="M45 0L100 62 M60 0L100 39 M15 68L53 100"/>',
  turnover:'<path d="M89 13L59 39Q40 56 14 64m22 5l-22-5 12-20"/><circle cx="59" cy="39" r="12"/><circle cx="59" cy="39" r="20"/><path d="M59 9v10m0 40v10M29 39h10m40 0h11"/>',
  housecall:'<path d="M0 81L100 23M0 95L100 37M0 67L100 9M49 63L78 46m-13 1l13-1-5 12"/><path d="M69 68L90 56 M77 71L98 59"/>',
  collapse:'<path d="M0 7l26 12 12 31-13 28L0 91M100 7L74 19 62 50l13 28 25 13M37 50h26m-12-11 11 11-11 11"/><path d="M46 17l4 14 5-14m-9 66 4-14 5 14"/>',
  precision:'<path d="M28 10v50h44V10M50 60v38"/><path class="tm-flight" d="M6 80Q25 52 48 45T93 24"/><circle cx="50" cy="52" r="22"/>',
  momentum:'<path d="M3 94L52 40 72 62 97 8m-20 6l20-6-3 22"/><path d="M0 82h100M0 60h100M0 38h100M19 0v100M41 0v100M63 0v100M85 0v100"/>',
  sideline:'<path d="M43 99L60 0m-7 99L64 0M18 99L51 0M0 86h100M12 62h88M24 39h76M36 18h64"/><path class="tm-flight" d="M20 88Q37 80 48 53T68 14m-15 3l15-3-1 15"/>'
 };
 function node(tag,cls,copy){const el=document.createElement(tag);el.className=cls;if(copy!=null)el.textContent=copy;return el}
 function render(key,options={}){
  const t=themes[key];if(!t)return null;
  const frame=node('article','br-stage tm-stage');frame.dataset.family=t.className;
  frame.dataset.look=t.className;
  frame.dataset.edition=options.look==='alternate'?'alternate':'primary';
  frame.dataset.motion=options.animation==='none'?'static':'live';
  frame.setAttribute('aria-label',t.title+' team celebration');
  const photo=node('img','tm-photo');photo.alt='';
  const provided=/^IMG_\d{4}(?:\(1\))?$/.test(options.graphic||'');
  photo.src=p+(provided?options.graphic:frame.dataset.look==='alternate'?t.alt:t.photo)+'.webp';
  const wash=node('div','tm-wash'),art=node('div','tm-diagram');
  art.setAttribute('aria-hidden','true');art.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" focusable="false">'+diagrams[t.className]+'</svg>';
  const copy=node('div','tm-copy'),kicker=node('p','tm-kicker',t.label);
  const headline=node('h1','tm-title br-title',options.title||t.title);
  headline.dataset.long=String(headline.textContent.length>14);
  if(options.lettering==='none')headline.style.animation='none';
  const strap=node('p','tm-strap',options.subtitle||t.line);
  copy.append(kicker,headline,strap);
  const stat=node('span','tm-token',t.token);stat.setAttribute('aria-hidden','true');
  const mark=node('img','tm-y');mark.src=p+'IMG_0806.webp';mark.alt='BYU';
  const foot=node('small','tm-foot','HORST FAMILY STADIUM');
  frame.append(photo,wash,art,mark,stat,copy,foot);
  return frame;
 }
 window.ByuTeamCelebrations={render,keys:Object.keys(themes)};
})();
