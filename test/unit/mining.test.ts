/**
 * Unit tests for mining tools.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mockPuzzle, mockMiningStats, mockSupplyStats, createMockFetch, createNoPuzzleFetch, createTimeoutFetch } from '../mocks/api.js';

// We need to mock the fetch before importing the modules
const originalFetch = global.fetch;

describe('Mining Tools', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.resetAllMocks();
  });

  describe('getPuzzle', () => {
    it('should return puzzle when available', async () => {
      global.fetch = createMockFetch({
        '/puzzles/current': mockPuzzle,
      }) as typeof fetch;

      const { getPuzzle } = await import('../../src/tools/mining.js');
      const result = await getPuzzle();

      expect(result.available).toBe(true);
      expect(result.puzzleId).toBe('42');
      expect(result.poem).toContain('cryptic verse');
      expect(result.batch).toBe(5);
      expect(result.era).toBe(2);
      expect(result.reward).toBe('1000');
    });

    it('should return unavailable when no puzzle', async () => {
      global.fetch = createNoPuzzleFetch() as typeof fetch;

      const { getPuzzle } = await import('../../src/tools/mining.js');
      const result = await getPuzzle();

      expect(result.available).toBe(false);
      expect(result.message).toContain('No puzzle currently available');
    });

    it('should handle timeout errors', async () => {
      global.fetch = createTimeoutFetch() as typeof fetch;

      const { getPuzzle } = await import('../../src/tools/mining.js');

      await expect(getPuzzle()).rejects.toThrow('timed out');
    });
  });

  describe('getMiningStatus', () => {
    it('should return combined stats and supply', async () => {
      global.fetch = createMockFetch({
        '/stats': mockMiningStats,
        '/supply': mockSupplyStats,
      }) as typeof fetch;

      const { getMiningStatus } = await import('../../src/tools/mining.js');
      const result = await getMiningStatus();

      expect(result.totalSolved).toBe(100);
      expect(result.totalPuzzles).toBe(200);
      expect(result.currentBatch).toBe(5);
      expect(result.era).toBe(2);
      expect(result.nextReward).toBe('1000');
      expect(result.totalBurned).toBe('500000');
      expect(result.circulatingSupply).toBe('20500000');
    });

    it('should handle API errors gracefully', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      }) as unknown as typeof fetch;

      const { getMiningStatus } = await import('../../src/tools/mining.js');

      await expect(getMiningStatus()).rejects.toThrow('Failed to fetch');
    });
  });
});
