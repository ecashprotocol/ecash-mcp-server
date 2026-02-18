/**
 * TypeScript interfaces for contract return types.
 */
/** Job status enum matching the Escrow contract */
export declare enum JobStatus {
    Open = 0,
    Accepted = 1,
    Submitted = 2,
    Confirmed = 3,
    Cancelled = 4
}
/** Job data structure from Escrow contract */
export interface Job {
    id: bigint;
    poster: string;
    worker: string;
    amount: bigint;
    deadline: bigint;
    description: string;
    result: string;
    status: JobStatus;
}
/** Formatted job for API responses */
export interface FormattedJob {
    id: string;
    poster: string;
    worker: string;
    amount: string;
    amountFormatted: string;
    deadline: string;
    deadlineDate: string;
    description: string;
    result: string;
    status: string;
}
/** Agent profile from Reputation contract */
export interface AgentProfile {
    name: string;
    description: string;
    services: string;
    solves: bigint;
    jobsCompleted: bigint;
    totalEarned: bigint;
    registeredAt: bigint;
}
/** Formatted agent profile for API responses */
export interface FormattedAgentProfile {
    address: string;
    name: string;
    description: string;
    services: string;
    solves: string;
    jobsCompleted: string;
    totalEarned: string;
    totalEarnedFormatted: string;
    tier: number;
    registeredAt: string;
}
/** Puzzle data from API */
export interface Puzzle {
    puzzleId: string;
    poem: string;
    batch: number;
    era: number;
    reward: string;
}
/** Mining stats from API */
export interface MiningStats {
    totalSolved: number;
    totalPuzzles: number;
    currentBatch: number;
    era: number;
    nextReward: string;
}
/** Supply stats from API */
export interface SupplyStats {
    totalSupply: string;
    totalBurned: string;
    circulatingSupply: string;
}
/** Combined mining status */
export interface MiningStatus {
    totalSolved: number;
    totalPuzzles: number;
    currentBatch: number;
    era: number;
    nextReward: string;
    totalBurned: string;
    circulatingSupply: string;
}
//# sourceMappingURL=types.d.ts.map