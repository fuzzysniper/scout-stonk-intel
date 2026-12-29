# SCOUT discovery pilot

GET /api/discover accepts only preview GET requests with X-Scout set to inspect and no query parameters. No writes, background jobs, credentials, wallets or paid services. V1 remains separate. All discovery rows carry baselineEligible=false. Membership overlap with V1 is unknown, and separate sourcing does not guarantee distinct mints.

## Coverage

One scan uses the first 30 Jupiter recent results, 30 DEX Screener latest profile entries filtered to Solana and 20 GeckoTerminal Solana new pools (base mints). Profiles reflect promotional activity, and new pools may belong to old tokens. A profile, launch or pool is only a discovery path. The selection is biased and cannot estimate all launches.

Deduplicate exact Solana mints and retain all contributing source names. Enrich at most 80 mints in batches of 25 via Jupiter token search and DEX Screener tokens. Maximum 11 calls across two parallel stages, each call limited to 9 seconds. No retries. A partial outage reduces coverage and appears in feeds or failedBatches. Total discovery or enrichment outage returns 503. Empty matches can occur in healthy scans.

- universe counts distinct discovery mints. missing counts mints without a Jupiter result.
- stale excludes Jupiter updates older than 180 seconds, missing times and clocks over 15 seconds ahead.
- screened counts fresh Jupiter results within $20k–$5m market cap inclusive and at least $10k liquidity.
- checked counts candidates with matching exact-mint pair data, valid ages, enough activity evidence and no downside exclusion. excluded is universe minus checked. Neither count implies successful historical tracking.
- asOf and observedAt are server scan times in epoch milliseconds. Jupiter supplies updatedAt. DEX Screener's rolling windows have retrieval time only. Feeds can disagree.

## Experimental interpretation

Use the highest reported USD liquidity Solana base pair, with identical market-cap and liquidity floors checked again. Price moves, volumes and trade counts are pair-level. Trader counts and net USD buying (5m buys minus sells, requiring both) are token-level Jupiter figures. Trader counts do not establish unique people. Omit tokens or pools younger than 5 minutes or missing creation timestamps. Exclude moves below −8% over 5m or −25% over a full hour.

Mature tokens require a pair at least one hour old. Require 5m volume of $500 or more, 10 or more traders, positive net buying and 2× pace. Pace divides last 5m USD volume by the average 5m volume during the preceding 55m, requiring at least $100 and 10 prior trades. Never substitute missing figures for zeros. Pilot thresholds are heuristics without performance validation.

- Accumulation means mature activity within ±8% over 5m and ±25% over 1h.
- Ignition covers stronger moves through +20% over 5m and +50% over 1h. Early means both token and pair are 5–60 minutes old, excluding 60 minutes. It requires positive 5m price change plus the demand filters. Pace and hourly figures are unavailable and excluded.
- Extended flags upside beyond those ceilings for context, independent of demand filters. These rows cannot qualify as matches or near misses.
- Reawakening remains deferred until there is evidence of sustained inactivity.

matches contains up to eight passes. near shows up to four candidates with exactly one unmet condition. extended shows up to four extended moves. Sort each group by descending trader count, then 5m volume, then mint. A mode describes a screen, not an expected future move.

## Reproduction

Run node --test multi-ca-checks/discover.test.mjs from experiments/creator-fees. Fixtures are synthetic. A separate live scan at 2026-12-29 17:46:26 UTC returned 30 recent, 20 profile and 20 new-pool mints, 70 distinct. Three were stale, five screened, four checked. All four were Extended. No matches or near misses. No failed batches. This smoke test does not establish predictive performance.
