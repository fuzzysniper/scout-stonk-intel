# SCOUT Radar V1 local journal

Default off. Node 24 and a private writable directory on persistent local storage are required. The worker uses built-in SQLite only. Keep the database outside the repository and the deployed app. Data survives process restarts on that disk. An ephemeral or sleeping machine cannot guarantee coverage.

Run the following from experiments/creator-fees. Each command exits after one pass.

```sh
node --test radar-worker/journal.test.mjs
node radar-worker/cli.mjs ingest --db /private/path/radar.sqlite --file /private/path/full-scan.json
node radar-worker/cli.mjs report --db /private/path/radar.sqlite --detail
node radar-worker/cli.mjs import --db /private/path/radar.sqlite --file /private/path/phone-export.json
```

Ingest expects a trusted unmodified V1 scan({includeRows:true}) result. Import archives a phone export separately. Browser observations have different coverage and no matched controls, so the scorecard excludes them. The local journal stores complete evaluated scan outputs, not the raw upstream responses. Replaying an identical scan is idempotent. A conflicting timestamp or out-of-order scan fails. Keep each strategy version in its own file.

## Live operation

The following commands use bounded public reads and write only to the provided local database.

```sh
node radar-worker/cli.mjs once --db /private/path/radar.sqlite --live
node radar-worker/cli.mjs follow --db /private/path/radar.sqlite --live
```

Once checks outstanding pairs first and then takes a V1 scan. Follow only checks existing entries. No timer, cloud job or daemon is installed. For prospective collection, an explicitly enabled single-instance scheduler would need to invoke once roughly every minute on an always-on host with a synchronized clock. Stop by ceasing invocations. Keep following for 48 hours plus three minutes after the last scan to finish the cohort. Missed observations cannot be reconstructed later. Follow limits each cycle to 200 distinct due pairs in batches of 25 with earliest deadlines first. Failed batches are recorded and can be retried only while their windows remain open.

## Scoring rules

- Freeze the V1 ranked top five per scan. Suppress repeat signal mints for 24 hours across pairs. No backfilling lower ranks. Controls are checked non-passers in that scan, matched greedily in rank order by nearest Euclidean distance in log market cap and log liquidity, with deterministic mint tie-breaks. No reuse within a scan or for 24 hours in the same role. An unmatched signal stays in the denominator. A control can subsequently become a signal. These cohorts are observational and correlated.
- Entry time and price use the pair snapshot during the scan. Quotes are DEX Screener spot estimates at fetch time. Neither source freshness nor fillability is guaranteed. The first exact mint and pair quote in each inclusive [deadline, deadline + 3 min] wins. The deadlines are 5, 15 and 30 minutes, then 1, 3, 6, 12, 24 and 48 hours. Unknown observations expire as explicit misses. The detailed report shows null for a missed checkpoint and omits a pending one.
- Return is 100 × (quote − entry) / entry, before fees, slippage or execution delays. Positive percentage uses observed returns strictly above zero. The paired spread subtracts control return from signal return in percentage points for jointly observed pairs only. Outperformance uses strict wins. Read observed, missed and pending counts alongside every median.
- Path summaries use the entry and captured checkpoints only. Maximum gain starts at zero. Peak-to-trough is the most negative change from a preceding running peak. Thresholds are the first sampled return at or beyond ±20% from entry. These can miss transient spikes and crashes. Partial paths have shorter exposure. Missing or vanished tokens may bias results upward. No score estimates an executable strategy or predictive edge.
