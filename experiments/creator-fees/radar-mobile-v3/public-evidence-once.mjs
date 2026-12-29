
// One explicitly requested, bounded public research check. No service or scheduler.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {isMint} from '../private-preview/public/scout-v3/model.mjs';
const [flag,mint]=process.argv.slice(2);
if(flag!=='--public-evidence-once'||!isMint(mint)||process.argv.length!==4)throw Error('Explicit public evidence flag and exact mint required');
mkdirSync('scout-public-evidence',{recursive:false});
const output={version:'scout-c-public-evidence/1',mint,requestedAt:new Date().toISOString(),source:'Jupiter Tokens V2 + public finalized Solana RPC',
 mode:'PUBLIC_READ_ONLY',providerCallsUpperBound:13,relationshipWindow:null,jupiterReceipt:null,missing:[],identity:'UNKNOWN',creatorSales:'UNKNOWN',commonControl:'UNKNOWN'};
try{
 const url='https://lite-api.jup.ag/tokens/v2/search?query='+mint;
 const response=await fetch(url,{method:'GET',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('Jupiter public HTTP '+response.status+'; no retry');
 const chunks=[];let size=0;
 for await(const chunk of response.body){size+=chunk.length;if(size>262144)throw Error('Jupiter 256 KiB response cap');chunks.push(chunk);}
 const bytes=Buffer.concat(chunks),rows=JSON.parse(bytes.toString());
 output.jupiterReceipt={url,utc:new Date().toISOString(),sha256:createHash('sha256').update(bytes).digest('hex'),raw:bytes.toString()};
 if(!Array.isArray(rows)||rows.filter(t=>t?.id===mint).length!==1)throw Error('No unique exact Jupiter mint match');
 const token=rows.find(t=>t.id===mint);
 output.providerReported={updatedAt:token.updatedAt??null,holders:token.holderCount??null,dev:token.dev??null,audit:token.audit??null,stats5m:token.stats5m??null};
 if(!isMint(token.dev)||token.dev===mint||token.dev==='11111111111111111111111111111111')throw Error('No usable Jupiter-listed address; identity not inferred');
 execFileSync(process.execPath,[new URL('wallet-read.mjs',import.meta.url).pathname,'--read-public',token.dev,'scout-public-evidence/wallet.json'],{stdio:'pipe',timeout:65000});
 output.relationshipWindow=JSON.parse(readFileSync('scout-public-evidence/wallet.json','utf8'));
}catch(e){output.missing.push(String(e.message).slice(0,500));}
output.completedAt=new Date().toISOString();
writeFileSync('scout-public-evidence/report.json',JSON.stringify(output,null,2)+'\n',{flag:'wx'});
const rows=output.relationshipWindow?.reports?.flatMap(r=>r.movements)||[];
console.log('SCOUT_PUBLIC_EVIDENCE_SUMMARY='+JSON.stringify({
 mint,source:output.jupiterReceipt?{url:output.jupiterReceipt.url,utc:output.jupiterReceipt.utc,sha256:output.jupiterReceipt.sha256}:null,
 providerReported:output.providerReported??null,completedAt:output.completedAt,
 owner:output.relationshipWindow?.owner??null,finalizedCeiling:output.relationshipWindow?.ceiling??null,
 rpcCalls:output.relationshipWindow?.calls??0,
 observedMovements:rows.map(r=>({signature:r.signature,slot:r.slot,utc:r.blockTimeUTC,from:r.from,to:r.to,amountBaseUnits:r.amountBaseUnits,asset:r.asset,status:r.status,scope:r.scope})),
 missing:[...output.missing,...(output.relationshipWindow?.missing||[]),...(output.relationshipWindow?.reports||[]).flatMap(r=>r.missing)],
 scope:'At most ten recent address signatures. Provider-listed address is not creator identity. SOL transfers are not token sales or common-control proof.'
}));
