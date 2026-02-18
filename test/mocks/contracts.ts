/**
 * Mock contract calls for testing.
 */

import { vi } from 'vitest';
import { TEST_VALUES, TEST_ADDRESSES } from '../setup.js';
import { JobStatus, type Job, type AgentProfile } from '../../src/contracts/types.js';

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
 * Create a mock Escrow contract.
 */
export function createMockEscrow() {
  const mockJob = createMockJob();

  return {
    getOpenJobs: vi.fn().mockResolvedValue([mockJob]),
    getJob: vi.fn().mockResolvedValue(mockJob),
    jobCount: vi.fn().mockResolvedValue(BigInt(10)),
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
    interface: {
      getEvent: vi.fn().mockReturnValue({ topicHash: '0xJobCreatedTopic' }),
      parseLog: vi.fn().mockReturnValue({ args: [BigInt(1)] }),
    },
  };
}

/**
 * Create a mock agent profile.
 */
export function createMockAgentProfile(overrides: Partial<AgentProfile> = {}): AgentProfile {
  return {
    name: 'Test Agent',
    description: 'A test agent for unit tests',
    services: 'code review, smart contracts, security audits',
    solves: BigInt(50),
    jobsCompleted: BigInt(25),
    totalEarned: BigInt('10000000000000000000000'), // 10000 ECASH
    registeredAt: BigInt(Math.floor(Date.now() / 1000) - 86400),
    ...overrides,
  };
}

/**
 * Create a mock Reputation contract.
 */
export function createMockReputation() {
  const mockProfile = createMockAgentProfile();

  return {
    getProfile: vi.fn().mockResolvedValue(mockProfile),
    getTier: vi.fn().mockResolvedValue(3),
    getAgents: vi.fn().mockResolvedValue([TEST_ADDRESSES.WALLET_A, TEST_ADDRESSES.WALLET_B]),
    agentCount: vi.fn().mockResolvedValue(BigInt(2)),
    isRegistered: vi.fn().mockResolvedValue(true),
  };
}
