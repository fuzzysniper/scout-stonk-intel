// Layout and seeds: raydium-io/raydium-sdk-V2@50aba7c43ae9136e1dda3e71281c15f1a6d62555
// src/raydium/{launchpad/{layout,pda},clmm/libraries/pda}.ts, src/common/programId.ts.
// Discriminators and enums: raydium-io/raydium-idl@e7e0c96fe77bcf6a020b84a44c47a722aac8e359
// raydium_launchpad/raydium_launchpad.json (0.2.0). No on-account version field.
// Accept the reviewed fixed spans and zero reserved bytes only.
import {PublicKey} from '@solana/web3.js';
import {WSOL,isMint} from '../contract.mjs';

export const LAUNCHLAB='LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj';
const program=new PublicKey(LAUNCHLAB);
const pda=(seed,...keys)=>PublicKey.findProgramAddressSync(
 [Buffer.from(seed),...keys.map(key=>new PublicKey(key).toBuffer())],program);
const keyAt=(data,i)=>new PublicKey(data.subarray(i,i+32)).toBase58();
const addressOf=(seed,...keys)=>pda(seed,...keys)[0].toBase58();
const blank=PublicKey.default.toBase58();
function matches(account,address,size,disc){
 return account?.owner===LAUNCHLAB&&account.executable===false&&account.address===address&&
   Buffer.isBuffer(account.data)&&account.data.length===size&&
   account.data.subarray(0,8).equals(Buffer.from(disc));
}
export function launchAddress(mint,quote=WSOL){
 return addressOf('pool',mint,quote);
}
export function decodeLaunch(mint,account,quote=WSOL){
 if(!isMint(mint)||!isMint(quote)||mint===quote||!account)return null;
 const address=launchAddress(mint,quote);
 if(!matches(account,address,429,[247,237,227,245,215,195,222,70]))return null;
 const b=account.data,status=b[17],migrateType=b[20],cpmmCreatorFeeOn=b[366];
 if(b[16]!==pda('vault_auth_seed')[1]||status>2||migrateType>1||b[365]>3||
    cpmmCreatorFeeOn>1||b.subarray(375).some(Boolean))return null;
 if(keyAt(b,205)!==mint||keyAt(b,237)!==quote||
    keyAt(b,269)!==addressOf('pool_vault',address,mint)||
    keyAt(b,301)!==addressOf('pool_vault',address,quote))return null;
 const config=keyAt(b,141),platform=keyAt(b,173),creator=keyAt(b,333);
 if([config,platform,creator].includes(blank))return null;
 // Current SDK seed. The legacy IDL also describes an unprefixed vault.
 // Derived address is not a receipt. Shared by (creator, quote), never mint-specific.
 const creatorVault=addressOf('creator_fee_vault_seed',creator,quote);
 return {address,creator,config,platform,quote,status,migrateType,cpmmCreatorFeeOn,creatorVault,
   stage:['Trading','Awaiting migration','Migrated'][status]};
}
// Only use address from the validated launch pool's platform_config field.
// Name is mutable platform metadata, not a statement of wallet ownership.
export function decodePlatform(address,account){
 if(!isMint(address)||address===blank||!matches(account,address,944,[160,78,128,0,248,83,230,160]))return null;
 const b=account.data;
 if(b[832]>1||b[833]>1||b.subarray(866).some(Boolean))return null;
 const name=b.subarray(112,176).toString('utf8').split('\0')[0].trim();
 if(!name||/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufffd]/u.test(name))return null;
 return {address,name,claimWallet:keyAt(b,16),cpConfig:keyAt(b,688),cpCreator:keyAt(b,800)};
}
