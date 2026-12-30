import { fixture, NOW } from './fixtures.mjs';
import { evaluateDecision } from './decision.mjs';
import { consumerCard } from './consumer.mjs';
import { INPUT, RESEARCH_WALLETS } from './policy.mjs';
console.log(JSON.stringify({
  synthetic: consumerCard(evaluateDecision(fixture(), { now: NOW })),
  genuineResearchWallets: { wallets: RESEARCH_WALLETS, acquiredTransactions: 0, validatedClosedPositions: 0, realizedPerformance: null, forwardReplications: 0 },
  unavailableGenuine: consumerCard(evaluateDecision({ version: INPUT, mode: 'a-receipts' }, { now: NOW })),
}, null, 2));
