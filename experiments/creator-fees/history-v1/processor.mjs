import {key} from './codec.mjs';
// Provider-reported layer, never on-chain payouts or independent beneficiary receipt.
export async function readProcessor(mint,reader){
 if(!key(mint))throw Error('Invalid mint');
 const result={status:'UNAVAILABLE',gross:null,net:null,beneficiary:null,discoveryConfigId:null,references:[],missingEvidence:[],
  bankReceipt:'UNKNOWN',endorsement:'UNKNOWN',scope:'Processor reporting only; separate clocks/periods. No inferred chain or bank equivalence.'};
 try{
  const gross=await reader('coins/101/'+mint+'?statsMode=gross');
  const net=await reader('coins/101/'+mint+'?statsMode=net');
  for(const r of [gross,net])if(r.result?.address!==mint||r.result?.chainId!==101)throw Error('Processor mint/chain mismatch');
  result.references=[gross,net].map(r=>({provider:r.provider,sha256:r.sha256}));
  result.gross={stats:gross.result.stats??null,config:gross.result.config??null,previousConfigIds:gross.result.previousConfigIds??null};
  result.net={stats:net.result.stats??null,config:net.result.config??null,previousConfigIds:net.result.previousConfigIds??null};
  if(key(net.result.config?.idBase58))result.discoveryConfigId=net.result.config.idBase58;
  const list=net.result.config?.beneficiaries,orgId=list?.length===1&&list[0].type==='charity'?list[0].id:null;
  if(typeof orgId==='string'&&/^[0-9a-f-]{36}$/.test(orgId)){
   const org=await reader('charities/'+orgId);
   if(org.result?.id===orgId&&org.result.type==='charity')result.beneficiary={reported:org.result,source:{provider:org.provider,sha256:org.sha256},independentIdentityVerified:false};
   else result.missingEvidence.push('Charity registry response mismatch');
  }
  result.status='PROCESSOR_REPORTED';
  if(gross.result.config?.idBase58!==net.result.config?.idBase58)result.missingEvidence.push('Configuration differs between gross and net reads');
  if(gross.result.stats?.lastDonationAt!==net.result.stats?.lastDonationAt)result.missingEvidence.push('Gross/net observation clocks differ; no subtraction');
 }catch(e){result.missingEvidence.push(e.message);}
 return result;
}
