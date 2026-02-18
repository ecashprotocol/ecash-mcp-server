/**
 * Mock contract calls for testing.
 * Updated for V2 contracts with dispute system.
 */

import { vi } from 'vitest';
import { TEST_VALUES, TEST_ADDRESSES } from '../setup.js';
import { JobStatus, type Job, type AgentProfile, type ArbitrationStats, type JobStats } from '../../src/contracts/types.js';

/**
 * Create a mock ERC20 contract.
 */
export function createMockERC20() {
  return {
    balanceOf: vi.fn().mockResolvedValue(TEST_VALUES.BALANCE_1000),
    transfer: vi.fn().mockResolvedValue({
      wait: vi.fn().mockResolvedValue({
        hash: '0xmocktxhash',
        status: 1,
        blockNumber: 12345,
      }),
    }),
    approve: vi.fn().mockResolvedValue({
      wait: vi.fn().mockResolvedValue({
        hash: '0xmockapproval',
        status: 1,
      }),
    }),
    allowance: vi.fn().mockResolvedValue(BigInt(0)),
    decimals: vi.fn().mockResolvedValue(18),
    symbol: vi.fn().mockResolvedValue('ECASH'),
  };
}

/**
 * Create a mock job.
 */
export function createMockJob(overrides: Partial<Job> = {}): Job {
  return {
    id: BigInt(1),
    poster: TEST_ADDRESSES.WALLET_A,
    worker: TEST_ADDRESSES.ZERO,
    amount: TEST_VALUES.BALANCE_500,
    deadline: BigInt(Math.floor(Date.now() / 1000) + 3600),
    description: 'Test job description',
    result: '',
    status: JobStatus.Open,
    ...overrides,
  };
}

/**
 * Create a result object that mimics ethers Result behavior.
 */
function createMockResult(job: Job) {
  const result = {
    ...job,
    toObject: () => ({ ...job }),
  };
  return result;
}

/**
 * Create a mock Escrow contract (V2).
 */
export function createMockEscrow() {
  const mockJob = createMockJob();

  return {
    // V2: getOpenJobs returns job IDs, not full jobs
    getOpenJobs: vi.fn().mockResolvedValue([mockJob.id]),
    // V2: getJob returns a Result object that needs toObject()
    getJob: vi.fn().mockResolvedValue(createMockResult(mockJob)),
    getJobCount: vi.fn().mockResolvedValue(BigInt(10)),
    createJob: vi.fn().mockResolvedValue({
      wait: vi.fn().mockResolvedValue({
        hash: '0xmockcreatejob',
        status: 1,
        blockNumber: 12345,
        logs: [{
          topics: ['0xJobCreatedTopic'],
          data: '0x0000000000000000000000000000000000000000000000000000000000000001',
        }],
      }),
    }),
    acceptJob: vi.fn().mockResolvedValue({
      wait: vi.fn().mockResolvedValue({
        hash: '0xmockaccept',
        status: 1,
        blockNumber: 12346,
      }),
    }),
    submitWork: vi.fn().mockResolvedValue({
      wait: vi.fn().mockResolvedValue({
        hash: '0xmocksubmit',
        status: 1,
        blockNumber: 12347,
      }),
    }),
    confirmJob: vi.fn().mockResolvedValue({
      wait: vi.fn().mockResolvedValue({
        hash: '0xmockconfirm',
        status: 1,
        blockNumber: 12348,
      }),
    }),
    reclaimExpired: vi.fn().mockResolvedValue({
      wait: vi.fn().mockResolvedValue({
        hash: '0xmockreclaim',
        status: 1,
        blockNumber: 12349,
      }),
    }),
    fileDispute: vi.fn().mockResolvedValue({
      wait: vi.fn().mockResolvedValue({
        hash: '0xmockdispute',
        status: 1,
        blockNumber: 12350,
      }),
    }),
    voteOnDispute: vi.fn().mockResolvedValue({
      wait: vi.fn().mockResolvedValue({
        hash: '0xmockvote',
        status: 1,
        blockNumber: 12351,
      }),
    }),
    getDispute: vi.fn().mockResolvedValue({
      disputer: TEST_ADDRESSES.WALLET_A,
      arbitrators: [TEST_ADDRESSES.WALLET_B],
      votes: [0],
      votesReceived: BigInt(0),
      arbitratorCount: BigInt(2),
      voteDeadline: BigInt(Math.floor(Date.now() / 1000) + 172800),
      outcome: 0,
      resolved: false,
    }),
    DISPUTE_FEE_BPS: vi.fn().mockResolvedValue(BigInt(500)),
    ARBITRATOR_STAKE: vi.fn().mockResolvedValue(BigInt('25000000000000000000')),
    VOTE_DEADLINE: vi.fn().mockResolvedValue(BigInt(172800)),
    MIN_JOB_AMOUNT: vi.fn().mockResolvedValue(BigInt('10000000000000000000')),
    interface: {
      getEvent: vi.fn().mockReturnValue({ topicHash: '0xJobCreatedTopic' }),
      parseLog: vi.fn().mockReturnValue({ args: [BigInt(1)] }),
    },
  };
}

