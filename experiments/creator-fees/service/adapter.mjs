// Narrow service boundary around ORACLE's exact reviewed decoder. No decoding edits.
import { decode, relay } from '../live/lookup.mjs';
import { derivePumpAddresses } from '../adapters.mjs';
import { PublicKey } from '@solana/web3.js';
import { isMint, validateAllocation } from '../contract.mjs';
import { DECODER, need } from './policy.mjs';

export const baseKeys = mint => {
  const ids = derivePumpAddresses(PublicKey, mint);
  return [mint, ids.config, ids.curve, ids.pool, ids.bondingVault, ids.swapVault];
};
export function coinIdentity(coin, mint) {
  return coin?.chainId === 101 && coin.address === mint && isMint(coin?.config?.idBase58) &&
    isMint(coin.creatorAddress) && Array.isArray(coin.config.beneficiaries) && coin.config.beneficiaries.length <= 10;
}
export const relayKey = (mint, coin) => relay(mint, coin.config.idBase58).address;
export function charityId(coin) {
  const id = coin?.config?.beneficiaries?.[0]?.id;
  return typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id) ? id : null;
}
const decimal = s => typeof s === 'string' && /^\d{1,30}(?:\.\d{1,9})?$/.test(s) ? s : null;
const label = s => typeof s === 'string' && s.length <= 160 && !/[\x00-\x1f\x7f<>]/.test(s) ? s : null;
export function adapt(mint, raw) {
  const d = decode(mint, raw.accounts, raw.rent, raw.blockTime, raw.coin, raw.charity);
  need(d.mint === mint && Number.isSafeInteger(d.slot) && d.slot > 0 && validateAllocation(d.recipients), 'DECODE_UNSUPPORTED');
  const beneficiary = d.beneficiary;
  // Never spread provider or decoder objects into the public response.
  return {
    decoder: DECODER, normalizedContract: 'PENDING_A_EXACT_CONTRACT',
    blockchain: {
      mint, slot: d.slot, commitment: 'finalized', blockTime: d.blockTime,
      recipients: d.recipients.map(r => ({ address: r.address, bps: r.bps })),
      adminRevoked: d.adminRevoked === true,
      nativeClaimableSol: decimal(d.sol), wrappedClaimableWsol: decimal(d.wrapped),
      relay: beneficiary ? { address: beneficiary.address, configuration: beneficiary.config,
        allocationBps: beneficiary.bps, distributedSolCounter: decimal(beneficiary.total), lastEventAt: beneficiary.last } : null,
      scope: 'Current supported Pump V2 routing and balances; not lifetime fees or beneficiary bank receipt',
    },
    donate: {
      attribution: 'donate.gg_provider_reported', chainBinding: beneficiary ? 'matched_current_relay' : 'unverified',
      beneficiary: beneficiary ? { id: charityId(raw.coin), name: label(beneficiary.name), registration: label(beneficiary.ein) } : null,
      reportedNetSettledUsd: beneficiary ? decimal(beneficiary.net) : null,
      reportedSettlementCount: beneficiary && Number.isSafeInteger(beneficiary.count) && beneficiary.count >= 0 ? beneficiary.count : null,
      bankReceiptVerified: false, endorsementVerified: false, sourceGeneratedAt: null,
    },
  };
}
