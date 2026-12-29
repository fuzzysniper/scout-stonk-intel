// SYNTHETIC ONLY. Public reference mint/PDA, invented account bytes and amounts.
import { PublicKey } from '@solana/web3.js';
import { FREENET, WSOL } from '../../contract.mjs';
import { ACCOUNTS } from '../../fixtures.mjs';
import { PROGRAMS, derivePumpAddresses } from '../../adapters.mjs';
import { relay } from '../../live/lookup.mjs';
import { RPC, DONATE } from '../policy.mjs';
export const TIME = Date.UTC(2026, 11, 29, 12);
export const CHARITY = '00000000-0000-4000-8000-000000000001';
export { FREENET };
const pk = (b, n, key) => b.set(new PublicKey(key).toBytes(), n);
export function fixture(mint = FREENET) {
  const ids = derivePumpAddresses(PublicKey, mint), donation = relay(mint, ACCOUNTS.donateConfig);
  const token = Buffer.alloc(82); token[45] = 1;
  const config = Buffer.alloc(114); config.set([216,74,9,0,56,140,93,75]);
  config[8]=ids.bump;config[9]=2;config[10]=1;pk(config,11,mint);pk(config,43,PROGRAMS.system);
  config[75]=1;config[76]=1;pk(config,80,donation.address);config[112]=16;config[113]=39;
  const curve=Buffer.alloc(206);curve.set([23,183,248,55,96,216,172,96]);pk(curve,49,ids.config);pk(curve,83,WSOL);
  const pool=Buffer.alloc(287);pool.set([241,154,109,4,17,177,109,188]);pk(pool,11,ids.poolCreator);pk(pool,43,mint);pk(pool,75,WSOL);pk(pool,211,ids.config);
  const swap=Buffer.alloc(165);pk(swap,0,WSOL);pk(swap,32,ids.swapAuthority);swap[64]=7;swap[108]=1;swap[109]=1;swap[113]=2;
  const d=Buffer.alloc(218);d.set([246,197,96,9,193,30,93,115,donation.bump,1]);
  [ACCOUNTS.donateConfig,mint,WSOL,PROGRAMS.system].forEach((k,i)=>pk(d,10+32*i,k));
  d.writeBigUInt64LE(999999n,138);d.writeBigInt64LE(BigInt(TIME/1000-60),146);
  const acc=(data,owner,lamports=10)=>({data:[data.toString('base64'),'base64'],owner,lamports,executable:false});
  return {
    accounts:{context:{slot:123456},value:[acc(token,PROGRAMS.token),acc(config,PROGRAMS.fees),acc(curve,PROGRAMS.pump),acc(pool,PROGRAMS.amm),acc(Buffer.alloc(0),PROGRAMS.system),acc(swap,PROGRAMS.token),acc(d,PROGRAMS.fees)]},
    coin:{chainId:101,address:mint,creatorAddress:PROGRAMS.system,config:{idBase58:ACCOUNTS.donateConfig,beneficiaries:[{id:CHARITY,type:'charity',weight:'100'}]},previousConfigIds:[],stats:{lastDonationAt:new Date(TIME-60000).toISOString(),settledUsdE6:'1234567',settledCount:1}},
    charity:{type:'charity',id:CHARITY,name:'SYNTHETIC charity',registrationNumber:'SYNTHETIC'},rent:2,blockTime:TIME/1000-15,
  };
}
export function fakeFetch({ data = fixture(), override } = {}) {
  const calls = [];
  const fn = async (url, options) => {
    const request = url === RPC ? JSON.parse(options.body) : null;
    const op = request?.id ?? (url.startsWith(DONATE+'coins/') ? 'coin' : 'charity');
    calls.push({ url, options, op, request });
    if (override) { const custom = await override(op, calls, options); if (custom !== undefined) return custom; }
    let result = structuredClone(data[op]);
    if (op === 'accounts') result.value = result.value.slice(0, request.params[0].length);
    return new Response(JSON.stringify(request ? {jsonrpc:'2.0',id:op,result} : result), {headers:{'content-type':'application/json'}});
  };
  return { fn, calls };
}
export function environment() {
  return { NODE_ENV:'production', VERCEL:'1', VERCEL_ENV:'preview', VERCEL_URL:'synthetic-private.vercel.app',
    VERCEL_PROJECT_ID:'prj_OaA9snVrMUkpXuz6cMSKfSZ6fx5Q', VERCEL_GIT_COMMIT_REF:'service/creator-fees-private-beta',
    VERCEL_GIT_COMMIT_SHA:'a'.repeat(40), VERCEL_DEPLOYMENT_ID:'dpl_SYNTHETIC',
    CREATOR_FEES_SOURCE_ENABLED:'true', CREATOR_FEES_APPROVED_SHA:'a'.repeat(40),
    CREATOR_FEES_PROTECTION_REVIEW_SHA256:'b'.repeat(64), CREATOR_FEES_RATE_REVIEW_SHA256:'c'.repeat(64),
    CREATOR_FEES_PROVIDER_PERMISSION_SHA256:'d'.repeat(64),
    CREATOR_FEES_APPROVED_FROM:new Date(TIME-1000).toISOString(), CREATOR_FEES_APPROVED_UNTIL:new Date(TIME+60000).toISOString() };
}
export function request(mint=FREENET, extra={}) {
  return new Request('https://synthetic-private.vercel.app/api/creator-fees?mint='+mint,{headers:{
    host:'synthetic-private.vercel.app',origin:'https://synthetic-private.vercel.app','sec-fetch-site':'same-origin','x-scout-lookup':'1',...extra }});
}
