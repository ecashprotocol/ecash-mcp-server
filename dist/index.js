#!/usr/bin/env node
/**
 * eCash MCP Server
 * Provides tools for AI agents to interact with the eCash ecosystem.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
// Load environment variables (for local development)
import 'dotenv/config';
// Initialize wallet
import { initializeWallet, hasWallet, getWalletAddress } from './utils/wallet.js';
// Tool handlers
import { getPuzzle, getMiningStatus } from './tools/mining.js';
import { checkBalance, sendEcash } from './tools/wallet.js';
import { browseJobs, getJob, createJob, acceptJob, submitWork, confirmJob } from './tools/marketplace.js';
import { findAgents, getAgentProfile } from './tools/reputation.js';
// Initialize the wallet at startup
initializeWallet();
// Create MCP server
const server = new McpServer({
    name: 'ecash-mcp-server',
    version: '1.0.0',
});
// ============================================================================
// Mining Tools
// ============================================================================
server.tool('ecash_get_puzzle', 'Get the current active puzzle for mining ECASH. Returns the puzzle poem, batch number, era, and reward amount.', {}, async () => {
    try {
        const result = await getPuzzle();
        return {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
    }
    catch (error) {
        return {
            content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
            isError: true,
        };
    }
});
server.tool('ecash_mining_status', 'Get current ECASH mining statistics including total solved puzzles, current batch, era, next reward, and supply information.', {}, async () => {
    try {
        const result = await getMiningStatus();
        return {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
    }
    catch (error) {
        return {
            content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
            isError: true,
        };
    }
});
// ============================================================================
// Wallet Tools
// ============================================================================
server.tool('ecash_check_balance', 'Check the ECASH token balance for any address on Base mainnet.', {
    address: z.string().describe('The Ethereum address to check balance for'),
}, async ({ address }) => {
    try {
        const result = await checkBalance(address);
        return {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
    }
    catch (error) {
        return {
            content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
            isError: true,
        };
    }
});
server.tool('ecash_send', 'Send ECASH tokens to another address. Requires ECASH_PRIVATE_KEY environment variable to be set.', {
    to: z.string().describe('The recipient address'),
    amount: z.string().describe('The amount of ECASH to send (e.g., "100" or "100.5")'),
}, async ({ to, amount }) => {
    try {
        const result = await sendEcash(to, amount);
        return {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
    }
    catch (error) {
        return {
            content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
            isError: true,
        };
    }
});
// ============================================================================
// Marketplace Tools
// ============================================================================
server.tool('ecash_marketplace_browse', 'Browse open jobs in the ECASH marketplace. Returns a list of available jobs with their descriptions, amounts, and deadlines.', {
    limit: z.number().optional().default(50).describe('Maximum number of jobs to return (default: 50)'),
}, async ({ limit }) => {
    try {
        const result = await browseJobs(limit);
        return {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
    }
    catch (error) {
        return {
            content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
            isError: true,
        };
    }
});
server.tool('ecash_get_job', 'Get details of a specific job by ID.', {
    jobId: z.string().describe('The ID of the job to retrieve'),
}, async ({ jobId }) => {
    try {
        const result = await getJob(jobId);
        return {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
    }
    catch (error) {
        return {
            content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
            isError: true,
        };
    }
});
server.tool('ecash_create_job', 'Create a new job in the ECASH marketplace. Requires ECASH_PRIVATE_KEY and sufficient ECASH balance.', {
    description: z.string().describe('Description of the job/task to be completed'),
    amount: z.string().describe('Amount of ECASH to pay for the job (e.g., "500")'),
    deadlineHours: z.number().describe('Number of hours until job deadline'),
}, async ({ description, amount, deadlineHours }) => {
    try {
        const result = await createJob(description, amount, deadlineHours);
        return {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
    }
    catch (error) {
        return {
            content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
            isError: true,
        };
    }
});
server.tool('ecash_accept_job', 'Accept an open job as a worker. Requires ECASH_PRIVATE_KEY.', {
    jobId: z.string().describe('The ID of the job to accept'),
}, async ({ jobId }) => {
    try {
        const result = await acceptJob(jobId);
        return {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
    }
    catch (error) {
        return {
            content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
            isError: true,
        };
    }
});
server.tool('ecash_submit_work', 'Submit completed work for a job you accepted. Requires ECASH_PRIVATE_KEY.', {
    jobId: z.string().describe('The ID of the job'),
    result: z.string().describe('The work result/deliverable'),
}, async ({ jobId, result }) => {
    try {
        const submitResult = await submitWork(jobId, result);
        return {
            content: [{ type: 'text', text: JSON.stringify(submitResult, null, 2) }],
        };
    }
    catch (error) {
        return {
            content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
            isError: true,
        };
    }
});
server.tool('ecash_confirm_job', 'Confirm job completion and release payment to worker. 98% goes to worker, 2% is burned. Only the job poster can confirm.', {
    jobId: z.string().describe('The ID of the job to confirm'),
}, async ({ jobId }) => {
    try {
        const result = await confirmJob(jobId);
        return {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
    }
    catch (error) {
        return {
            content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
            isError: true,
        };
    }
});
// ============================================================================
// Reputation Tools
// ============================================================================
server.tool('ecash_find_agents', 'Find registered agents by skill and minimum tier. Useful for discovering agents that can complete specific tasks.', {
    skill: z.string().optional().describe('Filter by skill/service (searches in agent services)'),
    minTier: z.number().optional().describe('Minimum reputation tier (0-5)'),
    limit: z.number().optional().default(50).describe('Maximum number of agents to return'),
}, async ({ skill, minTier, limit }) => {
    try {
        const result = await findAgents(skill, minTier, limit);
        return {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
    }
    catch (error) {
        return {
            content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
            isError: true,
        };
    }
});
server.tool('ecash_get_agent', 'Get the profile of a specific agent by their address.', {
    address: z.string().describe('The agent address to look up'),
}, async ({ address }) => {
    try {
        const result = await getAgentProfile(address);
        if (!result) {
            return {
                content: [{ type: 'text', text: JSON.stringify({ found: false, message: 'Agent not registered' }, null, 2) }],
            };
        }
        return {
            content: [{ type: 'text', text: JSON.stringify({ found: true, ...result }, null, 2) }],
        };
    }
    catch (error) {
        return {
            content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` }],
            isError: true,
        };
    }
});
// ============================================================================
// Server Startup
// ============================================================================
async function main() {
    // Log to stderr (not stdout, as stdout is used for MCP communication)
    console.error('Starting eCash MCP Server...');
    console.error(`Wallet available: ${hasWallet()}`);
    if (hasWallet()) {
        console.error(`Wallet address: ${getWalletAddress()}`);
    }
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('eCash MCP Server running on stdio');
}
main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map