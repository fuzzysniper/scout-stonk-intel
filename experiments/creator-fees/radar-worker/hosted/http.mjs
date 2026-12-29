import {timingSafeEqual,createHash} from 'node:crypto';
import {manifest,hash,SCHEMA} from './contract.mjs';
import {postgresStore} from './postgres.mjs';
import {tick} from './worker.mjs';
import {performance,health} from './performance.mjs';
const digest=x=>createHash('sha256').update(x).digest();
function authorized(req,secret){return typeof secret==='string'&&secret.length>=32&&secret.length<=256&&req.headers.get('authorization')?.length===secret.length+7&&timingSafeEqual(digest(req.headers.get('authorization')),digest('Bearer '+secret))}
export function configuration(env){
 if(env.RADAR_API_ENABLED!=='true')return null;
 try{const policy=manifest(JSON.parse(env.RADAR_MANIFEST));if(hash(policy)!==env.RADAR_MANIFEST_SHA256)return null;
  if(env.VERCEL!=='1'||env.VERCEL_ENV!==policy.environment||env.VERCEL_PROJECT_ID!==policy.project||env.VERCEL_GIT_COMMIT_SHA!==policy.releaseSha||!/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test('https://'+env.VERCEL_URL)||!/^dpl_[A-Za-z0-9]+$/.test(env.VERCEL_DEPLOYMENT_ID??''))return null;
  return {policy,binding:hash(policy),runtime:{deployment:env.VERCEL_DEPLOYMENT_ID,origin:'https://'+env.VERCEL_URL},enabled:env.RADAR_OBSERVATION_ENABLED==='true'&&env.RADAR_EMERGENCY_OFF!=='true'};
 }catch{return null}
}
export function api({env=process.env,storeFactory=postgresStore,fetchImpl,now=Date.now}={}){
 return async request=>{
  const send=(status,data)=>new Response(JSON.stringify({schema:SCHEMA,activate:false,...data}),{status,headers:{'content-type':'application/json','cache-control':'private, no-store','x-content-type-options':'nosniff'}});
  const config=configuration(env);if(!config)return send(503,{state:'inactive'});
  const url=new URL(request.url);if((url.origin!==config.runtime.origin&&!(url.protocol==='https:'&&!url.port&&config.policy.ingressHosts.includes(url.hostname)))||url.search||request.headers.has('transfer-encoding')||Number(request.headers.get('content-length')??0)>0)return send(400,{state:'invalid_request'});
  const operation=url.pathname.split('/').at(-1);const role=operation==='tick'?'writer':operation==='stop'?'stopper':operation==='report'?'reader':null;
  if(!role)return send(404,{state:'not_found'});
  if(request.method!==(role==='stopper'?'POST':'GET'))return send(405,{state:'method_denied'});
  const names={writer:'RADAR_TICK_TOKEN',reader:'RADAR_READ_TOKEN',stopper:'RADAR_STOP_TOKEN'};
  // Separate capabilities. UI must use an owner-authenticated server proxy; never send READ_TOKEN to the browser.
  if(!authorized(request,env[names[role]])||new Set(Object.values(names).map(k=>env[k])).size!==3)return send(401,{state:'unauthorized'});
  if(role==='writer'&&(!config.enabled||now()<config.policy.startsAt||now()>=config.policy.endsAt))return send(503,{state:'inactive'});
  try{
   const store=storeFactory({policy:config.policy,role,runtime:config.runtime,dsn:env['RADAR_'+role.toUpperCase()+'_DSN'],ca:env.RADAR_DB_CA_PEM});
   if(role==='stopper')return send(200,await store.stop());
   if(role==='writer')return send(200,await tick({store,config,fetchImpl,now}));
   const view=await store.view();return send(200,{health:health(view,now()),performance:performance(view,now()),workerGate:config.enabled?'enabled':'inactive'});
  }catch{return send(503,{state:'unavailable',reason:'bounded_operation_failed'})}
 };
}
