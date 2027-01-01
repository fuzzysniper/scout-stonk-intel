import {VERSION,digest} from './contract.mjs';
import {open,ingest,claim,complete,expire} from './journal.mjs';
export const T=1800000000000;
// Deterministic test identities only. No claim these addresses are genuine launch observations.
export function identity(n){const a='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';let x=BigInt(n),s='',b=BigInt(n),bytes=0;while(x){s=a[Number(x%58n)]+s;x/=58n;}while(b){bytes++;b>>=8n;}return '1'.repeat(32-bytes)+s;}
export const row=(n=1,patch={})=>({mint:identity(n),pool:identity(n+1000),quoteMint:identity(999),stage:'pre-graduation',origin:'synthetic',
  receivedAt:T,source:{provider:'synthetic',sourceAt:T,responseHash:digest({synthetic:n})},launchAt:T-300000,launchBasis:'mint-launch',poolCreatedAt:T-300000,
  marketCapUsd:40000,liquidityUsd:20000,priceUsd:1,volume5mUsd:1000,buys5m:15,sells5m:5,warnings:[],...patch});
export const scan=(rows,at=T)=>({version:VERSION,origin:'synthetic',at,coverage:'partial',rejected:0,rows});
export function demo(path=':memory:'){
  const db=open(path,{id:'synthetic-demo',mode:'synthetic'});
  const rows=[row(1),row(2,{liquidityUsd:16000,buys5m:5}),row(3,{priceUsd:null}),row(4,{source:{provider:'synthetic',sourceAt:T-600000,responseHash:digest('stale')}}),
    row(5,{stage:'migrated',buys5m:5,warnings:['Liquidity fell in synthetic scenario']}),row(6,{launchAt:null,launchBasis:null}),row(7,{marketCapUsd:600000}),row(8,{warnings:['Unverified concentrated activity']})];
  ingest(db,scan(rows),T);
  for(const [i,m] of [1,5,15,60,360,1440].entries()){
    const at=T+m*60000,id='demo/'+i;claim(db,id,at);
    const quotes=[row(1,{receivedAt:at,source:{provider:'synthetic',sourceAt:at,responseHash:digest({i})},priceUsd:[1.3,1.6,2.1,3.2,1.1,0.8][i]}),
      row(2,{receivedAt:at,source:{provider:'synthetic',sourceAt:at,responseHash:digest({i})},priceUsd:0.05,liquidityUsd:0}),
      row(3,{receivedAt:at,source:{provider:'synthetic',sourceAt:at,responseHash:digest({i})},priceUsd:2})];
    complete(db,id,{state:'ok',rows:quotes},at);expire(db,at+60001);
  }
  return db;
}
