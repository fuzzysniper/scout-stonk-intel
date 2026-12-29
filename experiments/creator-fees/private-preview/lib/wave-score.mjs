import {POLICY as P,VERSION,STATES,LIMITATIONS} from './wave-policy.mjs';
import {validateWave,uint,ratio,covered,canonical} from './wave-input.mjs';
const mean=x=>x.length?x.reduce((a,b)=>a+b,0)/x.length:null;
const median=x=>{if(!x.length)return null;const s=[...x].sort((a,b)=>a-b);return (s[(s.length-1)>>1]+s[s.length>>1])/2};
const sum=x=>x.reduce((a,b)=>a+b,0),raw=x=>x.reduce((a,b)=>a+uint(b.baseRaw),0n);
const change=(a,b)=>a>0?b/a-1:null;
const metric=(status,metrics,evidenceIds,limits=[])=>({status,metrics,evidenceIds:[...new Set(evidenceIds)].sort(),limits});
const result=(ready,yes)=>!ready?'unknown':yes?'supported':'contradicted';
const refs=x=>x.flatMap(x=>x.evidenceIds??[]);
const invalidations=[
 {code:'coverage_gap',condition:'Incomplete required interval, late/unknown receipt, identity conflict or stale current point.'},
 {code:'liquidity_deterioration',fraction:P.liquidityDropRisk},
 {code:'inventory_or_independence_contradiction',condition:'Unreconciled inventory, renewed creator sales, funding/synchrony/churn or concentrated supply.'},
 {code:'consolidation_breakdown',multiple:P.breakdownMultiple,condition:'Current observed price breaks below the prior consolidation low.'},
 {code:'demand_collapse',condition:'Observed demand declines with selling; not exhaustion.'},
 {code:'already_expanding',multiple:P.breakoutMultiple,condition:'Observed price above prior consolidation range; pre-expansion premise no longer applies.'}
];
function marketMetrics(c){
 const {h,end,current}=c,from=end-P.windowMs-P.consolidationMs,to=end-P.windowMs;
 const prior=h.market.filter(x=>x.ts<=from),consolidation=h.market.filter(x=>x.ts>=from&&x.ts<=to),lookback=h.market.filter(x=>x.ts>=h.start&&x.ts<=to);
 const continuous=lookback.length>1&&lookback[0].ts<=h.start&&lookback.at(-1).ts>=to&&lookback.every((x,i)=>!i||x.ts-lookback[i-1].ts<=P.marketStepMs);
 const complete=continuous&&consolidation.length>=13&&consolidation[0].ts===from&&consolidation.at(-1).ts===to&&prior.length>=2;
 const peak=prior.length?prior.reduce((a,b)=>a.priceUsd>=b.priceUsd?a:b):null,pre=peak?prior.filter(x=>x.ts<peak.ts):[];
 const high=consolidation.length?Math.max(...consolidation.map(x=>x.priceUsd)):null,low=consolidation.length?Math.min(...consolidation.map(x=>x.priceUsd)):null,mid=median(consolidation.map(x=>x.priceUsd));
 const expansion=peak&&pre.length?peak.priceUsd/Math.min(...pre.map(x=>x.priceUsd)):null;
 const oldRange=prior.length?Math.max(...prior.map(x=>x.priceUsd))-Math.min(...prior.map(x=>x.priceUsd)):null;
 const drawdown=peak&&mid?1-mid/peak.priceUsd:null,range=mid?(high-low)/mid:null,compression=oldRange>0?(high-low)/oldRange:null;
 const liquidity=peak?.liquidityUsd>0&&consolidation.length?Math.min(...consolidation.map(x=>x.liquidityUsd))/peak.liquidityUsd:null;
 const ready=complete&&[drawdown,range,compression,liquidity,expansion].every(Number.isFinite);
 const supported=ready&&expansion>=P.expansionMultiple&&drawdown>=P.drawdownMin&&drawdown<=P.drawdownMax&&range<=P.rangeMax&&compression<=P.compressionMax&&liquidity>=P.liquidityRetentionMin;
 return metric(result(ready,supported),{priorObservedPeak:peak?.priceUsd??null,peakAt:peak?.ts??null,initialExpansionMultiple:expansion,drawdownFraction:drawdown,consolidationStart:from,consolidationEnd:to,consolidationDurationMs:complete?to-from:null,rangeFraction:range,rangeCompression:compression,liquidityRetention:liquidity,consolidationHigh:high,consolidationLow:low,currentPriceUsd:current.priceUsd,points:lookback.length},refs(lookback),['Observed prior peak, not a future ATH or a complete market high.']);
}
function windows(c){return c.windows.map(w=>{const trades=c.s.trades.filter(t=>t.ts>=w.start&&t.ts<w.end),buys=trades.filter(t=>t.side==='buy'),sells=trades.filter(t=>t.side==='sell'),impacts=sells.map(t=>c.impacts.get(t.signature+':'+t.index)).filter(Boolean),active=arr=>new Set(arr.filter(t=>!c.protocol.has(t.wallet)).map(t=>t.wallet));
 return {...w,complete:covered(c.s.coverage.intervals,w.start,w.end),buyUsd:sum(buys.map(t=>t.usd)),sellUsd:sum(sells.map(t=>t.usd)),buyRaw:raw(buys).toString(),sellRaw:raw(sells).toString(),buyers:[...active(buys)],sellers:[...active(sells)],largeSells:sells.filter(t=>t.usd>=P.largeSellUsd).length,sellCount:sells.length,impactCount:impacts.length,meanSellMidImpactBps:impacts.length?mean(impacts.map(i=>Math.max(0,1-i.postMidUsd/i.preMidUsd)*10000)):null};})}
