// raydium-io/raydium-cp-swap 4de13496fb3d80a69265cc9765f497f13a877908
// PoolState, AmmConfig, CreatorFeeShare and collect_creator_fee[_permissionless].
import {PublicKey} from '@solana/web3.js';
import {createHash} from 'node:crypto';
import {PROGRAMS} from '../adapters.mjs';
export const CPMM='CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C';
const token22='TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const key=s=>new PublicKey(s).toBuffer();
const pub=(b,i)=>new PublicKey(b.subarray(i,i+32)).toBase58();
const derive=(name,...seeds)=>{
 const [p,bump]=PublicKey.findProgramAddressSync([Buffer.from(name),...seeds],new PublicKey(CPMM));
 return [p.toBase58(),bump];
};
function valid(account,name,length){
 const disc=createHash('sha256').update('account:'+name).digest().subarray(0,8);
 return account?.owner===CPMM&&account.executable===false&&account.data?.length===length&&account.data.subarray(0,8).equals(disc);
}
export function inspectPool(a,mint,quote){
 if(!valid(a,'PoolState',637)||mint===quote)return null;
 const b=a.data,config=pub(b,8),creator=pub(b,40),mints=[pub(b,168),pub(b,200)];
 if(!mints.includes(mint)||!mints.includes(quote)||creator===PROGRAMS.system||
    derive('pool',key(config),...mints.map(key))[0]!==a.address||
    derive('vault_and_lp_mint_auth_seed')[1]!==b[328]||b[389]>2||b[390]>1)return null;
 const [authority]=derive('vault_and_lp_mint_auth_seed');
 const [share,shareBump]=derive('creator_fee_share',key(creator),key(config));
 const tokens=mints.map((asset,i)=>{
   const program=pub(b,232+32*i),vault=pub(b,72+32*i);
   if(![token22,PROGRAMS.token].includes(program)||derive('pool_vault',key(a.address),key(asset))[0]!==vault)return null;
   const ata=PublicKey.findProgramAddressSync([key(creator),key(program),key(asset)],new PublicKey(PROGRAMS.ata))[0].toBase58();
   return {asset,program,vault,ata,decimals:b[331+i],grossRaw:b.readBigUInt64LE(397+8*i).toString(),feeSide:b[389]===0||b[389]===i+1};
 });
 if(tokens.includes(null))return null;
 return {pool:a.address,config,creator,authority,enabled:b[390]===1,share,shareBump,tokens};
}
export function verifyPool(pool,accounts){
 if(!pool)return null;
 const cfg=accounts[pool.config],custom=accounts[pool.share];
 if(!valid(cfg,'AmmConfig',236)||cfg.address!==pool.config||custom===undefined)return null;
 const index=Buffer.alloc(2);index.writeUInt16BE(cfg.data.readUInt16LE(10));
 const [config,bump]=derive('amm_config',index);
 if(config!==pool.config||bump!==cfg.data[8])return null;
 let retained=Number(cfg.data.readBigUInt64LE(116));
 if(custom!==null){
   if(!valid(custom,'CreatorFeeShare',145)||custom.address!==pool.share||custom.data[8]!==pool.shareBump||
      pub(custom.data,9)!==pool.creator||pub(custom.data,41)!==config)return null;
   retained=Number(custom.data.readBigUInt64LE(73));
 }
 const rate=Number(cfg.data.readBigUInt64LE(108));
 if(retained>1e6||rate>1e6)return null;
 for(const t of pool.tokens){
   const m=accounts[t.asset],v=accounts[t.vault];
   if(!m||!v||m.address!==t.asset||v.address!==t.vault||m.executable!==false||v.executable!==false||
      m.owner!==t.program||v.owner!==t.program||m.data[44]!==t.decimals||m.data[45]!==1||
      !(m.data.length===82||(m.owner===token22&&m.data[165]===1))||
      !(v.data.length===165||(v.owner===token22&&v.data[165]===2))||
      v.data[108]!==1||pub(v.data,0)!==t.asset||pub(v.data,32)!==pool.authority||
      v.data.readBigUInt64LE(64)<BigInt(t.grossRaw))return null;
 }
 return {...pool,ratePpm:pool.enabled?rate:0,protocolSharePpm:retained,customShare:!!custom};
}
