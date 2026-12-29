# SCOUT · Local creator-fee lookup

Refs #149 and #274. Isolated local experiment. The original standalone.html stays offline. No deployment, shared hosting, production services, wallet, SQL or signing. Do not expose the local server publicly.

## Start from experiments/creator-fees

Use Node 24.24.0 and an isolated checkout. If the reviewed test SDK is absent, install it in a disposable local prefix. This does not require a repository dependency change.

```sh
npm install --prefix . --no-save --no-package-lock --ignore-scripts --no-audit @solana/web3.js@1.98.4
node --test tests/*.test.mjs live/*.test.mjs
node live/server.mjs
```

Open http://127.0.0.1:8787/ on the same computer. Select Try Freenet or enter an exact mint. Stop with Ctrl+C. Node supports --use-env-proxy for environments that require an outbound proxy. No keys required.

## Boundaries and receipts

Each explicit check sends the public mint to Donate.gg and account keys to Solana. Three Solana reads maximum per check (finalized getMultipleAccounts, native rent minimum and slot time) plus at most two Donate.gg reads (coin with statsMode=net and charity by ID). One in flight, five-second throttle, no retries, no background acquisition or persistence. A two-minute age label is a display choice. The processor may cache its configuration independently. The app does not assert lifetime coverage or confirmation of a bank deposit.

Only active Pump V2 sharing is decoded. Public data may be unavailable. Unsupported layouts and incomplete reads yield an unavailable result or an unknown field. No routing is inferred from names. Single charity only. The matching relay must belong to Pump Fees, match its derived address and embedded configuration, creator and mint, and appear in the actual shareholder list. Donation totals are relay counters. Processor amounts remain separate and are withheld on a known configuration change or last event timestamp mismatch. No current allocation is projected backwards. No automatic retries, alternate providers or paid keys. Public RPC is for local evaluation only.

References
- [Pump Fees IDL](https://github.com/pump-fun/pump-public-docs/blob/main/idl/pump_fees.json) DonationFeePda version 1 and crank seeds. The supported discriminator and offsets are fixed in lookup.mjs.
- [Native SOL default](https://github.com/pump-fun/pump-public-docs/blob/main/docs/instructions/COIN_CREATION.md) and existing pinned layouts in ../protocol-layouts.json.
- [Donate.gg](https://docs.donate.gg/concepts) and [Solana public RPC](https://solana.com/docs/references/clusters). No production rate, reuse rights or availability assumed.

## December 29 test record

44 Node tests passed including 12 new tests. One end-to-end Chromium lookup used Freenet on mainnet, slot 487380701 at 11:36:31 UTC. Checked 320, 390 and 1280 pixel widths, including evidence expansion and clearing a prior result on invalid input. [390px preview](preview.png) replays that browser result after removing unsupported arrow glyphs. Only Freenet has been tested against live sources. No real iPhone, root production build, public load test or full history audit. Full checkout unavailable. No host or activation changes. Rollback by reverting this directory addition.
