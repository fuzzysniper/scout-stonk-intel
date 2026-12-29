# Shortlist detail

GET /api/intel?mint=... requires the protected preview and X-Scout inspect. One deliberate request uses [Jupiter token search](https://developers.jup.ag/docs/tokens/token-information) for an exact mint and, if supported, one finalized [Solana getTokenAccountsByOwner](https://solana.com/docs/rpc/http/gettokenaccountsbyowner) query for that mint and Jupiter's listed dev address. Each call has an eight-second timeout, a 256 KiB body limit and zero retries or redirects. The handler coalesces concurrent identical mints and caps distinct pending mints at two per instance. No cache, history, wallet, paid source, durable intake or study integration.

Jupiter supplies the token-wide 5m, 1h and 24h fields, organic classification, top holders percentage, dev counts and optional dev balance percentage. The provider's wallet counts do not establish independent human buyers. The sample windows overlap. Provider scores are descriptive. Absent values stay unknown. The response flags missing timestamps, timestamps over 180 seconds old or over 15 seconds into the future as stale. Check updatedAt separately from fetched, the local receipt time. The trace stores body hashes and receipt times for the returned snapshot.

The listed address may be a program-controlled intermediary, shared launch address or deployment wallet. Holdings are summed unsigned raw public token amounts for that address, including frozen balances. Jupiter supplies decimal precision. Confidential or withheld balances, delegated control, indirect positions and other addresses are outside this measure. An empty successful owner query yields zero accounts. Unknown, oversized or inconsistent results yield null. No sale, transfer history, ultimate ownership or identity is inferred. A balance here refers to the selected token itself, distinct from creator fees in a quote asset.

## Live handler checks on 2026-12-29 UTC

- SQUEEZE, CN7oLbk8j6ANdbZ2yoTC9w2BPU74r11jhkZimka6DtUQ. HTTP 200. Jupiter receipt 17:46:19, Solana 17:46:24, slot 487483094, one account. Response body SHA-256 values in request order were 0d1b81d735323a18f388cef7574207be3057583e9bcb593d872f17c93ceefe47 and 8d30981a78b897820745b8b143f9da106452f2f26834520cfb76e795f34d78ec.
- Freenet, 4fLuSiBTiMsJRmYqnY5sGuVsaDR7UwRt3cZTur4npump. First call returned HTTP 503. A separate live check returned HTTP 200. Jupiter receipt 17:46:39, Solana 17:46:44, slot 487483189, one account. Response body SHA-256 values in request order were 6c79803e5bfb2c0104681364330bb1936a0b1dfe9f03a6b8a14f90565829870f and 851af3df4cd46e3025d3d1f704c19f01a2d5c2e8d72a424a32f6e3b37f6e7ad4.

The offline regression suite uses synthetic accounts. Run node --test multi-ca-checks/intl-depth.test.mjs from experiments/creator-fees.
