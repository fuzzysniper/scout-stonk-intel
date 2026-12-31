# Actual public collection: bounded read-only audit

Refreshed main: `d66f08994b1702fb0c9c13e09f1da5cbd835bffa` (scheduled collector data commit).
This dependent branch stays on exact #328; it does not overwrite or merge collector history.

| Reviewed input | Exact head |
|---|---|
| #323, merged | `260277bb5b696e97475b813c5a9f803e0f36d61f` |
| #324 | `b7bb5b0f41024c80e2fe3a7a67577e945fdd0fba` |
| #325 | `8ac6eaaf81abf27aa96bdd2f477f7c3cdfced17c` |
| #326 A | `24342e906a0a158804823179cf09439a88d9c6b4` |
| #327 C, refreshed | `855e7fbad782c19506055ed3f20b1cfe59c56160` |
| #328 B parent | `ba5032b9d107bd6a7881cd54e8c8e38673f98542` |

The workflow is actually scheduled `17 */3 * * *`, main only, concurrency group `scout-public-collector-v4`, 205-minute timeout, 3-day public artifact retention. It restores a completed run's `radar-state` artifact if available; absent artifact starts a fresh journal with a warning. Code being scheduled is not proof of continuous observations.

Read-only GitHub metadata returned exactly two recent runs:

| Run | Trigger / result | Creation → completion UTC | Log output |
|---|---|---|---|
| [52907410003](https://github.com/fuzzysniper/scout-stonk-intel/actions/runs/52907410003) | push / success | Dec 31 05:17:20 → 08:19:33 | 31 scans, 68 wallets, 0 errors |
| [52981818714](https://github.com/fuzzysniper/scout-stonk-intel/actions/runs/52981818714) | schedule / success | Dec 31 14:28:26 → 17:31:02 | 31 scans, 77 wallets, 0 errors |

Second run head: `0f105a3a1e44fcb8b30b067b8fa7188faa904de9`; job `164042595502`.
Actual log says `Resumed from 52907410003`. Its 31 scan timestamps span
`2026-12-31T14:28:56.539Z`–`2026-12-31T17:29:04.203Z`.
Thirty observed inter-scan intervals: minimum **359.964s**, median **360.2695s** (mean of the two middle intervals), maximum **360.518s**.
That is approximately six minutes, not one minute and not five-minute coverage.
There is about **6h 9m** between the previous completed job and the next start.
Verdict: **collection and one restore occurred; uninterrupted 24/7 coverage is not demonstrated**.

Artifact metadata: `18347399507`, `radar-state`, 838143 bytes, created Dec 31 17:30:57,
expires Jan 3 17:30:56; advertised digest `2c46bb85d7e3d336d5331706f6d0eed7bc439753e78c03930221d6cb2823203c`.
Prior artifact download was blocked by storage 403. It was not bypassed. Archive bytes and cumulative unique signals/controls/valid outcomes were **not independently counted**. Wallet counts and scan-loop counts are not valid performance sample sizes. We do not add the runs' counts to claim unique coverage.

#325 audit remains relevant: browser/public Quick capture can finish network work before a durable decision; concurrent capture can duplicate; a six-minute public cadence cannot guarantee 1m outcomes. #328's existing adversarial reproductions and benchmark byte pins are preserved. This PR's private ledger handles its own atomic admission/snapshot/jobs; it does not silently fix or activate the public workflow.

Private Quick Check cohort N=0. Integrated New Pairs cohort N=0. No new public/provider source call was made for this task. No economic edge, execution feasibility or hosted latency is established. Every new test receipt is explicitly synthetic.

Remaining integration order: review B adapter → C binds its port/health renderer → approve isolated owner-auth/database/durability/retention → verify protected source-OFF installation → separately approve finite background/source pilot → observe genuine results privately. Leave existing Second Wave, recurring public collector, production and all other holds unchanged.
