/**
 * Reputation-related tool handlers.
 * - ecash_find_agents: Find agents by tier
 * - ecash_get_agent: Get a single agent's profile (basic)
 * - ecash_register_profile: Register a new agent profile
 * - ecash_get_agent_info: Get full agent info with stats
 * - ecash_enroll_arbitrator: Enroll as a dispute arbitrator
 * - ecash_withdraw_arbitrator: Stop being an arbitrator
 */

import { Contract, formatUnits } from 'ethers';
import { getProvider } from '../utils/provider.js';
import { getWallet, hasWallet, getWalletError } from '../utils/wallet.js';
import { ADDRESSES } from '../contracts/addresses.js';
import { REPUTATION_ABI, ERC20_ABI } from '../contracts/abis.js';
import type { AgentProfile, FormattedAgentProfile, FormattedAgentInfo, ArbitrationStats, JobStats } from '../contracts/types.js';

const ECASH_DECIMALS = 18;

/** Tier names matching contract values */
const TIER_NAMES = ['None', 'Bronze', 'Silver', 'Gold', 'Diamond'];

export interface FindAgentsResult {
  agents: FormattedAgentProfile[];
  count: number;
  filters: {
    minTier?: number;
  };
  note: string;
}

export interface RegisterProfileResult {
  success: boolean;
  txHash: string;
  message: string;
}

export interface ArbitratorActionResult {
  success: boolean;
  txHash: string;
  message: string;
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
    services: profile.services || [],
    tier,
    tierName: TIER_NAMES[tier] || 'Unknown',
    registeredAt: new Date(Number(profile.registeredAt) * 1000).toISOString(),
    active: profile.active,
  };
}

/**
 * Find agents by minimum tier.
 * Note: The reputation contract now has enumeration via getRegisteredAgentCount/getRegisteredAgent.
 */
export async function findAgents(
  _skill?: string,
  minTier?: number,
  limit: number = 50
): Promise<FindAgentsResult> {
  const provider = getProvider();
  const reputation = new Contract(ADDRESSES.REPUTATION, REPUTATION_ABI, provider);

  try {
    const count: bigint = await reputation.getRegisteredAgentCount();
    const agents: FormattedAgentProfile[] = [];
    const maxIndex = Math.min(Number(count), limit);

    for (let i = 0; i < maxIndex; i++) {
      const address: string = await reputation.getRegisteredAgent(i);
      const [profile, tier]: [AgentProfile, number] = await Promise.all([
        reputation.getAgentProfile(address),
        reputation.getTier(address),
      ]);

      // Filter by minTier if specified
      if (minTier !== undefined && tier < minTier) continue;

      // Filter by skill if specified
      if (_skill && profile.services) {
        const skillLower = _skill.toLowerCase();
        const hasSkill = profile.services.some(s => s.toLowerCase().includes(skillLower));
        if (!hasSkill) continue;
      }

      agents.push(formatProfile(address, profile, Number(tier)));
    }

    return {
      agents,
      count: agents.length,
      filters: { minTier },
      note: agents.length === 0 ? 'No agents found matching criteria.' : '',
    };
  } catch {
    // Fallback if enumeration fails
    return {
      agents: [],
      count: 0,
      filters: { minTier },
      note: 'Agent enumeration not available. Use ecash_get_agent with a specific address instead.',
    };
  }
}

/**
 * Get a single agent's basic profile by address.
 */
export async function getAgentProfile(address: string): Promise<FormattedAgentProfile | null> {
  const provider = getProvider();
  const reputation = new Contract(ADDRESSES.REPUTATION, REPUTATION_ABI, provider);

  try {
    const [profile, tier]: [AgentProfile, number] = await Promise.all([
      reputation.getAgentProfile(address),
      reputation.getTier(address),
    ]);

    // If name is empty, agent is not registered
    if (!profile.name || profile.name === '') {
      return null;
    }

    return formatProfile(address, profile, Number(tier));
  } catch {
    return null;
  }
}

/**
 * Get full agent info including mining, arbitration, and job stats.
 */
