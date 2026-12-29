
export function viewChecks({renderDistribution,amount,relativeTime,fixture}){
 const names=[];const check=(name,condition)=>{if(!condition)throw Error(name);names.push(name);};
 const html=renderDistribution(fixture,{name:'<script>bad</script>',nowUTC:fixture.generatedAt});
 check('synthetic provenance remains explicit',html.includes('DEMO / SYNTHETIC'));
 check('synthetic signatures never link to a genuine explorer',!html.includes('solscan.io'));
 check('token label cannot inject HTML',!html.includes('<script>bad'));
 check('partial history never becomes lifetime earnings',html.includes('Partial history, never lifetime earnings'));
 check('exact mint stays accessible',html.includes(fixture.mint)&&html.includes('Copy mint'));
 check('wallet payouts do not become bank receipt',html.includes('Beneficiary receipt: UNKNOWN'));
 check('zero lamports is distinct from unavailable',amount('0')==='0 SOL'&&amount(null)==='Unknown');
 check('base units avoid floating point rounding',amount('1000000000000000001')==='1000000000.000000001 SOL');
 check('loading does not claim an amount',renderDistribution(null,{mode:'loading'}).includes('Reading finalized history'));
 check('unknown does not show zero',!renderDistribution(null).includes('0 SOL'));
 check('stale clock invalidates current routing impression',renderDistribution(fixture,{nowUTC:'2030-01-03T12:05:00Z'}).includes('STALE / clock unavailable'));
 check('missing clock is explicitly stale',renderDistribution(fixture).includes('STALE / clock unavailable'));
 check('future clock cannot masquerade as fresh',relativeTime('2031-01-01','2030-01-01')==='Clock conflict');
 const mixed=JSON.parse(JSON.stringify(fixture));mixed.sourceType='public-rpc';let rejected=false;
 try{renderDistribution(mixed);}catch{rejected=true;}
 check('mixed live and synthetic modes fail closed',rejected);
 return names;
}
