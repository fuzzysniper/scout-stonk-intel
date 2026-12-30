import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../../second-wave-v2/fixtures.mjs';
import { history, key } from '../fixtures.mjs';
import { evaluateWaveWallets } from '../context.mjs';
import { evaluateIntelligence } from '../../private-preview/lib/wave-intelligence.mjs';
function aligned(s) {
    const h = history({ wallet: s.actors[1].wallet }), delta = s.asOf - h.asOf;
    const shift = x => { for (const k of Object.keys(x)) {
        if (['ts', 'at', 'asOf', 'start', 'from', 'to', 'knownAt', 'receivedAt', 'sourceAt'].includes(k) && typeof x[k] === 'number')
            x[k] += delta;
        else if (x[k] && typeof x[k] === 'object')
            shift(x[k]);
    } };
    shift(h);
    return h;
}
test('wallet quality joins by exact wallet and frozen cutoff without changing parent classification', () => {
    const s = fixture(), h = aligned(s), r = evaluateWaveWallets(s, [h]);
    assert.deepEqual(r.layers.parent, evaluateIntelligence(s));
    assert.equal(r.wallets.find(w => w.wallet === h.wallet).state, 'MODELLED_ONLY');
    assert.ok(r.unavailableWallets >= 3);
    assert.equal(r.changesParentClassification, false);
    assert.equal(r.predictiveScore, null);
});
test('future wallet returns cannot be attached to an earlier detection or retimed automatically', () => {
    const s = fixture(), h = aligned(s);
    h.asOf++;
    const r = evaluateWaveWallets(s, [h]);
    assert.equal(r.wallets.find(w => w.wallet === h.wallet).state, 'CUTOFF_OR_SOURCE_MARKER_MISMATCH');
    assert.equal(r.wallets.find(w => w.wallet === h.wallet).report, null);
});
test('duplicate/foreign wallet and synthetic-to-genuine mixing are rejected or withheld', () => {
    const s = fixture(), h = aligned(s);
    assert.equal(evaluateWaveWallets(s, [h, h]).reason, 'CONTEXT_WALLET');
    assert.equal(evaluateWaveWallets(s, [{ ...h, wallet: key(999) }]).reason, 'CONTEXT_WALLET');
    h.synthetic = false;
    assert.equal(evaluateWaveWallets(s, [h]).wallets.find(w => w.wallet === h.wallet).state, 'CUTOFF_OR_SOURCE_MARKER_MISMATCH');
});
