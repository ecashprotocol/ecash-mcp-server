/**
 * Wallet-related tool handlers.
 * - ecash_check_balance: Check ECASH balance for an address
 * - ecash_send: Send ECASH to another address
 */
export interface BalanceResult {
    address: string;
    balance: string;
    balanceFormatted: string;
    symbol: string;
}
export interface SendResult {
    success: boolean;
    txHash: string;
    from: string;
    to: string;
    amount: string;
    amountFormatted: string;
    blockNumber: number;
}
/**
 * Check ECASH balance for an address.
 */
export declare function checkBalance(address: string): Promise<BalanceResult>;
/**
 * Send ECASH to another address.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export declare function sendEcash(to: string, amount: string): Promise<SendResult>;
//# sourceMappingURL=wallet.d.ts.map