// Offline byte decoders. The caller supplies the established @solana/web3.js PublicKey.
// No Connection, RPC client, transaction, signer, filesystem or network import.
import {WSOL, isMint, validateAllocation, nativeClaimable, uint} from './contract.mjs';
export const PROGRAMS = Object.freeze({
  fees:'pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ',
  pump:'6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P',
  amm:'pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA',
  token:'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  ata:'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL',
  system:'11111111111111111111111111111111'
});
const utf8 = s => Uint8Array.from([...s].map(c=>c.charCodeAt(0)));
export function derivePumpAddresses(PublicKey,mint) {
  if (!isMint(mint) || typeof PublicKey?.findProgramAddressSync !== 'function') throw Error('Established Solana PublicKey implementation required');
  const key = s => new PublicKey(s), bytes = s => key(s).toBytes();
  const pda = (seeds,program) => PublicKey.findProgramAddressSync(seeds,key(program));
  const [sharing,bump]=pda([utf8('sharing-config'),bytes(mint)],PROGRAMS.fees);
  const config=sharing.toBase58();
  const [curve]=pda([utf8('bonding-curve'),bytes(mint)],PROGRAMS.pump);
  const [bondingVault]=pda([utf8('creator-vault'),sharing.toBytes()],PROGRAMS.pump);
  const [authority]=pda([utf8('creator_vault'),sharing.toBytes()],PROGRAMS.amm);
  const [swapVault]=pda([authority.toBytes(),bytes(PROGRAMS.token),bytes(WSOL)],PROGRAMS.ata);
  const [poolCreator]=pda([utf8('pool-authority'),bytes(mint)],PROGRAMS.pump);
  const [pool]=pda([utf8('pool'),Uint8Array.of(0,0),poolCreator.toBytes(),bytes(mint),bytes(WSOL)],PROGRAMS.amm);
  return {mint,config,bump,curve:curve.toBase58(),bondingVault:bondingVault.toBase58(),
    swapAuthority:authority.toBase58(),swapVault:swapVault.toBase58(),poolCreator:poolCreator.toBase58(),pool:pool.toBase58()};
}
function checkAccount(account,address,owner) {
  if (!account || account.address!==address || account.owner!==owner || account.executable!==false ||
    !(account.data instanceof Uint8Array)) throw Error('Account identity, owner or executable mismatch');
}
export function decodeLayout(data, group, name, PublicKey) {
  if (!(data instanceof Uint8Array)) throw Error('Raw bytes required');
  const disc=group.accounts.find(a=>a.name===name)?.discriminator;
  if (!disc || disc.some((b,i)=>data[i]!==b)) throw Error('Account discriminator mismatch');
  let offset=8;
  const take=n=>{if(offset+n>data.length)throw Error('Truncated account');const b=data.slice(offset,offset+n);offset+=n;return b;};
  const num=n=>{const b=take(n);let x=0n;for(let i=n-1;i>=0;i--)x=(x<<8n)+BigInt(b[i]);return x;};
  const read=t=>{
    if(t==='u8')return Number(num(1));
    if(t==='u16')return Number(num(2));
    if(t==='u64')return num(8).toString();
    if(t==='i128'){let n=num(16);if(n>=2n**127n)n-=2n**128n;return n.toString();}
    if(t==='bool'){const b=Number(num(1));if(b>1)throw Error('Invalid boolean');return b===1;}
    if(t==='pubkey')return new PublicKey(take(32)).toBase58();
    if(t?.vec){const len=Number(num(4));if(len<1||len>10)throw Error('Invalid vector length');return Array.from({length:len},()=>read(t.vec));}
    if(t?.defined){
      const type=group.types.find(x=>x.name===t.defined.name)?.type;
      if(type?.kind==='enum'){const i=Number(num(1));if(!type.variants[i])throw Error('Unknown enum');return type.variants[i].name;}
      if(type?.kind==='struct')return Object.fromEntries(type.fields.map(f=>[f.name,read(f.type)]));
    }
    throw Error('Unsupported pinned layout');
  };
  const decoded=read({defined:{name}});
  if(data.slice(offset).some(b=>b!==0))throw Error('Unreviewed trailing account data');
  return decoded;
}
export function createPumpAdapters(PublicKey,layouts) {
  // Decoded objects carry no claim of independent acquisition or freshness.
  function sharing(account,mint) {
    const ids=derivePumpAddresses(PublicKey,mint);
    checkAccount(account,ids.config,PROGRAMS.fees);
    const d=decodeLayout(account.data,layouts.feesidl,'SharingConfig',PublicKey);
    if(d.mint!==mint || d.bump!==ids.bump || d.version!==2 || d.status!=='Active')throw Error('Unsupported or mismatched sharing configuration');
    const recipients=d.shareholders.map(r=>({address:r.address,bps:r.share_bps}));
    if(!validateAllocation(recipients))throw Error('Invalid shareholders, allocation or duplicate recipients');
    return {ids,recipients,admin:d.admin,adminRevoked:d.admin_revoked,version:d.version,scope:'Pinned V2 active sharing only; not beneficiary identity or historical routing.'};
  }
  function bondingVault(account,curveAccount,configAccount,mint,rentMinimum) {
    const config=sharing(configAccount,mint), ids=config.ids;
    checkAccount(curveAccount,ids.curve,PROGRAMS.pump);
    const curve=decodeLayout(curveAccount.data,layouts.pumpidl,'BondingCurve',PublicKey);
    if(curve.creator!==ids.config || curve.quote_mint!==WSOL)throw Error('Curve creator or quote mismatch');
    checkAccount(account,ids.bondingVault,PROGRAMS.system);
    if(account.data.length!==0)throw Error('Unexpected native vault layout');
    return {amount:nativeClaimable(account.lamports,rentMinimum),unit:'lamports',scope:'Native balance less separately supplied rent minimum. Not generated or distributed fees.'};
  }
  function swapVault(account,poolAccount,configAccount,mint) {
    const config=sharing(configAccount,mint),ids=config.ids;
    checkAccount(poolAccount,ids.pool,PROGRAMS.amm);
    const pool=decodeLayout(poolAccount.data,layouts.ammidl,'Pool',PublicKey);
    if(pool.base_mint!==mint || pool.quote_mint!==WSOL || pool.coin_creator!==ids.config || pool.creator!==ids.poolCreator || pool.index!==0)throw Error('Pool mint, quote or creator mismatch');
    checkAccount(account,ids.swapVault,PROGRAMS.token);
    const b=account.data;
    if(b.length!==165)throw Error('Only classic SPL WSOL token accounts supported');
    const pk=(a,z)=>new PublicKey(b.slice(a,z)).toBase58();
    const n=(a,z)=>{let x=0n;for(let i=z-1;i>=a;i--)x=(x<<8n)+BigInt(b[i]);return x;};
    if(pk(0,32)!==WSOL || pk(32,64)!==ids.swapAuthority || b[108]!==1 ||
      n(72,76)!==0n || n(109,113)!==1n || n(121,129)!==0n || n(129,133)!==0n)throw Error('WSOL mint, authority, state or delegation mismatch');
    const amount=n(64,72),rent=n(113,121),lamports=uint(account.lamports);
    if(lamports<rent+amount)throw Error('Inconsistent native token backing');
    return {amount:amount.toString(),unit:'lamports',rentReserve:rent.toString(),
      unsyncedExcess:(lamports-rent-amount).toString(),scope:'SPL amount only; rent and unsynced excess excluded. Not claim history.'};
  }
  return Object.freeze({sharing,bondingVault,swapVault});
}
export function donationFeePdaAdapter(reference) {
  return {status:'UNKNOWN',reference:reference??null,amount:null,
    reason:'Donate.gg program ID, authoritative seeds, versioned layout and ownership proof unavailable. No guessed PDA or decoder.'};
}
export function donateSettlementAdapter(reference) {
  return {status:'UNKNOWN',reported:reference??null,confirmedBeneficiaryReceipt:null,endorsement:null,
    reason:'Supplied processor information only. No authenticated settlement ledger, wallet-to-beneficiary binding or bank receipt.'};
}
