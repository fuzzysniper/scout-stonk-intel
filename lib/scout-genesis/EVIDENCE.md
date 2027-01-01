# Evidence ledger (no genuine acquisition)

Protected inputs independently verified: #328 `ba5032b9d107bd6a7881cd54e8c8e38673f98542`, #329 `8ce52e546546092e8003485bfeb0afdb94489edb`. Main refreshed to `a2333a5c65283460c971a8668a9df62265507e0b` (scheduled collector data); dependent branch leaves this history untouched. C #327 remains `855e7fbad782c19506055ed3f20b1cfe59c56160`. A `genesis/1` not located in current GitHub PR search; compatibility pending, production adapter fails closed.

## Public collector audit

Read-only GitHub metadata for `radar-continuous.yml` shows:
- 52907410003: success, 2026-12-31 05:17:20–08:19:33 UTC.
- 52981818714: success, Dec31 14:28:26–17:31:02; logged resume, 31 scans,77 wallets,0 errors, measured median360.2695s scan interval (original #329 evidence retained).
- 53040512033: schedule/success, head `d66f08994b1702fb0c9c13e09f1da5cbd835bffa`, Dec31 21:23:09–Jan1 00:25:28. Job164238535436 says `Resumed from 52981818714`; final summary31 scans,50 wallets,0 errors.

Latest observed gap from preceding completion to start: **3h52m7s**. Earlier gap ~6h9m. The three-hour workflow and six-minute scan cadence cannot meet15/30-second checkpoints. A success badge is not complete coverage. Wallet/scan counts are not independent performance observations. No private collector or new schedule was enabled; no artifact containing wallet/CA history is copied into this PR. Previously blocked artifact retrieval remains unverified; no alternate download/bypass was attempted. Genuine GENESIS N=0; genuine execution N=0.

## Local test evidence and limitations

First unit run:30/31, corrected default-off notification argument handling; original failure retained locally. Initial PG run14/14; extended graduation/HOLD run17/17. Browser first run failed at the harness's fixed15s waiting limit. The actual acquisition tolerances were not extended. The harness now waits to the ORIGINAL absolute checkpoint deadline plus2s assertion overhead; source receipt windows remain unchanged. Instrumented run recorded three actual committed receipts and passed: first acquisition5836ms after admission, browser already closed, three independent worker processes, PG crash/restart, 15s and30s done, original first ciphertext/clock unchanged. This diagnoses the harness deadline problem without claiming hosted performance; final exact-head CI is required independently.

All source/market/quote/session/key material in tests is labeled SYNTHETIC and loopback/disposable only. No live provider timings or executable fills measured. Test failures/logs are retained locally outside tracked paths. Only sanitized test status/timings, code and synthetic fixtures are published; no raw traces/screenshots/HAR/browser storage/env files or credential material.

Branch deployment suppression: explicit `deploymentEnabled:false` plus branch-specific ignoreCommand independently evaluates exit0. Commit includes `[skip render]`. Vercel connector `get_project` returned404; this is a connector access/resource result, not proof of missing project or successful hosted configuration. No CLI fallback, deployment or settings mutation. No private beta changes are authorized by this draft.

See Actions on the exact candidate for complete regression outcomes. Earlier logs/ancestor checks are not substituted for exact-head success. Repository dependencies and audit findings are unchanged; functional test success does not certify absence of dependency advisories.

## 500-record response sizing correction

A synthetic500-record, ten-observation load produced23,447,074 bytes of raw encrypted view and25,684,258 bytes of full tracking JSON; local decode/report elapsed1213ms. That is not a suitable mobile/serverless response. The correction preserves the full retained-cohort performance denominator, limits default full tracking to10 records, adds an owner-bound compact index and exact-id detail, and aggregates comparisons with only10 detailed examples. A2,000,000-byte response cap fails closed. Actual disposable PG18 index test retained500 synthetic metadata rows, returned a79,105-byte index, limited full pages to10 and denied foreign-owner detail. Genuine N remains0. Source quotes additionally reject unreviewed oversized string values in numeric/identity fields. These are local sizing measurements, not hosted throughput or genuine observations.
