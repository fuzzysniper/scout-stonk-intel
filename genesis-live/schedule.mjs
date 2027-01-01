export const checkpoints = [
  ['15s',15,5],['30s',30,5],['60s',60,10],['3m',180,15],['5m',300,15],
  ['15m',900,30],['1h',3600,60],['6h',21600,60],['24h',86400,60]
];
export function compare(initial, next, due, deadline) {
  const point = {...next, changePct:null, due, deadline};
  if(next.receivedAt < due || next.receivedAt > deadline)
    return {mint:initial.mint,horizon:next.horizon,status:'missed',receivedAt:next.receivedAt,
      due,deadline,changePct:null,reason:'Outside the observation window'};
  if(!initial.pool || !next.pool || initial.status!=='observed' || next.status!=='observed')
    return {...point,status:'unavailable'};
  if(initial.mint!==next.mint || initial.stage!==next.stage || initial.pool!==next.pool ||
    initial.quote!==next.quote) return {...point,status:'changed',reason:'Market changed. Check again for a separate entry.'};
  if(!Number.isSafeInteger(next.slot)||next.slot<=initial.slot||!(initial.priceSol>0)||!(next.priceSol>0))
    return {...point,status:'unavailable',reason:'Missing or stale reserve mark'};
  const changePct=100*(next.priceSol/initial.priceSol-1);
  return Number.isFinite(changePct) ? {...point,changePct} : {...point,status:'unavailable'};
}
