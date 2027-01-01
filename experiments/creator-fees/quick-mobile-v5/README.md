# SCOUT — GENESIS mobile integration

Continues existing draft #327 on `/scout-mobile-c3/`.
See [GENESIS.md](./GENESIS.md) for exact contracts, actual integration tests, limits and protected Preview assembly instructions.

- RADAR: Genesis / Graduation / Second Wave, maximum five cards, persistent lane only.
- CHECK: exact CA, available identity, concise existing-engine evidence state, secondary supply/wallet/flow/narrative/fee/execution details.
- TRACKING: actual #329 transport and server reports, My Checks / Radar Picks / Performance. Durable receipt and fresh worker health are distinct.

B dependency is pinned at `8ce52e546546092e8003485bfeb0afdb94489edb`; its source/storage/owner/STOP gates are unchanged. This frontend PR does not copy or alter B's backend, merge its unrelated collector history, provision it or claim hosted acceptance. CI tests the current C frontend against that exact backend using real disposable PostgreSQL/TLS and synthetic source bytes.

Offline review: `experiments/creator-fees/radar-mobile-c3/review.html` starts empty and denies all network. Synthetic examples and imported synthetic public reports remain labeled and separate. Private records are never imported from files or stored in browser storage. CI artifacts contain screenshots and the HTML, not private history or database artifacts.

No deployment, merge, credentials, hosted migration, paid resource, provider call, trading or activation performed.
