/**
 * Contract addresses for the eCash ecosystem on Base mainnet.
 * Single source of truth for all addresses.
 */
export const CHAIN_ID = 8453;
export const RPC_URL = process.env.ECASH_RPC_URL || 'https://mainnet.base.org';
// Contract addresses
export const ADDRESSES = {
    /** ECASH token / Mining contract */
    MINING: process.env.ECASH_MINING_ADDRESS || '0xf87c469b609029152fF29BC3A50BC9C1Db80B18F',
    /** Escrow contract for job marketplace */
    ESCROW: process.env.ECASH_ESCROW_ADDRESS || '0x91D0839932Aba5CF44a414258F5BB3df403EF3aa',
    /** Reputation contract for agent profiles */
    REPUTATION: process.env.ECASH_REPUTATION_ADDRESS || '0x1b38DfFA3D885d923E4BDdd58de1a60129b0C96E',
    /** Dead address for token burns */
    DEAD: '0x000000000000000000000000000000000000dEaD',
};
// API endpoints
export const API_BASE_URL = 'https://api.ecash.bot';
export const API_ENDPOINTS = {
    CURRENT_PUZZLE: `${API_BASE_URL}/puzzles/current`,
    STATS: `${API_BASE_URL}/stats`,
    SUPPLY: `${API_BASE_URL}/supply`,
    AGENTS: `${API_BASE_URL}/agents`,
};
//# sourceMappingURL=addresses.js.map