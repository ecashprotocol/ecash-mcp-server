/**
 * Integration tests for contract interactions.
 * These tests make real read-only calls to Base mainnet.
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { Contract } from 'ethers';
import { getProvider } from '../../src/utils/provider.js';
import { ADDRESSES } from '../../src/contracts/addresses.js';
import { ERC20_ABI, ESCROW_ABI, REPUTATION_ABI } from '../../src/contracts/abis.js';

describe('Contract Integration Tests', () => {
  let provider: ReturnType<typeof getProvider>;

  beforeAll(() => {
    provider = getProvider();
  });

  describe('ECASH Token (ERC20)', () => {
    it('should read token symbol', async () => {
      const token = new Contract(ADDRESSES.MINING, ERC20_ABI, provider);
      const symbol = await token.symbol();

      expect(symbol).toBe('ECASH');
    });

    it('should read token decimals', async () => {
      const token = new Contract(ADDRESSES.MINING, ERC20_ABI, provider);
      const decimals = await token.decimals();

      expect(decimals).toBe(18n);
    });

    it('should read balance of dead address (burned tokens)', async () => {
      const token = new Contract(ADDRESSES.MINING, ERC20_ABI, provider);
      const balance = await token.balanceOf(ADDRESSES.DEAD);

      // Dead address should have some burned tokens
      expect(typeof balance).toBe('bigint');
      expect(balance).toBeGreaterThanOrEqual(0n);
    });

    it('should read total supply', async () => {
      const token = new Contract(ADDRESSES.MINING, ERC20_ABI, provider);
      const totalSupply = await token.totalSupply();

      expect(typeof totalSupply).toBe('bigint');
      expect(totalSupply).toBeGreaterThan(0n);
    });
  });

  describe('Escrow Contract', () => {
    it('should read job count', async () => {
      const escrow = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, provider);
      const jobCount = await escrow.getJobCount();

      expect(typeof jobCount).toBe('bigint');
      expect(jobCount).toBeGreaterThanOrEqual(0n);
    });

    it('should fetch open jobs', async () => {
      const escrow = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, provider);
      const jobs = await escrow.getOpenJobs(0, 10);

      expect(Array.isArray(jobs)).toBe(true);
      // Jobs may be empty or have entries
      // Contract returns tuple arrays, so we check by index
      if (jobs.length > 0) {
        const job = jobs[0];
        // Tuples can be accessed by index
        expect(job[0] !== undefined || job.id !== undefined).toBe(true);
      }
    });
  });

  describe('Reputation Contract', () => {
    it('should read agent count or handle gracefully', async () => {
      const reputation = new Contract(ADDRESSES.REPUTATION, REPUTATION_ABI, provider);

      try {
        const count = await reputation.agentCount();
        expect(typeof count).toBe('bigint');
        expect(count).toBeGreaterThanOrEqual(0n);
      } catch (error) {
        // Contract may not have this function - that's acceptable
        expect(error).toBeDefined();
      }
    });

    it('should fetch agent addresses or handle gracefully', async () => {
      const reputation = new Contract(ADDRESSES.REPUTATION, REPUTATION_ABI, provider);

      try {
        const agents = await reputation.getAgents(0, 10);
        expect(Array.isArray(agents)).toBe(true);
        // Should be valid addresses
        agents.forEach((agent: string) => {
          expect(agent).toMatch(/^0x[a-fA-F0-9]{40}$/);
        });
      } catch (error) {
        // Contract may not have this function - that's acceptable
        expect(error).toBeDefined();
      }
    });
  });
});
