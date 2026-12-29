import {PublicKey} from '@solana/web3.js';
import layouts from '../protocol-layouts.mjs';
import {isMint,WSOL,decimal,nativeClaimable} from '../contract.mjs';
import {createPumpAdapters,PROGRAMS,derivePumpAddresses,decodeLayout} from '../adapters.mjs';
import {createHash} from 'node:crypto';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const adapter=createPumpAdapters(PublicKey,layouts);
const key=x=>new PublicKey(x).toBuffer();
const check=ok=>{if(!ok)throw Error('Unsupported or inconsistent evidence')};
const safe=fn=>{try{return fn()}catch{return null}};
const endpoint='https://api.mainnet-beta.solana.com';
const donate='https://api.donate.gg/api/v2/';
async function request(url,options={},trace,label){
 const r=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error('Provider unavailable');
 const bytes=Buffer.from(await r.arrayBuffer());
 if(trace)trace[label]={sha256:hash(bytes),utc:new Date().toISOString()};
 return JSON.parse(bytes.toString());
}
async function rpc(method,params,trace){
 const j=await request(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})},trace,method);
 check(j.id===1&&!j.error);return j.result;
}
export function relay(mint,id){
 check(isMint(mint)&&isMint(id));
 const [p,bump]=PublicKey.findProgramAddressSync([Buffer.from('donation-fee-pda'),key(mint),key(id)],new PublicKey(PROGRAMS.fees));
 return {address:p.toBase58(),bump};
}
export function matchDonation(mint,coin,account,recipients,org){
 check(coin.chainId===101&&coin.address===mint);
 const id=coin.config.idBase58,{address,bump}=relay(mint,id);
 const member=recipients.find(r=>r.address===address);
 check(member&&account.address===address&&account.owner===PROGRAMS.fees&&!account.executable);
 const b=account.data;
 check(b.length===218&&b.subarray(0,8).equals(Buffer.from([246,197,96,9,193,30,93,115]))&&b[8]===bump&&b[9]===1);
 check(b.subarray(10,42).equals(key(id))&&b.subarray(42,74).equals(key(mint))&&b.subarray(74,106).equals(key(WSOL))&&b.subarray(106,138).equals(key(coin.creatorAddress)));
 const bs=coin.config.beneficiaries;
 check(bs.length===1&&bs[0].type==='charity'&&bs[0].weight==='100'&&org.type==='charity'&&org.id===bs[0].id&&typeof org.name==='string'&&org.name.trim());
 const stats=coin.stats;
 const same=Array.isArray(coin.previousConfigIds)&&!coin.previousConfigIds.length&&stats?.lastDonationAt===new Date(Number(b.readBigInt64LE(146))*1000).toISOString();
 return {name:org.name,id:org.id,config:id,address,bps:member.bps,ein:org.registrationNumber,
   total:decimal(b.readBigUInt64LE(138).toString()),last:new Date(Number(b.readBigInt64LE(146))*1000).toISOString(),
   net:same?safe(()=>decimal(stats.settledUsdE6,6)):null,count:same&&Number.isSafeInteger(stats.settledCount)?stats.settledCount:null};
}
export function decode(mint,result,rent,time,coin,org){
 const ids=derivePumpAddresses(PublicKey,mint);
 const slot=result.context.slot;
 check(Number.isSafeInteger(slot)&&slot>0);
 const keys=[mint,ids.config,ids.curve,ids.pool,ids.bondingVault,ids.swapVault];
 if(coin?.config?.idBase58&&isMint(coin.config.idBase58))keys.push(relay(mint,coin.config.idBase58).address);
 check(result.value.length===keys.length);
 const [token,sharing,curve,pool,native,swap,donation]=result.value.map((a,i)=>a&&a.data?.[1]==='base64'?{...a,address:keys[i],data:Buffer.from(a.data[0],'base64'),lamports:Number.isSafeInteger(a.lamports)?String(a.lamports):null}:null);
 const base={mint,slot,blockTime:Number.isSafeInteger(time)&&time>0?new Date(time*1000).toISOString():null,
   fetched:new Date().toISOString(),ids,recipients:[],adminRevoked:null,wrapped:null,sol:null,beneficiary:null,
   accounts:Object.fromEntries([token,sharing,curve,pool,native,swap,donation].filter(Boolean).map(a=>[a.address,hash(a.data)]))};
 const unknown=reason=>({...base,kind:'unknown',reason});
 if(!token||token.executable||![PROGRAMS.token,'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'].includes(token.owner)||
    !(token.data.length===82||(token.owner!==PROGRAMS.token&&token.data[165]===1))||token.data[45]!==1)
   return unknown('No initialized mint here. Paste the token CA, not a wallet or pool.');
 if(!curve)return {...unknown('No Pump bonding curve found for this mint.'),noCurve:true};
 if(curve.owner!==PROGRAMS.pump||curve.executable!==false)return unknown('The curve owner could not be verified.');
 const c=safe(()=>decodeLayout(curve.data,layouts.pumpidl,'BondingCurve',PublicKey));
 if(!c)return unknown('Pump account found. This curve layout is not supported yet.');
 base.stage=c.complete?'Curve complete':'Bonding curve';
 if(c.creator!==PROGRAMS.system)base.curveCreator=c.creator;
 if(![WSOL,PROGRAMS.system].includes(c.quote_mint))return unknown('This quote asset is not supported yet.');
 if(c.complete){
   const p=safe(()=>decodeLayout(pool.data,layouts.ammidl,'Pool',PublicKey));
   if(!p||pool.owner!==PROGRAMS.amm||pool.executable!==false||p.base_mint!==mint||p.quote_mint!==WSOL||
      p.creator!==ids.poolCreator||p.index!==0||p.coin_creator!==c.creator)
     return unknown('Could not match a canonical PumpSwap pool and creator to this curve.');
   base.stage='PumpSwap';
   if(p.is_holder_reward||p.is_cashback_coin)return unknown('Special reward mode. Creator proceeds are unverified.');
 }else if(pool)return unknown('Pool and curve state disagree.');
 if(c.is_holder_reward||c.is_cashback_coin)return unknown('Special reward mode. Creator proceeds are unverified.');
 if(!sharing&&c.creator!==ids.config&&c.creator!==PROGRAMS.system)
   return {...base,kind:'creator',creator:c.creator};
 const config=safe(()=>adapter.sharing(sharing,mint));
 if(!config||c.creator!==ids.config)return unknown('No matching active V2 split. Fee routing is unverified.');
 const {recipients,adminRevoked}=config;
 const wrapped=safe(()=>decimal(adapter.swapVault(swap,pool,sharing,mint).amount));
 const sol=safe(()=>{
   check(Number.isSafeInteger(rent)&&rent>0&&curve.owner===PROGRAMS.pump&&curve.executable===false);
   const c=decodeLayout(curve.data,layouts.pumpidl,'BondingCurve',PublicKey);
   check(c.creator===ids.config&&[WSOL,PROGRAMS.system].includes(c.quote_mint));
   check(native.owner===PROGRAMS.system&&native.executable===false&&!native.data.length);
   return decimal(nativeClaimable(native.lamports,String(rent)));
 });
 const beneficiary=safe(()=>matchDonation(mint,coin,donation,recipients,org));
 return {...base,kind:'split',recipients,adminRevoked,wrapped,sol,beneficiary};
}
export async function lookup(mint){
 const trace={};
 const ids=derivePumpAddresses(PublicKey,mint);
 const keys=[mint,ids.config,ids.curve,ids.pool,ids.bondingVault,ids.swapVault];
 const coin=await request(donate+'coins/101/'+mint+'?statsMode=net',{},trace,'coin').catch(()=>null);
 if(isMint(coin?.config?.idBase58))keys.push(relay(mint,coin.config.idBase58).address);
 const orgId=coin?.config?.beneficiaries?.[0]?.id;
 const [result,rent,org]=await Promise.all([
  rpc('getMultipleAccounts',[keys,{encoding:'base64',commitment:'finalized'}],trace),
  rpc('getMinimumBalanceForRentExemption',[0,{commitment:'finalized'}],trace).catch(()=>null),
  typeof orgId==='string'&&/^[0-9a-f-]{36}$/.test(orgId)?request(donate+'charities/'+orgId,{},trace,'charity').catch(()=>null):null
 ]);
 const time=await rpc('getBlockTime',[result.context.slot],trace).catch(()=>null);
 return {...decode(mint,result,rent,time,coin,org),trace};
}
