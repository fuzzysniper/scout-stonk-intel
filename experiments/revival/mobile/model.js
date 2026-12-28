/* REVIVAL C display adapter. DEMO only; never authenticates or acquires data. */
function exactMint(value) {
 if(typeof value!=='string'||! /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value))return false;
 const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
 let n=0n;for(const c of value)n=n*58n+BigInt(alphabet.indexOf(c));
 let bytes=0;while(n>0n){bytes++;n>>=8n;}return bytes+(value.match(/^1*/)[0].length)===32;
}
const DEMO_TIME='2026-11-16T12:02:00.000Z';
const DEMO=Object.freeze({
 kind:'SYNTHETIC',id:'demo-rook-hour-11',name:'DEMO ROOK',mint:'11111111111111111111111111111111',
 source:'Invented offline fixture · not a provider observation',
 observedAt:'2026-11-16T12:00:00.000Z',receivedAt:DEMO_TIME,
 hour:'2026-11-16 11:00–12:00 UTC',origin:'pump.fun',graduated:true,quote:'WSOL',
 ageHours:120,marketCap:38000,peak:190000,liquidity:19000,
 volume:7500,baselineVolumes:Object.freeze([3000,3000,3000,3000,3000,3000]),hourReturn:0.04,
 risk:'Pool liquidity fell $3K.',
 missing:'No size-aware sell quote or holder relationship evidence.',
 invalidation:'The next completed hour loses the activity increase, or usable liquidity falls below $15K.',
 previous:Object.freeze({liquidity:22000,volume:3000,observedAt:'2026-11-16T11:00:00.000Z'})
});
function assess(row,now) {
 if(!row||row.kind!=='SYNTHETIC')return {state:'unavailable',reason:'Authenticated discovery and validation contracts are not connected.'};
 const stamp=Date.parse(row.observedAt),received=Date.parse(row.receivedAt),clock=Date.parse(now);
 if(![stamp,received,clock].every(Number.isFinite)||stamp>received||received>clock)return {state:'unavailable',reason:'Observation clocks are missing or inconsistent.'};
 if(clock-stamp>3600000)return {state:'stale',reason:'This hourly research snapshot is over one hour old. Current eligibility is withheld.'};
 const fields=['ageHours','marketCap','peak','liquidity','volume','hourReturn'];
 if(!exactMint(row.mint)||fields.some(k=>!Number.isFinite(row[k]))||!Array.isArray(row.baselineVolumes)||row.baselineVolumes.length!==6||row.baselineVolumes.some(v=>!Number.isFinite(v)||v<=0)||row.peak<=0)return {state:'unavailable',reason:'Identity, metrics or six positive completed baseline hours are missing.'};
 const average=row.baselineVolumes.reduce((s,v)=>s+v,0)/6,drawdown=1-row.marketCap/row.peak;
 const qualifies=row.origin==='pump.fun'&&row.graduated===true&&['SOL','WSOL'].includes(row.quote)&&row.ageHours>=48&&row.ageHours<=336&&row.marketCap>=25000&&row.marketCap<=250000&&row.peak>=150000&&drawdown>=0.6&&drawdown<=0.9&&row.liquidity>=15000&&row.volume>=5000&&row.volume>=2*average&&row.hourReturn>0;
 return {state:qualifies?'eligible':'excluded',drawdown,average,multiple:row.volume/average,reason:qualifies?'Illustrates the threshold pattern; no investment edge established.':'Does not meet the complete REVIVAL V0 pattern.'};
}
function shortlist(rows,now) {
 const seen=new Set(),eligible=[];let excluded=0,unavailable=0,stale=0;
 for(const r of rows){const a=assess(r,now);if(a.state==='eligible'){if(seen.has(r.mint)){excluded++;continue;}seen.add(r.mint);eligible.push(r);}else if(a.state==='excluded')excluded++;else if(a.state==='stale')stale++;else unavailable++;}
 return {eligible,evaluated:rows.length,excluded,unavailable,stale};
}
// Only a preordered synthetic sequence is accepted here. A owns genuine causal
// discovery/first-event enforcement; B owns independent validation and outcomes.
function genuineAdapter(){return {state:'unavailable',events:[],sampleSize:0,coverage:null,failures:null,baseline:null,reason:'No authenticated A/B research input connected.'};}
