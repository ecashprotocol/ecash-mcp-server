/**
 * API client for api.ecash.bot endpoints.
 */
import type { Puzzle, MiningStats, SupplyStats } from '../contracts/types.js';
/** Custom error for API failures */
export declare class ApiError extends Error {
    statusCode?: number | undefined;
    endpoint?: string | undefined;
    constructor(message: string, statusCode?: number | undefined, endpoint?: string | undefined);
}
/**
 * Get the current active puzzle.
 * Returns null if no puzzle is currently available (404).
 */
export declare function getCurrentPuzzle(): Promise<Puzzle | null>;
/**
 * Get mining statistics.
 */
export declare function getMiningStats(): Promise<MiningStats>;
/**
 * Get supply statistics.
 */
export declare function getSupplyStats(): Promise<SupplyStats>;
//# sourceMappingURL=api.d.ts.map