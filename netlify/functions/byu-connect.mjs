import {createHmac} from 'node:crypto';
import {isIP} from 'node:net';
const endpoint='https://itfoyylyusyupuglpder.supabase.co/functions/v1/byu-relay';
const publishableKey="sb_publishable_iPxIPpfl0KYv9ftjaQPC0A_45uIBFRE";
function network(ip){
 if(typeof ip!=='string')return null;
 if(ip.startsWith('::ffff:')&&isIP(ip.slice(7))===4)ip=ip.slice(7);
 if(isIP(ip)===4)return 'v4:'+ip;
 if(isIP(ip)!==6)return null;
 const normalized=new URL('http://['+ip+']/').hostname.slice(1,-1);
 const parts=normalized.split('::'),left=parts[0]?parts[0].split(':'):[],right=parts[1]?parts[1].split(':'):[];
 const full=parts.length===2?[...left,...Array(8-left.length-right.length).fill('0'),...right]:left;
 return 'v6:'+full.slice(0,4).map(x=>parseInt(x,16).toString(16)).join(':');
}
const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
export default async (req,context)=>{
 if(req.method==='GET')return reply(200,{status:'ready',service:'byu-network'});
 if(req.method!=='POST')return reply(405,{error:'POST required'});
 if(req.headers.get('origin')!=='https://horstbudget.netlify.app')return reply(403,{error:'Open the stadium website directly'});
 const secret=process.env.BYU_NETWORK_PROXY_KEY,n=network(context.ip);
 if(!secret||!n)return reply(503,{error:'Stadium network connection unavailable'});
 try{
  if(Number(req.headers.get('content-length')||0)>2048)return reply(413,{error:'Request too large'});
  const raw=await req.text();if(raw.length>2048)return reply(413,{error:'Request too large'});
  const {role}=JSON.parse(raw);if(!['host','projector','reaction'].includes(role))return reply(400,{error:'Invalid stadium page'});
  const hex=createHmac('sha256',secret).update('network:'+n).digest('hex').slice(0,32);
  let id=hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20,32);
  // Both known home-device network identities use the same stadium.
  // Other networks remain in separate rooms; never trust a browser-provided network ID.
  try{const home=JSON.parse(process.env.BYU_HOME_NETWORK_ALIASES||'{}');if(Array.isArray(home.aliases)&&home.aliases.includes(id)&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(home.primary))id=home.primary}catch{}

  const timestamp=Math.floor(Date.now()/1000);
  const proof=createHmac('sha256',secret).update('open:'+id+':'+role+':'+timestamp).digest('hex');
  const res=await fetch(endpoint,{method:'POST',headers:{apikey:publishableKey,'Content-Type':'application/json'},body:JSON.stringify({op:'open',role,network:id,timestamp,proof}),signal:AbortSignal.timeout(8000)});
  return new Response(await res.text(),{status:res.status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
 }catch{return reply(503,{error:'Could not connect stadium. Reload to retry.'})}
};
export const config={path:'/byu/api/connect'};
