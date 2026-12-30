import { RESEARCH_WALLET } from './policy.mjs';
import { retainedStonk } from './retained-stonk.mjs';
export function walletCase() {
    return { version: 'wallet-case-b/1', wallet: RESEARCH_WALLET, synthetic: false,
        hypotheses: { closedPositions: 50, approximateWinRate: .22, aggregateEstimatedPerformance: 'negative', namedWinners: ['RUSHPAD', 'NIFE', 'QUANT', 'SOLC'], namedLosers: ['SPC', 'YOKAI'], source: 'founder-supplied exploratory reconstruction; unverified' },
        independentlyVerifiedTransactions: 0, genuineReconstructedPositions: 0, genuineProspectiveSamples: 0, finding: 'NOT_REPRODUCED_INSUFFICIENT_EVIDENCE', correctedWinRate: null, correctedAggregatePerformance: null,
        blockers: ['No transaction/signature/account-history bundle for this wallet found in the reviewed repository evidence.', 'Current environment network policy allows DEX Screener/StonkFun but not the Solana transaction RPC host; no request was made through a substitute.', 'Token tickers do not resolve historical positions or prove exact mint identity.', 'Closed token accounts, opening balances, route normalization, fees and historical quote conversions remain unverified.'],
        quoteIdentityContext: retainedStonk(), providerRequestsMade: 0, sourceContract: 'A_CONTRACT_PENDING', activate: false,
    };
}
if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1])
    console.log(JSON.stringify(walletCase(), null, 2));
