// REQUIRED before claiming real PDA compatibility. This intentionally FAILS if the reviewed SDK is absent.
// No runtime installation, connection, RPC, signer or transaction.
// A separately reviewed local @solana/web3.js installation is required; none is added to this repository.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PublicKey} from '@solana/web3.js';
import {createPumpAdapters,derivePumpAddresses,PROGRAMS} from '../adapters.mjs';
import {FREENET,WSOL} from '../contract.mjs';
import {ACCOUNTS} from '../fixtures.mjs';
const layouts=JSON.parse(readFileSync(new URL('../protocol-layouts.json',import.meta.url)));
const ids=derivePumpAddresses(PublicKey,FREENET);
const adapter=createPumpAdapters(PublicKey,layouts);
const put=(data,offset,key)=>data.set(new PublicKey(key).toBytes(),offset);
function fixture() {
 const config=new Uint8Array(114);config.set([216,74,9,0,56,140,93,75]);
 config[8]=ids.bump;config[9]=2;config[10]=1;put(config,11,FREENET);
 put(config,43,PROGRAMS.system);config[75]=1;config[76]=1;put(config,80,PROGRAMS.system);config[112]=16;config[113]=39;
 const curve=new Uint8Array(206);curve.set([23,183,248,55,96,216,172,96]);put(curve,49,ids.config);put(curve,83,WSOL);
 const pool=new Uint8Array(287);pool.set([241,154,109,4,17,177,109,188]);put(pool,11,ids.poolCreator);put(pool,43,FREENET);put(pool,75,WSOL);put(pool,211,ids.config);
 const token=new Uint8Array(165);put(token,0,WSOL);put(token,32,ids.swapAuthority);token[64]=7;token[108]=1;token[109]=1;
 // Fictional rent reserve 2 lamports, amount 7, total backing 10 => unsynced 1. Never chain data.
 token[113]=2;
 const acc=(address,owner,data,lamports='0')=>({address,owner,data,lamports,executable:false});
 return {config:acc(ids.config,PROGRAMS.fees,config),curve:acc(ids.curve,PROGRAMS.pump,curve),
   pool:acc(ids.pool,PROGRAMS.amm,pool),bond:acc(ids.bondingVault,PROGRAMS.system,new Uint8Array(),'10'),
   swap:acc(ids.swapVault,PROGRAMS.token,token,'10')};
}
test('SDK derives supplied reference addresses independently of constants',()=>{
 assert.equal(ids.config,ACCOUNTS.sharing);assert.equal(ids.bondingVault,ACCOUNTS.bonding);assert.equal(ids.swapVault,ACCOUNTS.swap);
 // Donation seeds unknown: deliberately no invented expected derivation.
});
test('positive synthetic raw config → curve/vault and pool/WSOL paths',()=>{
 const x=fixture();assert.equal(adapter.sharing(x.config,FREENET).adminRevoked,true);
 assert.equal(adapter.bondingVault(x.bond,x.curve,x.config,FREENET,'2').amount,'8');
 const r=adapter.swapVault(x.swap,x.pool,x.config,FREENET);assert.equal(r.amount,'7');assert.equal(r.rentReserve,'2');assert.equal(r.unsyncedExcess,'1');
});
for(const [label,mutate,call] of [
 ['configuration owner',x=>x.config.owner=PROGRAMS.system,'sharing'],
 ['configuration address',x=>x.config.address=PROGRAMS.system,'sharing'],
 ['executable account',x=>x.config.executable=true,'sharing'],
 ['configuration mint',x=>put(x.config.data,11,WSOL),'sharing'],
 ['configuration bump',x=>x.config.data[8]^=1,'sharing'],
 ['version',x=>x.config.data[9]=1,'sharing'],
 ['paused config',x=>x.config.data[10]=0,'sharing'],
 ['allocation sum',x=>x.config.data[112]=15,'sharing'],
 ['curve creator',x=>put(x.curve.data,49,PROGRAMS.system),'bond'],
 ['curve quote',x=>put(x.curve.data,83,PROGRAMS.system),'bond'],
 ['bonding vault owner',x=>x.bond.owner=PROGRAMS.pump,'bond'],
 ['bonding vault address',x=>x.bond.address=PROGRAMS.system,'bond'],
 ['bonding vault data',x=>x.bond.data=Uint8Array.of(1),'bond'],
 ['pool mint',x=>put(x.pool.data,43,WSOL),'swap'],
 ['pool quote',x=>put(x.pool.data,75,FREENET),'swap'],
 ['pool creator',x=>put(x.pool.data,11,PROGRAMS.system),'swap'],
 ['pool coin creator',x=>put(x.pool.data,211,PROGRAMS.system),'swap'],
 ['pool owner',x=>x.pool.owner=PROGRAMS.pump,'swap'],
 ['pool identity',x=>x.pool.address=PROGRAMS.system,'swap'],
 ['WSOL quote',x=>put(x.swap.data,0,FREENET),'swap'],
 ['WSOL authority',x=>put(x.swap.data,32,PROGRAMS.system),'swap'],
 ['WSOL owner',x=>x.swap.owner=PROGRAMS.amm,'swap'],
 ['WSOL state',x=>x.swap.data[108]=2,'swap'],
 ['WSOL delegation',x=>x.swap.data[72]=1,'swap'],
 ['WSOL native flag',x=>x.swap.data[109]=0,'swap'],
 ['WSOL close authority',x=>x.swap.data[129]=1,'swap'],
 ['WSOL backing',x=>x.swap.lamports='1','swap'],
 ['WSOL extension',x=>x.swap.data=new Uint8Array(166),'swap']
])test('reject synthetic mismatched '+label,()=>{
 const x=fixture();mutate(x);
 assert.throws(()=>call==='sharing'?adapter.sharing(x.config,FREENET):
   call==='bond'?adapter.bondingVault(x.bond,x.curve,x.config,FREENET,'2'):adapter.swapVault(x.swap,x.pool,x.config,FREENET));
});
