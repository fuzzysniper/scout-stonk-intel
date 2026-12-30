// Historical wallet quality may inform a frozen observation only at the same cutoff.
import { evaluateMarketLayers } from './market-layers.mjs';
import { evaluateWallet } from './quality.mjs';
import { plain, isMint } from './input.mjs';
import { need } from './math.mjs';
import { POLICY } from './policy.mjs';
export function evaluateWaveWallets(snapshot, histories) {
    const layers = evaluateMarketLayers(snapshot);
    try {
        plain(histories);
        need(new TextEncoder().encode(JSON.stringify(histories)).byteLength <= POLICY.maxBytes * 2, 'CONTEXT_SIZE');
        need(layers.parent.dataCoverage.valid && Array.isArray(histories) && histories.length <= POLICY.maxWallets, 'CONTEXT_INPUT');
        const expected = [...new Set([...(layers.independentAccumulation?.selected ?? []).map(x => x.wallet), ...layers.largeHolderExits.map(x => x.wallet)])].sort();
        need(expected.length <= POLICY.maxWallets, 'CONTEXT_SUBJECT_CAP');
        const supplied = new Map();
        for (const h of histories) {
            need(isMint(h?.wallet) && expected.includes(h.wallet) && !supplied.has(h.wallet), 'CONTEXT_WALLET');
            supplied.set(h.wallet, h);
        }
        const wallets = expected.map(wallet => {
            const h = supplied.get(wallet);
            if (!h)
                return { wallet, state: 'HISTORY_MISSING', report: null };
            if (h.asOf !== layers.observedAt || h.synthetic !== layers.synthetic)
                return { wallet, state: 'CUTOFF_OR_SOURCE_MARKER_MISMATCH', report: null };
            const report = evaluateWallet(h);
            return { wallet, state: report.state === 'INSUFFICIENT EVIDENCE' ? 'HISTORY_INVALID' : 'MODELLED_ONLY', report };
        });
        return { version: 'wave-wallet-context-b/1', observedAt: layers.observedAt, layers, expectedWallets: expected, wallets, unavailableWallets: wallets.filter(w => w.state !== 'MODELLED_ONLY').length, predictiveScore: null, changesParentClassification: false, genuineValidatedPositions: 0, activate: false };
    }
    catch (e) {
        return { version: 'wave-wallet-context-b/1', layers, state: 'INSUFFICIENT EVIDENCE', reason: /^[A-Z_]+$/.test(e.message) ? e.message : 'INVALID_INPUT', wallets: [], predictiveScore: null, changesParentClassification: false, genuineValidatedPositions: 0, activate: false };
    }
}
