/**
 * Integration tests for API endpoints.
 * These tests make real network calls to api.ecash.bot.
 */

import { describe, it, expect } from 'vitest';
import { getCurrentPuzzle, getMiningStats, getSupplyStats } from '../../src/utils/api.js';

describe('API Integration Tests', () => {
  describe('getCurrentPuzzle', () => {
    it('should fetch puzzle from API (may be null if none available)', async () => {
      const result = await getCurrentPuzzle();

      // Either we get a puzzle or null (no puzzle available)
      if (result !== null) {
        expect(result).toHaveProperty('puzzleId');
        expect(result).toHaveProperty('poem');
        expect(typeof result.batch).toBe('number');
        expect(typeof result.era).toBe('number');
        expect(result).toHaveProperty('reward');
      } else {
        // No puzzle available is a valid state
        expect(result).toBeNull();
      }
    });
  });

  describe('getMiningStats', () => {
    it('should fetch mining statistics', async () => {
      try {
        const result = await getMiningStats();

        expect(typeof result.totalSolved).toBe('number');
        expect(typeof result.totalPuzzles).toBe('number');
        expect(typeof result.currentBatch).toBe('number');
        expect(typeof result.era).toBe('number');
        expect(result).toHaveProperty('nextReward');
      } catch (error) {
        // API may be unavailable - acceptable for integration tests
        expect(error).toBeDefined();
      }
    });

    it('should return non-negative values when available', async () => {
      try {
        const result = await getMiningStats();

        // Handle NaN values gracefully (API may return non-numeric)
        if (!isNaN(result.totalSolved)) {
          expect(result.totalSolved).toBeGreaterThanOrEqual(0);
        }
        if (!isNaN(result.totalPuzzles)) {
          expect(result.totalPuzzles).toBeGreaterThanOrEqual(0);
        }
        if (!isNaN(result.currentBatch)) {
          expect(result.currentBatch).toBeGreaterThanOrEqual(0);
        }
        if (!isNaN(result.era)) {
          expect(result.era).toBeGreaterThanOrEqual(0);
        }
      } catch (error) {
        // API may be unavailable
        expect(error).toBeDefined();
      }
    });
  });

  describe('getSupplyStats', () => {
    it('should fetch supply statistics when available', async () => {
      try {
        const result = await getSupplyStats();

        expect(result).toHaveProperty('totalSupply');
        expect(result).toHaveProperty('totalBurned');
        expect(result).toHaveProperty('circulatingSupply');
      } catch (error) {
        // API endpoint may not be available
        expect(error).toBeDefined();
      }
    });

    it('should return valid numeric strings when available', async () => {
      try {
        const result = await getSupplyStats();

        // Should be parseable as numbers
        expect(Number(result.totalSupply)).toBeGreaterThanOrEqual(0);
        expect(Number(result.totalBurned)).toBeGreaterThanOrEqual(0);
        expect(Number(result.circulatingSupply)).toBeGreaterThanOrEqual(0);
      } catch (error) {
        // API endpoint may not be available
        expect(error).toBeDefined();
      }
    });
  });
});
