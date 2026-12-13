/* Original 12-second stadium opener, with no dependency on an external video player. */
(function(){
'use strict';
const KEY='customhouseintroxx';
const frames=[
 {at:0,photo:'stadium-wasatch',kicker:'PROVO, UTAH',title:'Under the Wasatch',credit:'Pastelitodepapa · CC BY 4.0'},
 {at:3500,photo:'band-at-lavell',kicker:'THE COUGAR MARCHING BAND',title:'Power of the Wasatch',credit:'LaVell archive, 2013 · Ken Lund · CC BY-SA 2.0'},
 {at:8050,photo:'cougars-take-the-field',kicker:'COUGAR FOOTBALL • PLAYOFF NIGHT',title:'Rise & Shout',credit:'LaVell archive, 2013 · Ken Lund · CC BY-SA 2.0'}
];
let active=null,images=[];
const finishAt=12400;
function node(tag,name,copy){const e=document.createElement(tag);e.className=name;if(copy)e.textContent=copy;return e}
const retiredArt=Object.freeze({IMG_0829:'IMG_0821',IMG_0830:'IMG_0831'});
function cleanPhoto(id){return Object.hasOwn(retiredArt,id)?retiredArt[id]:id}
function playoffBadge(position){
 const badge=node('span','cfp-lockup cfp-lockup-'+position);
 const mark=node('img','cfp-lockup-mark');
 mark.src='/byu/assets/pressbox/playoff/cfp-2026-dark.svg';
 mark.alt='College Football Playoff';
 mark.width=109;mark.height=158;
 mark.decoding='async';
 badge.append(mark);
 return badge;
}
function prepare(){
 if(images.length)return;
 images=frames.map(({photo})=>{const i=new Image();i.src='/byu/assets/pressbox/'+photo+'.webp';return i});
}
function stop(){
 const show=active;active=null;
 if(!show)return;
 for(const timer of show.timers)clearTimeout(timer);
 show.sfx?.pause();
 show.wrap.remove();
}
function play(){
 const screen=document.getElementById('screen');
 if(!screen)return;
 stop();prepare();
 const wrap=node('section','house-intro');
 wrap.setAttribute('aria-label','House Lights stadium opener');
 const shots=frames.map((frame,i)=>{
   const shot=node('div','house-shot house-shot-'+i);
   const image=images[i].cloneNode();image.className='house-photo';image.alt='';image.setAttribute('aria-hidden','true');
   const words=node('div','house-words');
   words.append(node('p','house-kicker',frame.kicker),node('h2','house-title',frame.title));
   shot.append(image,words,node('small','house-credit',frame.credit));if(i===2)shot.append(playoffBadge('opener'));wrap.append(shot);return shot;
 });
 screen.append(wrap);
 const show={wrap,timers:[],sfx:null};active=show;
 const reveal=index=>{
   if(active!==show)return;
   shots.forEach((shot,i)=>{
     shot.classList.toggle('on',i===index);
     shot.setAttribute('aria-hidden',String(i!==index));
   });
   if(index===1&&!window.ByuDirector?.muted()){
     const sfx=window.ByuSoundboard.createAudio('/byu/assets/pressbox/victory-stadium-bed.mp3');
     sfx.volume=.63;show.sfx=sfx;sfx.play().catch(()=>{});
   }
 };
 reveal(0);
 for(let i=1;i<frames.length;i++)show.timers.push(setTimeout(()=>reveal(i),frames[i].at));
 show.timers.push(setTimeout(()=>{if(active===show)stop()},finishAt));
}
async function send(){
 return window.ByuCloud.dispatch({action:'cue',key:KEY,config:{sound:'none',title:'House Lights'}});
}
window.ByuHouseIntro={KEY,playoffBadge,cleanPhoto,play,stop,prepare,send,isPlaying:()=>!!active};
})();
