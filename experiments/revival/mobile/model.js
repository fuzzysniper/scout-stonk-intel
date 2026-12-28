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

/* Iteration 2: fictional observation pairs, never provider data or a census. */
const MORNING=Object.freeze({
 'case-a':{name:'DEMO MOTH',mint:'11111111111111111111111111111112',marketCap:48000,peak:240000,liquidity:18000,volume:4000,hourReturn:-0.2,group:'Previously watched',
 change:'Holder count rose 420 → 510; market cap fell $80K → $48K.',
 meaning:'More addresses did not translate into sustained market value.',
 risk:'Market cap fell $32K between observations.',missing:'Holder identities and executable exit capacity are unknown.'},
 'case-b':{name:'DEMO FINCH',mint:'11111111111111111111111111111113',marketCap:42000,peak:210000,liquidity:16000,volume:4500,hourReturn:-0.1,group:'Previously watched',
 change:'Hourly transactions rose 900 → 2,400; pool liquidity fell $25K → $16K.',
 meaning:'More transactions came with less liquidity to absorb exits.',
 risk:'Pool liquidity fell $9K.',missing:'Unique buyers, organic demand and size-aware exits are unproven.'},
 'case-c':{name:'DEMO EMBER',mint:'11111111111111111111111111111114',marketCap:23000,peak:180000,liquidity:14000,volume:3000,hourReturn:-0.1,group:'Missing from current view',disappeared:true,
 observedAt:'2026-11-16T11:00:00.000Z',receivedAt:'2026-11-16T11:02:00.000Z',
 change:'Previously watched; absent from the current synthetic screener population.',
 meaning:'Absence does not establish delisting, death or a price of zero.',
 risk:'Last known pool liquidity was below $15K.',missing:'Current market cap, liquidity and reason for disappearance are unknown.'},
 'case-d':{group:'New research event',change:'Completed-hour volume reached $7.5K — 2.5× the prior six-hour average; close higher.',
 meaning:'Renewed activity after an 80% drawdown merits investigation, not a buy signal.',
 risk:'Pool liquidity fell $3K.',missing:'Executable exit capacity is unproven.'}
});
function morningRow(key){return {...DEMO,...(MORNING[key]||MORNING['case-d'])};}
function reportDisplay(r){
 const fail=()=>({state:'unavailable',reason:'Pinned synthetic report is missing or inconsistent.'});
 const count=v=>Number.isSafeInteger(v)&&v>=0;
 if(!r||r.schema!=='revival-research-report/1'||r.protocolDigest!=='12dc6f9c346f52f06bd14ecf8fdaa4b4da93900cd7090ac2c69d0a45227b3747'||r.synthetic!==true||r.sourceGo!==false||r.activate!==false||r.genuineSampleCount!==0||r.state!=='INSUFFICIENT EVIDENCE')return fail();
 const c=r.coverage,s=r.summary,i=r.inference;
 if(!c||!s||!i||![r.suppliedAttempts,c.suppliedEvaluations,c.accepted,c.invalid,c.firstSignals,s.attempts,s.resolved,s.unknown,i.pairs,i.resolvedPairs,i.unresolvedPairs,i.weeks].every(count))return fail();
 if(c.accepted+c.invalid!==c.suppliedEvaluations||c.firstSignals>c.accepted||s.resolved+s.unknown!==s.attempts||r.suppliedAttempts!==s.attempts||i.resolvedPairs+i.unresolvedPairs!==i.pairs)return fail();
 if(!(c.universeCoverage===null||(Number.isFinite(c.universeCoverage)&&c.universeCoverage>=0&&c.universeCoverage<=1)))return fail();
 if(!s.counts||typeof s.counts!=='object'||Array.isArray(s.counts)||!Object.values(s.counts).every(count)||Object.values(s.counts).reduce((a,b)=>a+b,0)!==s.attempts)return fail();
 if(![r.limitations,r.falsifiers].every(a=>Array.isArray(a)&&a.length<=30&&a.every(v=>typeof v==='string'&&v.length<=500)))return fail();
 return {state:r.state,synthetic:true,genuineSampleCount:0,evaluated:c.suppliedEvaluations,accepted:c.accepted,invalid:c.invalid,signals:c.firstSignals,coverage:c.universeCoverage,
 attempts:s.attempts,resolved:s.resolved,unknown:s.unknown,failed:(s.counts.ENTRY_FAILED||0)+(s.counts.EXIT_FAILED||0),
 pairs:i.pairs,unresolvedPairs:i.unresolvedPairs,weeks:i.weeks,baseline:'Matched baseline not established; synthetic demonstration only.',
 limitations:[...r.limitations],falsifiers:[...r.falsifiers]};
}
