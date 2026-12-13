'use strict';
// Fictional calls; the result reflects the read, not a prediction of a real BYU game.
const snaps=[
  ['Goal line / Fourth down','Two yards to score. The linebackers are leaning into the A-gaps and the tight end has a clean path to the flat.',
    ['Play-action rollout','Run up the middle','High throw to the back corner'],0,'Fake the run, move the pocket, and make the edge defender choose.'],
  ['Third and 2','Both safeties are deep. Only five defenders are in the box.',
    ['Deep post','Inside zone','Slow-developing reverse'],1,'Trust the numbers. Make the light box stop a quick run.'],
  ['Second and 7','The corner is ten yards off. The slot has nobody between him and the sideline.',
    ['Quick out to the slot','Double reverse','Fade against deep help'],0,'Take the space the coverage is giving you.'],
  ['Third and 8','Both linebackers are showing blitz and the back has a clean release.',
    ['Seven-step drop','Draw up the middle','Screen behind the blitz'],2,'Let the rush come, then throw behind it with blockers.'],
  ['First and 10','The edge crashes hard on every fake and the quarterback has room outside.',
    ['Bootleg to the open edge','Run straight at the edge','Deep throw into two safeties'],0,'Use the overpursuit to get outside the pocket.'],
  ['Third and 4','The corner is pressed and the middle of the field is open behind the linebackers.',
    ['Boundary fade','Shallow crossing route','Long play-action fake'],1,'Give your receiver room to run away from the press.'],
  ['Red zone / Second and goal','The defense is sitting at the goal line. The flat defender is well inside the numbers.',
    ['High lob into the middle','Run into the crowded interior','Quick pass to the flat'],2,'Take the width before the defense can close it.'],
  ['End of half','Twelve seconds left, no timeouts, and you need six yards for a manageable field goal.',
    ['Quick sideline route','Run up the middle','In-breaking route short of the line'],0,'Make the catch and get out of bounds. The clock matters more than extra yards.']
];

