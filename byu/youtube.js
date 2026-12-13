(function(){'use strict';let active=null,apiTask=null;const valid=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{11}$/.test(id);
function parse(input){try{const u=new URL(String(input).trim());if(u.protocol!=='https:'||u.username||u.password)return null;const h=u.hostname.toLowerCase(),p=u.pathname.split('/').filter(Boolean);const id=h==='youtu.be'?p[0]:['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','www.youtube-nocookie.com','youtube-nocookie.com'].includes(h)?p[0]==='watch'?u.searchParams.get('v'):['shorts','live','embed'].includes(p[0])?p[1]:null:null;return valid(id)?id:null}catch{return null}}
function api(){if(window.YT?.Player)return Promise.resolve();if(!apiTask)apiTask=new Promise((resolve,reject)=>{const t=document.createElement('script');t.src='https://www.youtube.com/iframe_api';t.referrerPolicy='strict-origin-when-cross-origin';let n=0;const i=setInterval(()=>{if(window.YT?.Player){clearInterval(i);resolve()}else if(++n>100){clearInterval(i);reject(Error('YouTube player unavailable'))}},100);t.onerror=()=>{clearInterval(i);reject(Error('YouTube player unavailable'))};document.head.append(t)}).catch(e=>{apiTask=null;throw e});return apiTask}
function setRate(target,rate){
 if(!rate||typeof target.setPlaybackRate!=='function')return;
 const available=target.getAvailablePlaybackRates?.()||[];
 if(available.includes(rate))target.setPlaybackRate(rate);
 else if(available.includes(.5))target.setPlaybackRate(.5);
}
function field(label,text){const el=document.createElement(label);el.textContent=text;return el}
function makeArchivePanel(parent,range){
 if(!range?.group||!range.photo||!/^[a-z0-9-]+$/.test(range.photo)||!parent.classList.contains('jumbotron-content'))return null;
 const shell=document.createElement('section');shell.className='cue-split-media replay-lane';
 shell.dataset.group=range.group;shell.dataset.state='loading';shell.setAttribute('aria-label','Celebration footage');
 const picture=document.createElement('div');picture.className='replay-picture';
 const img=document.createElement('img');img.src='/byu/assets/pressbox/'+range.photo+'.webp';img.alt='';img.className='replay-poster';
 const plate=document.createElement('div');plate.className='replay-plate';
 const lead={td:'BYU SCORING PLAYS',pick:'DEFENSIVE TAKEAWAY',six:'DEFENSE TO THE HOUSE',win:'COUGAR VICTORY'}[range.group]||'BYU FOOTBALL';
 plate.append(field('small',lead),field('strong','Stadium archive'),field('p','Scene photo: '+range.photoCredit));
 picture.append(img,plate);
 const caption=document.createElement('div');caption.className='replay-caption';
 caption.append(field('span',range.label),field('small',range.audioCredit||range.publisher+' · Video source'));
 shell.append(picture,caption);parent.append(shell);
 return {shell,picture};
}
function removePlayer(j){
 const player=j.player;j.player=null;
 j.frame?.remove();j.frame=null;
 try{player?.destroy()}catch{}
}
function stop(){
 const j=active;active=null;
 if(j){clearTimeout(j.timer);j.reject?.(Error('YouTube stopped'));removePlayer(j);j.panel?.shell.remove()}
}
function showStill(j){
 if(active!==j||!j.panel)return;
 j.panel.shell.dataset.state='still';removePlayer(j);
}
async function play(id,mode='av',parent=document.getElementById('screen'),range=null){
 if(!valid(id)||!parent)throw Error('Invalid YouTube video');
 stop();
 const j={panel:makeArchivePanel(parent,range)};active=j;
 try{await api()}catch(error){
  if(active===j&&j.panel){showStill(j);return {playing:false,audible:false}}
  if(active===j)stop();throw error;
 }
 if(active!==j)throw Error('YouTube superseded');
 const f=document.createElement('iframe');j.frame=f;
 f.title=range?.label||'YouTube video';
 f.className=parent.classList.contains('jumbotron-content')?'youtube-jumbotron cue-split-media':parent.id==='screen'?'youtube-jumbotron':'youtube-preview';
 f.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
 f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
 f.src='https://www.youtube.com/embed/'+id+'?'+new URLSearchParams({
  enablejsapi:'1',origin:location.origin,autoplay:'0',playsinline:'1',controls:'1',rel:'0',
  ...(range?{start:String(range.start),end:String(range.end)}:{})
 });
 (j.panel?.picture||parent).append(f);
 return new Promise((resolve,reject)=>{
  let done=false,fallback=false;
  const settle=(e,result)=>{if(done)return;done=true;clearTimeout(j.timer);j.reject=null;e?reject(e):resolve(result)};
  j.reject=reject;
  j.timer=setTimeout(()=>{
   if(j.panel)showStill(j);
   settle(null,{playing:false,audible:false});
  },4500);
  j.player=new window.YT.Player(f,{events:{
   onReady:e=>{
    if(active!==j||!j.frame)return;
    if(mode==='muted')e.target.mute();else{e.target.setVolume(100);e.target.unMute()}
    setRate(e.target,range?.rate);e.target.playVideo();
   },
   onAutoplayBlocked:()=>{
    if(active!==j||!j.frame)return;
    if(!fallback&&mode!=='muted'){fallback=true;j.player.mute();j.player.playVideo()}
    else{if(j.panel)showStill(j);settle(null,{playing:false,audible:false})}
   },
   onStateChange:e=>{
    if(active!==j||!j.frame)return;
    if(e.data===1){
     clearTimeout(j.timer);
     if(j.panel)j.panel.shell.dataset.state='playing';
     if(mode!=='muted'&&!fallback){e.target.setVolume(100);e.target.unMute()}
     setTimeout(()=>{if(active===j&&j.frame){
      const silent=mode!=='muted'&&(fallback||e.target.isMuted()||e.target.getVolume()===0);
      settle(null,{playing:true,audible:mode!=='muted'&&!silent});
     }},300);
    }
    if(e.data===0){
     settle(null,{playing:false,audible:false});
     if(j.panel)showStill(j);else stop();
    }
   },
   onError:e=>{
    if(active!==j||!j.frame)return;
    if(j.panel){showStill(j);settle(null,{playing:false,audible:false});return;}
    settle(Error([101,150].includes(e.data)?'This video does not allow embedding':'YouTube playback unavailable ('+e.data+')'));stop();
   }
  }});
 });
}
function send(input){const id=parse(input);if(!id)return Promise.reject(Error('Enter a valid YouTube video link'));return window.ByuCloud.send({action:'sound',key:'kickoff',config:{youtubeId:id,videoMode:'av',sound:'none',title:'YouTube video'}})}
function setup(){const btn=document.getElementById('youtubePlayNow');if(btn)btn.onclick=async()=>{const out=document.getElementById('youtubeStatus');try{out.textContent='Opening video…';await send(document.getElementById('youtubeURL').value);out.textContent='Video requested on Jumbotron.'}catch(e){out.textContent=e.message}}}
window.ByuYouTube={parse,valid,play,stop,send,setup,isPlaying:()=>!!active?.frame?.isConnected};})();