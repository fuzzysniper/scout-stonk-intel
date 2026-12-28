import {CONTRACT,FREENET} from './contract.mjs';
export const ACCOUNTS = Object.freeze({
  sharing:'2hBvGpTKgn67fbwubkvg3Ddu3pdKdjxEw6qq3JA6NcJc',
  swap:'U68FoR37p54RSRfQDhcJkshCmRBG9xt4uAD46ULvkx7',
  bonding:'8FbZcERpU9DJmX97ZNULWzk3AaCMBaGTduQZEtZdF4G1',
  donation:'8HEfeMa18qbNWDTDu3ficfCmYeLTD8YuwDwpBfcQRH7D',
  donateConfig:'DvQ2iKCzSbrc7fySnhWwQ1vzJbfdAdkuSKRLqNHhZmvb'
});
const ref=(id,scope,observations,account=null)=>({id,sourceType:'supplied-reference',
  reference:'Founder-supplied historical reference, 2026-12-28; original bytes and transactions not supplied.',
  observedAt:'2026-12-28',precision:'date',slot:null,expiresAt:null,stale:false,scope,observations,account,transaction:null});
const claim=(id,text,relation,receiptIds,limit)=>({id,text,relation,receiptIds,limit});
const metric=(label,value,unit,receiptIds,note)=>({label,value,unit,receiptIds,note});
export const benchmark={
  version:CONTRACT,mode:'supplied-reference',name:'FREENET',mint:FREENET,
  headline:'100% allocated to Freenet Project Inc.',
  subhead:'Creator administration revoked.',
  qualification:'Reported in the supplied historical snapshot. Neither statement is independently reproduced here.',
  catch:'Final nonprofit bank receipt is unknown.',
  missing:'Recipient wallet-to-beneficiary binding and original settlement transactions are not supplied.',
  receipts:[
    ref('routing','Current-at-reference sharing configuration; not allocation history.',
      {active:true,version:2,shareholders:1,bps:10000,adminRevoked:true,recipientAddress:null},ACCOUNTS.sharing),
    ref('swap','PumpSwap vault balance only; total unclaimed across all vaults unknown.',
      {wsol:'22.40054672',rentReserve:null},ACCOUNTS.swap),
    ref('bonding','Account reference only. Balance and rent minimum not provided.',{balance:null},ACCOUNTS.bonding),
    ref('donation','Address supplied; owner, seeds and decoder not independently verified.',{},ACCOUNTS.donation),
    ref('beneficiary','Reported beneficiary; legal identity and wallet binding not independently verified.',
      {name:'Freenet Project Inc.',ein:'95-4864038',bankReceipt:null,endorsement:null},ACCOUNTS.donateConfig),
    ref('distributions','Supplied gross historical total; no signatures, full period or transfer classification supplied.',
      {sol:'397.63725744',lastDistribution:null}),
    ref('settlements','Supplied processor aggregates; NOT nonprofit bank receipt.',
      {count:43,grossUsd:'23862.50',netUsd:'19090.00',currency:'USD'})
  ],
  claims:[
    claim('allocation','100% allocated to Freenet Project Inc.','supports',['routing','beneficiary'],'Allocation is supplied. Recipient address and independent identity binding are missing.'),
    claim('admin','Creator administration revoked','supports',['routing'],'Revocation does not prove legitimacy or exclude other program-level controls.'),
    claim('bank','Nonprofit received the funds in its bank account','unknown',[],'Processor settlement is not a bank receipt.'),
    claim('endorsement','Official beneficiary endorsement','unknown',[],'Funding does not establish endorsement.'),
    claim('history','Current routing held for all historical distributions','unknown',[],'No configuration timeline supplied.')
  ],
  metrics:[
    metric('Unclaimed · PumpSwap only','22400546720','WSOL',['swap'],'Reported vault amount; not independently decoded. Other vault balances unknown.'),
    metric('Lifetime distributed · reported','397637257440','SOL',['distributions'],'Historical gross total supplied; lifetime coverage unverified. Do not add internal sweeps.'),
    metric('Net settled · processor','1909000','USD',['settlements'],'Reported processor net, not confirmed bank receipt.'),
    metric('Gross settled · processor','2386250','USD',['settlements'],'USD aggregate, not a conversion of the SOL total.'),
    metric('Gross–net difference','477250','USD',['settlements'],'Arithmetic difference only; deduction type/rate unverified.'),
    metric('Settled donations','43','count',['settlements'],'No transaction signatures supplied.'),
    metric('Gross creator fees generated',null,'SOL',[],'Cannot infer generated fees by adding unclaimed and distributed snapshots.'),
    metric('Bonding vault unclaimed',null,'SOL',[],'Balance and rent evidence missing.'),
    metric('Confirmed bank receipt',null,'USD',[],'No bank proof supplied.')
  ],
  lastDistribution:null,asOf:'2026-12-28T00:00:00Z'
};
const syntheticMint='11111111111111111111111111111112';
const receipt=(id,observations,extra={})=>({id,sourceType:'synthetic',reference:'DEMO fixture '+id+'; fictional values and clocks.',
  observedAt:'2030-01-02T09:00:00Z',precision:'second',slot:'4242',expiresAt:'2030-01-02T09:15:00Z',
  stale:false,scope:'Synthetic offline scenario only; no chain observation.',observations,account:null,transaction:null,...extra});
