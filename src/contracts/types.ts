/**
 * TypeScript interfaces for contract return types.
 */

/** Job status enum matching the Escrow V2 contract */
export enum JobStatus {
  Open = 0,
  Accepted = 1,
  Submitted = 2,
  Confirmed = 3,
  Cancelled = 4,
  Disputed = 5,
  Resolved = 6,
}

/** Dispute outcome enum matching the Escrow V2 contract */
export enum DisputeOutcome {
  Pending = 0,
  HirerWins = 1,
  WorkerWins = 2,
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

/** Agent profile from Reputation V2 contract */
export interface AgentProfile {
  name: string;
  description: string;
  services: string[];
  registeredAt: bigint;
  active: boolean;
}

/** Arbitration stats from Reputation V2 contract */
export interface ArbitrationStats {
  disputesHandled: bigint;
  correctVotes: bigint;
  totalEarned: bigint;
}

/** Job stats from Reputation V2 contract */
export interface JobStats {
  jobsCompleted: bigint;
  jobsPosted: bigint;
  disputesAsParty: bigint;
  disputesWon: bigint;
  disputesLost: bigint;
}

/** Dispute data from Escrow V2 contract */
export interface Dispute {
  disputer: string;
  arbitrators: string[];
  votes: number[];
  votesReceived: bigint;
  arbitratorCount: bigint;
  voteDeadline: bigint;
  outcome: DisputeOutcome;
  resolved: boolean;
}

/** Formatted agent profile for API responses */
export interface FormattedAgentProfile {
  address: string;
  name: string;
  description: string;
  services: string[];
  tier: number;
  tierName: string;
  registeredAt: string;
  active: boolean;
}

/** Full agent info for ecash_get_agent_info */
export interface FormattedAgentInfo {
  address: string;
  name: string;
  description: string;
  services: string[];
  mining: {
    solves: number;
    tier: number;
    tierName: string;
  };
  arbitration: {
    disputesHandled: number;
    correctVotes: number;
    accuracy: string;
    totalEarned: string;
    isEligible: boolean;
  };
  jobs: {
    completed: number;
    posted: number;
    disputed: number;
    won: number;
    lost: number;
  };
}

/** Formatted dispute for API responses */
export interface FormattedDispute {
  jobId: string;
  jobDescription: string;
  workResult: string;
  disputer: string;
  arbitrators: string[];
  votes: string[];
  votesReceived: number;
  arbitratorCount: number;
  voteDeadline: string;
  timeRemaining: string;
  outcome: string;
  resolved: boolean;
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
