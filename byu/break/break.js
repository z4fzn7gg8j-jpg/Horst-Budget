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
let drive=[],snap=0,score=0,answered=false;
const bestKey='byu-call-the-drive-best-v1';
function getBest(){try{return Number(sessionStorage.getItem(bestKey))||0}catch{return 0}}
function show(id){for (const pane of ['lobby','game','finish'])get(pane).hidden=pane!==id;}
function start(){
  drive=snaps.slice();
  for(let i=drive.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[drive[i],drive[j]]=[drive[j],drive[i]];}
  drive=drive.slice(0,4);snap=0;score=0;show('game');render();
}
function render(){
  const [situation,description,options]=drive[snap];
  answered=false;get('progress').textContent='SNAP '+(snap+1)+' / '+drive.length;
  get('situation').textContent=situation;get('description').textContent=description;
  get('comment').textContent='';get('next').hidden=true;get('options').replaceChildren();
  options.forEach((label,idx)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;
    b.onclick=()=>choose(idx,b);get('options').append(b);
  });
  get('situation').focus();
}
function choose(idx,selected){
  if(answered)return;answered=true;
  const [, , options,correct,why]=drive[snap];
  if(idx===correct)score++;
  get('comment').textContent=(idx===correct?'Good read. ':'Best read: '+options[correct]+'. ')+why;
  for(const b of get('options').children){b.disabled=true;b.setAttribute('aria-pressed',String(b===selected));}
  get('next').textContent=snap===drive.length-1?'See the result →':'Next snap →';
  get('next').hidden=false;get('next').focus();
}
function finish(){
  const prior=getBest();try{sessionStorage.setItem(bestKey,String(Math.max(score,prior)))}catch{}
  get('result').textContent=score+' / '+drive.length+' calls';
  get('judgment').textContent=score===4?'Touchdown. You read the defense all the way down the field.':score>=2?'Scoring range. Can the next coach finish the drive?':'The defense won this drive. Hand off the headset and try again.';
  get('shareStatus').textContent='';show('finish');get('result').focus();
}
get('start').onclick=get('again').onclick=start;
get('next').onclick=()=>{if(++snap<drive.length)render();else finish();};
get('exit').onclick=()=>location.assign('/byu/join/');
get('copy').onclick=async()=>{
  const text='I called '+score+'/'+drive.length+' right in Call the Drive. Your turn.';
  try{await navigator.clipboard.writeText(text);get('shareStatus').textContent='Result copied.'}
  catch{get('shareStatus').textContent=text;}
};
if(getBest())get('best').textContent='Best this session: '+getBest()+'/4';
