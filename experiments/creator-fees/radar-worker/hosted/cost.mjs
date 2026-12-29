// Documented Neon rates only. Other prices remain unknown until an actual entitlement is verified.
export function estimate(scanSeconds,{days=30,averageCu=.25,storageGb=1}={}){
 if(![60,300].includes(scanSeconds))throw Error('interval');
 const ticks=days*1440,scans=ticks*60/scanSeconds;
 const discoveryReads=21*scans,followReads=8*ticks;
 return {days,scanSeconds,followSeconds:60,ticks,scans,discoveryReads,followReads,
  maxSourceAttemptsWithoutRetry:discoveryReads+followReads,
  requestBudgetPerTick:60,configuredDefaultDailyCap:40000,
  theoreticalDailyUncapped:(discoveryReads+followReads)/days,
  exceedsDefaultBudget:(discoveryReads+followReads)/days>40000,
  postgresCuHours:averageCu*24*days,neonLaunchComputeUsd:averageCu*24*days*.106,neonStorageUsd:storageGb*.35,
  neonFreeCuHours:100,freeComputeSufficient:averageCu*24*days<=100,
  hostingUsd:null,sourceUsd:null,actualTotalUsd:null,
  assumptions:'30-day scenario; existing compute average is unmeasured; storage assumed not measured; no cache discount; no source license or free quota entitlement inferred'};
}
