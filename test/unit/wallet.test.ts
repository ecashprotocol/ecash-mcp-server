/**
 * Unit tests for wallet tools.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TEST_ADDRESSES, TEST_VALUES } from '../setup.js';
import { createMockERC20 } from '../mocks/contracts.js';

// Mock ethers
vi.mock('ethers', async () => {
  const actual = await vi.importActual('ethers');
  return {
    ...actual,
    Contract: vi.fn(),
    getAddress: (actual as typeof import('ethers')).getAddress,
    formatUnits: (actual as typeof import('ethers')).formatUnits,
    parseUnits: (actual as typeof import('ethers')).parseUnits,
  };
});

// Mock provider
vi.mock('../../src/utils/provider.js', () => ({
  getProvider: vi.fn().mockReturnValue({}),
}));

describe('Wallet Tools', () => {
  let Contract: ReturnType<typeof vi.fn>;
  let mockERC20: ReturnType<typeof createMockERC20>;

  beforeEach(async () => {
    vi.resetModules();
    mockERC20 = createMockERC20();

    const ethers = await import('ethers');
    Contract = ethers.Contract as unknown as ReturnType<typeof vi.fn>;
    Contract.mockImplementation(() => mockERC20);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('checkBalance', () => {
    it('should return formatted balance for valid address', async () => {
      mockERC20.balanceOf.mockResolvedValue(TEST_VALUES.BALANCE_1000);

      const { checkBalance } = await import('../../src/tools/wallet.js');
      const result = await checkBalance(TEST_ADDRESSES.DEPLOYER);

      expect(result.address).toBe(TEST_ADDRESSES.DEPLOYER);
      expect(result.balance).toBe(TEST_VALUES.BALANCE_1000.toString());
      expect(result.balanceFormatted).toBe('1000.0');
      expect(result.symbol).toBe('ECASH');
    });

    it('should handle zero balance', async () => {
      mockERC20.balanceOf.mockResolvedValue(TEST_VALUES.BALANCE_0);

      const { checkBalance } = await import('../../src/tools/wallet.js');
      const result = await checkBalance(TEST_ADDRESSES.DEPLOYER);

      expect(result.balanceFormatted).toBe('0.0');
    });

    it('should throw on invalid address', async () => {
      const { checkBalance } = await import('../../src/tools/wallet.js');

      await expect(checkBalance('invalid-address')).rejects.toThrow('Invalid address format');
    });

    it('should normalize address casing', async () => {
      mockERC20.balanceOf.mockResolvedValue(TEST_VALUES.BALANCE_1000);

      const { checkBalance } = await import('../../src/tools/wallet.js');
      const lowercaseAddress = TEST_ADDRESSES.DEPLOYER.toLowerCase();
      const result = await checkBalance(lowercaseAddress);

      // getAddress normalizes to checksum
      expect(result.address).toBe(TEST_ADDRESSES.DEPLOYER);
    });
  });

  describe('sendEcash', () => {
    beforeEach(() => {
      // Mock wallet availability
      vi.mock('../../src/utils/wallet.js', () => ({
        hasWallet: vi.fn().mockReturnValue(false),
        getWallet: vi.fn(),
        getWalletError: vi.fn().mockReturnValue('ECASH_PRIVATE_KEY environment variable not set'),
      }));
    });

    it('should throw when wallet not available', async () => {
      vi.resetModules();

      // Re-mock with no wallet
      vi.doMock('../../src/utils/wallet.js', () => ({
        hasWallet: vi.fn().mockReturnValue(false),
        getWallet: vi.fn(),
        getWalletError: vi.fn().mockReturnValue('ECASH_PRIVATE_KEY environment variable not set'),
      }));

      const { sendEcash } = await import('../../src/tools/wallet.js');

      await expect(sendEcash(TEST_ADDRESSES.WALLET_B, '100')).rejects.toThrow('ECASH_PRIVATE_KEY');
    });
  });
});
