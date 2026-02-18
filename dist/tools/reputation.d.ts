/**
 * Reputation-related tool handlers.
 * - ecash_find_agents: Find agents by skill and tier
 */
import type { FormattedAgentProfile } from '../contracts/types.js';
export interface FindAgentsResult {
    agents: FormattedAgentProfile[];
    count: number;
    filters: {
        skill?: string;
        minTier?: number;
    };
}
/**
 * Find agents by skill and minimum tier.
 */
export declare function findAgents(skill?: string, minTier?: number, limit?: number): Promise<FindAgentsResult>;
/**
 * Get a single agent's profile by address.
 */
export declare function getAgentProfile(address: string): Promise<FormattedAgentProfile | null>;
//# sourceMappingURL=reputation.d.ts.map