'use strict';
const photos = [
  ['stadium-wasatch','Below the Wasatch','The mountains behind LaVell Edwards Stadium.','Pastelitodepapa','BY','4.0','BYU_Football_Stadium.jpg'],
  ['texas-huddle','Inside the huddle','BYU gathered against Texas at LaVell Edwards Stadium in September 2013.','Ken Lund','BY-SA','2.0','BYU_Huddle,_BYU_Cougars_40,_University_of_Texas_Longhorns_21,_Lavell_Edwards_Stadium,_Provo,_Utah_(27)_(9700254048).jpg'],
  ['touchdown-stands','Six points','A game-day view from the stands, titled “Touchdown” by the photographer.','Dalee Despain','BY-SA','4.0','BYU_Football.jpg'],
  ['cosmo-fire','Through the fire','Cosmo framed by a ring of fire.','Ecarter63','BY-SA','4.0','Cosmo_-_Ring_of_Fire.jpg'],
  ['marching-band','Halftime belongs to the band','The BYU Marching Band performing at halftime.','Ben P L','BY-SA','2.0','BYU_Marching_Band_half-time_(46029545984).jpg'],
  ['halftime-cheer','On the sideline','BYU cheerleaders and Cosmo at halftime.','Ben P L','BY-SA','2.0','BYU_cheerleaders_half-time_(31812890057).jpg'],
  ['game-day-crowd','A Saturday in Provo','LaVell Edwards Stadium on game day.','Aehlert95','BY-SA','4.0','BYU_Stadium_on_Game_Day.jpg'],
  ['byu-vs-texas-entrance','Out of the smoke','Pregame smoke and flags as the Cougars enter LaVell Edwards Stadium against Texas, September 2013.','Ken Lund','BY-SA','2.0','BYU_Cougars_Entering_Field,_BYU_Cougars_40,_University_of_Texas_Longhorns_21,_Lavell_Edwards_Stadium,_Provo,_Utah_(4)_(9696952047).jpg'],
  ['band-close','Before the first note','BYU Marching Band members waiting to perform at halftime against Hawaiʻi, October 2018.','Ben P L','BY-SA','2.0','BYU_Marching_Band_(32878966238).jpg'],
  ['cougars-halftime','Spell it out','The BYU Marching Band spelling “Cougars” on the field at the 2010 New Mexico Bowl.','Ken Lund','BY-SA','2.0','BYU_Marching_Band_Spelling_"Cougars"_During_Halftime_Performance_(5273277306).jpg'],
  ['kstate-action','Before the snap','Jake Retzlaff and the BYU offense line up against Kansas State at LaVell Edwards Stadium, September 2024.','Ken Lund','BY-SA','2.0','BYU_vs._Kansas_State_(54012551551).jpg'],
  ['kstate-defense','Defend the blue','BYU’s defense set against Kansas State at LaVell Edwards Stadium, September 2024.','Ken Lund','BY-SA','2.0','BYU_vs._Kansas_State_(54011654112).jpg'],
  ['cosmo-parade','Cosmo on parade','Cosmo at Provo’s 2006 Freedom Festival Grand Parade.','Epachamo','PD','','CosmoAtTheParade.jpg']
];
const get = id => document.getElementById(id);
const path = file => '/byu/assets/pressbox/' + file + '.webp';
const link = (href, label) => Object.assign(document.createElement('a'), {href, textContent: label});
let index = 0;
const thumbnails = photos.map(([file,title], i) => {
  const button = Object.assign(document.createElement('button'), {type:'button'});
  button.setAttribute('aria-label', title);
  button.append(Object.assign(document.createElement('img'), {src:path(file), loading:'lazy', alt:''}));
  button.addEventListener('click', () => show(i));
  get('archiveRail').append(button);
  return button;
});
function show(i) {
  index = (i + photos.length) % photos.length;
  const [file,title,description,author,license,version,source] = photos[index];
  Object.assign(get('archivePhoto'), {src:path(file), alt:description});
  get('archiveTitle').textContent = title;
  get('archiveDescription').textContent = description;
  get('archiveCount').textContent = String(index + 1).padStart(2,'0') + ' / ' + String(photos.length).padStart(2,'0');
  const sourceURL='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(source);
  get('archiveCredit').replaceChildren(
    link(sourceURL, author+' / Wikimedia Commons'),
    ' · ', license==='PD'?link(sourceURL+'#Licensing','Public domain')
      :link('https://creativecommons.org/licenses/'+license.toLowerCase()+'/'+version+'/', 'CC '+license+' '+version)
  );
  thumbnails.forEach((button, j) => button.setAttribute('aria-current', String(j === index)));
}
get('archivePrev').onclick = () => show(index - 1);
get('archiveNext').onclick = () => show(index + 1);
document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(index + (e.key === 'ArrowRight' ? 1 : -1)); }
});
const full = get('archiveFull');
if (document.fullscreenEnabled) {
  full.hidden = false;
  full.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.querySelector('.archive-shell').requestFullscreen()).catch(() => {});
  document.addEventListener('fullscreenchange', () => { full.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'; });
}
show(0);

const previews = document.querySelectorAll('.sound-preview audio');
for (const player of previews) player.addEventListener('play', () => {
  for (const other of previews) if (other !== player) other.pause();
});

if(location.hash === '#sound-check') { get('sound-check').open = true; get('sound-check').scrollIntoView(); }
