/**
 * Wallet management utilities.
 */

import { Wallet } from 'ethers';
import { getProvider } from './provider.js';

let walletInstance: Wallet | null = null;
let walletError: string | null = null;

/**
 * Initialize wallet from environment variable.
 * Call this once at startup.
 */
export function initializeWallet(): void {
  const privateKey = process.env.ECASH_PRIVATE_KEY;

  if (!privateKey) {
    walletError = 'ECASH_PRIVATE_KEY environment variable not set. Write operations will be unavailable.';
    return;
  }

  try {
    const provider = getProvider();
    walletInstance = new Wallet(privateKey, provider);
  } catch (error) {
    walletError = `Invalid private key format: ${error instanceof Error ? error.message : 'Unknown error'}`;
  }
}

/**
 * Check if wallet is available for write operations.
 */
export function hasWallet(): boolean {
  return walletInstance !== null;
}

/**
 * Get the wallet instance.
 * Throws an error if wallet is not available.
 */
export function getWallet(): Wallet {
  if (!walletInstance) {
    throw new Error(walletError || 'Wallet not initialized. Call initializeWallet() first.');
  }
  return walletInstance;
}

/**
 * Get wallet address if available, null otherwise.
 */
export function getWalletAddress(): string | null {
  return walletInstance?.address ?? null;
}

/**
 * Get the wallet error message if any.
 */
export function getWalletError(): string | null {
  return walletError;
}

/**
 * Reset wallet instance (useful for testing).
 */
export function resetWallet(): void {
  walletInstance = null;
  walletError = null;
}
