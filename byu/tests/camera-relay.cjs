const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../relay-client.js'),'utf8');
const settle=async()=>{for(let i=0;i<40;i++)await Promise.resolve()};
function fakeStadium({guest=false}={}){
 let now=100000,next=0,requests=[],timers=new Map(),notices=[],connections=[],pollFailure=false,pending=[];
 class RTC {
  signalingState='stable'; connectionState='new'; iceGatheringState='complete'; tracks=[];
  constructor(){connections.push(this)}
  addTrack(track){this.tracks.push(track)}
  createDataChannel(){return{readyState:'open',close(){}}}
  async createOffer(){return{type:'offer',sdp:'mock offer'}}
  async createAnswer(){return{type:'answer',sdp:`mock answer ${connections.indexOf(this)}`}}
  async setLocalDescription(value){this.localDescription={...value,toJSON:()=>value};this.signalingState=value.type==='offer'?'have-local-offer':'stable'}
  async setRemoteDescription(value){this.remoteDescription=value;this.signalingState=value.type==='offer'?'have-remote-offer':'stable'}
  change(state){this.connectionState=state;this.onconnectionstatechange?.()}
  close(){this.change('closed')}
 }
 class Stream {
  constructor(tracks){this.tracks=tracks}
  getVideoTracks(){return this.tracks}
 }
 const storage=new Map(guest?[['byu-stadium-session',JSON.stringify({token:'mock-guest',role:'guest'})]]:[]);
 const item=code=>storage.get(code)||null;
 const response=(value,status=200)=>({ok:status===200,status,json:async()=>value});
 const clock=(f,ms,repeat=false)=>{timers.set(++next,{f,at:now+ms,ms,repeat});return next};
 const clear=id=>timers.delete(id);
 const time={
  async advance(ms){
   const end=now+ms;
   while(true){
    const entry=[...timers.entries()].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];
    if(!entry)break;
    const [id,t]=entry;now=t.at;
    if(t.repeat)t.at+=t.ms;else timers.delete(id);
    t.f();await settle();
   }
   now=end;await settle()
  }
 };
 const window={BYU_RELAY_CONFIG:{enabled:true,endpoint:'mock://no-network'},addEventListener(){}};
 const context=vm.createContext({window,console,AbortSignal,URL,URLSearchParams,JSON,MediaStream:Stream,RTCPeerConnection:RTC,crypto:require('node:crypto').webcrypto,
   document:{getElementById:()=>null,querySelector:()=>null},location:{hash:'',pathname:'/byu/',search:'',origin:'http://localhost'},history:{replaceState(){}},
   Date:class extends Date {static now(){return now}},
   sessionStorage:{getItem:item,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
   setTimeout:(f,ms)=>clock(f,ms),clearTimeout:clear,setInterval:(f,ms)=>clock(f,ms,true),clearInterval:clear,
   fetch:async (url,options)=>{
    assert.ok(url==='mock://no-network'||url==='/byu/api/connect','No request leaves the mock relay');
    const data=JSON.parse(options.body);requests.push(data);
    if(url==='/byu/api/connect')return response({token:'mock-crew'});
    if(data.op==='poll'){
     if(pollFailure)return response({error:'Temporary relay failure'},503);
     return response({messages:pending.splice(0)});
    }
    return response({});
   }});
 vm.runInContext(source,context);
 const relay=window.ByuRelay;relay.subscribe(event=>notices.push(event));
 return {relay,requests,notices,connections,time,pollFail:value=>pollFailure=value,enqueue:row=>pending.push(row),Stream};
}
(async()=>{
 const g=fakeStadium({guest:true});
 assert.equal(await g.relay.initialize('camera'),true);
 const cam={id:'camera-1',name:'Guest',kind:'Cougar Cam'};
 const track={kind:'video',readyState:'live'};
 g.relay.begin(cam,new g.Stream([track]));await settle();
 assert.equal(g.connections.length,1);
 assert.deepEqual(g.connections[0].tracks,[track]);
 g.connections[0].change('connected');
 g.pollFail(true);
 await g.time.advance(2500);
 assert.ok(g.notices.some(m=>m.type==='status'&&!m.connected));
 g.connections[0].change('disconnected');
 g.pollFail(false);
 await g.time.advance(1500);
 assert.equal(g.relay.ready(),true);
 assert.ok(g.requests.filter(q=>q.kind==='activity').length>=2,'recovery must immediately re-announce the camera');
 await g.time.advance(4000);
 assert.equal(g.connections.length,2,'recovery must negotiate a single new peer');
 assert.deepEqual(g.connections[1].tracks,[track],'retry must preserve the existing camera track');
 assert.equal(g.connections[0].connectionState,'closed');
 g.relay.leave(cam);await settle();
 await g.time.advance(6000);
 assert.equal(g.connections.length,2,'a left camera must never reconnect');

 const p=fakeStadium();
 assert.equal(await p.relay.initialize('projector'),true);
 await settle();
 const offer=(id)=>({id,kind:'signal',from_id:'guest-key',payload:{description:{type:'offer',sdp:'test offer '+id}}});
 p.enqueue(offer(1));await p.time.advance(850);
 const first=p.connections[0];
 first.ontrack({track,streams:[]});
 first.change('disconnected');
 p.enqueue(offer(2));await p.time.advance(850);
 const second=p.connections[1];
 assert.equal(first.connectionState,'closed');
 const streams=p.notices.filter(m=>m.type==='stream').length;
 first.ontrack({track,streams:[]});
 assert.equal(p.notices.filter(m=>m.type==='stream').length,streams,'a replaced connection cannot publish stale video');
 second.ontrack({track,streams:[]});
 await p.time.advance(7000);
 assert.equal(p.notices.filter(m=>m.type==='media-ended').length,0,'disconnection of the superseded connection cannot remove its replacement');
 second.change('disconnected');await p.time.advance(6500);
 assert.equal(p.notices.filter(m=>m.type==='media-ended').length,1,'a truly lost camera is cleared after the grace period');
 console.log('PASS: local mock relay recovery re-announces camera, retries with the original camera track, prevents stale projection, and cleans up lost/left peers.');
})().catch(error=>{console.error(error);process.exitCode=1});
