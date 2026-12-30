import { history } from './fixtures.mjs';
import { evaluateWallet } from './quality.mjs';
import { evaluateMarketLayers } from './market-layers.mjs';
import { fixture } from '../second-wave-v2/fixtures.mjs';
import { walletCase } from './case-wallet.mjs';
console.log(JSON.stringify({ label: 'SYNTHETIC ACCOUNTING AND MARKET LAYERS; SEPARATE GENUINE CASE WITH NO WALLET HISTORY', syntheticWallet: evaluateWallet(history()), syntheticMarket: evaluateMarketLayers(fixture()), genuineCase: walletCase() }, null, 2));
