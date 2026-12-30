// Offline interpretation of the genuine bounded market-context receipt; no network imports.
import fs from 'node:fs';
import { evaluateIntelligence } from '../private-preview/lib/wave-intelligence.mjs';
import { WOFL } from '../private-preview/lib/wave-intelligence-policy.mjs';
export function woflReview() {
    const context = JSON.parse(fs.readFileSync(new URL('./WOFL-CONTEXT.json', import.meta.url), 'utf8'));
    if (context.mint !== WOFL || context.synthetic !== false || context.activate !== false)
        throw Error('CASE_IDENTITY');
    const unknown = evaluateIntelligence(null);
    return { ...unknown, mint: WOFL, synthetic: false, observedAt: Date.parse(context.receivedAt), sourceContext: context, signalReasons: ['A_verified_transaction_and_inventory_bundle_unavailable', 'reported_non_WSOL_quote_requires_exact_unit_and_conversion_evidence', 'market_context_cannot_verify_launch_relationships_or_withdrawal_to_sell'], dataCoverage: { valid: false, gaps: ['verified_launch_linkage', 'complete_transaction_windows', 'controlled_pool_withdrawal_rights', 'opening_and_current_inventory', 'funding_and_custody_classification', 'exact_quote_unit_verification', 'A_published_contract'], marketResponses: 1, verifiedTransactionInstructions: 0 }, evidenceConfidence: { state: 'genuine_provider_context_only', sourceGenerationTime: null, probability: null }, genuineProspectiveSamples: 0 };
}
if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1])
    console.log(JSON.stringify(woflReview(), null, 2));
