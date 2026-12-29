import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
// Byte-exact B #314 sources, head d7d6c8c33410e570918801973587ade90864ced0.
// Test-only local imports are rebound; analytics functions are never substituted.
const pinned={'contract.mjs':'d56c4014fc206775b61717b4bde98d59e7610560','performance.mjs':'6fd328f0efb999847afee57f3229c8c7a6114c06'};
function source(name){
 const s=readFileSync(new URL('./vendor/b314-'+name+'.txt',import.meta.url),'utf8');
 assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex'),pinned[name]);
 return s.replace("../../private-preview/lib/contract.mjs",new URL('../../private-preview/lib/contract.mjs',import.meta.url).href);
}
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const contract=url(source('contract.mjs'));
const B=await import(url(source('performance.mjs').replace("'./contract.mjs'",JSON.stringify(contract))));
export function syntheticReport(){
 const now=1925553600000,entry=(id,role,at,version='radar-pilot-1',parent=null)=>({id,role,at,version,parent,mint:'11111111111111111111111111111111',payload:{priceUsd:1,liquidity:20000}});
 const view={entries:[entry('observed','signal',now-600000),entry('control','control',now-600000,'radar-pilot-1','observed'),entry('grace','signal',now-360000),entry('missing','signal',now-900000),entry('v2','signal',now-120000,'radar-discovery-2')],
 outcomes:[{entry:'observed',h:'5m',state:'observed',seen:now-300000,payload:{priceUsd:1.25}},{entry:'control',h:'5m',state:'observed',seen:now-300000,payload:{priceUsd:1.1}}],
 control:{enabled:false,stopped:false,last_tick:now,last_success:now-60000,missed_runs:0,spent:0,purged:0},
 policy:null,runs:[],requests:{uncertain:0,failed:0},coverage:[],gaps:[]};
 return {schema:'scout-radar-observation/2',activate:false,workerGate:'inactive',health:B.health(view,now),performance:B.performance(view,now)};
}