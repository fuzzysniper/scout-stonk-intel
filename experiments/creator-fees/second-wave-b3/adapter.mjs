import { plain, isMint, clock } from '../wallet-intelligence-b2/input.mjs';
import { need } from '../wallet-intelligence-b2/math.mjs';
import { validateIntelligence, ledger } from '../private-preview/lib/wave-intelligence-input.mjs';
import { INPUT, POLICY as P, A_RECEIPT_CONTRACT, RESEARCH_WALLETS } from './policy.mjs';

export function adaptAReceipts() {
  // Deliberately no inferred A schema, boolean-based promotion or synthetic fallback.
  return { state: 'UNAVAILABLE', reason: 'A_CONTRACT_NOT_PINNED', contract: A_RECEIPT_CONTRACT, normalized: null, activate: false };
}
export function adaptDecision(input, now) {
  plain(input);
  need(new TextEncoder().encode(JSON.stringify(input)).byteLength <= P.maxBytes, 'INPUT_SIZE');
  need(input?.version === INPUT && ['synthetic', 'a-receipts'].includes(input.mode) && clock(now), 'INPUT_VERSION');
  if (input.mode === 'a-receipts') return { hold: adaptAReceipts().reason };
  need(input.snapshot?.synthetic === true, 'SYNTHETIC_MARKER');
  const c = validateIntelligence(input.snapshot), s = c.s;
  need(c.actors.size <= P.maxWallets, 'WALLET_CAP');
  need(now >= s.asOf, 'FUTURE_SNAPSHOT');
  if (now - s.asOf > P.freshnessMs) return { hold: 'STALE_SNAPSHOT', observedAt: s.asOf };
  need(Array.isArray(input.histories) && input.histories.length <= P.maxHistories, 'HISTORY_CAP');
  const seen = new Set();
  for (const h of input.histories) {
    need(isMint(h.wallet) && (RESEARCH_WALLETS.includes(h.wallet) || c.actors.has(h.wallet)) && !seen.has(h.wallet) && h.synthetic === true, 'HISTORY_IDENTITY');
    seen.add(h.wallet);
  }
  const refs = (x, kind) => {
    need(clock(x.at) && clock(x.knownAt) && x.at <= x.knownAt && x.knownAt <= s.asOf && Array.isArray(x.evidenceIds) && x.evidenceIds.length > 0 && x.evidenceIds.length <= 16, 'B3_RECEIPT_CLOCK');
    for (const id of x.evidenceIds) { const e = c.receipts.get(id); need(e && e.kind === kind && e.receivedAt <= x.knownAt, 'B3_RECEIPT'); }
  };
  need(Array.isArray(input.fundingLinks) && input.fundingLinks.length <= 100, 'FUNDING_CAP');
  const linkIds = new Set();
  for (const x of input.fundingLinks) {
    need(/^[a-zA-Z0-9_-]{1,80}$/.test(x.id) && !linkIds.has(x.id) && ['private_common_funder', 'synchronized', 'shared_exchange_service', 'shared_router_service', 'fee_distribution', 'unresolved_common_funder'].includes(x.kind) && Array.isArray(x.wallets) && x.wallets.length >= 2 && x.wallets.length <= P.maxWallets && new Set(x.wallets).size === x.wallets.length && x.wallets.every(w => c.actors.has(w)), 'FUNDING_LINK');
    refs(x, 'relationship'); linkIds.add(x.id);
  }
  let cohort = null;
  if (input.cohort !== null) {
    const x = input.cohort;
    need(x && clock(x.start) && clock(x.end) && x.start >= s.start && x.end > x.start && x.end - x.start === P.windows['15m'] && x.end <= s.asOf && x.at === x.end && Array.isArray(x.wallets) && x.wallets.length <= P.maxWallets && new Set(x.wallets).size === x.wallets.length && x.wallets.every(w => c.actors.has(w)), 'COHORT');
    refs(x, 'coverage'); cohort = x;
  }
  return { c, l: ledger(c), s, histories: input.histories, fundingLinks: input.fundingLinks, cohort, observedAt: s.asOf, now };
}
