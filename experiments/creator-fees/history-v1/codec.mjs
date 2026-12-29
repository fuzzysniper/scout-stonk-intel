export const PROGRAM={pump:'6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P',amm:'pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA',fees:'pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ',system:'11111111111111111111111111111111',token:'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',ata:'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'};
export const WSOL='So11111111111111111111111111111111111111112';
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function from58(s,max=4096){
 if(typeof s!=='string'||!s.length||s.length>max*2)throw Error('Invalid base58');
 let n=0n;for(const c of s){const i=alphabet.indexOf(c);if(i<0)throw Error('Invalid base58');n=n*58n+BigInt(i);}
 const bytes=[];while(n){bytes.push(Number(n&255n));n>>=8n;}
 const zeros=s.match(/^1*/)[0].length;if(bytes.length+zeros>max)throw Error('Oversized base58');
 return Uint8Array.from([...new Array(zeros).fill(0),...bytes.reverse()]);
}
export function to58(bytes){
 let n=0n;for(const b of bytes)n=(n<<8n)+BigInt(b);
 let s='';while(n){s=alphabet[Number(n%58n)]+s;n/=58n;}
 let z=0;while(z<bytes.length&&bytes[z]===0)z++;return '1'.repeat(z)+s;
}
export function key(s){try{return from58(s,32).length===32;}catch{return false;}}
export function integer(v){
 if(typeof v==='number'){if(!Number.isSafeInteger(v)||v<0)throw Error('Unsafe integer');return BigInt(v);}
 if(typeof v!=='string'||!/^(0|[1-9][0-9]*)$/.test(v)||v.length>40)throw Error('Invalid integer');return BigInt(v);
}
export function uintLE(b,offset,size){
 if(offset+size>b.length)throw Error('Truncated bytes');
 let n=0n;for(let i=offset+size-1;i>=offset;i--)n=(n<<8n)+BigInt(b[i]);return n;
}
export const equalPrefix=(b,a,start=0)=>a.every((n,i)=>b[start+i]===n);
export function decodeFields(bytes,fields,types,offset=0){
 let at=offset;
 const take=n=>{if(at+n>bytes.length)throw Error('Truncated layout');const x=bytes.slice(at,at+n);at+=n;return x;};
 const read=t=>{
  if(t==='pubkey')return to58(take(32));
  if(['u8','u16','u32','u64','i64','i128','u128'].includes(t)){
   const size=Number(t.slice(1))/8,b=take(size);let n=uintLE(b,0,size);if(t[0]==='i'&&n>=2n**BigInt(size*8-1))n-=2n**BigInt(size*8);
   return size<=4?Number(n):n.toString();
  }
  if(t==='bool'){const b=take(1)[0];if(b>1)throw Error('Invalid bool');return !!b;}
  if(t?.option){const b=take(1)[0];if(b>1)throw Error('Invalid option');return b?read(t.option):null;}
  if(t?.vec){const n=Number(uintLE(take(4),0,4));if(n>32)throw Error('Oversized vector');return Array.from({length:n},()=>read(t.vec));}
  if(t?.defined){
   const d=types.find(x=>x.name===t.defined.name)?.type;
   if(d?.kind==='struct')return Object.fromEntries(d.fields.map(f=>[f.name,read(f.type)]));
   if(d?.kind==='enum'){const i=take(1)[0];if(!d.variants[i]||d.variants[i].fields)throw Error('Unsupported enum');return d.variants[i].name;}
  }
  throw Error('Unsupported pinned field');
 };
 const value=Object.fromEntries(fields.map(f=>[f.name,read(f.type)]));if(at!==bytes.length)throw Error('Unreviewed layout length');
 return value;
}
export function validShares(rows){
 return Array.isArray(rows)&&rows.length>0&&rows.length<=10&&new Set(rows.map(x=>x.address)).size===rows.length&&
 rows.every(x=>key(x.address)&&Number.isInteger(x.share_bps)&&x.share_bps>0&&x.share_bps<=10000)&&rows.reduce((n,x)=>n+x.share_bps,0)===10000;
}
export function makePda(PublicKey){
 const k=s=>new PublicKey(s),text=s=>Uint8Array.from([...s].map(c=>c.charCodeAt(0)));
 const find=(seeds,p)=>PublicKey.findProgramAddressSync(seeds,k(p))[0].toBase58();
 return {
  event:p=>find([text('__event_authority')],p),
  sharing:mint=>find([text('sharing-config'),k(mint).toBytes()],PROGRAM.fees),
  curve:mint=>find([text('bonding-curve'),k(mint).toBytes()],PROGRAM.pump),
  vault:creator=>find([text('creator-vault'),k(creator).toBytes()],PROGRAM.pump),
  authority:creator=>find([text('creator_vault'),k(creator).toBytes()],PROGRAM.amm),
  ata:(owner,mint=WSOL)=>find([k(owner).toBytes(),k(PROGRAM.token).toBytes(),k(mint).toBytes()],PROGRAM.ata),
  relay:(mint,id)=>find([text('donation-fee-pda'),k(mint).toBytes(),k(id).toBytes()],PROGRAM.fees),
  pool:mint=>{const creator=find([text('pool-authority'),k(mint).toBytes()],PROGRAM.pump);return find([text('pool'),Uint8Array.of(0,0),k(creator).toBytes(),k(mint).toBytes(),k(WSOL).toBytes()],PROGRAM.amm);}
 };
}
