// All service-shaped examples are fictional. The historic reference is a separate display object.
import {KNOWN_MINT,adaptService} from './model.mjs';
export const DEMO_CLOCK=Date.parse('2030-01-02T09:01:00Z');
export const DEMO_MINT='11111111111111111111111111111112';
export const SYNTHETIC_RESPONSE={
 mint:DEMO_MINT,slot:4242,blockTime:'2030-01-02T09:00:00Z',fetched:'2030-01-02T09:00:05Z',
 ids:{config:'11111111111111111111111111111113',pool:'11111111111111111111111111111114',swapVault:'11111111111111111111111111111115',bondingVault:'11111111111111111111111111111116'},
 recipients:[{address:'11111111111111111111111111111117',bps:10000}],adminRevoked:true,
 wrapped:'12.125',sol:'0',beneficiary:{name:'DEMO Harbor Fund',address:'11111111111111111111111111111117',bps:10000,
 config:'11111111111111111111111111111118',id:'demo-charity',ein:'DEMO-ONLY',total:'80.25',net:'1200.25',count:8,last:'2030-01-01T12:30:00Z'}
};
export const REFERENCE={
 version:'fee-view/1',mode:'reference',mint:KNOWN_MINT,name:'FREENET',
 identityNote:'Supplied example label · token metadata not independently verified',
 observedAt:'2026-12-28',fetched:null,slot:null,adminRevoked:true,
 recipients:[{address:null,bps:10000,name:'Freenet Project Inc.',kind:'reported'}],
 beneficiary:{name:'Freenet Project Inc.',address:null,bps:10000,id:null,config:'DvQ2iKCzSbrc7fySnhWwQ1vzJbfdAdkuSKRLqNHhZmvb',
 ein:'95-4864038',total:'397.63725744',net:'19090.00',count:43,last:null},
 ids:{config:'2hBvGpTKgn67fbwubkvg3Ddu3pdKdjxEw6qq3JA6NcJc',swapVault:'U68FoR37p54RSRfQDhcJkshCmRBG9xt4uAD46ULvkx7',
 bondingVault:'8FbZcERpU9DJmX97ZNULWzk3AaCMBaGTduQZEtZdF4G1'},
 unclaimed:null,wrapped:'22.40054672',sol:null,contradiction:null,
 source:'Founder-supplied historical reference · 2026-12-28 · no original bytes or transaction signatures supplied',
 unknowns:['Beneficiary bank receipt unknown.','Official endorsement unknown.','Recipient address binding and complete lifetime coverage unverified.'],
 scope:'Supplied historical observations only; not independently reproduced. Reported gross distributions and processor net use separate scopes.'
};
export const EXAMPLES=[
 ['supported','Single recipient'],['mixed','10% charity / 90% wallet'],['editable','Editable administration'],
 ['contradicted','Claim conflicts with split'],['unknown','Beneficiary unknown'],['zero','Zero balance'],
 ['stale','Expired observation'],['no-sharing','No sharing evidence'],['long','Long beneficiary name']
];
export function example(id){
 if(id==='reference')return JSON.parse(JSON.stringify(REFERENCE));
 const raw=JSON.parse(JSON.stringify(SYNTHETIC_RESPONSE));
 if(id==='mixed'||id==='contradicted'){
  raw.recipients[0].bps=1000;raw.recipients.push({address:'11111111111111111111111111111119',bps:9000});raw.beneficiary.bps=1000;
 }
 if(id==='editable')raw.adminRevoked=false;
 if(id==='unknown')raw.beneficiary=null;
 if(id==='zero'){raw.wrapped='0';raw.sol='0';raw.beneficiary.total='0';raw.beneficiary.net='0';raw.beneficiary.count=0;}
 if(id==='stale')raw.blockTime='2030-01-02T08:00:00Z';
 if(id==='long')raw.beneficiary.name='DEMO International Community Research and Long-Term Public Infrastructure Foundation';
 const v=adaptService(raw,raw.mint,'synthetic');
 if(id==='contradicted')v.contradiction='The fictional “all fees to charity” claim conflicts with a 10% charity allocation.';
 if(id==='no-sharing'){v.mode='no-sharing';v.recipients=[];v.beneficiary=null;v.adminRevoked=null;v.unclaimed=null;v.wrapped=null;v.sol=null;v.slot=null;}
 return v;
}
