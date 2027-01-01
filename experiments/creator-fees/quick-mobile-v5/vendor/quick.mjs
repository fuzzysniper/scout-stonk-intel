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
async function get(path){
 const r=await fetch('https://datapi.jup.ag/v1/'+path,{signal:AbortSignal.timeout(4000)});
 if(!r.ok)throw Error('source unavailable');
 return r.json();
}
export async function inspect(mint,read=get){
 try{
  const j=(await read('assets/search?query='+encodeURIComponent(mint))).find(x=>x.id===mint);
  if(!j)throw Error();
  const history=j.dev?await read('txs/'+mint+'?traderAddress='+encodeURIComponent(j.dev)).catch(()=>null):null;
  return classify(j,history,Date.now());
 }catch{return {version,state:'unknown',reason:'unavailable'}}
}
const append=(db,event)=>db.prepare('INSERT INTO audits VALUES(?,?)').run(event.at,JSON.stringify(event));
function events(db){
 return db.prepare("SELECT raw FROM audits WHERE json_extract(raw,'$.quick')=? ORDER BY rowid").all(version).map(x=>JSON.parse(x.raw));
}
function price(batch,row,from,to){
 return batch?.quotes?.find(x=>x.mint===row.mint&&x.pair===row.pair&&x.observedAt===batch.asOf&&
  Number.isSafeInteger(x.observedAt)&&x.observedAt>=from&&x.observedAt<=to&&number(x.priceUsd)&&x.priceUsd>0);
}
export async function capture(db,scan,quotes,check=inspect,clock=Date.now){
 const prior=new Set(events(db).map(x=>x.key));
 const rows=db.prepare('SELECT mint,pair,kind FROM entries WHERE scan=?').all(scan)
  .map(x=>({...x,key:scan+'/'+x.mint})).filter(x=>!prior.has(x.key));
 if(!rows.length)return;
 const decisions=await Promise.all(rows.map(x=>check(x.mint)));
 const decided=clock();
 const batch=await quotes(rows.map(x=>x.pair)).catch(()=>null);
 const at=clock();
 for(const [i,row] of rows.entries()){
  const q=price(batch,row,decided,Math.min(at,decided+30000));
  append(db,{quick:version,...row,scan,decided,at,decision:decisions[i],entry:q?.priceUsd??null,t:q?.observedAt??null});
 }
}
export function quickSummary(db,now=Date.now()){
 const all=events(db),results=new Map(all.filter(x=>x.h).map(x=>[x.key+'/'+x.h,x]));
 return all.filter(x=>x.decision).map(x=>({...x,checks:horizons.map(h=>{
  const due=x.t+h*minute,end=due+(h===1?60000:180000);
  return results.get(x.key+'/'+h)??{h,due:x.t?due:null,end:x.t?end:null,
   state:!x.t?'no baseline':now>end?'missed':now<due?'pending':'due'};
 })}));
}
export async function followQuick(db,quotes,clock=Date.now){
 const tasks=quickSummary(db,clock()).flatMap(row=>row.checks.filter(c=>c.state==='due').map(c=>({row,c})));
 const keys=[...new Set(tasks.map(x=>x.row.pair))];
 for(let i=0;i<keys.length;i+=25){
  const group=keys.slice(i,i+25);
  const batch=await quotes(group).catch(()=>null);
  for(const {row,c} of tasks.filter(x=>group.includes(x.row.pair))){
   const q=price(batch,row,c.due,Math.min(clock(),c.end));
   if(!q)continue;
   const pct=(q.priceUsd/row.entry-1)*100;
   if(Number.isFinite(pct))append(db,{quick:version,key:row.key,h:c.h,due:c.due,at:q.observedAt,price:q.priceUsd,pct,state:'seen'});
  }
 }
}
