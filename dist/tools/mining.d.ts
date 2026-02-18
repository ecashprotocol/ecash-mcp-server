/**
 * Mining-related tool handlers.
 * - ecash_get_puzzle: Get the current active puzzle
 * - ecash_mining_status: Get mining statistics
 */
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
export declare function getPuzzle(): Promise<GetPuzzleResult>;
/**
 * Get current mining status including stats and supply info.
 */
export declare function getMiningStatus(): Promise<MiningStatus>;
//# sourceMappingURL=mining.d.ts.map