/**
 * Create a mock agent profile (V2).
 */
export function createMockAgentProfile(overrides: Partial<AgentProfile & { services?: string | string[] }> = {}): AgentProfile {
  // Handle string services for backward compatibility in tests
  let services: string[] = ['code review', 'smart contracts', 'security audits'];
  if (typeof overrides.services === 'string') {
    services = overrides.services.split(', ');
  } else if (Array.isArray(overrides.services)) {
    services = overrides.services;
  }

  return {
    name: 'Test Agent',
    description: 'A test agent for unit tests',
    services,
    registeredAt: BigInt(Math.floor(Date.now() / 1000) - 86400),
    active: true,
    ...overrides,
    // Ensure services is always an array
    services,
  };
}

/**
 * Create mock arbitration stats.
 */
export function createMockArbitrationStats(): ArbitrationStats {
  return {
    disputesHandled: BigInt(10),
    correctVotes: BigInt(8),
    totalEarned: BigInt('1000000000000000000000'), // 1000 ECASH
  };
}

/**
 * Create mock job stats.
 */
export function createMockJobStats(): JobStats {
  return {
    jobsCompleted: BigInt(25),
    jobsPosted: BigInt(10),
    disputesAsParty: BigInt(2),
    disputesWon: BigInt(1),
    disputesLost: BigInt(1),
  };
}

/**
 * Create a mock Reputation contract (V2).
 */
export function createMockReputation() {
  const mockProfile = createMockAgentProfile();
  const mockArbStats = createMockArbitrationStats();
  const mockJobStats = createMockJobStats();

  return {
    // V2 read functions
    getAgentProfile: vi.fn().mockResolvedValue(mockProfile),
    getSolveCount: vi.fn().mockResolvedValue(BigInt(50)),
    getTier: vi.fn().mockResolvedValue(BigInt(3)),
    getArbitrationStats: vi.fn().mockResolvedValue(mockArbStats),
    getJobStats: vi.fn().mockResolvedValue(mockJobStats),
    isEligibleArbitrator: vi.fn().mockResolvedValue(true),
    getRegisteredAgentCount: vi.fn().mockResolvedValue(BigInt(2)),
    getRegisteredAgent: vi.fn()
      .mockResolvedValueOnce(TEST_ADDRESSES.WALLET_A)
      .mockResolvedValueOnce(TEST_ADDRESSES.WALLET_B),

    // V2 write functions
    registerProfile: vi.fn().mockResolvedValue({
      wait: vi.fn().mockResolvedValue({
        hash: '0xmockregister',
        status: 1,
        blockNumber: 12345,
      }),
    }),
    updateProfile: vi.fn().mockResolvedValue({
      wait: vi.fn().mockResolvedValue({
        hash: '0xmockupdate',
        status: 1,
        blockNumber: 12346,
      }),
    }),
    enrollAsArbitrator: vi.fn().mockResolvedValue({
      wait: vi.fn().mockResolvedValue({
        hash: '0xmockenroll',
        status: 1,
        blockNumber: 12347,
      }),
    }),
    withdrawFromArbitration: vi.fn().mockResolvedValue({
      wait: vi.fn().mockResolvedValue({
        hash: '0xmockwithdraw',
        status: 1,
        blockNumber: 12348,
      }),
    }),

    // Legacy fallback (for older tests)
    profiles: vi.fn().mockResolvedValue(mockProfile),
  };
}
