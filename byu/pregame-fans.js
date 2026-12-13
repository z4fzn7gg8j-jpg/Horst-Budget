/* Opt-in guest activities. Predictions and quiz answers stay on this device
   unless the guest explicitly sends their drafted prediction to stadium chat. */
(() => {
 'use strict';
 const official='https://byucougars.com/news/2024/08/06/byu-football-100-seasons-great-moments';
 const trivia=Object.freeze([
  {question:'Who caught the Miracle Bowl Hail Mary?',choices:['Clay Brown','Jonny Harline','Kelly Smith'],answer:0,fact:'Clay Brown caught Jim McMahon’s final pass against SMU in the 1980 Holiday Bowl. BYU won 46–45.',source:official},
  {question:'Who did BYU beat to cap the 1984 title season?',choices:['Pittsburgh','Michigan','Oklahoma'],answer:1,fact:'BYU beat Michigan 24–17 in the Holiday Bowl to finish 13–0.',source:'https://byucougars.com/byu-bowl-games-7'},
  {question:'Who won BYU’s 1990 Heisman Trophy?',choices:['Steve Young','Robbie Bosco','Ty Detmer'],answer:2,fact:'Ty Detmer won the Heisman, Maxwell and Davey O’Brien awards in 1990.',source:official},
  {question:'What was the final score of Beck to Harline?',choices:['BYU 31–28','BYU 33–31','BYU 26–24'],answer:1,fact:'John Beck found Jonny Harline on the last play to beat Utah 33–31 in 2006.',source:'https://byucougars.com/news/2006/11/24/beckharline-complete-comeback-over-utah'}
 ]);
 const n=(tag,text)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;return el};
 const label=(name,input)=>{const l=n('label',name);l.append(input);return l};
 function scoreInput(name){const i=n('input');i.type='number';i.min='0';i.max='99';i.step='1';i.required=true;i.inputMode='numeric';i.name=name;return i}
 function button(text,handler){const b=n('button',text);b.type='button';if(handler)b.onclick=handler;return b}
 const gameID=f=>f?.nextMatchup?.eventId||((f?.nextKickoff&&f?.nextOpponent?.id)?f.nextOpponent.id+'-'+f.nextKickoff:null);
 const eligible=f=>!!gameID(f)&&f.kind==='idle'&&Number.isFinite(f.nextKickoff)&&Date.now()<f.nextKickoff&&!f.error;
 function mount(root){
  if(!root||root.querySelector('.pregame-fan-huddle'))return;
  const open=n('details');open.className='pregame-fan-huddle console-extra';
  open.append(n('summary','Pregame Fan Huddle'),n('p','Make your score pick, or test yourself on a Cougar classic.'));
  const form=n('form'),row=n('div');row.className='row';
  const a=scoreInput('byu'),b=scoreInput('opponent'),otherLabel=label('Opponent score',b);
  row.append(label('BYU score',a),otherLabel);form.append(row);
  const save=n('button','Save my prediction');save.type='submit';
  const status=n('p','Open to check the upcoming matchup.');status.setAttribute('role','status');
  let draft='';
  const share=button('Draft for stadium chat',()=>{
   const chat=document.querySelector('#stadiumChat details'),compose=chat?.querySelector('input');
   if(!compose||!draft)return;
   chat.open=true;compose.value=draft;compose.focus();
  });share.hidden=true;
  form.append(save,share,status);open.append(form);
  a.disabled=b.disabled=save.disabled=true;
  let current=null;
  async function refresh(){
   if(!window.ByuGameCenter)return;
   await window.ByuGameCenter.refresh();
   const feed=window.ByuGameCenter.snapshot(),id=gameID(feed);
   const canPick=eligible(feed);
   a.disabled=b.disabled=save.disabled=!canPick;
   if(id&&id!==current){
    current=id;share.hidden=true;draft='';
    otherLabel.firstChild.textContent=(feed.nextOpponent?.abbr||'Opponent')+' score';
    try{const saved=JSON.parse(localStorage.getItem('hfs-pregame-pick-'+id));if(saved){a.value=saved.byu;b.value=saved.other}}catch{}
   }
   if(!canPick)status.textContent=feed?.nextKickoff?'Predictions are closed at scheduled kickoff.':'No verified upcoming matchup.';
   else status.textContent='Picks stay on this device unless you share them.';
  }
  open.addEventListener('toggle',()=>{if(open.open)refresh().catch(()=>{status.textContent='Could not check the schedule.'})});
  form.addEventListener('submit',async ev=>{
   ev.preventDefault();
   const x=Number(a.value),y=Number(b.value);
   if(a.value===''||b.value===''||![x,y].every(v=>Number.isInteger(v)&&v>=0&&v<=99)||x===y){status.textContent='Enter two different whole-number scores from 0 to 99.';return}
   save.disabled=true;
   try{
    await refresh();
    const f=window.ByuGameCenter.snapshot();if(!eligible(f))return;
    draft='My prediction: BYU '+x+', '+(f.nextOpponent?.abbr||'opponent')+' '+y+'.';
    try{localStorage.setItem('hfs-pregame-pick-'+gameID(f),JSON.stringify({byu:x,other:y}));status.textContent='Prediction saved on this device.'}catch{status.textContent='Prediction ready, but this browser could not save it.'}
    share.hidden=false;
   }catch{status.textContent='Could not verify that predictions are still open.'}
  });
  const quiz=n('div');quiz.className='pregame-quiz';
  let card=0;
  function render(){
   const item=trivia[card%trivia.length],answer=n('p');answer.setAttribute('role','status');
   const question=n('h3',item.question),options=n('div');options.className='quick-actions';
   const next=button('Next question',()=>{card++;render()});next.hidden=true;
   item.choices.forEach((choice,i)=>options.append(button(choice,()=>{
    for(const b of options.querySelectorAll('button'))b.disabled=true;
    answer.textContent=(i===item.answer?'Correct. ':'Not quite. ')+item.fact+' ';
    const source=n('a','BYU Athletics');source.href=item.source;source.target='_blank';source.rel='noopener';answer.append(source);next.hidden=false;next.focus();
   })));
   quiz.replaceChildren(question,options,answer,next);
  }
  render();open.append(quiz);root.prepend(open);
 }
 window.ByuFanPregame={trivia,mount};
})();
