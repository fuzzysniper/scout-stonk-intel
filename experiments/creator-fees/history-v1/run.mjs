// Explicit local read command only. No server, hosted handler or activation change.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {acquireHistory} from './acquire.mjs';
import {createPublicRpc} from './rpc.mjs';
import {readProcessor} from './processor.mjs';
const args=process.argv.slice(2);
if(args.length!==4||args[0]!=='--read-public'||args[2]!=='--output')throw Error('Usage: node run.mjs --read-public MINT --output NEW_LOCAL_JSON');
const mint=args[1],output=args[3];
const require=createRequire(new URL('../private-preview/package.json',import.meta.url));
const {PublicKey}=require('@solana/web3.js');
const captures=[],rpc=createPublicRpc({onCapture:r=>captures.push(r)});
const processor=await readProcessor(mint,rpc.processor);
// Processor config is an address-discovery hint only. Parser independently binds every crank to mint/config/event.
const snapshot=processor.discoveryConfigId?{mint,beneficiary:{config:processor.discoveryConfigId}}:null;
const history=await acquireHistory({mint,PublicKey,snapshot,rpc});
writeFileSync(output,JSON.stringify({history,processor,captures,budget:{calls:rpc.budget.calls,bytes:rpc.budget.bytes}},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({output,state:history.state,calls:rpc.budget.calls,transactions:history.historyCoverage.transactionsParsed,lifetimeComplete:false}));
