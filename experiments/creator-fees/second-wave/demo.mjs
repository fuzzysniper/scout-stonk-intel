// Prints synthetic, reproducible evidence only. Does not read providers or open SQL.
import {fixture,rebalance,key,NOW} from './fixtures.mjs';
import {evaluateWave} from '../private-preview/lib/wave-score.mjs';
import {appendEvent,researchReport,PROTOCOL_DIGEST} from './prospective.mjs';
function candidate(n=700,control=false){const x=fixture();for(const o of [x.snapshot,x.history,...x.snapshot.evidence])o.mint=key(n);if(control)x.history.linksComplete=false;return {mint:x.snapshot.mint,pool:x.snapshot.pool,quoteMint:x.snapshot.quoteMint,...x}}
const a=candidate(),b=candidate(701,true),c=candidate(702),d=candidate(703);
const variants={reawakening:fixture(),stale:fixture(),rug:fixture(),dormant:fixture(),manipulation:fixture()};
variants.stale.history.market.pop();variants.rug.history.market.at(-1).liquidityUsd=0;
variants.dormant.snapshot.trades=variants.dormant.snapshot.trades.filter(t=>t.ts<NOW-2700000);rebalance(variants.dormant);
variants.manipulation.history.links=[{kind:'common_funder',wallets:variants.manipulation.snapshot.wallets.balances.slice(3).map(b=>b.wallet),at:NOW,knownAt:NOW,evidenceIds:['fixture']}];
let records=appendEvent([],{kind:'scan',at:NOW,synthetic:true,activate:false,universe:{scope:'SYNTHETIC finite fixtures',complete:true,expected:4},candidates:[a,b,c,d]});
for(const [horizon,elapsed] of Object.entries({'15m':900000,'1h':3600000,'6h':21600000,'24h':86400000})){
 for(const [who,multiplier] of [[a, horizon==='24h'?.1:2],[b,1.05]])records=appendEvent(records,{kind:'observation',at:NOW+elapsed,sourceAt:NOW+elapsed,synthetic:true,activate:false,mint:who.mint,pool:who.pool,quoteMint:who.quoteMint,status:'observed',source:'SYNTHETIC only',responseSha256:'c'.repeat(64),priceUsd:1.55*multiplier,liquidityUsd:horizon==='24h'?1000:40000});
 records=appendEvent(records,{kind:'observation',at:NOW+elapsed,sourceAt:null,synthetic:true,activate:false,mint:c.mint,pool:c.pool,quoteMint:c.quoteMint,status:'not_listed',source:'SYNTHETIC only',responseSha256:'c'.repeat(64)});
}
records=appendEvent(records,{kind:'tick',at:NOW+86400000+180001,synthetic:true,activate:false});
const report=researchReport(records);
console.log(JSON.stringify({label:'SYNTHETIC DEMONSTRATION — NO LIVE OBSERVATIONS',protocolDigest:PROTOCOL_DIGEST,states:Object.fromEntries(Object.entries(variants).map(([k,x])=>[k,evaluateWave(x.snapshot,x.history).state])),genuineProspectiveSamples:0,activate:false,firstDecisions:report.coverage.firstEligible,day:report.cohorts.synthetic.horizons['24h'],paths:report.paths,conclusion:report.conclusion},null,2));
