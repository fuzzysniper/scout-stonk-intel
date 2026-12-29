import test from 'node:test';
import assert from 'node:assert/strict';
import {LAUNCHLAB,decodeLaunch,decodePlatform,launchAddress} from '../private-preview/lib/live/launchlab.mjs';

const mint='CN7oLbk8j6ANdbZ2yoTC9w2BPU74r11jhkZimka6DtUQ',quote='GPRR2u6NS5yBQHWGauoJ9HXgjrTH8dDsrBfTV5zAYvDH';
const address='EDsEW9et3poJMx3dUPBquLdbvM5SniB1JPst7CaYXJUB',platform='5SNwWxf9orfhfEiMdpUdkyUNdpk2N7WSZcG8yPbiriYH';
// Raw finalized Solana mainnet getAccountInfo data for the above addresses.
// Slot 487474188
const pool={address:address,owner:LAUNCHLAB,executable:false,data:Buffer.from('9+3j9dfD3kZnBAAAAAAAAPoCBgYBAIDGpH6NAwAAeMX7UdECAOuzDj7pzwMAbIG+nwAAAAAAeMX7UdECAL95mMQBAAAAtXiYxAEAAAAQF0wIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMZvbm5A71HPS3OJsKOWodq5PLTMW/uLOwkywod3PbuFB7xNUGbdttnRoKXVGh+dC71bTohuswS1vLBQebwQY0qjZcNVLTFp9vGmQSced7qg+5URtrCgmHJRWyDoK9Vjx5J2v5ZOMJWpYrJfkXrGjdZJReS03VmPSCPTnFvTz8UTVphPy3n5hxPFrSSxoTFtNrRcocM+Mz59rQf8qhdFU8Z3brTsG43mXlcCGNsHevVp2+QeRjjeGycJybYPVV0YBtorvn3aFQ/9Uqbz5paLxPsiWxTbhrz3kfKy1PYkH5bADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA','base64')};
// Slot 487474465
const config={address:platform,owner:LAUNCHLAB,executable:false,data:Buffer.from('oE6AAPhT5qBUBAAAAAAAAD5PhCp9CwyeyOJOoDoxyfh5o13DBHWJGqruXZ6wCC/5Pk+EKn0LDJ7I4k6gOjHJ+HmjXcMEdYkaqu5dnrAIL/lAQg8AAAAAAAAAAAAAAAAAAAAAAAAAAAAQJwAAAAAAAFN0b25rRnVuAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABodHRwczovL3d3dy5zdG9ua2Z1bi54eXoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAaHR0cHM6Ly93d3cuc3RvbmtmdW4ueHl6L3N0b25rZnVuLWxvZ28ucG5nAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA3VQbnPY/hqY5OuixFN/6pLQx+j4u9MCNJTcFpt2N7aECcAAAAAAABALVyvepfFNJdljlYbJiPQ449TQPIIrdUKTvRUCwrLLj5PhCp9CwyeyOJOoDoxyfh5o13DBHWJGqruXZ6wCC/5AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEBGv1mAdFtt7hdam3csaoALEDujVMj8YuY7QspWaQA7JUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=','base64')};
test('SQUEEZE migrated LaunchLab pool binds GPRO, creator and platform',()=>{
 assert.equal(launchAddress(mint,quote),address);
 const d=decodeLaunch(mint,pool,quote);
 assert.equal(d.stage,'Migrated');
 assert.equal(d.migrateType,1);
 assert.equal(d.cpmmCreatorFeeOn,0);
 assert.equal(d.creator,'DHa5T5pXDZvwD4WZ9YcbzFSNYvtBTsWQGYoEPmy42s6o');
 assert.equal(d.creatorVault,'F7NoVy7TDdWoqnCn3QN22N6tT4n3epbYmMazAD565HDk');
 assert.equal(d.platform,platform);
 assert.equal(decodePlatform(d.platform,config).name,'StonkFun');
 assert.equal(decodePlatform(d.platform,config).cpConfig,'vzuWpAaK5JxW5nuL5n6AsKJwcNb6KBKD7GGgXJEZNoB');
});
test('LaunchLab rejects missing, mismatched, truncated and unreviewed evidence',()=>{
 assert.equal(decodeLaunch(mint,pool),null);
 assert.equal(decodeLaunch(mint,null,quote),null);
 for(const patch of [{owner:mint},{address:mint},{executable:true},{data:pool.data.subarray(1)}]){
   assert.equal(decodeLaunch(mint,{...pool,...patch},quote),null);
 }
 for(const i of [0,16,17,20,205,237,269,301,365,366,428]){
   const data=Buffer.from(pool.data);data[i]^=255;
   assert.equal(decodeLaunch(mint,{...pool,data},quote),null);
 }
 assert.equal(decodePlatform(mint,config),null);
 assert.equal(decodePlatform(platform,{...config,owner:mint}),null);
 assert.equal(decodePlatform(platform,{...config,data:config.data.subarray(1)}),null);
});
