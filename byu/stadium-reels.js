/* Source-hosted game day media. Editorial picks, not downloaded tracks. */
(function(){
'use strict';
const reels=Object.freeze([
 {group:'Hype reels',id:'MBF-schEAuM',title:'The Cut · Holy War',by:'BYU Football · 2025',note:'BYU’s cinematic cut of the rivalry in Provo.',photo:'touchdown-stands',
 source:'https://byucougars.com/news/2025/10/20/the-cut-utah-cinematic-full-game-highlights-byu-football'},
 {group:'Hype reels',id:'2saVBNQgNUM',title:'A Matchup Made in Heaven',by:'BYU Football · Notre Dame pregame',note:'Fred Warner narrates; Kalani’s locker-room line is in the closing sequence.',photo:'game-day-crowd'},
 {group:'Hype reels',id:'P_22LY_bs5s',title:'The Cut · Notre Dame trailer',by:'BYU Football · 2026',note:'The official short trailer, ready to cue before kickoff.',photo:'tunnel-at-dusk',
 source:'https://byucougars.com/news/2026/10/20/the-cut-notre-dame-trailer'},
 {group:'Hype reels',id:'-0DhkA9Ws9w',title:'The Cut · Notre Dame',by:'BYU Football · 2026',note:'The full cinematic edit of the Notre Dame game.',photo:'game-day-crowd',
 source:'https://byucougars.com/news/2026/10/20/the-cut-notre-dame-cinematic-full-game-highlights'},
 {group:'Hype reels',id:'UPtxOE3vqs8',title:'The Cut · Alamo Bowl',by:'BYU Football · Colorado, 2024',note:'The cinematic cut of the Colorado bowl game.',photo:'texas-huddle',
 source:'https://byucougars.com/news/2025/01/1/the-cut-colorado-alamo-bowl'},
 {group:'Hype reels',id:'2hfOFqS2jhQ',title:'The Cut · Baylor',by:'BYU Football · 2026',note:'A second field-level cut, from the Baylor game.',photo:'texas-huddle',
 source:'https://byucougars.com/news/2026/11/17/the-cut-baylor-cinematic-full-game-highlights'},
 {group:'Hype reels',id:'AO0soCSxDVU',title:'The Cut · Under the lights',by:'BYU Football · Utah Tech, 2026',note:'The opening weekend at LaVell Edwards Stadium.',photo:'tunnel-at-dusk',
 source:'https://byucougars.com/news/2026/09/08/the-cut-utah-tech-cinematic-full-game-highlights'},
 {group:'Band & crowd',id:'lyy7hgRYpc4',title:'Band to tunnel runout',by:'Aaron Skinner · LaVell Edwards Stadium',note:'Real field sound: BYU’s marching band and the Cougars taking the field.',photo:'marching-band'},
 {group:'Band & crowd',id:'aEkhc4lsTFs',title:'Rivalry halftime show',by:'Aaron Skinner · BYU and Utah marching bands',note:'The two marching bands on the same field.',photo:'halftime-cheer'},
 {group:'Band & crowd',id:'yDKkKil2d1o',title:'Rise and Shout · BYU Alumni',by:'BYU Alumni · official fight-song video',note:'BYU Alumni’s recording and lyrics in the official player.',photo:'marching-band'},
 {group:'Band & crowd',id:'dELnz5ovmtM',title:'The Cougar Song',by:'BYU Men’s Chorus · BYU Video',note:'The official chorus performance, not the marching-band arrangement.',photo:'stadium-wasatch',
 extra:'https://music.apple.com/us/song/the-cougar-song/412419210',extraLabel:'BYU recording on Apple Music'},
 {group:'Kalani on the mic',id:'Cipz3DS_GSE',title:'Kalani after Notre Dame',by:'KSL Sports · postgame',note:'Open the original interview or play a short excerpt from the start.',photo:'game-day-crowd',clip:[0,32],
 source:'https://sports.ksl.com/watch/kalani-sitake-reacts-to-byu-footballs-28-24-upset-win-over-notre-dame/01a14e02-b638-8008-d656-0e0f3594c54c'},
 {group:'Kalani on the mic',id:'Vwhb144COSg',title:'Kalani on the Notre Dame win',by:'BYUtv · coach interview',note:'Sitake talks through the win and what it meant to the team.',photo:'stadium-wasatch'}
].map(Object.freeze));
const watch=id=>'https://www.youtube.com/watch?v='+id;
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
function link(url,caption){const a=make('a',caption);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function range(id,short){const clip=short&&reels.find(r=>r.id===id)?.clip;return clip?{start:clip[0],end:clip[1]}:null}
function mount(){
 const panel=document.getElementById('stadiumReels');if(!panel)return;
 let sequence=0;
 const status=make('p','Nothing plays until you choose a reel. Video sound uses the Jumbotron device.','status');
 status.id='stadiumReelsStatus';status.setAttribute('role','status');
 async function cue(r,short){
   const version=++sequence;
   status.textContent='Sending '+r.title+'…';
   try{
     const result=await window.ByuCloud.dispatch({action:'sound',key:'kickoff',value:short,config:{
       youtubeId:r.id,videoMode:'av',sound:'none',title:r.title
     }});
     if(version===sequence)status.textContent=result?.local?'Sent to local tabs. Embedded YouTube is disabled in offline rehearsal.':
       'Sent: '+r.title+'. If sound is blocked, use the speaker on the Jumbotron or open the source.';
   }catch(e){if(version===sequence)status.textContent='Could not send this reel. You can open the original source instead.'}
 }
 const filters=make('nav',null,'reels-filters');
 filters.setAttribute('aria-label','Filter stadium reels');
 const groups=['All reels',...new Set(reels.map(r=>r.group))];
 const sections=new Map();
 const buttons=[];
 for(const group of groups){
   const button=make('button',group);
   button.type='button';
   button.setAttribute('aria-pressed',String(group==='All reels'));
   button.addEventListener('click',()=>{
     for(const [key,section] of sections)section.hidden=group!=='All reels'&&group!==key;
     for(const other of buttons)other.setAttribute('aria-pressed',String(other===button));
   });
   buttons.push(button);filters.append(button);
 }
 panel.append(filters);
 for(const group of groups.slice(1)){
   const section=make('section',null,'reels-group');
   section.append(make('h4',group));
   const list=make('div',null,'reels-list');
   for(const r of reels.filter(x=>x.group===group)){
     const card=make('article',null,'reels-item');
     const img=make('img');img.src='/byu/assets/pressbox/'+r.photo+'.webp';img.alt='';img.loading='lazy';img.width=288;img.height=162;
     const body=make('div',null,'reels-copy');
     body.append(make('span',r.by,'reels-by'),make('h5',r.title),make('p',r.note));
     const actions=make('div',null,'reels-actions');
     const play=make('button',r.clip?'Play 32-second excerpt':'Play on Jumbotron');
     play.type='button';
     play.setAttribute('aria-label',r.clip?'Play 32-second excerpt: '+r.title:'Play on Jumbotron: '+r.title);
     play.addEventListener('click',()=>cue(r,!!r.clip));
     actions.append(play,link(watch(r.id),'Open on YouTube'));
     if(r.source)actions.append(link(r.source,'Publisher'));
     if(r.extra)actions.append(link(r.extra,r.extraLabel));
     body.append(actions);card.append(img,body);list.append(card);
   }
   section.append(list);sections.set(group,section);panel.append(section);
 }
 const house=make('section',null,'reels-house');
 house.append(make('h4','House Lights'),make('p','An original 12-second opener: Wasatch, full stands, then the tunnel. Built into the Jumbotron, no external player.'));
 const opener=make('button','Roll the stadium opener');
 opener.type='button';
 opener.addEventListener('click',async()=>{
   const version=++sequence;status.textContent='Sending House Lights…';
   try{await ByuHouseIntro.send();if(version===sequence)status.textContent='House Lights sent to the Jumbotron.'}
   catch{if(version===sequence)status.textContent='Could not send House Lights. Check the Jumbotron connection.'}
 });
 house.append(opener);
 panel.prepend(status,house);
}
window.ByuStadiumReels={mount,range};
})();