function scenario(id,label,headline,catchText,claims,receipts,extra={}) {
  return {version:CONTRACT,mode:'synthetic',id,label,name:'DEMO '+id+' · Paper Grove',mint:syntheticMint,
    headline,subhead:'Fictional routing. No live verification.',qualification:'DEMO / SYNTHETIC · all names, values and clocks are fictional.',
    catch:catchText,missing:'Independent beneficiary receipt and official endorsement are not established.',
    claims:[...claims,claim('bank','Beneficiary bank receipt','unknown',[],'No bank evidence.'),
      claim('endorsement','Official endorsement','unknown',[],'Do not infer endorsement from funding.')],
    receipts,metrics:[metric('Unclaimed fees',null,'SOL',[],'Unavailable; never assumed zero.')],
    lastDistribution:null,asOf:'2030-01-02T09:05:00Z',...extra};
}
export const scenarios=[
 scenario('A','A · Developer keeps 100%','100% goes to the developer.','Charity routing claim conflicts with the allocation.',
   [claim('allocation','Charity receives all creator fees','contradicts',['routing'],'This tests routing, not criminal intent.')],
   [receipt('routing',{developerBps:10000,charityBps:0,claimedCharityBps:10000})]),
 scenario('B','B · Charity 10% / developer 90%','10% charity. 90% developer.','“All fees to charity” is contradicted.',
   [claim('allocation','Charity receives all creator fees','contradicts',['routing'],'Only 10% is allocated in this fixture.')],
   [receipt('routing',{developerBps:9000,charityBps:1000,claimedCharityBps:10000})]),
 scenario('C','C · Admin can change routing','100% charity, but routing can change.','Creator administration is still active.',
   [claim('admin','Creator administration revoked','contradicts',['routing'],'Active administration is not proof of malicious intent.'),
    claim('allocation','100% charity allocation in this snapshot','supports',['routing'],'Does not prove past or future allocation.')],
   [receipt('routing',{charityBps:10000,adminRevoked:false})]),
 scenario('D','D · Routing changed','Charity routing was replaced.','The earlier charity allocation is no longer current.',
   [claim('allocation','Fees still go to charity','contradicts',['prior','routing'],'Contradiction uses both dated observations, not the current snapshot alone.')],
   [receipt('prior',{charityBps:10000},{observedAt:'2030-01-01T09:00:00Z',expiresAt:null}),
    receipt('routing',{charityBps:0,developerBps:10000})]),
 scenario('E','E · Beneficiary identity mismatch','Revoked admin. Wrong beneficiary.','The claimed identity conflicts with the beneficiary record.',
   [claim('identity','Recipient is the claimed charity','contradicts',['identity'],'Fictional explicit identity mismatch; revocation never proves identity.'),
    claim('admin','Creator administration revoked','supports',['routing'],'No legitimacy conclusion.')],
   [receipt('identity',{claimedEin:'DEMO-111',recordEin:'DEMO-222',binding:'different legal entity'}),
    receipt('routing',{adminRevoked:true,charityBps:10000})]),
 scenario('F','F · Evidence unavailable','Routing cannot be established.','Account evidence is unavailable.',
   [claim('allocation','Charity receives creator fees','unknown',[],'Missing evidence is not a contradiction or fraud finding.')],[]),
 scenario('G','G · Zero is not unavailable','One vault is zero. One is unknown.','A zero balance says nothing about previous distributions.',
   [claim('balance','Observed vault holds zero fees','supports',['balance'],'Only the named synthetic vault was observed.')],
   [receipt('balance',{vault:'synthetic WSOL vault',amount:'0',otherVault:null})],
   {metrics:[metric('Observed vault unclaimed','0','WSOL',['balance'],'Explicit observed zero.'),
     metric('Other vault unclaimed',null,'SOL',[],'Unavailable, not zero.')]}),
 scenario('H','H · Rounding remains','The allocation totals 100%. Dust remains.','Whole-unit rounding leaves one lamport unallocated in this calculation.',
   [claim('allocation','Every lamport is apportioned by flooring','contradicts',['rounding'],'Do not invent a recipient for the remainder.')],
   [receipt('rounding',{bps:[3333,3333,3334],amountLamports:'10',floorShares:['3','3','3'],remainder:'1'})]),
 scenario('I','I · Stale after a change','Earlier charity routing is stale.','Do not rely on the old allocation.',
   [claim('allocation','The previous charity allocation is current','supports',['routing'],'Configuration change notice invalidates the earlier conclusion; new allocation unavailable.')],
   [receipt('routing',{charityBps:10000,changedAt:'2030-01-02T09:04:00Z',newAllocation:null},{stale:true})]),
 scenario('J','J · Identity ≠ endorsement','Beneficiary matched. Endorsement unknown.','A genuine beneficiary does not imply official backing.',
   [claim('identity','Recipient matches the stated beneficiary','supports',['identity'],'Fixture identity proof only. No safety or endorsement conclusion.')],
   [receipt('identity',{entity:'DEMO Grove Trust',binding:'matched fictional record'})])
];
export function manualReport(mint) {
 return {version:CONTRACT,mode:'supplied-reference',name:'Manual candidate',mint,
   headline:'No fee evidence loaded.',subhead:'Nothing was queried.',qualification:'MANUAL INPUT · address only · no current verification',
   catch:'Recipient, allocation and administration are unknown.',missing:'Original account bytes, balances, provenance and settlement records.',
   receipts:[],claims:[claim('allocation','Creator-fee recipients established','unknown',[],'Pasting an address does not acquire evidence.')],
   metrics:[],lastDistribution:null,asOf:'2026-12-28T00:00:00Z'};
}
