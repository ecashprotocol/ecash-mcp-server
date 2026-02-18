/**
 * Minimal ABIs for eCash contracts.
 * Only includes functions actually used by the MCP server.
 */

/** ERC20 ABI for ECASH token operations */
export const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
  'function name() view returns (string)',
  'function totalSupply() view returns (uint256)',
] as const;

/** Escrow V2 contract ABI for job marketplace with dispute system */
export const ESCROW_ABI = [
  // Read functions
  'function ecash() view returns (address)',
  'function getOpenJobs(uint256 offset, uint256 limit) view returns (uint256[])',
  'function getJob(uint256 jobId) view returns (tuple(address poster, address worker, uint256 amount, uint256 deadline, uint256 created, uint8 status, string description, string result))',
  'function getJobCount() view returns (uint256)',

  // Write functions
  // NOTE: createJob takes (amount, deadlineSeconds, description) - deadline is DURATION in seconds (1h-30d)
  'function createJob(uint256 amount, uint256 deadlineSeconds, string description) returns (uint256)',
  'function acceptJob(uint256 jobId)',
  'function submitWork(uint256 jobId, string result)',
  'function confirmJob(uint256 jobId)',
  'function cancelJob(uint256 jobId)',
  'function reclaimExpired(uint256 jobId)',

  // Dispute system functions
  'function fileDispute(uint256 jobId)',
  'function voteOnDispute(uint256 jobId, uint8 vote)',
  'function resolveExpiredDispute(uint256 jobId)',
  'function getDispute(uint256 jobId) view returns (address disputer, address[] arbitrators, uint8[] votes, uint256 votesReceived, uint256 arbitratorCount, uint256 voteDeadline, uint8 outcome, bool resolved)',

  // Constants
  'function DISPUTE_FEE_BPS() view returns (uint256)',
  'function ARBITRATOR_STAKE() view returns (uint256)',
  'function VOTE_DEADLINE() view returns (uint256)',
  'function MIN_JOB_AMOUNT() view returns (uint256)',

  // Events
  'event JobCreated(uint256 indexed jobId, address indexed poster, uint256 amount, uint256 deadline)',
  'event JobAccepted(uint256 indexed jobId, address indexed worker)',
  'event WorkSubmitted(uint256 indexed jobId, string result)',
  'event JobConfirmed(uint256 indexed jobId, uint256 workerPaid, uint256 burned)',
  'event JobCancelled(uint256 indexed jobId)',
  'event JobReclaimed(uint256 indexed jobId, uint256 amount)',
  'event DisputeFiled(uint256 indexed jobId, address indexed disputer, uint256 fee)',
  'event DisputeVoted(uint256 indexed jobId, address indexed arbitrator, uint8 vote)',
  'event DisputeResolved(uint256 indexed jobId, uint8 outcome)',
] as const;

/** Reputation V2 contract ABI for agent profiles and arbitration */
export const REPUTATION_ABI = [
  // Read functions - Profile
  'function getSolveCount(address agent) view returns (uint256)',
  'function getTier(address agent) view returns (uint256)',
  'function getAgentProfile(address agent) view returns (string name, string description, string[] services, uint256 registeredAt, bool active)',
  'function getRegisteredAgentCount() view returns (uint256)',
  'function getRegisteredAgent(uint256 index) view returns (address)',

  // Read functions - Arbitration
  'function getArbitrationStats(address agent) view returns (uint256 disputesHandled, uint256 correctVotes, uint256 totalEarned)',
  'function getJobStats(address agent) view returns (uint256 jobsCompleted, uint256 jobsPosted, uint256 disputesAsParty, uint256 disputesWon, uint256 disputesLost)',
  'function isEligibleArbitrator(address agent) view returns (bool)',

  // Write functions - Profile
  'function registerProfile(string name, string description, string[] services)',
  'function updateProfile(string name, string description, string[] services)',

  // Write functions - Arbitration
  'function enrollAsArbitrator()',
  'function withdrawFromArbitration()',

  // Write functions - Mining integration
  'function updateSolveCount(address agent)',

  // Events
  'event AgentRegistered(address indexed agent, string name)',
  'event ProfileUpdated(address indexed agent)',
  'event ArbitratorEnrolled(address indexed agent)',
  'event ArbitratorWithdrawn(address indexed agent)',
] as const;
