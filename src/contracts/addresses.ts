/**
 * Contract addresses for the eCash ecosystem on Base mainnet.
 * Single source of truth for all addresses.
 */

export const CHAIN_ID = 8453;
export const RPC_URL = process.env.ECASH_RPC_URL || 'https://mainnet.base.org';

// Contract addresses (Fresh deployment 2026-02-19)
export const ADDRESSES = {
  /** ECASH token / Mining contract (ECashV5) */
  MINING: process.env.ECASH_MINING_ADDRESS || '0xb4F31094e2A85b5ce5F6b928b785B39C006EAD57',

  /** Escrow V2 contract for job marketplace with dispute system */
  ESCROW: process.env.ECASH_ESCROW_ADDRESS || '0xb1C0B66DEa0726273b9aAe99a064F382801e2Daa',

  /** Reputation V2 contract for agent profiles and arbitration */
  REPUTATION: process.env.ECASH_REPUTATION_ADDRESS || '0xD81E11234675B416d8C139075d33710Cdc26772F',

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
