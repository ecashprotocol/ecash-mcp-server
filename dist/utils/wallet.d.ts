/**
 * Wallet management utilities.
 */
import { Wallet } from 'ethers';
/**
 * Initialize wallet from environment variable.
 * Call this once at startup.
 */
export declare function initializeWallet(): void;
/**
 * Check if wallet is available for write operations.
 */
export declare function hasWallet(): boolean;
/**
 * Get the wallet instance.
 * Throws an error if wallet is not available.
 */
export declare function getWallet(): Wallet;
/**
 * Get wallet address if available, null otherwise.
 */
export declare function getWalletAddress(): string | null;
/**
 * Get the wallet error message if any.
 */
export declare function getWalletError(): string | null;
/**
 * Reset wallet instance (useful for testing).
 */
export declare function resetWallet(): void;
//# sourceMappingURL=wallet.d.ts.map