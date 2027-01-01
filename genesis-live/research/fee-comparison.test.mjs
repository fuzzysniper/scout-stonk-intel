// Research-only synthetic fixtures. No provider, trading, signing or executable quotes.
import test from "node:test";
import {createRequire} from "node:module";
const loadPackage=createRequire(import.meta.url);
const assert = loadPackage('node:assert/strict');
const pump = loadPackage('@pump-fun/pump-sdk');
const amm = loadPackage('@pump-fun/pump-swap-sdk');
const {PublicKey} = loadPackage('@solana/web3.js');
const BN = loadPackage('bn.js');
const bn = n => new BN(String(n));
const key = new PublicKey(Buffer.alloc(32,1));
const x=1000000000000n, y=30239019049n;
const tx = {slippage:0, baseReserve:bn(x), quoteReserve:bn(y), baseMintAccount:{supply:x},
  baseMint:key, coinCreator:key, creator:pump.pumpPoolAuthorityPda(key),
  globalConfig:{lpFeeBasisPoints:bn(20),protocolFeeBasisPoints:bn(95),
    coinCreatorFeeBasisPoints:bn(30),buybackBasisPoints:bn(0)}, feeConfig:null, tradeV2:true};
const curve = {global:{buybackBasisPoints:bn(0)}, mintSupply:bn(x),curveBaseTokenBalance:bn(x),
  bondingCurve:{creator:key,virtualTokenReserves:bn(x),virtualQuoteReserves:bn(y),realTokenReserves:bn(x/2n),
    quoteMint:PublicKey.default,complete:false,isMayhemMode:false},
  feeConfig:{feeTiers:[{marketCapLamportsThreshold:bn(0),fees:{
    protocolFeeBps:bn(95),creatorFeeBps:bn(30),lpFeeBps:bn(0)}}]}};
const sum = a => a.reduce((n,v)=>n+v,0n);
const fees = (n,rates) => sum(rates.map(rate=>(n*rate+9999n)/10000n));
function expectedBuy(budget,q,rates){
  let net=budget*10000n/(10000n+sum(rates));
  const excess=net+fees(net,rates)-budget;
  if(excess>0n)net-=excess;
  const input=net-1n;
  return x*input/(q+input);
}
function expectedSell(base,q,rates){
  const gross=q*base/(x+base);
  return gross-fees(gross,rates);
}
const inputs=[101n,10000n,881881n,99999999n];
test('Pump V3 exact input buy and Curve sell before completion',()=>{
  for(const a of inputs){
    const opt={...curve,amount:bn(a)};
    assert.equal(pump.getBuyV3TokenAmountFromQuoteAmount(opt).toString(),String(expectedBuy(a,y,[95n,30n])));
    assert.equal(pump.getSellSolAmountFromTokenAmount(opt).toString(),String(expectedSell(a,y,[95n,30n])));
  }
});
for(const offset of [-6384784000n,0n,10243440000n]){
  test('PumpSwap exact input buy/sell with virtual offset '+offset,()=>{
    for(const a of inputs){
      const opt={...tx,virtualQuoteReserves:bn(offset),quote:bn(a),base:bn(a)};
      assert.equal(amm.buyQuoteInput(opt).base.toString(),String(expectedBuy(a,y+offset,[20n,95n,30n])));
      const expected=expectedSell(a,y+offset,[20n,95n,30n]);
      if(expected<0n)assert.throws(()=>amm.sellBaseInput(opt),/Fees exceed total output/);
      else assert.equal(amm.sellBaseInput(opt).uiQuote.toString(),String(expected));
    }
  });
}
test('PumpSwap sell cannot spend accumulated fee buckets',()=>{
  assert.throws(()=>amm.sellBaseInput({...tx,base:bn(x/4n),feeBucketsTotal:bn(y-1n)}),/Insufficient real quote reserves/);
});
