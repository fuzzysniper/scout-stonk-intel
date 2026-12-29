import {isMint} from '../lib/contract.mjs';
import {validateSnapshot,WAVE_STATES} from '../public/scout-v4/wave.mjs';
const loadModules=async()=>Promise.all([import('../lib/wave-source.mjs'),import('../lib/wave-score.mjs')]);
export function createWaveHandler({load=loadModules,env=process.env,clock=Date.now,deadlineMs=25000}={}){
 const pending=new Map(),last=new Map();
 return async function wave(req,res){
  res.setHeader('Cache-Control','private, no-store');res.setHeader('Content-Type','application/json');
  res.setHeader('X-Content-Type-Options','nosniff');
  const send=(code,data)=>{res.statusCode=code;res.end(JSON.stringify(data));};
  const host=env.VERCEL_URL;
  // Platform Preview Protection authenticates the owner before this handler.
  // These checks retain the existing Preview/X-Scout boundary and add exact host/origin binding.
  if(env.VERCEL_ENV!=='preview'||req.method!=='GET'||req.headers['x-scout']!=='inspect'||
   typeof host!=='string'||!/^[a-z0-9-]+\.vercel\.app$/.test(host)||req.headers.host!==host||
   req.headers.origin&&req.headers.origin!=='https://'+host||
   req.headers['sec-fetch-site']&&!['same-origin','none'].includes(req.headers['sec-fetch-site']))return send(403,{error:'Protected private preview only.'});
  if(typeof req.url!=='string'||req.url.length>1024)return send(400,{error:'Invalid query.'});
  let q;try{q=new URL(req.url,'https://'+host).searchParams;}catch{return send(400,{error:'Invalid query.'});}
  const mint=q.get('mint');
  if(q.size!==1||!isMint(mint)||req.headers['content-length']&&req.headers['content-length']!=='0')return send(400,{error:'One complete Solana mint is required.'});
  const now=clock();
  if(pending.size>=2||pending.has(mint)||last.has(mint)&&now-last.get(mint)<10000)return send(429,{mint,error:'Busy or recently checked. Retry manually later.'});
  last.delete(mint);last.set(mint,now);if(last.size>128)last.delete(last.keys().next().value);
  let timer;
  const work=(async()=>{
   const [A,B]=await load();
   if(typeof A.collectWave!=='function'||typeof B.evaluateWave!=='function')throw Error('MODULE_CONTRACT');
   const snapshot=validateSnapshot(await A.collectWave({mint,now}),mint,clock());
   if(snapshot.synthetic===true||snapshot.mode==='synthetic')throw Error('SYNTHETIC_SOURCE');
   // No client-supplied history, database access, invented prior state or in-memory lifetime claim.
   const evaluation=await B.evaluateWave(snapshot,[]);
   if(evaluation?.synthetic===true||evaluation?.mode==='synthetic'||evaluation?.version!=='wave-v1'||evaluation.mint!==mint||evaluation.asOf!==snapshot.asOf||!WAVE_STATES.includes(evaluation.state)||!Array.isArray(evaluation.findings)||evaluation.findings.length>32)throw Error('SCORER_CONTRACT');
   const data={version:'scout-wave-response/1',mode:'public',mint,snapshot,evaluation,historyScope:'No server-persisted history; source window only.'};
   if(Buffer.byteLength(JSON.stringify(data))>1048576)throw Error('OVERSIZED');
   return data;
  })();
  pending.set(mint,work);
  // Keep the slot held until the underlying work settles even after HTTP timeout.
  work.finally(()=>{if(pending.get(mint)===work)pending.delete(mint);}).catch(()=>{});
  try{
   const data=await Promise.race([work,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('DEADLINE')),deadlineMs);})]);
   return send(200,data);
  }catch(error){
   const dependency=error?.code==='ERR_MODULE_NOT_FOUND'||['MODULE_CONTRACT','SCORER_CONTRACT'].includes(error?.message);
   return send(503,{mint,version:'scout-wave-response/1',state:'INSUFFICIENT EVIDENCE',error:dependency?'Wave source/scorer integration unavailable.':'Wave evidence unavailable or inconsistent. No illustrative fallback.'});
  }finally{clearTimeout(timer);}
 };
}
export default createWaveHandler();
