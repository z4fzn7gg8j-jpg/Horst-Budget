/* Browser-independent checks for the simulator rules shared by both canvases. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context={window:{},Image:class {}};
vm.runInNewContext(fs.readFileSync(require.resolve('../arcade-art.js'),'utf8'),context);
const rules=context.window.ByuArcadeArt.rules;
const middle=()=>0.5;
assert.equal(rules.speed(0),5);
assert.ok(rules.speed(1320)>rules.speed(400));
assert.ok(rules.speed(3600)<=10.4);
assert.ok(rules.runGap(1,0,middle)>=73);
assert.ok(rules.runGap(410,0,middle)<=18,'intermediate wave starts with linked hurdles');
assert.ok(rules.runGap(410,1,middle)>=72,'recovery gap after a double');
assert.deepEqual([0,1,2,3].map(n=>rules.runGap(1000,n,()=>0)),[18,48,15,61]);
let py=250,vy=-13.6,safe=0;
for(let i=0;i<40;i++){vy+=.79;py=Math.min(250,py+vy);if(py<=230)safe++;}
assert.ok(safe>rules.runGap(1000,0,middle)+6,'linked hurdles fit in one clean jump');
const l={x:300,y:84,s:2};
const patrol=rules.defender(l,0,70,{x:260,y:84},0);
const pursuer=rules.defender(l,0,1200,{x:260,y:84},0);
assert.ok(pursuer.s<patrol.s,'late defender accelerates toward a nearby runner');
assert.equal(rules.dashZone(0,0),1);
assert.equal(rules.dashZone(480,20),3);
for(let i=0;i<5;i++){
 let lane={x:600,y:84+i*38,s:2};
 for(let t=1;t<3600;t++){
   lane=rules.defender(lane,i,t,{x:t%578,y:t%280},30);
   assert.ok(lane.x>=0&&lane.x<640&&lane.y>=0&&lane.y<=320&&Math.abs(lane.s)<=10,'defender remains in existing spectator protocol bounds');
 }
}
assert.equal(rules.pocket(279),null);
assert.equal(rules.pocket(280).warning,true);
assert.equal(rules.pocket(379).danger,false);
assert.equal(rules.pocket(380).danger,true);
assert.equal(rules.pocket(543),null);
assert.notEqual(rules.pocket(600).x,rules.pocket(280).x);
for(const t of [250,280,379,400,582,620,900,999]){
 const body=[[10,7],[9,7],[8,7]],food=rules.tailFood(body,t,middle);
 assert.ok(!body.some(p=>String(p)===String(food)));
 assert.equal(rules.inside(rules.pocket(t),food),false);
 assert.equal(rules.inside(rules.pocket(t+77),food),false);
}
assert.equal(rules.dashFront(0,0).name,'WIDE ZONE');
assert.equal(rules.dashFront(480,0).name,'EDGE CONTAIN');
assert.equal(rules.dashFront(480,7).name,'MIDDLE CLAMP');
assert.equal(rules.dashFront(1100,0).name,'RED ZONE PRESSURE');
const exposedRunner={x:250,y:80};
assert.equal(rules.dashRead(l,0,490,exposedRunner,0),true);
assert.equal(rules.dashRead(l,0,490,exposedRunner,7),false);
assert.equal(rules.tailGate(163),null);
assert.equal(rules.tailGate(164).open,false);
assert.equal(rules.tailGate(247).open,false);
assert.equal(rules.tailGate(248).open,true);
assert.equal(String(rules.tailStep([0,7],[-1,0],248)),'31,7');
assert.equal(String(rules.tailStep([31,7],[1,0],248)),'0,7');
assert.equal(String(rules.tailStep([0,6],[-1,0],248)),'-1,6');
assert.equal(String(rules.tailStep([0,7],[-1,0],247)),'-1,7');
assert.equal(String(rules.tailStep([0,7],[-1,0],414)),'-1,7');
assert.notEqual(rules.tailGate(581).row,7);
console.log('Arcade rules: hurdle timing, adaptive fronts, bounded pursuit, warning zones, and timed tunnel crossings passed');
