export const VERSION = 'wallet-intelligence-b/1';
export const INPUT = 'wallet-history-b/1';
export const RESEARCH_WALLET = 'BwRFwsE1bURRcLwdQbo9M7A1GRTUgkAswXHo7EeH7pFx';
export const STONK = '6GmAFSYs4gk3FDao5FzzySQpPZaWsa4rUJHacpMpUNgx';
export const WSOL = 'So11111111111111111111111111111111111111112';
export const NATIVE = 'NATIVE_SOL';
export const PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
export const PROGRAM_2022 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
export const POLICY = Object.freeze({
    version: VERSION, accounting: 'FIFO_flat_to_flat', usdScale: 12,
    feeAllocation: 'equal_normalized_swaps_in_successful_transaction',
    priceLagMs: 60000, windows: Object.freeze([30, 50, 100]),
    removeTopWinners: Object.freeze([1, 3, 5]),
    sizeBucketsUsd: Object.freeze([100, 500]),
    convergenceWindowMs: 900000, convergenceRetentionNumerator: 7,
    convergenceRetentionDenominator: 10, matchClockMs: 300000,
    matchDrawdown: .1, matchRatio: 2, maxCases: 100, maxWallets: 20,
    maxBytes: 16000000, maxTransactions: 2000, maxActions: 8,
    maxAccounts: 1000, maxAssets: 1000, maxReceipts: 12000,
    maxPanelTransactions: 20000, sourceAdapter: 'A_CONTRACT_PENDING',
});
