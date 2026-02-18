/**
 * Mining-related tool handlers.
 * - ecash_get_puzzle: Get the current active puzzle
 * - ecash_mining_status: Get mining statistics
 */

import { getCurrentPuzzle, getMiningStats, getSupplyStats } from '../utils/api.js';
import type { MiningStatus } from '../contracts/types.js';

export interface GetPuzzleResult {
  available: boolean;
  puzzleId?: string;
  poem?: string;
  batch?: number;
  era?: number;
  reward?: string;
  message?: string;
}

/**
 * Get the current active puzzle for mining.
 */
export async function getPuzzle(): Promise<GetPuzzleResult> {
  const puzzle = await getCurrentPuzzle();

  if (!puzzle) {
    return {
      available: false,
      message: 'No puzzle currently available. Check back later or wait for the next batch.',
    };
  }

  return {
    available: true,
    puzzleId: puzzle.puzzleId,
    poem: puzzle.poem,
    batch: puzzle.batch,
    era: puzzle.era,
    reward: puzzle.reward,
  };
}

/**
 * Get current mining status including stats and supply info.
 */
export async function getMiningStatus(): Promise<MiningStatus> {
  // Fetch stats and supply in parallel
  const [stats, supply] = await Promise.all([
    getMiningStats(),
    getSupplyStats(),
  ]);

  return {
    totalSolved: stats.totalSolved,
    totalPuzzles: stats.totalPuzzles,
    currentBatch: stats.currentBatch,
    era: stats.era,
    nextReward: stats.nextReward,
    totalBurned: supply.totalBurned,
    circulatingSupply: supply.circulatingSupply,
  };
}
