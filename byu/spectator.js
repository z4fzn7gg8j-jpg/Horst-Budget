(function(){'use strict';function validateState(s){if(!s||!['run','dash','snake','kick'].includes(s.mode)||!Number.isInteger(s.tick)||s.tick<0||s.tick>10000)return null;const n=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;const pair=(x)=>Array.isArray(x)&&x.length===2&&n(x[0],0,31)&&n(x[1],0,13);const out={mode:s.mode,tick:s.tick};if(s.mode==='run'){if(!n(s.py,0,300)||!n(s.vy,-40,40)||!Array.isArray(s.obstacles)||s.obstacles.length>20||!s.obstacles.every(x=>n(x,-50,650)))return null;Object.assign(out,{px:65,py:s.py,vy:s.vy,obstacles:s.obstacles})}else if(s.mode==='dash'){if(!n(s.dashX,0,640)||!n(s.dashY,-20,300)||!Array.isArray(s.lanes)||s.lanes.length!==5||!s.lanes.every(l=>l&&n(l.x,0,640)&&n(l.y,0,320)&&n(l.s,-10,10)))return null;Object.assign(out,{dashX:s.dashX,dashY:s.dashY,lanes:s.lanes.map(l=>({x:l.x,y:l.y,s:l.s}))})}else if(s.mode==='kick'){const k=s.kick;if(!k||!Number.isInteger(k.phase)||!n(k.phase,0,3)||!n(k.aim,-1,1)||!n(k.power,0,1)||!n(k.distance,20,62)||!n(k.wind,-.2,.2)||!n(k.flight,0,1)||!n(k.offset,-1.4,1.4)||!Number.isInteger(k.result)||!n(k.result,0,3))return null;out.kick={phase:k.phase,aim:k.aim,power:k.power,distance:k.distance,wind:k.wind,flight:k.flight,offset:k.offset,result:k.result}}else{if(!Array.isArray(s.body)||s.body.length<1||s.body.length>448||!s.body.every(pair)||!pair(s.food))return null;Object.assign(out,{body:s.body,food:s.food})}return out}
const views=new WeakMap();
function mount(canvas){
 if(views.has(canvas))return;
 const view={state:null,at:0,finished:false,previous:null,score:null,trailAt:0};
 views.set(canvas,view);const c=canvas.getContext('2d');
 function draw(){
   if(!canvas.isConnected){views.delete(canvas);return}
   if(view.state){
     const elapsed=Date.now()-view.at;
     // Short prediction smooths direct frames without inventing play if fallback packets stall.
     const dt=view.finished?0:Math.min(8,Math.max(0,elapsed/25));
     window.ByuArcadeArt.draw(c,view.state,view.state.tick>0?dt:0,view.previous,view.finished,
       {score:view.score,ready:!view.finished&&view.state.tick===0?'SET':'',trailBlend:view.finished?1:Math.min(1,Math.max(0,(Date.now()-view.trailAt)/85))});
   }
   requestAnimationFrame(draw);
 }
 requestAnimationFrame(draw)
}
function update(canvas,state,at,finished,score){
 const v=views.get(canvas),s=validateState(state);if(!v||!s)return;
 if(!v.state||s.tick>=v.state.tick){
   if(!v.state||s.tick!==v.state.tick){
     if(s.mode!=='snake'||s.body[0][0]!==v.state?.body?.[0]?.[0]||s.body[0][1]!==v.state?.body?.[0]?.[1]){
       v.previous=v.state;v.trailAt=at||Date.now();
     }
     v.state=s;v.at=at||Date.now()
   }
   if(Number.isFinite(score)&&score>=0)v.score=score;
   v.finished=!!finished;
 }
}
window.ByuSpectator={validate:validateState,mount,update}
})();
