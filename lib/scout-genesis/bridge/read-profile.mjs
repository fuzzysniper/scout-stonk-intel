// Explicit server assembly only. This never changes SQL leases, horizons, source GO or budgets.
// Pinned #331 reports 4.854/4.899s probes and a 5.589s checkpoint. A itself allows 7s.
export const READ_PROFILE=Object.freeze({version:'genesis-finalized-read/2',timeoutMs:7000});
