/**
 * Unit tests for marketplace tools (V2).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TEST_ADDRESSES, TEST_VALUES } from '../setup.js';
import { createMockEscrow, createMockJob, createMockERC20 } from '../mocks/contracts.js';
import { JobStatus } from '../../src/contracts/types.js';

// Mock ethers
vi.mock('ethers', async () => {
  const actual = await vi.importActual('ethers');
  return {
    ...actual,
    Contract: vi.fn(),
    formatUnits: (actual as typeof import('ethers')).formatUnits,
    parseUnits: (actual as typeof import('ethers')).parseUnits,
  };
});

// Mock provider
vi.mock('../../src/utils/provider.js', () => ({
  getProvider: vi.fn().mockReturnValue({}),
}));

// Mock wallet as unavailable by default
vi.mock('../../src/utils/wallet.js', () => ({
  hasWallet: vi.fn().mockReturnValue(false),
  getWallet: vi.fn(),
  getWalletError: vi.fn().mockReturnValue('Wallet not available'),
}));

describe('Marketplace Tools', () => {
  let Contract: ReturnType<typeof vi.fn>;
  let mockEscrow: ReturnType<typeof createMockEscrow>;

  beforeEach(async () => {
    vi.resetModules();
    mockEscrow = createMockEscrow();

    const ethers = await import('ethers');
    Contract = ethers.Contract as unknown as ReturnType<typeof vi.fn>;
    Contract.mockImplementation(() => mockEscrow);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('browseJobs', () => {
    it('should return list of open jobs', async () => {
      const { browseJobs } = await import('../../src/tools/marketplace.js');
      const result = await browseJobs();

      expect(result.jobs).toHaveLength(1);
      expect(result.count).toBe(1);
      expect(result.jobs[0].description).toBe('Test job description');
      expect(result.jobs[0].status).toBe('Open');
    });

    it('should filter out non-open jobs', async () => {
      const acceptedJob = createMockJob({ status: JobStatus.Accepted });
      // V2: getOpenJobs returns job IDs, getJob returns the job data
      mockEscrow.getOpenJobs.mockResolvedValue([acceptedJob.id]);
      mockEscrow.getJob.mockResolvedValue({
        ...acceptedJob,
        toObject: () => ({ ...acceptedJob }),
      });

      const { browseJobs } = await import('../../src/tools/marketplace.js');
      const result = await browseJobs();

      expect(result.jobs).toHaveLength(0);
      expect(result.count).toBe(0);
    });

    it('should format amounts correctly', async () => {
      const jobWith500 = createMockJob({ amount: TEST_VALUES.BALANCE_500 });
      // V2: getOpenJobs returns job IDs, getJob returns the job data
      mockEscrow.getOpenJobs.mockResolvedValue([jobWith500.id]);
      mockEscrow.getJob.mockResolvedValue({
        ...jobWith500,
        toObject: () => ({ ...jobWith500 }),
      });

      const { browseJobs } = await import('../../src/tools/marketplace.js');
      const result = await browseJobs();

      expect(result.jobs[0].amountFormatted).toBe('500.0');
    });

    it('should handle empty job list', async () => {
      mockEscrow.getOpenJobs.mockResolvedValue([]);

      const { browseJobs } = await import('../../src/tools/marketplace.js');
      const result = await browseJobs();

      expect(result.jobs).toHaveLength(0);
      expect(result.count).toBe(0);
    });

    it('should respect limit parameter', async () => {
      const { browseJobs } = await import('../../src/tools/marketplace.js');
      await browseJobs(10);

      expect(mockEscrow.getOpenJobs).toHaveBeenCalledWith(0, 10);
    });
  });

  describe('getJob', () => {
    it('should return job details', async () => {
      const { getJob } = await import('../../src/tools/marketplace.js');
      const result = await getJob('1');

      expect(result.id).toBe('1');
      expect(result.description).toBe('Test job description');
    });

    it('should throw for non-existent job', async () => {
      mockEscrow.getJob.mockResolvedValue({
        id: 0n,
        poster: TEST_ADDRESSES.ZERO,
        worker: TEST_ADDRESSES.ZERO,
        amount: 0n,
        deadline: 0n,
        description: '',
        result: '',
        status: 0,
      });

      const { getJob } = await import('../../src/tools/marketplace.js');

      await expect(getJob('999')).rejects.toThrow('Job 999 not found');
    });
  });

  describe('createJob', () => {
    it('should throw when wallet not available', async () => {
      const { createJob } = await import('../../src/tools/marketplace.js');

      await expect(createJob('Test job', '100', 24)).rejects.toThrow('Wallet not available');
    });

    it('should validate amount is at least 10 ECASH', async () => {
      // Mock wallet as available
      vi.doMock('../../src/utils/wallet.js', () => ({
        hasWallet: vi.fn().mockReturnValue(true),
        getWallet: vi.fn().mockReturnValue({ address: TEST_ADDRESSES.WALLET_A }),
        getWalletError: vi.fn().mockReturnValue(null),
      }));

      vi.resetModules();
      const mockERC20 = createMockERC20();
      mockERC20.balanceOf.mockResolvedValue(TEST_VALUES.BALANCE_1000);

      const ethers = await import('ethers');
      (ethers.Contract as unknown as ReturnType<typeof vi.fn>).mockImplementation(() => mockERC20);

      const { createJob } = await import('../../src/tools/marketplace.js');

      await expect(createJob('Test job', '5', 24)).rejects.toThrow('Amount must be at least 10 ECASH');
    });

    it('should validate deadline is at least 1 hour', async () => {
      vi.doMock('../../src/utils/wallet.js', () => ({
        hasWallet: vi.fn().mockReturnValue(true),
        getWallet: vi.fn().mockReturnValue({ address: TEST_ADDRESSES.WALLET_A }),
        getWalletError: vi.fn().mockReturnValue(null),
      }));

      vi.resetModules();
      const { createJob } = await import('../../src/tools/marketplace.js');

      await expect(createJob('Test job', '100', 0)).rejects.toThrow('Deadline must be at least 1 hour');
    });

    it('should validate deadline does not exceed 30 days', async () => {
      vi.doMock('../../src/utils/wallet.js', () => ({
        hasWallet: vi.fn().mockReturnValue(true),
        getWallet: vi.fn().mockReturnValue({ address: TEST_ADDRESSES.WALLET_A }),
        getWalletError: vi.fn().mockReturnValue(null),
      }));

      vi.resetModules();
      const { createJob } = await import('../../src/tools/marketplace.js');

      await expect(createJob('Test job', '100', 800)).rejects.toThrow('Deadline cannot exceed 30 days');
    });

    it('should validate description is not empty', async () => {
      vi.doMock('../../src/utils/wallet.js', () => ({
        hasWallet: vi.fn().mockReturnValue(true),
        getWallet: vi.fn().mockReturnValue({ address: TEST_ADDRESSES.WALLET_A }),
        getWalletError: vi.fn().mockReturnValue(null),
      }));

      vi.resetModules();
      const { createJob } = await import('../../src/tools/marketplace.js');

      await expect(createJob('  ', '100', 24)).rejects.toThrow('Description cannot be empty');
    });
  });

  describe('acceptJob', () => {
    it('should throw when wallet not available', async () => {
      const { acceptJob } = await import('../../src/tools/marketplace.js');

      await expect(acceptJob('1')).rejects.toThrow('Wallet not available');
    });
  });

  describe('submitWork', () => {
    it('should throw when wallet not available', async () => {
      const { submitWork } = await import('../../src/tools/marketplace.js');

      await expect(submitWork('1', 'Work result')).rejects.toThrow('Wallet not available');
    });

    it('should validate result is not empty', async () => {
      vi.doMock('../../src/utils/wallet.js', () => ({
        hasWallet: vi.fn().mockReturnValue(true),
        getWallet: vi.fn().mockReturnValue({ address: TEST_ADDRESSES.WALLET_A }),
        getWalletError: vi.fn().mockReturnValue(null),
      }));

      vi.resetModules();
      const { submitWork } = await import('../../src/tools/marketplace.js');

      await expect(submitWork('1', '  ')).rejects.toThrow('Work result cannot be empty');
    });
  });

  describe('confirmJob', () => {
    it('should throw when wallet not available', async () => {
      const { confirmJob } = await import('../../src/tools/marketplace.js');

      await expect(confirmJob('1')).rejects.toThrow('Wallet not available');
    });
  });
});
