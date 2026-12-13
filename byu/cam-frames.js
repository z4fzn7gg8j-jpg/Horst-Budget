(function(){'use strict';
const themes={
 'Cougar Cam':{key:'cougar',title:'COUGAR CAM',tag:'RISE & SHOUT',photo:'IMG_0818.webp',pos:'50% 47%',motif:'Y',small:'COUGAR NATION'},
 'Cosmo Dance Cam':{key:'dance',title:'COSMO DANCE CAM',tag:'SHOW YOUR MOVES!',photo:'IMG_0815.webp',pos:'48% 40%',motif:'♫',small:'DANCE FLOOR'},
 'Cougar Kiss Cam':{key:'kiss',title:'KISS CAM',tag:'COUGAR LOVE',photo:'cosmo-rose.webp',pos:'50% 30%',motif:'♥',small:'LOVE IN THE STADIUM'},
 'Roar Cam':{key:'roar',title:'ROAR CAM',tag:'LET’S HEAR YOU!',photo:'IMG_0820.webp',pos:'50% 44%',motif:'⚡',small:'MAKE SOME NOISE'},
 'Cougar Flex Cam':{key:'flex',title:'FLEX CAM',tag:'COUGAR POWER',photo:'IMG_0819.webp',pos:'63% 43%',motif:'✦',small:'SHOW YOUR STRENGTH'}
};
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e}
function fit(media,wrap){const sync=()=>{const w=media.videoWidth||media.naturalWidth,h=media.videoHeight||media.naturalHeight;if(w>0&&h>0)wrap.style.setProperty('--cam-ratio',String(w/h))};for(const event of ['loadedmetadata','loadeddata','resize','load'])media.addEventListener(event,sync);sync()}
function frame(media,kind,compact=false){
 if(!media)return null;
 const existing=media.closest('.byu-cam-frame');if(existing)return existing;
 const t=themes[kind]||themes['Cougar Cam'];
 const wrap=el('div','byu-cam-frame cam-photo-frame cam-'+t.key+(compact?' cam-compact':''));
 wrap.dataset.cameraKind=kind;
 const stage=el('div','cam-stage'),top=el('div','cam-top'),hero=el('img','cam-hero'),copy=el('div','cam-copy'),logo=el('img','cam-logo');
 hero.src='/byu/assets/'+t.photo;hero.alt='';hero.style.objectPosition=t.pos;
 logo.src='/byu/assets/IMG_0806.webp';logo.alt='BYU';
 const kicker=el('div','cam-kicker');kicker.append(logo,el('span','cam-small',t.small),el('span','cam-live','● LIVE'));
 copy.append(kicker,el('div','cam-name',t.title));top.append(hero,copy);
 const bottom=el('div','cam-bottom');bottom.append(el('span','cam-motif',t.motif),el('span','cam-tag',t.tag),el('span','cam-motif',t.motif));
 const layer=el('div','cam-edge');layer.setAttribute('aria-hidden','true');
 for(let i=0;i<4;i++)layer.append(el('b','cam-corner corner-'+i));
 const parent=media.parentNode;parent.insertBefore(wrap,media);stage.append(media,layer);wrap.append(top,stage,bottom);fit(media,wrap);return wrap
}
window.ByuCamFrames={frame,themes};})();