// Pure, local observation journal. Only the caller controls persistence or polling.
(() => {
  'use strict';
  const minute = 60_000, day = 1440 * minute;
  const horizons = [['5m', 5 * minute], ['15m', 15 * minute], ['1h', 60 * minute], ['6h', 360 * minute], ['24h', day]];
  const valid = (q, now) => typeof q?.mint === 'string' && !!q.mint.trim() &&
    typeof q.pair === 'string' && !!q.pair.trim() && Number.isFinite(q.priceUsd) && q.priceUsd > 0 &&
    Number.isSafeInteger(q.observedAt) && q.observedAt >= 0 && q.observedAt <= now;

  // Snapshot plain input data without freezing the caller's objects.
  function freeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      for (const child of Object.values(value)) freeze(child);
    }
    return value;
  }

  function record(log, entries, now) {
    const next = structuredClone(log);
    for (const e of entries) {
      if (next.length >= 500) break;
      if (!valid(e, now) || next.some(r => r.version === e.version && r.mint === e.mint && e.observedAt - r.observedAt < day)) continue;
      next.push({...structuredClone(e), checkpoints: {}});
    }
    return freeze(next);
  }

  function observe(log, quotes, now) {
    const next = structuredClone(log);
    const ordered = quotes.filter(q => valid(q, now)).sort((a, b) => a.observedAt - b.observedAt);
    for (const entry of next) {
      if (!valid(entry, now)) continue;
      const checkpoints = entry.checkpoints ??= {};
      for (const [label, delay] of horizons) {
        const start = entry.observedAt + delay, end = start + 3 * minute;
        // A null is a permanent missed observation. Never replace a finalized outcome.
        if (now < start || Object.hasOwn(checkpoints, label)) continue;
        const match = ordered.find(q => q.mint === entry.mint && q.pair === entry.pair &&
          q.observedAt >= start && q.observedAt <= end);
        if (match) {
          const {priceUsd, observedAt} = match;
          const returnPct = (priceUsd - entry.priceUsd) / entry.priceUsd * 100;
          if (Number.isFinite(returnPct)) checkpoints[label] = {priceUsd, observedAt, returnPct};
        }
        if (now > end && !Object.hasOwn(checkpoints, label)) checkpoints[label] = null;
      }
    }
    return freeze(next);
  }
  globalThis.radarLog = Object.freeze({record, observe});
})();
