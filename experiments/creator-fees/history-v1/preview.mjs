
const fixture=__FIXTURE__;
const root=document.querySelector('#distribution');
const input=document.querySelector('#scenario');
function draw(){
 const mode=input.value,copy=JSON.parse(JSON.stringify(fixture));
 if(mode==='unavailable'||mode==='loading')return mountDistribution(root,null,{name:'Fee distribution history',mode});
 let now=copy.generatedAt;
 if(mode==='stale')now='2030-01-03T12:05:00Z';
 if(mode==='empty'){copy.ledger=[];copy.totalVerifiedDistributions={};copy.distributionCount=0;copy.lastDistribution=null;copy.lastDistributionAmount=null;copy.recipientBreakdown=[];copy.historicalAllocationChanges=[];copy.distributions24h.amounts={};copy.distributions7d.amounts={};}
 mountDistribution(root,copy,{name:'Demo Split',nowUTC:now});
}
input.addEventListener('change',draw);draw();
