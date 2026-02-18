/**
 * Singleton ethers provider for Base mainnet.
 * Avoids creating multiple connections.
 */
import { JsonRpcProvider } from 'ethers';
/**
 * Get the singleton provider instance.
 * Creates a new provider on first call, reuses on subsequent calls.
 */
export declare function getProvider(): JsonRpcProvider;
/**
 * Reset the provider instance (useful for testing).
 */
export declare function resetProvider(): void;
//# sourceMappingURL=provider.d.ts.map