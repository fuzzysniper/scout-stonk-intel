import { covered, uint, ratio } from '../private-preview/lib/wave-intelligence-input.mjs';
import { buyerWindow, accountBalance } from './buyers.mjs';
import { POLICY as P } from './policy.mjs';
export function cohortRetention(ctx) {
  const { cohort: k, c, s, l } = ctx;
  if (!k) return { state: 'NOT_SUPPLIED', rows: [], limitation: 'Trailing windows are not a frozen forward holding cohort.' };
  const timelyCoverage = (channel, from, to, deadline) => covered(s.coverage.filter(x => x.channel === channel && x.knownAt <= deadline), from, to);
  const timely = k.knownAt <= k.end + P.cohortReceiptLagMs && s.checkpoints[0]?.knownAt <= k.knownAt && [...s.actors, ...s.accounts].every(x => x.knownAt <= k.knownAt) && ['trades', 'movements', 'relationships'].every(channel => timelyCoverage(channel, k.start, k.end, k.knownAt)) && [...s.trades, ...s.transfers].filter(t => t.ts < k.end).every(t => t.knownAt <= k.knownAt);
  const baseline = buyerWindow(ctx, k.start, k.end);
  if (!timely || !baseline.complete) return { state: 'FIRST_RECEIPT_OR_COVERAGE_UNAVAILABLE', cohortStart: k.start, cohortEnd: k.end, retainedAt: k.knownAt, rows: [], evidenceIds: [...k.evidenceIds] };
  const rows = k.wallets.map(wallet => {
    const row = baseline.rows.find(x => x.wallet === wallet), original = uint(row.retainedLowerBoundRaw), own = account => c.accounts.get(account)?.controller === wallet;
    return { wallet, originalRetainedPurchaseRaw: original.toString(), horizons: Object.fromEntries(Object.entries(P.windows).map(([name, ms]) => {
      const target = k.end + ms, deadline = target + P.cohortReceiptLagMs;
      if (target > s.asOf) return [name, { state: 'NOT_MATURE', targetAt: target, retainedRaw: null, retainedFraction: null }];
      const events = [...s.trades, ...s.transfers].filter(t => t.ts >= k.end && t.ts < target);
      if (!['trades', 'movements'].every(channel => timelyCoverage(channel, k.end, target, deadline)) || events.some(t => t.knownAt > deadline)) return [name, { state: 'MISSING_OR_LATE_EVIDENCE', targetAt: target, retainedRaw: null, retainedFraction: null }];
      const current = accountBalance(c, l.positions(target), wallet);
      if (current === null) return [name, { state: 'MISSING_OR_LATE_EVIDENCE', targetAt: target, retainedRaw: null, retainedFraction: null }];
      const out = s.trades.filter(t => t.wallet === wallet && t.side === 'sell' && t.ts >= k.end && t.ts < target).reduce((n, t) => n + uint(t.baseRaw), 0n) + s.transfers.filter(t => own(t.from) && !own(t.to) && t.ts >= k.end && t.ts < target).reduce((n, t) => n + uint(t.raw), 0n);
      const remaining = out >= original ? 0n : original - out, retained = remaining < current ? remaining : current;
      return [name, { state: original > 0n ? 'OBSERVED_LOWER_BOUND' : 'NO_PURCHASE_IN_COHORT', targetAt: target, retainedRaw: retained.toString(), retainedFraction: ratio(retained, original), originalDenominatorRaw: original.toString(), evidenceIds: [...new Set(events.flatMap(t => t.evidenceIds))] }];
    })) };
  });
  return { state: 'FROZEN_COHORT', cohortStart: k.start, cohortEnd: k.end, retainedAt: k.knownAt, rows, evidenceIds: [...k.evidenceIds], limitation: 'Lower bound charges all subsequent disposals against original retained purchases; later buys/transfers cannot revive the original cohort. Not a completed position or return.' };
}
