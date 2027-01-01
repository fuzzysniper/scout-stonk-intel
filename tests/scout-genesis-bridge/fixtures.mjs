// Account bytes, sessions, slots and prices are SYNTHETIC. Optional public case identities
// come only from the already published #331 examples; these are not captured chain bytes.
import {M,P,Q,T} from '../scout-genesis/fixtures.mjs';
export {M,P,Q,T};
export const directory=process.env.SCOUT_GENESIS_A;
const TOKEN='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
function key(s){let n=0n;for(const c of s)n=n*58n+BigInt('123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'.indexOf(c));return Buffer.from(n.toString(16).padStart(64,'0'),'hex');}
export function rpcFixture(published,{stage='PRE_BOND',slot=200,mint=M,token2022=false,legacyMint=false,edit=()=>{}}={}){
 const p=published.protocol,{addresses,bump,authority,lp}=p.pumpKeys(mint),post=stage==='POST_BOND';
 const m=Buffer.alloc(token2022&&!legacyMint?166:82),c=Buffer.alloc(206),pool=Buffer.alloc(301),g=Buffer.alloc(1104),b=Buffer.alloc(165),q=Buffer.alloc(165);
 const add=(bytes,i,s)=>key(s).copy(bytes,i);
 m[44]=6;m[45]=1;if(m.length===166)m[165]=1;m.writeBigUInt64LE(1000n,36);
 c.write('17b7f83760d8ac60',0,'hex');g.write('a7e8e8b1c86c727f',0,'hex');g[8]=1;
 for(const [i,v]of [[73,1100],[81,500],[89,800],[97,1000],[1096,100]])g.writeBigUInt64LE(BigInt(v),i);
 for(const [i,v]of [[40,1000],[142,500],[166,100]])c.writeBigUInt64LE(BigInt(v),i);
 if(post)c[48]=1;else for(const [i,v]of [[8,700],[16,900],[24,400],[32,400]])c.writeBigUInt64LE(BigInt(v),i);
 if(stage==='MIGRATING'){c[48]=1;c.writeBigUInt64LE(0n,24);}
 pool.write('f19a6d0411b16dbc',0,'hex');pool[8]=bump;
 for(const [i,v]of [[11,authority],[43,mint],[75,p.WSOL],[107,lp],[139,addresses[token2022?5:4]],[171,addresses[6]]])add(pool,i,v);
 pool.writeBigInt64LE(-7n,245);pool.writeBigInt64LE(-1n,253);
 for(const [buf,k]of [[b,mint],[q,p.WSOL]]){add(buf,0,k);add(buf,32,addresses[2]);buf.writeBigUInt64LE(100n,64);buf[108]=1;}
 edit({m,c,pool,g,b,q});const account=(owner,v)=>({owner,executable:false,data:[v.toString('base64'),'base64']});
 return {jsonrpc:'2.0',id:1,result:{context:{slot},value:[account(token2022?'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb':TOKEN,m),account(p.PUMP,c),post?account(p.AMM,pool):null,account(p.PUMP,g),post&&!token2022?account(TOKEN,b):null,post&&token2022?account('TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',b):null,post?account(TOKEN,q):null]}};
}