const get=id=>document.getElementById(id);
const svg='http://www.w3.org/2000/svg';
const credits={
 entrance:['byu-vs-texas-entrance','Ken Lund · CC BY-SA 2.0','BYU_Cougars_Entering_Field,_BYU_Cougars_40,_University_of_Texas_Longhorns_21,_Lavell_Edwards_Stadium,_Provo,_Utah_(4)_(9696952047).jpg','55% 47%'],
 defense:['kstate-defense','Ken Lund · CC BY-SA 2.0','BYU_vs._Kansas_State_(54011654112).jpg','60% 40%'],
 offense:['kstate-action','Ken Lund · CC BY-SA 2.0','BYU_vs._Kansas_State_(54012551551).jpg','52% 40%'],
 huddle:['texas-huddle','Ken Lund · CC BY-SA 2.0','BYU_Huddle,_BYU_Cougars_40,_University_of_Texas_Longhorns_21,_Lavell_Edwards_Stadium,_Provo,_Utah_(27)_(9700254048).jpg','47% 45%'],
 finish:['touchdown-stands','Dalee Despain · CC BY-SA 4.0','BYU_Football.jpg','50% 50%'],
 field:['game-day-crowd','Aehlert95 · CC BY-SA 4.0','BYU_Stadium_on_Game_Day.jpg','55% 45%']
};
const looks={
 tight:[[121,60],[148,54],[177,60],[96,52],[211,55],[55,36],[251,36]],
 twohigh:[[143,52],[168,52],[192,63],[126,62],[63,35],[232,35],[202,54]],
 off:[[82,36],[130,46],[152,58],[177,48],[220,38],[58,37],[248,36]],
 blitz:[[114,58],[139,47],[161,48],[190,55],[72,44],[240,42],[207,34]],
 press:[[85,62],[116,55],[145,44],[173,48],[205,58],[219,62],[247,35]]
};
const routes={
 roll:'M149 98 Q179 100 193 90L227 76L276 67',inside:'M152 96 Q157 84 153 74L153 48',fade:'M215 80 L215 57Q242 48 260 22',
 post:'M172 78 L172 48L139 19',reverse:'M214 80 Q221 104 190 105Q101 111 78 77L74 54',
 out:'M214 79 L214 57 L277 57',draw:'M150 99 Q139 94 145 80 L166 55',
 screen:'M150 99 Q122 99 102 91 Q76 74 79 49',cross:'M83 79 L84 57Q121 47 225 45',
 lob:'M150 98 Q148 58 148 34',inbreak:'M215 79 L217 57L180 52'
};
// Four moments ordered along a drive; each has two plausible defensive reads.
const series=[
 [4,1],[2,5],[3,6],[0,7]
];
const art=[
 ['defense','tight','GOAL LINE',['roll','inside','fade'],['PLAY ACTION','POWER','PASS'],['Touchdown','Stuffed at the line','Covered target']],
 ['huddle','twohigh','MIDFIELD',['post','inside','reverse'],['DEEP PASS','RUN','MISDIRECTION'],['Deep help closes','Move the chains','Pursuit catches up']],
 ['offense','off','OPEN FIELD',['out','reverse','fade'],['QUICK PASS','MISDIRECTION','DEEP PASS'],['Easy completion','Slow to develop','Deep help wins']],
 ['defense','blitz','SCORING RANGE',['post','draw','screen'],['DEEP PASS','RUN','QUICK PASS'],['Rush gets home','Traffic inside','Screen breaks free']],
 ['entrance','tight','OWN 31',['roll','inside','post'],['PLAY ACTION','RUN','DEEP PASS'],['Edge is open','Edge closes','Safeties bracket it']],
 ['offense','press','MIDFIELD',['fade','cross','roll'],['DEEP PASS','QUICK PASS','PLAY ACTION'],['Press holds','Receiver runs free','Fake takes too long']],
 ['field','tight','RED ZONE',['lob','inside','out'],['HIGH THROW','RUN','QUICK PASS'],['Middle stays crowded','No lane inside','Flat is wide open']],
 ['finish','off','FINAL SNAP',['out','inside','inbreak'],['QUICK PASS','RUN','QUICK PASS'],['Clock stops','Clock keeps running','Clock keeps running']]
];
const bestKey='byu-call-the-drive-best-v1';
let drive=[],snap=0,score=0,answered=false,history=[],currentPlate='';
function getBest(){try{return Number(localStorage.getItem(bestKey))||0}catch{return 0}}
function selectPhoto(name){
  if(name===currentPlate)return;
  currentPlate=name;const [file,credit,source,position]=credits[name];
  get('plate').src='../assets/pressbox/'+file+'.webp';get('plate').style.objectPosition=position;
  get('credit').textContent='Photo: '+credit+' · cropped';get('credit').href='https://commons.wikimedia.org/wiki/File:'+source;
}
function show(id){
  for(const pane of ['lobby','game','finish'])get(pane).hidden=pane!==id;
  get('tactics').hidden=id!=='game';get('stadium').dataset.play=String(id==='game');
}
function start(rematch=false){
  if(!rematch||!drive.length){
    const old=drive;
    drive=series.map((pool,i)=>Math.random()<.5?pool[0]:pool[1]);
    if(old.length&&drive.every((id,i)=>id===old[i]))drive[1]=series[1].find(id=>id!==old[1]);
  }
  snap=0;score=0;history=[];show('game');render();
}
function scoreboard(){
  get('score').textContent=String(score);
  get('drivePips').replaceChildren(...drive.map((_,i)=>{
    const row=document.createElement('li');
    const status=history[i]?.result||(i===snap?'current':'pending');row.dataset.result=status;
    row.setAttribute('aria-label','Snap '+(i+1)+' '+({hit:'good read',miss:'missed read',current:'in play',pending:'to come'}[status]));
    return row;
  }));
}
function render(){
  const id=drive[snap], [situation,description,options]=snaps[id];
  const [photo,alignment,pos,,families]=art[id];
  answered=false;delete get('stadium').dataset.result;get('route').removeAttribute('d');
  get('feed').textContent='PLAY-CALLER FEED · FOUR-SNAP CHALLENGE';
  selectPhoto(photo);
  get('progress').textContent='SNAP '+(snap+1)+' / '+drive.length;
  get('position').textContent=pos;
  get('situation').textContent=situation;get('description').textContent=description;
  get('comment').hidden=true;get('feedback').textContent='';get('next').hidden=true;
  get('defenders').replaceChildren(...looks[alignment].map(([x,y])=>{
    const at=document.createElementNS(svg,'circle');at.setAttribute('cx',x);at.setAttribute('cy',y);at.setAttribute('r','4.7');
    at.setAttribute('class','defender'+(y<40?' deep':''));return at;
  }));
  get('options').replaceChildren(...options.map((label,idx)=>{
    const b=document.createElement('button'),letter=document.createElement('span'),play=document.createElement('span'),family=document.createElement('span');
    b.type='button';letter.className='letter';letter.textContent=String.fromCharCode(65+idx);letter.setAttribute('aria-hidden','true');
    play.textContent=label;family.className='pick-type';family.textContent=families[idx];family.setAttribute('aria-hidden','true');
    b.append(letter,play,family);b.setAttribute('aria-label',label);b.onclick=()=>choose(idx,b);return b;
  }));
  scoreboard();get('situation').focus({preventScroll:true});
}
function choose(idx,selected){
  if(answered)return;answered=true;
  const id=drive[snap], [situation,,options,correct,why]=snaps[id];
  const [, , , playPaths,,effects]=art[id],right=idx===correct,result=right?'hit':'miss';
  if(right)score++;
  history.push({situation,choice:options[idx],result});
  get('route').setAttribute('d',routes[playPaths[idx]]);
  get('stadium').dataset.result=result;
  get('comment').dataset.result=result;get('resultTag').textContent=effects[idx];
  get('feedback').textContent=(right?'Good read. ':'Best read: '+options[correct]+'. ')+why;
  get('comment').hidden=false;selected.dataset.result=result;
  for(const b of get('options').children){b.disabled=true;b.setAttribute('aria-pressed',String(b===selected));}
  get('next').textContent=snap===drive.length-1?'See the result →':'Next snap →';
  get('next').hidden=false;scoreboard();get('next').focus({preventScroll:true});
}
function finish(){
  const prior=getBest();try{localStorage.setItem(bestKey,String(Math.max(score,prior)));const key='byu-drive-top-scores-v1',rows=JSON.parse(localStorage.getItem(key)||'[]');rows.push({name:sessionStorage.getItem('byu-guest-name')||'Cougar Fan',kind:'Call the Drive',score});localStorage.setItem(key,JSON.stringify(rows.sort((a,b)=>b.score-a.score).slice(0,3)))}catch{}
  delete get('stadium').dataset.result;get('feed').textContent='DRIVE COMPLETE';
  selectPhoto(score===4?'finish':score>=2?'field':'defense');
  get('stageCopy').textContent=score===4?'A drive worth replaying.':'Hand off the headset when you’re ready.';
  get('outcome').textContent=score===4?'TOUCHDOWN':score>=2?'FIELD GOAL RANGE':'DEFENSE HOLDS';
  get('result').textContent=score+' / '+drive.length+' calls';
  get('judgment').textContent=(score===4?'You read the defense all the way down the field.':score>=2?'You put points within reach. Replay the same looks or face a new lineup.':'The defense won this drive. Try a rematch and adjust your reads.')+' All-time best: '+Math.max(score,prior)+'/4.';
  get('recap').replaceChildren(...history.map(h=>{
    const line=document.createElement('li');line.dataset.result=h.result;
    line.textContent=h.situation+' · '+h.choice+' · '+(h.result==='hit'?'good read':'missed read');return line;
  }));
  get('shareStatus').textContent='';show('finish');get('result').focus({preventScroll:true});
}
get('start').onclick=get('again').onclick=()=>start();
get('rematch').onclick=()=>start(true);
get('next').onclick=()=>{if(!answered)return;if(++snap<drive.length)render();else finish();};
get('exit').onclick=()=>location.assign('/byu/join/');
get('copy').onclick=async()=>{
  const text='I called '+score+'/'+drive.length+' right in Call the Drive. Your turn.';
  try{await navigator.clipboard.writeText(text);get('shareStatus').textContent='Result copied.'}
  catch{get('shareStatus').textContent=text;}
};
if(getBest())get('best').textContent='All-time best: '+getBest()+'/4';
