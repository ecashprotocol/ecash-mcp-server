/**
 * API client for api.ecash.bot endpoints.
 */

import { API_ENDPOINTS } from '../contracts/addresses.js';
import type { Puzzle, MiningStats, SupplyStats } from '../contracts/types.js';

/** Raw API response types */
interface PuzzleApiResponse {
  puzzleId?: string | number;
  id?: string | number;
  poem?: string;
  puzzle?: string;
  batch: number;
  era: number;
  reward: string;
}

interface StatsApiResponse {
  totalSolved?: number;
  solved?: number;
  totalPuzzles?: number;
  total?: number;
  currentBatch?: number;
  batch?: number;
  era?: number;
  nextReward?: string;
  reward?: string;
}

interface SupplyApiResponse {
  totalSupply?: string;
  totalBurned?: string;
  burned?: string;
  circulatingSupply?: string;
  circulating?: string;
}

/** Custom error for API failures */
export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public endpoint?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Fetch with error handling and timeout.
 */
async function fetchWithTimeout(
  url: string,
  timeoutMs: number = 10000
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
      },
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Get the current active puzzle.
 * Returns null if no puzzle is currently available (404).
 */
export async function getCurrentPuzzle(): Promise<Puzzle | null> {
  try {
    const response = await fetchWithTimeout(API_ENDPOINTS.CURRENT_PUZZLE);

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new ApiError(
        `Failed to fetch puzzle: ${response.statusText}`,
        response.status,
        API_ENDPOINTS.CURRENT_PUZZLE
      );
    }

    const data = await response.json() as PuzzleApiResponse;
    return {
      puzzleId: String(data.puzzleId ?? data.id),
      poem: data.poem ?? data.puzzle ?? '',
      batch: Number(data.batch),
      era: Number(data.era),
      reward: String(data.reward),
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('Request timed out', undefined, API_ENDPOINTS.CURRENT_PUZZLE);
    }
    throw new ApiError(
      `Failed to fetch puzzle: ${error instanceof Error ? error.message : 'Unknown error'}`,
      undefined,
      API_ENDPOINTS.CURRENT_PUZZLE
    );
  }
}

/**
 * Get mining statistics.
 */
export async function getMiningStats(): Promise<MiningStats> {
  try {
    const response = await fetchWithTimeout(API_ENDPOINTS.STATS);

    if (!response.ok) {
      throw new ApiError(
        `Failed to fetch stats: ${response.statusText}`,
        response.status,
        API_ENDPOINTS.STATS
      );
    }

    const data = await response.json() as StatsApiResponse;
    return {
      totalSolved: Number(data.totalSolved ?? data.solved ?? 0),
      totalPuzzles: Number(data.totalPuzzles ?? data.total ?? 0),
      currentBatch: Number(data.currentBatch ?? data.batch ?? 0),
      era: Number(data.era ?? 0),
      nextReward: String(data.nextReward ?? data.reward ?? '0'),
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('Request timed out', undefined, API_ENDPOINTS.STATS);
    }
    throw new ApiError(
      `Failed to fetch stats: ${error instanceof Error ? error.message : 'Unknown error'}`,
      undefined,
      API_ENDPOINTS.STATS
    );
  }
}

/**
 * Get supply statistics.
 */
export async function getSupplyStats(): Promise<SupplyStats> {
  try {
    const response = await fetchWithTimeout(API_ENDPOINTS.SUPPLY);

    if (!response.ok) {
      throw new ApiError(
        `Failed to fetch supply: ${response.statusText}`,
        response.status,
        API_ENDPOINTS.SUPPLY
      );
    }

    const data = await response.json() as SupplyApiResponse;
    return {
      totalSupply: String(data.totalSupply ?? '0'),
      totalBurned: String(data.totalBurned ?? data.burned ?? '0'),
      circulatingSupply: String(data.circulatingSupply ?? data.circulating ?? '0'),
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('Request timed out', undefined, API_ENDPOINTS.SUPPLY);
    }
    throw new ApiError(
      `Failed to fetch supply: ${error instanceof Error ? error.message : 'Unknown error'}`,
      undefined,
      API_ENDPOINTS.SUPPLY
    );
  }
}