function inventories(c,group){
 if(!group)return {ready:false,rows:[],discrepancies:[],missing:[]};const rows=[],missing=[],discrepancies=[];
 for(const member of group.members){if(c.protocol.has(member.wallet))continue;const b=c.balances.get(member.wallet);if(!b){missing.push(member.wallet);continue}const trades=c.s.trades.filter(t=>t.wallet===member.wallet&&t.ts>=group.at&&t.ts<=b.at),buy=raw(trades.filter(t=>t.side==='buy')),sell=raw(trades.filter(t=>t.side==='sell')),initial=uint(member.raw),current=uint(b.raw),expected=initial+buy-sell,reconciled=b.movementsComplete&&covered(c.s.coverage.intervals,group.at,b.at)&&expected===current;
 if(expected!==current)discrepancies.push(member.wallet);rows.push({wallet:member.wallet,initial,current,buy,sell,reconciled,sellable:b.sellableRaw===null?null:uint(b.sellableRaw)});}
 return {ready:group.complete&&rows.length>0&&missing.length===0&&rows.every(x=>x.reconciled),rows,missing,discrepancies};
}
function farming(c,early,held,w){
 const initial=early.rows.reduce((n,x)=>n+x.initial,0n),current=early.rows.reduce((n,x)=>n+x.current,0n),sold=early.rows.reduce((n,x)=>n+(x.sell>x.buy?x.sell-x.buy:0n),0n);
 const sellableKnown=early.rows.every(x=>x.sellable!==null),sellable=sellableKnown?early.rows.reduce((n,x)=>n+x.sellable,0n):null;
 const active=new Set(w.flatMap(x=>[...x.buyers,...x.sellers])),flippers=held.rows.filter(x=>active.has(x.wallet)&&x.buy>0n&&ratio(x.sell,x.buy)>=.75);
 const flipReady=held.ready&&[...active].every(a=>held.rows.some(x=>x.wallet===a));
 const exited=early.ready&&initial>0n?ratio(sold,initial):null,remaining=early.ready&&sellable!==null?ratio(sellable,initial):null;
 const creatorRows=early.rows.filter(x=>c.h.creators.some(a=>a.wallet===x.wallet)),creatorInitial=creatorRows.reduce((n,x)=>n+x.initial,0n),creatorNetSold=creatorRows.reduce((n,x)=>n+(x.sell>x.buy?x.sell-x.buy:0n),0n);
 const ready=early.ready&&sellableKnown&&flipReady&&initial>0n&&c.h.creatorsComplete===true;
 return metric(result(ready,exited>=P.inventoryExitMin&&sellable!==null&&sellable*1000000n<=initial*BigInt(Math.round(P.remainingSellableMax*1000000))&&flippers.length/Math.max(1,active.size)<=P.flipperShareMax),{cohortMembers:c.h.early?.members.length??0,coveredMembers:early.rows.length,initialRaw:initial.toString(),currentRaw:early.ready?current.toString():null,netSoldRaw:early.ready?sold.toString():null,netInitialInventoryExitedFraction:exited,remainingSellableRaw:early.ready&&sellable!==null?sellable.toString():null,remainingSellableFraction:remaining,creatorNetLiquidatedFraction:early.ready&&creatorInitial>0n?ratio(creatorNetSold,creatorInitial):null,repeatFlippers:flipReady?flippers.length:null,activeWalletDenominator:active.size,missingWallets:early.missing,inventoryDiscrepancies:early.discrepancies},[...refs(c.h.creators),...(c.h.early?.evidenceIds??[]),...refs(c.s.wallets.balances)],['Supplied captured early cohort only, not all whales/farmers. Balance reductions are counted as net sales only with full movement reconciliation; balance is not automatically sellable.']);
}
function selling(c,w){const sells=w.map(x=>x.sellUsd),tokens=w.map(x=>BigInt(x.sellRaw)),sellers=w.map(x=>x.sellers.length),impact=w.map(x=>x.meanSellMidImpactBps),volDecline=sells.every((x,i)=>!i||sells[i-1]>0&&x<=sells[i-1]*P.sellerDecayMax),tokenDecline=tokens.every((x,i)=>!i||tokens[i-1]>0n&&x<tokens[i-1]);
 const demandCollapse=w[0].buyUsd<=0||w[2].buyUsd<w[0].buyUsd*P.demandRetentionMin||w[2].buyers.length<w[0].buyers.length*P.demandRetentionMin||w[2].buyUsd<P.dormantWindowUsd;
 const impactKnown=w.every(x=>x.sellCount>0&&x.impactCount===x.sellCount);
 const ready=w.every(x=>x.complete)&&impactKnown;
 const supported=volDecline&&tokenDecline&&sellers[0]>0&&sellers[2]<sellers[0]&&sellers.every((n,i)=>!i||n<=sellers[i-1])&&w.every((x,i)=>!i||x.largeSells<=w[i-1].largeSells)&&impact.every((x,i)=>!i||x<=impact[i-1])&&!demandCollapse;
 return metric(result(ready,supported),{windows:w,demandCollapse,priceImpactCoverage:{observed:sum(w.map(x=>x.impactCount)),required:sum(w.map(x=>x.sellCount))},decliningSellUsd:volDecline,decliningTokensSold:tokenDecline},[...c.s.coverage.tradeEvidenceIds,...refs(c.h.impacts)],['Equal completed UTC windows. No inferred price impact from candles or transaction counts; supplied same-instruction pool-mid evidence required.']);
}
function convergence(c,held,w){const selected=held.rows.filter(x=>x.buy>0n&&x.current>x.initial&&ratio(x.current-x.initial,x.buy)>=P.purchaseRetentionMin&&w.filter(y=>BigInt(y.buyRaw)>0n&&c.s.trades.filter(t=>t.wallet===x.wallet&&t.ts>=y.start&&t.ts<y.end).reduce((n,t)=>n+(t.side==='buy'?uint(t.baseRaw):-uint(t.baseRaw)),0n)>0n).length>=P.repeatWindows&&ratio(x.sell,x.buy)<.75);
 const linked=[...new Set([...selected.map(x=>x.wallet),...c.h.links.flatMap(x=>x.wallets)])];
 const parent=new Map(linked.map(x=>[x,x]));const root=x=>{while(parent.get(x)!==x)x=parent.get(x);return x};const join=(a,b)=>{if(parent.has(a)&&parent.has(b))parent.set(root(b),root(a))};
 for(const link of c.h.links)for(const a of link.wallets.slice(1))join(link.wallets[0],a);
 // Identical-amount buys within two seconds, repeated twice: dependence flag, not ownership proof.
 const buys=c.s.trades.filter(t=>t.side==='buy'&&t.ts>=c.start&&selected.some(x=>x.wallet===t.wallet)),pairs=new Map();let comparisons=0,synchronyComplete=true;outer:for(let i=0;i<buys.length;i++)for(let j=i+1;j<buys.length&&buys[j].ts-buys[i].ts<=2000;j++){if(++comparisons>P.maxSynchronyComparisons){synchronyComplete=false;break outer}const a=buys[i],b=buys[j];if(a.wallet!==b.wallet&&a.baseRaw===b.baseRaw){const key=[a.wallet,b.wallet].sort().join(':');pairs.set(key,(pairs.get(key)??0)+1)}}
 const synchronized=[];for(const [key,count] of pairs)if(count>=2){const [a,b]=key.split(':');join(a,b);synchronized.push({wallets:[a,b],coincidences:count})}
 const clusters=new Set(selected.map(x=>root(x.wallet))).size,ready=held.ready&&c.h.linksComplete===true&&synchronyComplete;
 return metric(result(ready,clusters>=P.convergenceClustersMin),{repeatNetAccumulators:selected.length,apparentIndependentClusters:ready?clusters:null,retentionMinimum:P.purchaseRetentionMin,retainedPurchaseLowerBounds:selected.map(x=>({wallet:x.wallet,raw:(x.current-x.initial).toString(),fraction:ratio(x.current-x.initial,x.buy)})),excludedKnownProtocolAccounts:c.protocol.size,knownLinks:c.h.links.length,synchronized,synchronyComplete,comparisons:Math.min(comparisons,P.maxSynchronyComparisons),missingBalances:held.missing,inventoryDiscrepancies:held.discrepancies},[...(c.h.holdings?.evidenceIds??[]),...refs(c.h.links),...refs(c.s.wallets.balances)],['Independence is not proven by absence of observed links. Current minus opening balance is a conservative retained-purchase lower bound; wallet addresses are not people.']);
}
function demand(c,w,reset){const [a,b,z]=w,volume=z.buyUsd+z.sellUsd,share=volume>0?z.buyUsd/volume:null;
 const prior=c.s.trades.filter(t=>t.ts>=c.h.start&&t.ts<c.start&&t.side==='buy'),seen=new Set(prior.map(t=>t.wallet)),lookbackComplete=covered(c.s.coverage.intervals,c.h.start,c.start),buyers=z.buyers;
 const accelerated=a.buyUsd>0&&b.buyUsd>=a.buyUsd*P.buyAccelerationMin&&z.buyUsd>=b.buyUsd*P.buyAccelerationMin;
 const sustained=[b,z].every(x=>x.buyUsd-x.sellUsd>0),ready=w.every(x=>x.complete)&&lookbackComplete;
 return metric(result(ready,accelerated&&sustained&&buyers.length>=P.buyersMin&&buyers.length>=a.buyers.length&&share>=P.buyShareMin),{buyVolumeUsd:w.map(x=>x.buyUsd),netFlowUsd:w.map(x=>x.buyUsd-x.sellUsd),buySideShare:share,distinctBuyers:buyers.length,newToCoveredLookback:lookbackComplete?buyers.filter(x=>!seen.has(x)).length:null,returningToCoveredLookback:lookbackComplete?buyers.filter(x=>seen.has(x)).length:null,lookbackStart:c.h.start,lookbackEnd:c.start,accelerationMultiples:[a.buyUsd>0?b.buyUsd/a.buyUsd:null,b.buyUsd>0?z.buyUsd/b.buyUsd:null],sustainedNetFlow:sustained,preExpansion:reset.metrics.consolidationHigh!==null?c.current.priceUsd<reset.metrics.consolidationHigh*P.breakoutMultiple:null},c.s.coverage.tradeEvidenceIds,['USD normalization is supplied evidence, not independently reconstructed quote conversion. Turnover/transaction counts alone are not demand.']);
}
function risk(c,early,held){const then=c.h.market.find(x=>x.ts===c.start),liq=then?.liquidityUsd>0?change(then.liquidityUsd,c.current.liquidityUsd):null,creatorSet=new Set(c.h.creators.map(x=>x.wallet));
 const creatorTrades=c.s.trades.filter(t=>creatorSet.has(t.wallet)&&t.ts>=c.start&&t.ts<c.end),creatorSold=raw(creatorTrades.filter(t=>t.side==='sell')),creatorBuy=raw(creatorTrades.filter(t=>t.side==='buy')),denom=early.rows.filter(x=>creatorSet.has(x.wallet)).reduce((n,x)=>n+x.initial,0n),creatorFraction=early.ready&&denom>0n?ratio(creatorSold>creatorBuy?creatorSold-creatorBuy:0n,denom):null;
 const d=c.h.distribution,owners=d?.owners.filter(x=>!c.protocol.has(x.wallet))??[],largest=owners.length?owners.reduce((m,x)=>uint(x.raw)>m?uint(x.raw):m,0n):null,concentration=largest!==null?ratio(largest,uint(d.supplyRaw)):null;
 const extraction=c.h.extractions.filter(x=>creatorSet.has(x.wallet)&&x.ts>=c.start&&x.ts<c.end),discrepancies=[...new Set([...early.discrepancies,...held.discrepancies])];
 const flags=[];if(liq!==null&&liq<=-P.liquidityDropRisk)flags.push('rapid_usd_liquidity_decline');if(creatorFraction!==null&&creatorFraction>=P.creatorSaleRisk)flags.push('creator_net_selling');if(concentration!==null&&concentration>=P.concentrationRisk)flags.push('concentrated_observed_supply');if(extraction.some(x=>x.kind==='liquidity_remove'))flags.push('documented_creator_liquidity_removal');
 if(d?.complete)for(const b of c.s.wallets.balances)if(b.at===d.at&&uint(d.owners.find(o=>o.wallet===b.wallet)?.raw??'0')!==uint(b.raw)&&!discrepancies.includes(b.wallet))discrepancies.push(b.wallet);
 const ready=discrepancies.length===0&&c.h.extractionsComplete===true&&c.h.creatorsComplete===true&&early.ready&&held.ready&&d?.complete===true&&liq!==null;
 return metric(flags.length?'supported':result(ready,false),{flags,liquidityChangeFraction:liq,creatorNetSoldRaw:creatorSold>=creatorBuy?(creatorSold-creatorBuy).toString():'0',creatorNetSoldFractionOfEarly:creatorFraction,creatorLiquidityRemovedUsd:c.h.extractionsComplete?sum(extraction.filter(x=>x.kind==='liquidity_remove').map(x=>x.usd)):null,creatorFeeClaimsUsd:c.h.extractionsComplete?sum(extraction.filter(x=>x.kind==='creator_fee_claim').map(x=>x.usd)):null,largestObservedNonprotocolSupplyFraction:concentration,supplyDenominatorRaw:d?.supplyRaw??null,ownerCoverageComplete:d?.complete??false,inventoryDiscrepancies:discrepancies},[...refs(c.h.creators),...refs(extraction),...(d?.evidenceIds??[]),...refs(c.h.market.filter(x=>x.ts>=c.start))],['A concentration in a partial owner set is a lower bound; lack of concentration there does not establish low risk. Fee claims are not holder returns. USD liquidity decline is not proof of LP withdrawal.']);
}
export function evaluateWave(snapshot,history){
 let c;try{c=validateWave(snapshot,history)}catch(e){return {version:VERSION,state:'INSUFFICIENT EVIDENCE',asOf:null,signals:{},coverage:{valid:false,gaps:[e.message]},contradictions:[],invalidationConditions:invalidations.map(x=>({...x})),transition:null,activate:false,genuineValidation:false,limitations:LIMITATIONS}}
 const initialReset=marketMetrics(c),w=windows(c),early=inventories(c,c.h.early),held=inventories(c,c.h.holdings),farmerExhaustion=farming(c,early,held,w),sellerExhaustion=selling(c,w),walletConvergence=convergence(c,held,w),demandReignition=demand(c,w,initialReset),distributionRisk=risk(c,early,held);
 const signals={initialReset,farmerExhaustion,sellerExhaustion,walletConvergence,demandReignition,distributionRisk},gaps=[];
 if(!c.tradeCovered)gaps.push('trade_window_gap');if(!c.s.wallets.protocolAccountsComplete)gaps.push('protocol_account_classification_incomplete');if(initialReset.status==='unknown')gaps.push('market_history_gap');
 const breakdown=initialReset.metrics.consolidationLow!==null&&c.current.priceUsd<initialReset.metrics.consolidationLow*P.breakdownMultiple;
 const dormant=w.every(x=>x.complete&&x.buyUsd+x.sellUsd<P.dormantWindowUsd);
 let state='INSUFFICIENT EVIDENCE';if(!gaps.length){if(distributionRisk.status==='supported')state='DISTRIBUTING';else if(dormant)state='DORMANT';else if(initialReset.status==='supported'){
  const accumulating=!breakdown&&[farmerExhaustion,sellerExhaustion,walletConvergence].every(x=>x.status==='supported')&&distributionRisk.status==='contradicted';
  state=demandReignition.status==='supported'&&demandReignition.metrics.preExpansion===false?'EXPANDING':accumulating&&demandReignition.status==='supported'?'REAWAKENING':accumulating?'ACCUMULATING':'RESET';}}
 const contradictions=[...distributionRisk.metrics.flags];if(breakdown)contradictions.push('consolidation_breakdown');if(sellerExhaustion.metrics.demandCollapse)contradictions.push('selling_and_demand_falling');if(walletConvergence.metrics.synchronized.length||c.h.links.length)contradictions.push('apparent_wallet_independence_reduced');if(distributionRisk.metrics.inventoryDiscrepancies.length)contradictions.push('inventory_unreconciled');if(state==='EXPANDING')contradictions.push('pre_expansion_entry_premise_expired');
 const previous=history.previous,validPrevious=previous?.version===VERSION&&previous.mint===snapshot.mint&&previous.pool===snapshot.pool&&previous.quoteMint===snapshot.quoteMint&&Number.isSafeInteger(previous.asOf)&&previous.asOf<snapshot.asOf&&STATES.includes(previous.state);
 if(previous&&!validPrevious){gaps.push('invalid_previous_decision');state='INSUFFICIENT EVIDENCE'}
 return {version:VERSION,inputVersion:'wave-v1',inputProfile:'wave-b-input/1',integration:'A nested contract reconciliation pending',synthetic:history.synthetic,mint:snapshot.mint,pool:snapshot.pool,quoteMint:snapshot.quoteMint,asOf:snapshot.asOf,state,signals,coverage:{valid:true,gaps,unknownSignals:Object.entries(signals).filter(([,x])=>x.status==='unknown').map(([k])=>k),tradeCount:snapshot.trades.length,completedWindows:w.map(({start,end,complete})=>({start,end,complete})),marketPoints:history.market.length},evidence:snapshot.evidence.map(({id,source,sha256,receivedAt,sourceAt,mint,pool,quoteMint})=>({id,source,sha256,receivedAt,sourceAt,mint,pool,quoteMint})),contradictions,invalidationConditions:invalidations.map(x=>({...x})),transition:{from:validPrevious?previous.state:null,to:state,at:snapshot.asOf,previousAt:validPrevious?previous.asOf:null,changed:validPrevious?previous.state!==state:null},activate:false,genuineValidation:false,limitations:LIMITATIONS};
}
export {canonical};
