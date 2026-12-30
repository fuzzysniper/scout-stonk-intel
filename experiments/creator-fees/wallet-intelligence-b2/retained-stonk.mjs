// Fixed-file metadata-only verification; never fetches source data or republishes financial fields.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { STONK, PROGRAM } from './policy.mjs';
import { need } from './math.mjs';
const sha = b => createHash('sha256').update(b).digest('hex');
export function retainedStonk() {
    const path = 'docs/evidence/pair-reward-audit-2026-10-14.json';
    const bytes = fs.readFileSync(new URL('../../../' + path, import.meta.url));
    return verifyRetainedStonk(bytes, path);
}
export function verifyRetainedStonk(bytes, path = 'docs/evidence/pair-reward-audit-2026-10-14.json') {
    need(bytes.length <= 1048576 && sha(bytes) === '4ff3c223122ca1479bade0e09889aa4837803cab137c26a9e714999a2ea0b50d', 'RETAINED_DOCUMENT');
    const packet = JSON.parse(bytes).packets[0], body = Buffer.from(packet.body, 'utf8');
    need(packet.path === '/api/public/v1/pairs' && packet.status === 200 && packet.bytes === body.length && sha(body) === packet.bodySha256 && packet.bodySha256 === 'd611701357f34520ec4be2acc2bb1f48add9a3405d07479db2e7374b3f9e9733', 'RETAINED_PACKET');
    const parsed = JSON.parse(body), rows = parsed.data.pairs.filter(a => a.mint === STONK);
    need(rows.length === 1 && rows[0].decimals === 9 && rows[0].tokenProgram === PROGRAM && rows[0].symbol === 'STONK', 'STONK_IDENTITY');
    return { mint: STONK, symbol: 'STONK', decimals: 9, program: PROGRAM, symbolAmbiguous: rows[0].symbolAmbiguous, identityBasis: 'provider_registry_at_capture_not_current_chain_verification', capturedAt: packet.capturedAt, sourceGeneratedAt: parsed.meta.generatedAt, documentSha256: sha(bytes), bodySha256: packet.bodySha256, retainedPath: path, retainedCommit: 'df4e87658c5dd64fef9461d174333d824c8b1c7c', current: false, quoteIsSOL: false, conversionToUSD: null, financialPublication: 'withheld', requestsMade: 0, activate: false };
}
