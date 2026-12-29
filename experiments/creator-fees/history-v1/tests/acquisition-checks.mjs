export async function acquisitionChecks({acquireHistory,distribution,K,PDA,readProcessor}){
 const results=[];const ok=(v,m)=>{if(!v)throw Error(m);};
 async function test(name,fn){await fn();results.push(name);}
 const wire=distribution();
 const row={signature:wire.signature,slot:400,err:null,confirmationStatus:'finalized'};
 const options={mint:K.mint,derive:()=>PDA,sourceType:'synthetic',now:()=> '2030-01-02T12:05:00Z'};
 await test('bounded acquisition uses finalized requests and deduplicates across addresses',async()=>{
  const calls=[];
  const rpc=async(method,params)=>{calls.push([method,params]);return {result:method==='getSlot'?500:method==='getSignaturesForAddress'?[row]:wire.transaction,sha256:'SYNTHETIC',provider:'synthetic://no-network'};};
  const result=await acquireHistory({...options,rpc});
  ok(calls.length===7,'one anchor + five lists + one transaction');
  ok(calls.every(([m,p])=>m==='getSlot'?p[0].commitment==='finalized':p[1].commitment==='finalized'),'commitments');
  ok(result.totalVerifiedDistributions.SOL==='100','actual parser not substituted');
  ok(result.historyCoverage.lifetimeComplete===false,'never lifetime');
 });
 await test('provider failure stops acquisition without retry or zero claim',async()=>{
  let attempts=0;const result=await acquireHistory({...options,rpc:async()=>{attempts++;throw Error('429');}});
  ok(attempts===1,'no retry');ok(result.state==='unavailable'&&result.totalVerifiedDistributions===null,'unknown not zero');
 });
 await test('pruned transaction is missing evidence, not zero history',async()=>{
  const rpc=async m=>({result:m==='getSlot'?500:m==='getSignaturesForAddress'?[row]:null,sha256:'SYNTHETIC'});
  const result=await acquireHistory({...options,rpc});ok(result.totalVerifiedDistributions===null,'null amount');ok(result.missingEvidence.some(x=>x.reason.includes('pruned')),'coverage gap');
 });
 await test('processor scope stays provider-reported and separate from bank evidence',async()=>{
  let n=0;const result=await readProcessor(K.mint,async()=>{n++;return {result:{chainId:101,address:K.mint,config:{},stats:{settledUsdE6:n===1?'10000000':'8000000',lastDonationAt:'2030-01-01T00:00:00Z'}},provider:'synthetic://processor',sha256:'SYNTHETIC'};});
  ok(n===2,'bounded GET count');ok(result.status==='PROCESSOR_REPORTED','not chain verified');ok(result.bankReceipt==='UNKNOWN','bank unknown');
 });
 await test('processor mismatched mint is unavailable',async()=>{
  const result=await readProcessor(K.mint,async()=>({result:{chainId:101,address:K.a}}));ok(result.status==='UNAVAILABLE','reject mismatch');
 });
 return results;
}
