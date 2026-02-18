/**
 * Unit tests for reputation tools.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TEST_ADDRESSES } from '../setup.js';
import { createMockReputation, createMockAgentProfile } from '../mocks/contracts.js';

// Mock ethers
vi.mock('ethers', async () => {
  const actual = await vi.importActual('ethers');
  return {
    ...actual,
    Contract: vi.fn(),
    formatUnits: (actual as typeof import('ethers')).formatUnits,
  };
});

// Mock provider
vi.mock('../../src/utils/provider.js', () => ({
  getProvider: vi.fn().mockReturnValue({}),
}));

describe('Reputation Tools', () => {
  let Contract: ReturnType<typeof vi.fn>;
  let mockReputation: ReturnType<typeof createMockReputation>;

  beforeEach(async () => {
    vi.resetModules();
    mockReputation = createMockReputation();

    const ethers = await import('ethers');
    Contract = ethers.Contract as unknown as ReturnType<typeof vi.fn>;
    Contract.mockImplementation(() => mockReputation);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('findAgents', () => {
    it('should return list of agents', async () => {
      const { findAgents } = await import('../../src/tools/reputation.js');
      const result = await findAgents();

      expect(result.agents.length).toBeGreaterThan(0);
      expect(result.count).toBeGreaterThan(0);
    });

    it('should filter by skill', async () => {
      const profile1 = createMockAgentProfile({ services: 'code review, security' });
      const profile2 = createMockAgentProfile({ services: 'smart contracts, solidity' });

      mockReputation.getProfile
        .mockResolvedValueOnce(profile1)
        .mockResolvedValueOnce(profile2);

      const { findAgents } = await import('../../src/tools/reputation.js');
      const result = await findAgents('security');

      expect(result.filters.skill).toBe('security');
      // Should only return the agent with 'security' in services
      const securityAgents = result.agents.filter(a => a.services.includes('security'));
      expect(securityAgents.length).toBe(result.count);
    });

    it('should filter by minimum tier', async () => {
      mockReputation.getTier
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(4);

      const { findAgents } = await import('../../src/tools/reputation.js');
      const result = await findAgents(undefined, 3);

      expect(result.filters.minTier).toBe(3);
      // Only tier 4 agent should be returned
      result.agents.forEach(agent => {
        expect(agent.tier).toBeGreaterThanOrEqual(3);
      });
    });

    it('should handle empty agent list', async () => {
      mockReputation.getAgents.mockResolvedValue([]);

      const { findAgents } = await import('../../src/tools/reputation.js');
      const result = await findAgents();

      expect(result.agents).toHaveLength(0);
      expect(result.count).toBe(0);
    });

    it('should sort by tier descending', async () => {
      const profile = createMockAgentProfile();
      mockReputation.getProfile.mockResolvedValue(profile);
      mockReputation.getTier
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(5);

      const { findAgents } = await import('../../src/tools/reputation.js');
      const result = await findAgents();

      if (result.agents.length >= 2) {
        expect(result.agents[0].tier).toBeGreaterThanOrEqual(result.agents[1].tier);
      }
    });

    it('should respect limit parameter', async () => {
      const { findAgents } = await import('../../src/tools/reputation.js');
      await findAgents(undefined, undefined, 10);

      expect(mockReputation.getAgents).toHaveBeenCalledWith(0, 10);
    });

    it('should handle profile fetch errors gracefully', async () => {
      mockReputation.getProfile.mockRejectedValue(new Error('Profile error'));

      const { findAgents } = await import('../../src/tools/reputation.js');
      const result = await findAgents();

      // Should return empty array when all profiles fail
      expect(result.agents).toHaveLength(0);
    });
  });

  describe('getAgentProfile', () => {
    it('should return agent profile when registered', async () => {
      const { getAgentProfile } = await import('../../src/tools/reputation.js');
      const result = await getAgentProfile(TEST_ADDRESSES.WALLET_A);

      expect(result).not.toBeNull();
      expect(result?.name).toBe('Test Agent');
      expect(result?.tier).toBe(3);
    });

    it('should return null when agent not registered', async () => {
      mockReputation.isRegistered.mockResolvedValue(false);

      const { getAgentProfile } = await import('../../src/tools/reputation.js');
      const result = await getAgentProfile(TEST_ADDRESSES.WALLET_A);

      expect(result).toBeNull();
    });

    it('should return null on error', async () => {
      mockReputation.isRegistered.mockRejectedValue(new Error('Network error'));

      const { getAgentProfile } = await import('../../src/tools/reputation.js');
      const result = await getAgentProfile(TEST_ADDRESSES.WALLET_A);

      expect(result).toBeNull();
    });

    it('should format totalEarned correctly', async () => {
      const { getAgentProfile } = await import('../../src/tools/reputation.js');
      const result = await getAgentProfile(TEST_ADDRESSES.WALLET_A);

      expect(result?.totalEarnedFormatted).toBe('10000.0');
    });
  });
});
