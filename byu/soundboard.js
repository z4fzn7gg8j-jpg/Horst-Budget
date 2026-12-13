/* Soundboard: user labels and media assignments, independent of celebration graphics. */
(function(){
'use strict';
const key='byu-soundboard-v1',idOK=k=>typeof k==='string'&&/^custom[a-z0-9]{12}$/.test(k),legacy=['touchdown','first','defense','third','interception','penalty','sack','fourth'];let buttons=[],catalog=[],editing=false,player=null,alongside=false,projectorPlayer=null,projectorVideo=null,localURLs=new Map(),playGeneration=0,recovery=null,notice=null,unlockTask=null;const el=id=>document.getElementById(id);
/* Persistent audio session. One real gesture activates Web Audio for subsequent remote cues. */
let gameContext=null,contextUnlock=null,aux=null;const decoded=new Map();
function context(){if(!gameContext){const C=window.AudioContext||window.webkitAudioContext;if(C)gameContext=new C()}return gameContext}
function unlockEngine(){try{const c=context();if(!c)return Promise.resolve(false);if(c.state==='running')return Promise.resolve(true);if(contextUnlock)return contextUnlock;const resume=c.resume();const pulse=c.createBufferSource();pulse.buffer=c.createBuffer(1,1,c.sampleRate);pulse.connect(c.destination);pulse.start();contextUnlock=Promise.resolve(resume).then(()=>c.state==='running',()=>false).finally(()=>{contextUnlock=null});return contextUnlock}catch{return Promise.resolve(false)}}
function loadBuffer(url,c){let task=decoded.get(url);if(!task){task=fetch(url).then(r=>{if(!r.ok)throw Error('Audio file unavailable');return r.arrayBuffer()}).then(b=>c.decodeAudioData(b)).catch(e=>{decoded.delete(url);throw e});decoded.set(url,task);if(decoded.size>24)decoded.delete(decoded.keys().next().value)}return task}
function createAudio(url){let native=null,source=null,gain=null,volume=1,serial=0,paused=true,ended=false;const events=new EventTarget();const api={get paused(){return paused},get ended(){return ended},get volume(){return volume},set volume(v){volume=Math.max(0,Math.min(1,v));if(gain)gain.gain.value=volume;if(native)native.volume=volume},addEventListener(...a){events.addEventListener(...a)},pause(){serial++;paused=true;if(source){try{source.stop()}catch{}source=null}if(native){native.pause();native=null}if(gain){try{gain.disconnect()}catch{}gain=null}},async play(){api.pause();const generation=serial;ended=false;const c=gameContext;const finish=()=>{if(generation!==serial)return;paused=true;ended=true;if(gain){try{gain.disconnect()}catch{}gain=null}events.dispatchEvent(new Event('ended'))};try{if(c&&c.state==='running'){const buffer=await loadBuffer(url,c);if(generation!==serial)throw Error('Superseded audio');if(c.state!=='running')throw Error('Audio session suspended');source=c.createBufferSource();gain=c.createGain();source.buffer=buffer;gain.gain.value=volume;source.connect(gain);gain.connect(c.destination);source.onended=finish;source.start();paused=false;return}native=new Audio(url);native.volume=volume;native.onended=finish;await native.play();if(generation!==serial)throw Error('Superseded audio');paused=false}catch(e){if(generation===serial){paused=true;events.dispatchEvent(new Event('error'))}throw e}}};return api}
function clearAux(){aux?.pause();aux=null}
async function playAudio(url,volume,generation){clearAux();const voice=createAudio(url);aux=voice;voice.volume=volume;try{await voice.play();if(generation!==playGeneration||aux!==voice){voice.pause();throw Error('Superseded by a newer command')}return {audible:true}}catch(e){if(aux===voice)clearAux();throw e}}
function prewarm(){const c=context();if(!c)return;for(const name of ['touchdown-stadium-bed','pick-six-bed','drive-cheer-bed','defense-cheer-bed','third-down-bed','big-play-bed','sack-stadium-bed','field-stadium-bed','victory-stadium-bed','scoring-boom','field-crowd-bed','pads-hit','sack-crowd-bed'])loadBuffer('/byu/assets/pressbox/'+name+'.mp3',c).catch(()=>{})}

function load(){try{const v=JSON.parse(localStorage.getItem(key)||'null');if(Array.isArray(v))return v.filter(x=>typeof x.label==='string'&&typeof x.id==='string').slice(0,40)}catch{}return []}
function save(){localStorage.setItem(key,JSON.stringify(buttons))}
function node(tag,label){const n=document.createElement(tag);if(label!=null)n.textContent=label;return n}
function button(label,fn){const n=node('button',label);n.type='button';n.onclick=fn;return n}
function message(s){const e=el('soundboardStatus');if(e)e.textContent=s}
function option(s,value,label){const n=node('option',label);n.value=value;s.append(n)}
function mediaFor(id){return catalog.find(x=>x.id===id)}
function commandFor(b){const item=mediaFor(b.media);if(!item&&!legacy.includes(b.media))return null;const video=item?.kind==='video';return {key:b.media,config:{title:b.label,youtubeId:item?.youtubeId,videoKey:video?b.media:'',videoMode:video?(item?.youtubeId?(b.mode==='muted'?'muted':'av'):b.mode==='audio'?'audio':b.mode==='muted'?'muted':'av'):'muted',sound:video?'none':b.media}}}
function play(b,local=false){const cmd=commandFor(b);if(!cmd){message('Choose a media file for '+b.label+' in Edit soundboard.');return}if(local||el('soundboardOutput')?.value==='local'){playLocal(b);return}message('Requesting '+b.label+' on Jumbotron…');window.ByuCloud.dispatch({type:'command',action:'sound',...cmd}).then(result=>message(b.label+(result.local?' • requested on local jumbotron tabs.':' • requested. Check cloud status for delivery.'))).catch(e=>message(e.message))}
function playLocal(b){const itemLink=mediaFor(b.media);if(itemLink?.youtubeId){stop();window.ByuYouTube.play(itemLink.youtubeId,b.mode==='muted'?'muted':'av',el('soundboardItems')).catch(e=>message(e.message));return}const url=localURLs.get(b.media);if(!url){message('Audio or video unavailable on this device.');return}stop();const item=mediaFor(b.media),video=item?.kind==='video';const p=document.createElement(video?'video':'audio');player=p;p.src=url;p.volume=.85;p.muted=video&&b.mode==='muted';p.playsInline=true;p.controls=video&&b.mode!=='audio';p.className=p.controls?'soundboard-local-video':'soundboard-audio';el('soundboardItems').append(p);p.onended=()=>{if(player===p)stop()};p.play().then(()=>message('Playing '+b.label+' on this device.')).catch(e=>message('Local playback failed: '+e.message))}
function render(){const root=el('soundboardItems');if(!root)return;root.replaceChildren();if(!buttons.length&&!editing)root.append(node('p','No soundboard buttons yet. Edit soundboard to add one.'));for(const b of buttons){if(!editing){const n=button(b.label,()=>play(b));n.disabled=!commandFor(b);root.append(n);continue}const card=node('div');card.className='panel';const name=node('input');name.maxLength=42;name.value=b.label;name.placeholder='Button label';name.setAttribute('aria-label','Button label');name.oninput=()=>{b.label=name.value;save()};const s=node('select');s.setAttribute('aria-label','Media file');option(s,'','Choose uploaded audio or video');for(const item of catalog)option(s,item.id,(item.youtubeId?'YouTube: ':item.kind==='video'?'Video: ':'Audio: ')+item.name+(item.cloudReady&&item.cloudExpires>Date.now()?'':' — upload pending'));if(b.media&&!mediaFor(b.media))option(s,b.media,'Previously assigned media');s.value=b.media||'';const mode=node('select');mode.setAttribute('aria-label','Video playback');option(mode,'audio','Sound only');option(mode,'av','Video + sound');option(mode,'muted','Muted video');mode.value=b.mode||'audio';mode.hidden=mediaFor(b.media)?.kind!=='video';s.onchange=()=>{b.media=s.value;mode.hidden=mediaFor(b.media)?.kind!=='video';if(mediaFor(b.media)?.youtubeId){mode.value='av';b.mode='av'}save()};mode.onchange=()=>{b.mode=mode.value;save()};card.append(node('label','Button label'),name,node('label','Media file'),s,mode,button('Test here',()=>play(b,true)),button('Remove',()=>{buttons=buttons.filter(x=>x.id!==b.id);save();render()}));root.append(card)}const edit=el('soundboardEdit');if(edit)edit.textContent=editing?'Done':'Edit soundboard';el('soundboardAdd').hidden=!editing}
async function refresh(){catalog=window.ByuAV?.catalog()||[];try{catalog=await window.ByuAV.listMedia();const files=await window.ByuAV.getMediaFiles();for(const row of files){if(!localURLs.has(row.id))localURLs.set(row.id,URL.createObjectURL(row.blob))}}catch{}render()}
function setup(){if(!el('soundboardItems'))return;buttons=load();const output=el('soundboardOutput');if(output){output.value=localStorage.getItem('byu-soundboard-output')==='local'?'local':'projector';output.onchange=()=>localStorage.setItem('byu-soundboard-output',output.value)}if(!buttons.length&&!localStorage.getItem(key)){const existing=window.ByuAV?.catalog()||[];if(existing.length){buttons=existing.slice(0,40).map(x=>({id:crypto.randomUUID(),label:x.name.replace(/\.[^.]+$/,'').slice(0,42),media:x.id,mode:'audio'}));save()}}el('soundboardEdit').onclick=()=>{editing=!editing;refresh()};el('soundboardAdd').onclick=()=>{if(buttons.length>=40)return;buttons.push({id:crypto.randomUUID(),label:'New sound',media:'',mode:'audio'});save();render()};refresh()}
function clearRecovery(target){
 if(!recovery||target&&recovery.media!==target)return;
 recovery=null;if(notice)notice.hidden=true;
}
function blockedError(){return Error('Projector audio session unavailable; check Start Game Day during setup')}
function resetVideo(){if(!projectorVideo)return;clearRecovery(projectorVideo);projectorVideo.pause();projectorVideo.hidden=true;projectorVideo.currentTime=0;if(player===projectorVideo)player=null}
function stop(){
 playGeneration++;clearAux();window.ByuYouTube?.stop();window.ByuArchiveReplays?.stopRadio();clearRecovery();
 if(alongside&&projectorPlayer){projectorPlayer.pause();projectorPlayer.hidden=true;alongside=false}
 if(player){player.pause();if(player===projectorPlayer||player===projectorVideo){player.hidden=true;player.currentTime=0}else player.remove();player=null}
}
function hasContinuingAudio(){const playing=p=>!!p&&!p.paused&&!p.ended&&!p.muted&&!p.loop;return (!!aux&&!aux.paused&&!aux.ended)||(player===projectorPlayer&&playing(projectorPlayer))||(player===projectorVideo&&playing(projectorVideo))||(alongside&&playing(projectorPlayer))}
function endVisual(){
 playGeneration++;window.ByuYouTube?.stop();window.ByuArchiveReplays?.clearRadioArt();
 if(player!==projectorVideo||!projectorVideo)return;
 const v=projectorVideo;
 if(!v.paused&&!v.ended&&!v.muted&&!v.loop){v.className='soundboard-audio';v.hidden=false;return}
 resetVideo();
}
function stopAll(){stop();window.ByuCloud?.dispatch({type:'command',action:'mute',value:true}).catch(()=>{})}
function setupProjector(){
 if(projectorPlayer)return;
 const screen=el('screen');if(!screen)return;
 projectorPlayer=document.createElement('audio');projectorVideo=document.createElement('video');
 for(const p of [projectorPlayer,projectorVideo]){
  p.preload='auto';p.playsInline=true;p.hidden=true;p.volume=.85;p.className='soundboard-audio';
  p.onended=()=>{clearRecovery(p);if(p===projectorPlayer&&alongside)alongside=false;if(player===p){p.hidden=true;p.currentTime=0;player=null}};
  (p===projectorVideo?screen.querySelector('.jumbotron-content')||screen:screen).append(p);
 }

}
function silentWav(){const a=new Uint8Array(1644),v=new DataView(a.buffer);for(const [off,str] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']])for(let i=0;i<str.length;i++)a[off+i]=str.charCodeAt(i);v.setUint32(4,a.length-8,true);v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);v.setUint32(40,1600,true);return URL.createObjectURL(new Blob([a],{type:'audio/wav'}))}
async function unlock(){
 setupProjector();if(!projectorPlayer||!projectorVideo)return;
 const engine=unlockEngine();
 if(unlockTask)return unlockTask;
 const current=playGeneration;
 const url=silentWav();
 function prime(p,source){
  // Never replace a cued (or already playing) element to unlock sound.
  if(p===player||p===projectorPlayer&&alongside||!p.paused)return Promise.resolve();
  p.src=source;p.muted=false;
  const expected=p.src;
  return p.play().then(()=>{if(playGeneration===current&&p.src===expected&&p!==player&&!(p===projectorPlayer&&alongside))p.pause()});
 }
 unlockTask=Promise.allSettled([engine,prime(projectorPlayer,url),prime(projectorVideo,'/byu/unlock.mp4')]).then(r=>{prewarm();return {audioReady:(r[0].status==='fulfilled'&&r[0].value===true)||r[1].status==='fulfilled',videoReady:r[2].status==='fulfilled'}}).finally(()=>{URL.revokeObjectURL(url);unlockTask=null});
 return unlockTask;
}
async function playAlongside(key,fallback,{quietIfBlocked=false,fallbackVolume=.62}={}){
 setupProjector();
 const generation=playGeneration;
 let assigned=null;
 if(key){
  try{assigned=await window.ByuMedia.soundboardURL(key,false)}
  catch(e){if(!fallback)throw e}
 }
 const url=assigned||fallback;
 if(generation!==playGeneration)throw Error('Superseded by a newer command');
 if(!url)throw Error('Assigned audio unavailable');
 if(gameContext?.state==='running'){alongside=false;return playAudio(url,assigned ? .85 : fallbackVolume,generation)}
 clearAux();alongside=true;projectorPlayer.src=url;projectorPlayer.loop=false;projectorPlayer.muted=false;projectorPlayer.volume=assigned ? .85 : fallbackVolume;
 try{await projectorPlayer.play()}
 catch(e){
  if(generation!==playGeneration)throw Error('Superseded by a newer command');
  if(e.name==='NotAllowedError'){
   alongside=false;throw blockedError();
  }
  alongside=false;throw Error('Media playback failed: '+e.message);
 }
}
async function receive(m){
 const cfg=m.config||{},video=!!cfg.videoKey,keepAudio=video&&cfg.preserveAudio===true;
 if(keepAudio){
  if(player===projectorPlayer){alongside=true;player=null}
  else if(player===projectorVideo)resetVideo();
 }else stop();
 const generation=playGeneration;
 if(window.ByuYouTube.valid(cfg.youtubeId))return window.ByuYouTube.play(cfg.youtubeId,cfg.videoMode,undefined,window.ByuStadiumReels?.range(cfg.youtubeId,m.value===true));
 setupProjector();await window.ByuAV.preparePlayback(cfg.mediaRefs||[]);
 if(generation!==playGeneration)throw Error('Superseded by a newer command');
 const url=await window.ByuMedia.soundboardURL(video?cfg.videoKey:m.key,video);
 if(generation!==playGeneration)throw Error('Superseded by a newer command');
 if(!url)throw Error('Selected media is not yet saved on this Jumbotron');
 if(!video&&!cfg.loop&&gameContext?.state==='running')return playAudio(url,.85,generation);
 const p=video?projectorVideo:projectorPlayer;
 player=p;if(p.src!==url)p.src=url;else p.currentTime=0;
 p.volume=.85;p.loop=!!cfg.loop;p.muted=video&&cfg.videoMode==='muted';if(video)p.controls=false;
 p.className=video&&cfg.videoMode!=='audio'?'soundboard-video'+(cfg.split?' cue-split-media':''):'soundboard-audio';p.hidden=false;
 try{await p.play();return {audible:!p.muted};}
 catch(e){
  if(generation!==playGeneration)throw Error('Superseded by a newer command');
  if(e.name==='NotAllowedError'&&!p.muted){
   let showing=false;
   if(video&&cfg.videoMode!=='audio'){
    p.muted=true;
    try{await p.play();showing=true}catch{}
    if(generation!==playGeneration)throw Error('Superseded by a newer command');
   }
   if(showing){p.controls=false;throw Object.assign(Error('Video is playing without sound; browser blocked playback'),{mediaEngaged:true});}
   if(video){if(keepAudio)resetVideo();else stop();return {audible:false};}
   throw blockedError(p,{showing});
  }
  if(keepAudio)resetVideo();else stop();
  throw Error('Media playback failed: '+e.message);
 }
}
window.addEventListener('pagehide',()=>{stop();for(const u of localURLs.values())URL.revokeObjectURL(u);localURLs.clear()});
window.ByuSoundboard={setup,setupProjector,unlock,receive,stop,stopAll,commandFor,playAlongside,endVisual,hasContinuingAudio,createAudio,prewarm};
})();