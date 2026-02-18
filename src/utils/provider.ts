/**
 * Singleton ethers provider for Base mainnet.
 * Avoids creating multiple connections.
 */

import { JsonRpcProvider } from 'ethers';
import { RPC_URL, CHAIN_ID } from '../contracts/addresses.js';

let providerInstance: JsonRpcProvider | null = null;

/**
 * Get the singleton provider instance.
 * Creates a new provider on first call, reuses on subsequent calls.
 */
export function getProvider(): JsonRpcProvider {
  if (!providerInstance) {
    providerInstance = new JsonRpcProvider(RPC_URL, CHAIN_ID, {
      staticNetwork: true,
    });
  }
  return providerInstance;
}

/**
 * Reset the provider instance (useful for testing).
 */
export function resetProvider(): void {
  providerInstance = null;
}
