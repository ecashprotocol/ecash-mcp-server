/**
 * Contract addresses for the eCash ecosystem on Base mainnet.
 * Single source of truth for all addresses.
 */
export declare const CHAIN_ID = 8453;
export declare const RPC_URL: string;
export declare const ADDRESSES: {
    /** ECASH token / Mining contract */
    readonly MINING: string;
    /** Escrow contract for job marketplace */
    readonly ESCROW: string;
    /** Reputation contract for agent profiles */
    readonly REPUTATION: string;
    /** Dead address for token burns */
    readonly DEAD: "0x000000000000000000000000000000000000dEaD";
};
export declare const API_BASE_URL = "https://api.ecash.bot";
export declare const API_ENDPOINTS: {
    readonly CURRENT_PUZZLE: "https://api.ecash.bot/puzzles/current";
    readonly STATS: "https://api.ecash.bot/stats";
    readonly SUPPLY: "https://api.ecash.bot/supply";
    readonly AGENTS: "https://api.ecash.bot/agents";
};
//# sourceMappingURL=addresses.d.ts.map