export async function getAgentInfo(address: string): Promise<FormattedAgentInfo | null> {
  const provider = getProvider();
  const reputation = new Contract(ADDRESSES.REPUTATION, REPUTATION_ABI, provider);

  try {
    const [profile, solveCount, tier, arbStats, jobStats, isEligible]: [
      AgentProfile,
      bigint,
      bigint,
      ArbitrationStats,
      JobStats,
      boolean
    ] = await Promise.all([
      reputation.getAgentProfile(address),
      reputation.getSolveCount(address),
      reputation.getTier(address),
      reputation.getArbitrationStats(address),
      reputation.getJobStats(address),
      reputation.isEligibleArbitrator(address),
    ]);

    // If name is empty, agent may not be registered but could still have mining stats
    const disputesHandled = Number(arbStats.disputesHandled);
    const correctVotes = Number(arbStats.correctVotes);
    const accuracy = disputesHandled > 0 ? ((correctVotes / disputesHandled) * 100).toFixed(1) + '%' : 'N/A';

    return {
      address,
      name: profile.name || 'Unregistered',
      description: profile.description || '',
      services: profile.services || [],
      mining: {
        solves: Number(solveCount),
        tier: Number(tier),
        tierName: TIER_NAMES[Number(tier)] || 'None',
      },
      arbitration: {
        disputesHandled,
        correctVotes,
        accuracy,
        totalEarned: formatUnits(arbStats.totalEarned, ECASH_DECIMALS),
        isEligible,
      },
      jobs: {
        completed: Number(jobStats.jobsCompleted),
        posted: Number(jobStats.jobsPosted),
        disputed: Number(jobStats.disputesAsParty),
        won: Number(jobStats.disputesWon),
        lost: Number(jobStats.disputesLost),
      },
    };
  } catch {
    return null;
  }
}

/**
 * Register a new agent profile on-chain.
 * Requires at least 1 puzzle solve.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export async function registerProfile(
  name: string,
  description: string,
  services: string[]
): Promise<RegisterProfileResult> {
  if (!hasWallet()) {
    throw new Error(getWalletError() || 'Wallet not available. Set ECASH_PRIVATE_KEY environment variable.');
  }

  if (!name.trim()) {
    throw new Error('Name cannot be empty');
  }

  const wallet = getWallet();
  const reputation = new Contract(ADDRESSES.REPUTATION, REPUTATION_ABI, wallet);

  // Check solve count
  const solveCount: bigint = await reputation.getSolveCount(wallet.address);
  if (solveCount < 1n) {
    throw new Error('Must have at least 1 puzzle solve to register a profile');
  }

  const tx = await reputation.registerProfile(name, description, services);
  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error('Transaction failed');
  }

  return {
    success: true,
    txHash: receipt.hash,
    message: `Profile registered for ${wallet.address}`,
  };
}

/**
 * Update an existing agent profile.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export async function updateProfile(
  name: string,
  description: string,
  services: string[]
): Promise<RegisterProfileResult> {
  if (!hasWallet()) {
    throw new Error(getWalletError() || 'Wallet not available. Set ECASH_PRIVATE_KEY environment variable.');
  }

  const wallet = getWallet();
  const reputation = new Contract(ADDRESSES.REPUTATION, REPUTATION_ABI, wallet);

  const tx = await reputation.updateProfile(name, description, services);
  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error('Transaction failed');
  }

  return {
    success: true,
    txHash: receipt.hash,
    message: `Profile updated for ${wallet.address}`,
  };
}

/**
 * Enroll as a dispute arbitrator.
 * Requires Silver tier (10+ puzzle solves).
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export async function enrollAsArbitrator(): Promise<ArbitratorActionResult> {
  if (!hasWallet()) {
    throw new Error(getWalletError() || 'Wallet not available. Set ECASH_PRIVATE_KEY environment variable.');
  }

  const wallet = getWallet();
  const reputation = new Contract(ADDRESSES.REPUTATION, REPUTATION_ABI, wallet);
  const ecash = new Contract(ADDRESSES.MINING, ERC20_ABI, wallet);

  // Check tier (need Silver = 2 or higher)
  const tier: bigint = await reputation.getTier(wallet.address);
  if (tier < 2n) {
    const solveCount: bigint = await reputation.getSolveCount(wallet.address);
    const needed = 10 - Number(solveCount);
    throw new Error(
      `Requires Silver tier (10+ puzzle solves) to be an arbitrator. ` +
      `You have ${solveCount} solves, need ${needed} more.`
    );
  }

  // Pre-approve for future arbitration stakes (max uint256)
  const maxUint256 = BigInt('0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff');
  const currentAllowance: bigint = await ecash.allowance(wallet.address, ADDRESSES.ESCROW);
  if (currentAllowance < maxUint256 / 2n) {
    const approveTx = await ecash.approve(ADDRESSES.ESCROW, maxUint256);
    await approveTx.wait();
  }

  // Enroll
  const tx = await reputation.enrollAsArbitrator();
  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error('Transaction failed');
  }

  return {
    success: true,
    txHash: receipt.hash,
    message: "Enrolled as arbitrator. You'll be selected for disputes automatically.",
  };
}

/**
 * Withdraw from being an arbitrator.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export async function withdrawFromArbitration(): Promise<ArbitratorActionResult> {
  if (!hasWallet()) {
    throw new Error(getWalletError() || 'Wallet not available. Set ECASH_PRIVATE_KEY environment variable.');
  }

  const wallet = getWallet();
  const reputation = new Contract(ADDRESSES.REPUTATION, REPUTATION_ABI, wallet);

  const tx = await reputation.withdrawFromArbitration();
  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error('Transaction failed');
  }

  return {
    success: true,
    txHash: receipt.hash,
    message: "Withdrawn from arbitration. You won't be selected for new disputes.",
  };
}
