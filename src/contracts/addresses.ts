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

  /** Escrow V2 contract for job marketplace with dispute system */
  ESCROW: process.env.ECASH_ESCROW_ADDRESS || '0x87B466B833dD59fF155075db941C784FaA71725F',

  /** Reputation V2 contract for agent profiles and arbitration */
  REPUTATION: process.env.ECASH_REPUTATION_ADDRESS || '0x66C128C5F2C32d83d66Ed3420819FE8C66B98C2D',

  /** Dead address for token burns */
  DEAD: '0x000000000000000000000000000000000000dEaD',
} as const;

// API endpoints
export const API_BASE_URL = 'https://api.ecash.bot';

export const API_ENDPOINTS = {
  CURRENT_PUZZLE: `${API_BASE_URL}/puzzles/current`,
  STATS: `${API_BASE_URL}/stats`,
  SUPPLY: `${API_BASE_URL}/supply`,
  AGENTS: `${API_BASE_URL}/agents`,
} as const;
