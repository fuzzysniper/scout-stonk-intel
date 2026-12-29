
export function relationshipChecks({nativeRelationships,decode58,mint,other}){
 const names=[],assert=x=>{if(!x)throw Error('relationship assertion');};
 const b58=bytes=>{const chars='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';let n=0n;for(const b of bytes)n=(n<<8n)+BigInt(b);let s='';while(n){s=chars[Number(n%58n)]+s;n/=58n;}return '1'.repeat(bytes.findIndex(x=>x!==0)<0?bytes.length:bytes.findIndex(x=>x!==0))+s;};
 const sig=b58(Array(64).fill(7)),data=b58([2,0,0,0,42,0,0,0,0,0,0,0]),cp=x=>JSON.parse(JSON.stringify(x));
 const wire={synthetic:true,commitment:'finalized',ceiling:100,signature:sig,transaction:{version:'legacy',slot:90,blockTime:1900000000,
 transaction:{signatures:[sig],message:{accountKeys:[mint,other,'11111111111111111111111111111111'],instructions:[{programIdIndex:2,accounts:[0,1],data}]}},meta:{err:null,innerInstructions:[]}}};
 const test=(name,fn)=>{fn();names.push(name);};
 test('explicit successful SOL transfer has exact amount but no sale conclusion',()=>{const r=nativeRelationships(wire,mint);assert(r.movements[0].amountBaseUnits==='42');assert(r.saleConclusion==='UNKNOWN'&&r.controlConclusion==='UNKNOWN');});
 test('failed transfer excluded',()=>{const x=cp(wire);x.transaction.meta.err={InstructionError:[0,'failed']};assert(nativeRelationships(x,mint).movements.length===0);});
 test('signature mismatch rejected',()=>{const x=cp(wire);x.signature='1'.repeat(64);assert(nativeRelationships(x,mint).movements.length===0);});
 test('versioned loaded addresses resolved',()=>{const x=cp(wire);x.transaction.version=0;x.transaction.transaction.message.accountKeys=[mint];x.transaction.transaction.message.addressTableLookups=[{}];x.transaction.meta.loadedAddresses={writable:[other],readonly:['11111111111111111111111111111111']};assert(nativeRelationships(x,mint).movements.length===1);});
 test('missing loaded addresses rejected',()=>{const x=cp(wire);x.transaction.transaction.message.addressTableLookups=[{}];assert(nativeRelationships(x,mint).movements.length===0);});
 test('unsupported instruction is not invented as funding',()=>{const x=cp(wire);x.transaction.transaction.message.instructions[0].data=b58([9]);assert(nativeRelationships(x,mint).movements.length===0);});
 test('unfinalized context rejected',()=>{const x=cp(wire);x.commitment='confirmed';assert(nativeRelationships(x,mint).movements.length===0);});
 test('same instruction position cannot be counted twice',()=>{const x=cp(wire);const ix={programIdIndex:2,accounts:[0,1],data};x.transaction.meta.innerInstructions=[{index:0,instructions:[ix]},{index:0,instructions:[ix]}];assert(nativeRelationships(x,mint).movements.length===0);});
 return names;
}
