import {isMint} from '../lib/contract.mjs';
import {createHash} from 'node:crypto';
import {inspectPool,verifyPool} from '../lib/live/cpmm.mjs';
import {decodeLaunch,decodePlatform,launchAddress} from '../lib/live/launchlab.mjs';
import {decodeCollection} from '../lib/live/collection.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const finalized={commitment:'finalized'};

function reader(trace){
 const deadline=Date.now()+23000;
 return async (method,params,label=method)=>{
  const r=await fetch('https://api.mainnet-beta.solana.com',{method:'POST',redirect:'error',
   signal:AbortSignal.timeout(Math.max(1,Math.min(7000,deadline-Date.now()))),
   headers:{'Content-Type':'application/json'},body:JSON.stringify({id:1,jsonrpc:'2.0',method,params})});
  if(!r.ok)throw Error('RPC unavailable');
  const b=Buffer.from(await r.arrayBuffer()),j=JSON.parse(b.toString());
  if(j.id!==1||j.error||!j.result)throw Error('RPC incomplete');
  trace[label]={sha256:sha(b),utc:new Date().toISOString()};
  return j.result;
 };
}
async function snapshot(rpc,addresses,minContextSlot,label){
 const keys=[...new Set(addresses)];
 const r=await rpc('getMultipleAccounts',[keys,{encoding:'base64',...finalized,minContextSlot}],label);
 const slot=r.context.slot;
 if(!Array.isArray(r.value)||r.value.length!==keys.length||!Number.isSafeInteger(slot)||slot<(minContextSlot||1))throw Error('Bad snapshot');
 const accounts={};
 for(const [i,address] of keys.entries()){
  const a=r.value[i];
  if(a===null){accounts[address]=null;continue}
  if(a.data?.[1]!=='base64'||typeof a.data[0]!=='string'||a.data[0].length>32000)throw Error('Invalid account');
  accounts[address]={...a,address,data:Buffer.from(a.data[0],'base64')};
 }
 return {slot,accounts};
}
async function recent(rpc,pool,quote,slot){
 const token=pool.tokens.find(t=>t.feeSide&&t.asset===quote)||pool.tokens.find(t=>t.feeSide);
 const list=await rpc('getSignaturesForAddress',[token.ata,{...finalized,limit:4,minContextSlot:slot}]);
 for(const s of list.filter(s=>s.err===null&&s.confirmationStatus==='finalized'&&s.slot<=slot).slice(0,2)){
  const tx=await rpc('getTransaction',[s.signature,{...finalized,encoding:'jsonParsed',maxSupportedTransactionVersion:0}],s.signature);
  const c=decodeCollection(tx,{pool:pool.pool,creator:pool.creator,...token,signature:s.signature});
  if(c&&c.slot===s.slot)return {...c,asset:token.asset,decimals:token.decimals};
 }
 return null;
}
export async function route(mint,pair,quote,history=false){
 const trace={},rpc=reader(trace),launch=launchAddress(mint,quote);
 const first=await snapshot(rpc,[pair,launch],undefined,'discovery');
 const init=inspectPool(first.accounts[pair],mint,quote);
 const start=decodeLaunch(mint,first.accounts[launch],quote);
 const base={mint,pair,quote,trace};
 if(!init&&!start)return {...base,slot:first.slot,owner:first.accounts[pair]?.owner||null,fetched:new Date().toISOString()};
 const keys=[pair,launch];
 if(start)keys.push(start.platform);
 if(init)keys.push(init.config,init.share,...init.tokens.flatMap(t=>[t.asset,t.vault]));
 const {slot,accounts}=await snapshot(rpc,keys,first.slot,'verified');
 const lab=decodeLaunch(mint,accounts[launch],quote);
 const platform=lab&&decodePlatform(lab.platform,accounts[lab.platform]);
 const pool=verifyPool(inspectPool(accounts[pair],mint,quote),accounts);
 const linked=!!(pool&&lab?.status===2&&lab.migrateType===1&&platform?.cpConfig===pool.config&&lab.creator===pool.creator);
 const result={...base,slot,launch:lab,platform,pool,linked,owner:accounts[pair]?.owner||null,
   accounts:Object.fromEntries(Object.entries(accounts).map(([k,v])=>[k,v?sha(v.data):null])),fetched:new Date().toISOString()};
 if(history&&pool)result.collection=await recent(rpc,pool,quote,slot).catch(()=>null);
 return result;
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('Content-Type','application/json');
 const end=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data))};
 if(process.env.VERCEL_ENV!=='preview'||req.method!=='GET'||req.headers['x-scout']!=='inspect')return end(403,{});
 const q=new URL(req.url,'https://localhost').searchParams;
 const keys=['mint','pair','quote'].map(k=>q.get(k));
 if(keys.some(x=>!isMint(x))||keys[0]===keys[2]||q.size!==(q.get('history')==='1'?4:3))return end(400,{});
 try{return end(200,await route(...keys,q.has('history')))}catch{return end(503,{})}
}
