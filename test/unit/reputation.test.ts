/**
 * Unit tests for reputation tools (V2).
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
    it('should return list of agents from V2 enumeration', async () => {
      const { findAgents } = await import('../../src/tools/reputation.js');
      const result = await findAgents();

      expect(result.agents.length).toBeGreaterThanOrEqual(0);
      expect(mockReputation.getRegisteredAgentCount).toHaveBeenCalled();
    });

    it('should filter by skill in services array', async () => {
      const profile1 = createMockAgentProfile({ services: ['code review', 'security'] });
      const profile2 = createMockAgentProfile({ services: ['smart contracts', 'solidity'] });

      mockReputation.getAgentProfile
        .mockResolvedValueOnce(profile1)
        .mockResolvedValueOnce(profile2);

      const { findAgents } = await import('../../src/tools/reputation.js');
      const result = await findAgents('security');

      // Only agents with 'security' in services should be returned
      result.agents.forEach(agent => {
        const hasSecuritySkill = agent.services.some(s => s.toLowerCase().includes('security'));
        expect(hasSecuritySkill).toBe(true);
      });
    });

    it('should filter by minimum tier', async () => {
      mockReputation.getTier
        .mockResolvedValueOnce(BigInt(2))
        .mockResolvedValueOnce(BigInt(4));

      const { findAgents } = await import('../../src/tools/reputation.js');
      const result = await findAgents(undefined, 3);

      expect(result.filters.minTier).toBe(3);
      // Only tier 4 agent should be returned
      result.agents.forEach(agent => {
        expect(agent.tier).toBeGreaterThanOrEqual(3);
      });
    });

    it('should handle enumeration errors gracefully', async () => {
      mockReputation.getRegisteredAgentCount.mockRejectedValue(new Error('Not supported'));

      const { findAgents } = await import('../../src/tools/reputation.js');
      const result = await findAgents();

      expect(result.agents).toHaveLength(0);
      expect(result.note).toContain('enumeration not available');
    });

    it('should handle profile fetch errors gracefully', async () => {
      mockReputation.getAgentProfile.mockRejectedValue(new Error('Profile error'));

      const { findAgents } = await import('../../src/tools/reputation.js');
      const result = await findAgents();

      // Should return empty array when profiles fail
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
      expect(result?.tierName).toBe('Gold');
    });

    it('should return null when agent not registered (empty name)', async () => {
      mockReputation.getAgentProfile.mockResolvedValue({
        name: '',
        description: '',
        services: [],
        registeredAt: BigInt(0),
        active: false,
      });

      const { getAgentProfile } = await import('../../src/tools/reputation.js');
      const result = await getAgentProfile(TEST_ADDRESSES.WALLET_A);

      expect(result).toBeNull();
    });

    it('should return null on error', async () => {
      mockReputation.getAgentProfile.mockRejectedValue(new Error('Network error'));

      const { getAgentProfile } = await import('../../src/tools/reputation.js');
      const result = await getAgentProfile(TEST_ADDRESSES.WALLET_A);

      expect(result).toBeNull();
    });

    it('should include services array in profile', async () => {
      const { getAgentProfile } = await import('../../src/tools/reputation.js');
      const result = await getAgentProfile(TEST_ADDRESSES.WALLET_A);

      expect(result?.services).toBeDefined();
      expect(Array.isArray(result?.services)).toBe(true);
      expect(result?.services).toContain('code review');
    });
  });

  describe('getAgentInfo', () => {
    it('should return full agent info with stats', async () => {
      const { getAgentInfo } = await import('../../src/tools/reputation.js');
      const result = await getAgentInfo(TEST_ADDRESSES.WALLET_A);

      expect(result).not.toBeNull();
      expect(result?.mining).toBeDefined();
      expect(result?.arbitration).toBeDefined();
      expect(result?.jobs).toBeDefined();
    });

    it('should include mining stats', async () => {
      const { getAgentInfo } = await import('../../src/tools/reputation.js');
      const result = await getAgentInfo(TEST_ADDRESSES.WALLET_A);

      expect(result?.mining.solves).toBe(50);
      expect(result?.mining.tier).toBe(3);
      expect(result?.mining.tierName).toBe('Gold');
    });

    it('should include arbitration stats', async () => {
      const { getAgentInfo } = await import('../../src/tools/reputation.js');
      const result = await getAgentInfo(TEST_ADDRESSES.WALLET_A);

      expect(result?.arbitration.disputesHandled).toBe(10);
      expect(result?.arbitration.correctVotes).toBe(8);
      expect(result?.arbitration.accuracy).toBe('80.0%');
      expect(result?.arbitration.isEligible).toBe(true);
    });

    it('should include job stats', async () => {
      const { getAgentInfo } = await import('../../src/tools/reputation.js');
      const result = await getAgentInfo(TEST_ADDRESSES.WALLET_A);

      expect(result?.jobs.completed).toBe(25);
      expect(result?.jobs.posted).toBe(10);
      expect(result?.jobs.disputed).toBe(2);
    });
  });
});
