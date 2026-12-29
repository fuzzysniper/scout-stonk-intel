// Projection of a public getTransaction JSON-parsed result, slot 487473338.
// Raw response SHA-256 64fe32932f82b5e6ec5fc2fdbf663768d9d15a83f3bd63337212c6f1f169e658.
// Retain the collection and all token instructions, omit setup and event data.
import assert from 'node:assert/strict';
import test from 'node:test';
import {decodeCollection} from '../private-preview/lib/live/collection.mjs';
const ctx={
  "pool": "5Fw2fqJth1togMq25GtNSGXoaQtDEB7ARVduFomaw2H4",
  "creator": "DHa5T5pXDZvwD4WZ9YcbzFSNYvtBTsWQGYoEPmy42s6o",
  "ata": "6JFXbA5Xjx7f393iVUysYA3G7YegiZKwFKTjZkgGiSxw",
  "vault": "8t3umjhCjEgVy5ZeAUPYQX16dDzAi9gYvEa28NS5iQoV",
  "asset": "GPRR2u6NS5yBQHWGauoJ9HXgjrTH8dDsrBfTV5zAYvDH",
  "decimals": 6,
  "program": "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
  "signature": "672XZviKzE1DAxby1eFGNWMxKoKNzzJKMb4SQw81SQu5mPLYEJhPUsdax5pzqoft1DsrryDHnK9RSj7vXk9sQnhm"
};
const poolAccounts=[
  "DHa5T5pXDZvwD4WZ9YcbzFSNYvtBTsWQGYoEPmy42s6o",
  "GpMZbSM2GgvTKHJirzeGfMFoaZ8UR2X7F4v8vHTvxFbL",
  "5Fw2fqJth1togMq25GtNSGXoaQtDEB7ARVduFomaw2H4",
  "vzuWpAaK5JxW5nuL5n6AsKJwcNb6KBKD7GGgXJEZNoB",
  "D1Xt59iqReGvDkEGipq4VvJYxk5UoThDiZU8wpoDbHe8",
  "8t3umjhCjEgVy5ZeAUPYQX16dDzAi9gYvEa28NS5iQoV",
  "CN7oLbk8j6ANdbZ2yoTC9w2BPU74r11jhkZimka6DtUQ",
  "GPRR2u6NS5yBQHWGauoJ9HXgjrTH8dDsrBfTV5zAYvDH",
  "7SEEoJAKQxg1SfZLmLbTKnyE6HXb4jTtPfrWkmM23XiZ",
  "6JFXbA5Xjx7f393iVUysYA3G7YegiZKwFKTjZkgGiSxw",
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
  "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
  "11111111111111111111111111111111",
  "uf3LWQGjDoeJCztUw7JyFeqdh2Y58rUjEziWiHg75xj"
];
const balances=[
  [
    1,
    "5aKWULxYKsyhjAydXyGA1TeaL9KYpe4E6xAvnSdnzXQ8",
    "5CEbueQnq1Ym2uSSx2xXds3jQAqT1BDnkA59RZobSPAG",
    "78037354",
    "79693731"
  ],
  [
    3,
    "6JFXbA5Xjx7f393iVUysYA3G7YegiZKwFKTjZkgGiSxw",
    "DHa5T5pXDZvwD4WZ9YcbzFSNYvtBTsWQGYoEPmy42s6o",
    "0",
    "0"
  ],
  [
    4,
    "77Kzic8A5r1rzXvd8ZadodQs8oaLtJa2ZoNgX97Cf9Vc",
    "5YiJrQ76YU6K9Pq5ACaiGAYRhnbUqHoFZkngEBJDCioB",
    "10115045",
    "11863199"
  ],
  [
    6,
    "8t3umjhCjEgVy5ZeAUPYQX16dDzAi9gYvEa28NS5iQoV",
    "GpMZbSM2GgvTKHJirzeGfMFoaZ8UR2X7F4v8vHTvxFbL",
    "13195173339",
    "13191768808"
  ]
];
function fixture(){
 const amount=amount=>({amount,decimals:6});
 const rows=index=>balances.map(entry=>({accountIndex:entry[0],owner:entry[2],mint:ctx.asset,
    programId:ctx.program,uiTokenAmount:amount(entry[index])}));
 const accountKeys=[
  "3zADo6Mtd5w8aYvqZWFUtmBsft77fsrHhadpSTr7mozV",
  "5aKWULxYKsyhjAydXyGA1TeaL9KYpe4E6xAvnSdnzXQ8",
  "5Fw2fqJth1togMq25GtNSGXoaQtDEB7ARVduFomaw2H4",
  "6JFXbA5Xjx7f393iVUysYA3G7YegiZKwFKTjZkgGiSxw",
  "77Kzic8A5r1rzXvd8ZadodQs8oaLtJa2ZoNgX97Cf9Vc",
  "7SEEoJAKQxg1SfZLmLbTKnyE6HXb4jTtPfrWkmM23XiZ",
  "8t3umjhCjEgVy5ZeAUPYQX16dDzAi9gYvEa28NS5iQoV",
  "BCX3QavryeUj9Ymw4NhPfg6aBo7y1fLY7gQzUgLz89rw",
  "D1Xt59iqReGvDkEGipq4VvJYxk5UoThDiZU8wpoDbHe8",
  "DHa5T5pXDZvwD4WZ9YcbzFSNYvtBTsWQGYoEPmy42s6o",
  "11111111111111111111111111111111",
  "5CEbueQnq1Ym2uSSx2xXds3jQAqT1BDnkA59RZobSPAG",
  "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
  "CN7oLbk8j6ANdbZ2yoTC9w2BPU74r11jhkZimka6DtUQ",
  "ComputeBudget111111111111111111111111111111",
  "CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C",
  "DqsCgnNxYmzA1H1EUt3ZVjsFxvqbtWNSWcudq3udiKm3",
  "EDsEW9et3poJMx3dUPBquLdbvM5SniB1JPst7CaYXJUB",
  "EhuhjGgqrDcsS33rbjZDqqnnDmPTUBe8kzYGMdtLPtr4",
  "GpMZbSM2GgvTKHJirzeGfMFoaZ8UR2X7F4v8vHTvxFbL",
  "GPRR2u6NS5yBQHWGauoJ9HXgjrTH8dDsrBfTV5zAYvDH",
  "H4WHypLXipT1SZYbfH7SsAwm4iS1khnUuaueWZGHc6tn",
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
  "uf3LWQGjDoeJCztUw7JyFeqdh2Y58rUjEziWiHg75xj",
  "vzuWpAaK5JxW5nuL5n6AsKJwcNb6KBKD7GGgXJEZNoB"
].map(pubkey=>({pubkey,writable:balances.some(b=>b[1]===pubkey)}));
 function transfer(depth,source,destination,authority,n){
  return {programId:ctx.program,stackHeight:depth,parsed:{type:'transferChecked',
   info:{mint:ctx.asset,source,destination,authority,tokenAmount:amount(n)}}};
 }
 const flow=[
  {programId:'CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C',accounts:[...poolAccounts],data:'4MsYv8onxfd',stackHeight:2},
  transfer(3,ctx.vault,ctx.ata,poolAccounts[1],'3404531'),
  transfer(2,ctx.ata,balances[2][1],ctx.creator,'1748154'),
  transfer(2,ctx.ata,balances[0][1],ctx.creator,'1656377')
 ];
 return {
  slot:487473338,blockTime:1798564273,
  transaction:{signatures:[ctx.signature],message:{accountKeys,instructions:[{programId:'H4WHypLXipT1SZYbfH7SsAwm4iS1khnUuaueWZGHc6tn',stackHeight:1}]}},
  meta:{err:null,innerInstructions:[{index:0,instructions:flow}],preTokenBalances:rows(3),postTokenBalances:rows(4)}
 };
}
test('SQUEEZE collection goes through creator ATA once, then splits into two net credits',()=>{
 const d=decodeCollection(fixture(),ctx);
 assert.equal(d.utc,'2026-12-29T17:11:13.000Z');
 assert.equal(d.grossRaw,'3404531');
 assert.equal(d.retainedRaw,'0');
 assert.deepEqual(d.transfers,[
  {owner:balances[2][2],account:balances[2][1],raw:'1748154'},
  {owner:balances[0][2],account:balances[0][1],raw:'1656377'}
 ]);
});
test('reject wrong context, failed transactions and partial or conflicting evidence',()=>{
 for(const field of Object.keys(ctx))assert.equal(decodeCollection(fixture(),{...ctx,[field]:null}),null,field);
 for(const mutate of [
  tx=>{tx.meta.err={InstructionError:[1,'InvalidAccountData']}},
  tx=>{tx.meta.postTokenBalances[0].uiTokenAmount.amount='1'},
  tx=>{tx.meta.preTokenBalances[1].owner=ctx.vault},
  tx=>{tx.meta.preTokenBalances=[]},
  (tx,t)=>{t[0].data='unknown'},
  (tx,t)=>{t[0].accounts[2]=ctx.vault},
  (tx,t)=>{t[1].parsed.info.authority=ctx.creator},
  (tx,t)=>{t[2].parsed.info.tokenAmount.decimals=9},
  (tx,t)=>{t[3].stackHeight=3},
  (tx,t)=>{t.push(t[0])},
  (tx,t)=>{t.splice(1,1)},
  (tx,t)=>{t.push(t[3])}
 ]){
  const tx=fixture();mutate(tx,tx.meta.innerInstructions[0].instructions);
  assert.equal(decodeCollection(tx,ctx),null,String(mutate));
 }
});
