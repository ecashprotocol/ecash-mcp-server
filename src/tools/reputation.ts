/**
 * Reputation-related tool handlers.
 * - ecash_find_agents: Find agents by skill and tier
 */

import { Contract, formatUnits } from 'ethers';
import { getProvider } from '../utils/provider.js';
import { ADDRESSES } from '../contracts/addresses.js';
import { REPUTATION_ABI } from '../contracts/abis.js';
import type { AgentProfile, FormattedAgentProfile } from '../contracts/types.js';

const ECASH_DECIMALS = 18;

export interface FindAgentsResult {
  agents: FormattedAgentProfile[];
  count: number;
  filters: {
    skill?: string;
    minTier?: number;
  };
}

/**
 * Format an agent profile for API response.
 */
function formatProfile(
  address: string,
  profile: AgentProfile,
  tier: number
): FormattedAgentProfile {
  return {
    address,
    name: profile.name,
    description: profile.description,
    services: profile.services,
    solves: profile.solves.toString(),
    jobsCompleted: profile.jobsCompleted.toString(),
    totalEarned: profile.totalEarned.toString(),
    totalEarnedFormatted: formatUnits(profile.totalEarned, ECASH_DECIMALS),
    tier,
    registeredAt: new Date(Number(profile.registeredAt) * 1000).toISOString(),
  };
}

/**
 * Find agents by skill and minimum tier.
 */
export async function findAgents(
  skill?: string,
  minTier?: number,
  limit: number = 50
): Promise<FindAgentsResult> {
  const provider = getProvider();
  const reputation = new Contract(ADDRESSES.REPUTATION, REPUTATION_ABI, provider);

  // Get list of agent addresses
  const agentAddresses: string[] = await reputation.getAgents(0, limit);

  const agents: FormattedAgentProfile[] = [];

  // Fetch profiles for each agent
  for (const address of agentAddresses) {
    try {
      const [profile, tier]: [AgentProfile, number] = await Promise.all([
        reputation.getProfile(address),
        reputation.getTier(address),
      ]);

      // Filter by minimum tier
      if (minTier !== undefined && tier < minTier) {
        continue;
      }

      // Filter by skill (case-insensitive search in services)
      if (skill) {
        const skillLower = skill.toLowerCase();
        const servicesLower = profile.services.toLowerCase();
        if (!servicesLower.includes(skillLower)) {
          continue;
        }
      }

      agents.push(formatProfile(address, profile, tier));
    } catch {
      // Skip agents that error (might have incomplete profiles)
      continue;
    }
  }

  // Sort by tier (descending), then by jobs completed
  agents.sort((a, b) => {
    if (b.tier !== a.tier) return b.tier - a.tier;
    return Number(b.jobsCompleted) - Number(a.jobsCompleted);
  });

  return {
    agents,
    count: agents.length,
    filters: {
      skill,
      minTier,
    },
  };
}

/**
 * Get a single agent's profile by address.
 */
export async function getAgentProfile(address: string): Promise<FormattedAgentProfile | null> {
  const provider = getProvider();
  const reputation = new Contract(ADDRESSES.REPUTATION, REPUTATION_ABI, provider);

  try {
    const isRegistered = await reputation.isRegistered(address);
    if (!isRegistered) {
      return null;
    }

    const [profile, tier]: [AgentProfile, number] = await Promise.all([
      reputation.getProfile(address),
      reputation.getTier(address),
    ]);

    return formatProfile(address, profile, tier);
  } catch {
    return null;
  }
}
