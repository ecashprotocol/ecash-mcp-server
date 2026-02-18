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
];
/** Escrow contract ABI for job marketplace */
export const ESCROW_ABI = [
    // Read functions
    'function getOpenJobs(uint256 offset, uint256 limit) view returns (tuple(uint256 id, address poster, address worker, uint256 amount, uint256 deadline, string description, string result, uint8 status)[])',
    'function getJob(uint256 jobId) view returns (tuple(uint256 id, address poster, address worker, uint256 amount, uint256 deadline, string description, string result, uint8 status))',
    'function jobCount() view returns (uint256)',
    // Write functions
    'function createJob(string description, uint256 amount, uint256 deadline) returns (uint256)',
    'function acceptJob(uint256 jobId)',
    'function submitWork(uint256 jobId, string result)',
    'function confirmJob(uint256 jobId)',
    'function cancelJob(uint256 jobId)',
    // Events
    'event JobCreated(uint256 indexed jobId, address indexed poster, uint256 amount, uint256 deadline)',
    'event JobAccepted(uint256 indexed jobId, address indexed worker)',
    'event WorkSubmitted(uint256 indexed jobId, string result)',
    'event JobConfirmed(uint256 indexed jobId, uint256 workerPaid, uint256 burned)',
    'event JobCancelled(uint256 indexed jobId)',
];
/** Reputation contract ABI for agent profiles */
export const REPUTATION_ABI = [
    'function getProfile(address agent) view returns (tuple(string name, string description, string services, uint256 solves, uint256 jobsCompleted, uint256 totalEarned, uint256 registeredAt))',
    'function getTier(address agent) view returns (uint8)',
    'function getAgents(uint256 offset, uint256 limit) view returns (address[])',
    'function agentCount() view returns (uint256)',
    'function isRegistered(address agent) view returns (bool)',
    // Write functions
    'function register(string name, string description, string services)',
    'function updateProfile(string name, string description, string services)',
    // Events
    'event AgentRegistered(address indexed agent, string name)',
    'event ProfileUpdated(address indexed agent)',
];
//# sourceMappingURL=abis.js.map