/**
 * Mock API responses for testing.
 */

import { vi } from 'vitest';
import type { Puzzle, MiningStats, SupplyStats } from '../../src/contracts/types.js';

export const mockPuzzle: Puzzle = {
  puzzleId: '42',
  poem: 'A cryptic verse awaits the solver wise,\nWhere numbers dance beneath electric skies.',
  batch: 5,
  era: 2,
  reward: '1000',
};

export const mockMiningStats: MiningStats = {
  totalSolved: 100,
  totalPuzzles: 200,
  currentBatch: 5,
  era: 2,
  nextReward: '1000',
};

export const mockSupplyStats: SupplyStats = {
  totalSupply: '21000000',
  totalBurned: '500000',
  circulatingSupply: '20500000',
};

/**
 * Create a mock fetch function for API tests.
 */
export function createMockFetch(responses: Record<string, unknown>) {
  return vi.fn((url: string) => {
    const path = new URL(url).pathname;

    if (path in responses) {
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve(responses[path]),
      });
    }

    return Promise.resolve({
      ok: false,
      status: 404,
      statusText: 'Not Found',
    });
  });
}

/**
 * Create mock fetch that returns 404 for puzzle (no puzzle available).
 */
export function createNoPuzzleFetch() {
  return vi.fn((url: string) => {
    const path = new URL(url).pathname;

    if (path === '/puzzles/current') {
      return Promise.resolve({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      });
    }

    return Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve({}),
    });
  });
}

/**
 * Create mock fetch that times out.
 */
export function createTimeoutFetch() {
  return vi.fn(() => {
    const error = new Error('Aborted');
    error.name = 'AbortError';
    return Promise.reject(error);
  });
}
