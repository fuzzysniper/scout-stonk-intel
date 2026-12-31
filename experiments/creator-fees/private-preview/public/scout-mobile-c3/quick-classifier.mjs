// Public Radar entries only. Stored in the journal's append-only, resumable audit stream.
export const version='quick/1';
export const horizons=[1,5,15,60,360,1440];
const minute=60000;
const number=n=>Number.isFinite(n)&&n>=0;
export function classify(j,trades,now){
 const a=j.audit??{},s=j.stats5m??{},sourceAt=Date.parse(j.updatedAt);
 const result={version,sourceAt,bot:a.botHoldersPercentage,bundle:a.bundlerStats?.holdingPct,
  top:a.topHoldersPercentage,liquidity:j.liquidity,cap:j.mcap,buys:s.buyVolume,sells:s.sellVolume,
  organicBuys:s.buyOrganicVolume,organicSells:s.sellOrganicVolume,
  mintOff:a.mintAuthorityDisabled,freezeOff:a.freezeAuthorityDisabled};
 const answer=(state,reason)=>({...result,state,reason});
 if(!Number.isFinite(sourceAt)||sourceAt>now||now-sourceAt>180000)return answer('unknown','stale');
 if(result.mintOff===false||result.freezeOff===false)return answer('pass','active authority');
 if(![result.bot,result.liquidity,result.buys,result.sells].every(number)||result.bot>100||
    result.mintOff!==true||result.freezeOff!==true)return answer('unknown','missing data');
 const start=Date.parse(j.createdAt);
 result.exit='unknown';
 if(j.dev&&Number.isFinite(start)&&now>=start+minute&&Array.isArray(trades?.txs)&&!trades.next){
  let buy=0,sell=0;
  const seen=new Set();
  for(const x of trades.txs){
   const time=Date.parse(x.timestamp);
   if(x.asset!==j.id||x.traderAddress!==j.dev||!number(x.amount)||!Number.isFinite(time)||time>now||
      !x.actionId||seen.has(x.actionId))return answer('unknown','invalid creator history');
   seen.add(x.actionId);
   if(time<start||time>start+minute)continue;
   if(x.type==='buy')buy+=x.amount;
   if(x.type==='sell')sell+=x.amount;
  }
  if(buy>0)result.exit=sell>=buy*.9999?'fast':'not observed';
 }
 if(result.bot>=70)return answer('pass','bot share');
 if(result.liquidity<5000)return answer('pass','liquidity');
 if(result.buys<=result.sells)return answer('pass','net selling or flat');
 if(result.bot>=40||!number(result.bundle)||result.bundle>=5||!number(result.top)||result.top>=30||
    result.exit!=='not observed'||![result.organicBuys,result.organicSells].every(number)||
    result.organicBuys<=result.organicSells)return answer('watch','supply or demand needs review');
 return answer('momentum','positive flow');
}
