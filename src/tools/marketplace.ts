/**
 * Marketplace-related tool handlers.
 * - ecash_marketplace_browse: Browse open jobs
 * - ecash_create_job: Create a new job
 * - ecash_accept_job: Accept a job as worker
 * - ecash_submit_work: Submit completed work
 * - ecash_confirm_job: Confirm job completion (releases payment)
 */

import { Contract, formatUnits, parseUnits } from 'ethers';
import { getProvider } from '../utils/provider.js';
import { getWallet, hasWallet, getWalletError } from '../utils/wallet.js';
import { ADDRESSES } from '../contracts/addresses.js';
import { ESCROW_ABI, ERC20_ABI } from '../contracts/abis.js';
import { JobStatus, type Job, type FormattedJob, type Dispute, type FormattedDispute } from '../contracts/types.js';

const ECASH_DECIMALS = 18;

/**
 * Format a job for API response.
 */
function formatJob(job: Job, includeTimeRemaining = false): FormattedJob {
  const statusNames = ['Open', 'Accepted', 'Submitted', 'Confirmed', 'Cancelled', 'Disputed', 'Resolved'];
  const now = Math.floor(Date.now() / 1000);
  const deadlineNum = Number(job.deadline);
  const timeRemaining = deadlineNum - now;

  const formatted: FormattedJob = {
    id: job.id.toString(),
    poster: job.poster,
    worker: job.worker === '0x0000000000000000000000000000000000000000' ? '' : job.worker,
    amount: job.amount.toString(),
    amountFormatted: formatUnits(job.amount, ECASH_DECIMALS),
    deadline: job.deadline.toString(),
    deadlineDate: new Date(deadlineNum * 1000).toISOString(),
    description: job.description,
    result: job.result,
    status: statusNames[Number(job.status)] || 'Unknown',
  };

  if (includeTimeRemaining) {
    (formatted as FormattedJob & { timeRemaining: string }).timeRemaining =
      timeRemaining > 0 ? formatTimeRemaining(timeRemaining) : 'Expired';
  }

  return formatted;
}

/**
 * Format seconds into human-readable time remaining.
 */
function formatTimeRemaining(seconds: number): string {
  if (seconds <= 0) return 'Expired';
  const hours = Math.floor(seconds / 3600);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ${hours % 24}h`;
  const mins = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export interface BrowseResult {
  jobs: FormattedJob[];
  count: number;
}

export interface CreateJobResult {
  success: boolean;
  jobId: string;
  txHash: string;
  amount: string;
  amountFormatted: string;
  deadline: string;
  deadlineDate: string;
}

export interface JobActionResult {
  success: boolean;
  txHash: string;
  jobId: string;
  blockNumber: number;
}

export interface ConfirmJobResult extends JobActionResult {
  workerPaid: string;
  workerPaidFormatted: string;
  burned: string;
  burnedFormatted: string;
}

/**
 * Browse open jobs in the marketplace.
 * V2: getOpenJobs returns job IDs, then we fetch each job.
 * Returns jobs with status and time remaining.
 */
export async function browseJobs(limit: number = 50): Promise<BrowseResult> {
  const provider = getProvider();
  const escrow = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, provider);

  // V2 returns job IDs, not full jobs
  const jobIds: bigint[] = await escrow.getOpenJobs(0, limit);

  // Fetch each job by ID and convert to proper object
  const jobPromises = jobIds.map(async (id) => {
    const jobData = await escrow.getJob(id);
    // ethers Result needs toObject() to get named properties
    const jobObj = jobData.toObject ? jobData.toObject() : jobData;
    return { ...jobObj, id } as Job;
  });

  const jobs = await Promise.all(jobPromises);

  const formattedJobs = jobs
    .filter((job: Job) => Number(job.status) === JobStatus.Open)
    .map((job) => formatJob(job, true));

  return {
    jobs: formattedJobs,
    count: formattedJobs.length,
  };
}

/**
 * Get a specific job by ID.
 */
export async function getJob(jobId: string): Promise<FormattedJob> {
  const provider = getProvider();
  const escrow = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, provider);

  const job: Job = await escrow.getJob(BigInt(jobId));

  if (job.id === 0n && job.poster === '0x0000000000000000000000000000000000000000') {
    throw new Error(`Job ${jobId} not found`);
  }

  return formatJob(job);
}

/**
 * Create a new job in the marketplace.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export async function createJob(
  description: string,
  amount: string,
  deadlineHours: number
): Promise<CreateJobResult> {
  if (!hasWallet()) {
    throw new Error(getWalletError() || 'Wallet not available. Set ECASH_PRIVATE_KEY environment variable.');
  }

  const wallet = getWallet();
  const amountWei = parseUnits(amount, ECASH_DECIMALS);
  const minAmount = parseUnits('10', ECASH_DECIMALS);

  if (amountWei < minAmount) {
    throw new Error('Amount must be at least 10 ECASH (MIN_JOB_AMOUNT)');
  }

  if (deadlineHours < 1) {
    throw new Error('Deadline must be at least 1 hour');
  }

  if (deadlineHours > 720) {
    throw new Error('Deadline cannot exceed 30 days (720 hours)');
  }

  if (!description.trim()) {
    throw new Error('Description cannot be empty');
  }

  // Calculate deadline in seconds (1 hour to 30 days allowed)
  const deadlineSeconds = BigInt(deadlineHours * 3600);

  // Create contract instances
  const ecash = new Contract(ADDRESSES.MINING, ERC20_ABI, wallet);
  const escrow = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, wallet);

  // Check balance
  const balance: bigint = await ecash.balanceOf(wallet.address);
  if (balance < amountWei) {
    throw new Error(
      `Insufficient ECASH balance. Have ${formatUnits(balance, ECASH_DECIMALS)}, ` +
      `need ${formatUnits(amountWei, ECASH_DECIMALS)}`
    );
  }

  // Check and set allowance
  const allowance: bigint = await ecash.allowance(wallet.address, ADDRESSES.ESCROW);
  if (allowance < amountWei) {
    const approveTx = await ecash.approve(ADDRESSES.ESCROW, amountWei);
    await approveTx.wait();
  }

  // Create the job - params: (amount, deadlineSeconds, description)
  const tx = await escrow.createJob(amountWei, deadlineSeconds, description);
  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error('Transaction failed');
  }

  // Parse JobCreated event to get job ID
  const jobCreatedEvent = receipt.logs.find(
    (log: { topics: string[] }) => log.topics[0] === escrow.interface.getEvent('JobCreated')?.topicHash
  );

  let jobId = '0';
  if (jobCreatedEvent) {
    const parsed = escrow.interface.parseLog({
      topics: jobCreatedEvent.topics as string[],
      data: jobCreatedEvent.data,
    });
    if (parsed) {
      jobId = parsed.args[0].toString();
    }
  }

  // Calculate actual deadline timestamp for response
  const deadlineTimestamp = BigInt(Math.floor(Date.now() / 1000)) + deadlineSeconds;

  return {
    success: true,
    jobId,
    txHash: receipt.hash,
    amount: amountWei.toString(),
    amountFormatted: formatUnits(amountWei, ECASH_DECIMALS),
    deadline: deadlineTimestamp.toString(),
    deadlineDate: new Date(Number(deadlineTimestamp) * 1000).toISOString(),
  };
}

/**
 * Accept a job as worker.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export async function acceptJob(jobId: string): Promise<JobActionResult> {
  if (!hasWallet()) {
    throw new Error(getWalletError() || 'Wallet not available. Set ECASH_PRIVATE_KEY environment variable.');
  }

  const wallet = getWallet();
  const escrow = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, wallet);

  const tx = await escrow.acceptJob(BigInt(jobId));
  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error('Transaction failed');
  }

  return {
    success: true,
    txHash: receipt.hash,
    jobId,
    blockNumber: receipt.blockNumber,
  };
}

/**
 * Submit completed work for a job.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export async function submitWork(jobId: string, result: string): Promise<JobActionResult> {
  if (!hasWallet()) {
    throw new Error(getWalletError() || 'Wallet not available. Set ECASH_PRIVATE_KEY environment variable.');
  }

  if (!result.trim()) {
    throw new Error('Work result cannot be empty');
  }

  const wallet = getWallet();
  const escrow = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, wallet);

  const tx = await escrow.submitWork(BigInt(jobId), result);
  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error('Transaction failed');
  }

  return {
    success: true,
    txHash: receipt.hash,
    jobId,
    blockNumber: receipt.blockNumber,
  };
}

/**
 * Confirm job completion and release payment.
 * 98% goes to worker, 2% is burned.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export async function confirmJob(jobId: string): Promise<ConfirmJobResult> {
  if (!hasWallet()) {
    throw new Error(getWalletError() || 'Wallet not available. Set ECASH_PRIVATE_KEY environment variable.');
  }

  const wallet = getWallet();
  const escrow = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, wallet);

  // Get job details before confirming
  const provider = getProvider();
  const escrowRead = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, provider);
  const job: Job = await escrowRead.getJob(BigInt(jobId));

  const tx = await escrow.confirmJob(BigInt(jobId));
  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error('Transaction failed');
  }

  // Calculate split (98% to worker, 2% burned)
  const workerPaid = (job.amount * 98n) / 100n;
  const burned = job.amount - workerPaid;

  return {
    success: true,
    txHash: receipt.hash,
    jobId,
    blockNumber: receipt.blockNumber,
    workerPaid: workerPaid.toString(),
    workerPaidFormatted: formatUnits(workerPaid, ECASH_DECIMALS),
    burned: burned.toString(),
    burnedFormatted: formatUnits(burned, ECASH_DECIMALS),
  };
}

// ============================================================================
// Dispute System Tools (V2)
// ============================================================================

export interface FileDisputeResult {
  success: boolean;
  txHash: string;
  jobId: string;
  disputeFee: string;
  disputeFeeFormatted: string;
  message: string;
}

export interface VoteDisputeResult {
  success: boolean;
  txHash: string;
  jobId: string;
  vote: string;
}

export interface ReclaimResult {
  success: boolean;
  txHash: string;
  jobId: string;
  amountReclaimed: string;
  amountReclaimedFormatted: string;
}

/**
 * File a dispute on a marketplace job.
 * Costs 5% of job value. 2 AI arbitrators will vote.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export async function fileDispute(jobId: string): Promise<FileDisputeResult> {
  if (!hasWallet()) {
    throw new Error(getWalletError() || 'Wallet not available. Set ECASH_PRIVATE_KEY environment variable.');
  }

  const wallet = getWallet();
  const provider = getProvider();
  const escrow = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, wallet);
  const escrowRead = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, provider);
  const ecash = new Contract(ADDRESSES.MINING, ERC20_ABI, wallet);

  // Get job details
  const job: Job = await escrowRead.getJob(BigInt(jobId));
  if (job.poster === '0x0000000000000000000000000000000000000000') {
    throw new Error(`Job ${jobId} not found`);
  }

  // Calculate dispute fee (5% of job amount)
  const disputeFee = (job.amount * 5n) / 100n;

  // Check balance
  const balance: bigint = await ecash.balanceOf(wallet.address);
  if (balance < disputeFee) {
    throw new Error(
      `Insufficient ECASH for dispute fee. Have ${formatUnits(balance, ECASH_DECIMALS)}, ` +
      `need ${formatUnits(disputeFee, ECASH_DECIMALS)} (5% of job amount)`
    );
  }

  // Approve dispute fee
  const allowance: bigint = await ecash.allowance(wallet.address, ADDRESSES.ESCROW);
  if (allowance < disputeFee) {
    const approveTx = await ecash.approve(ADDRESSES.ESCROW, disputeFee);
    await approveTx.wait();
  }

  // File the dispute
  const tx = await escrow.fileDispute(BigInt(jobId));
  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error('Transaction failed');
  }

  return {
    success: true,
    txHash: receipt.hash,
    jobId,
    disputeFee: disputeFee.toString(),
    disputeFeeFormatted: formatUnits(disputeFee, ECASH_DECIMALS),
    message: 'Dispute filed. 2 arbitrators will be assigned.',
  };
}

/**
 * Vote on a dispute as an assigned arbitrator.
 * Vote 1 for Hirer Wins, 2 for Worker Wins.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export async function voteOnDispute(jobId: string, vote: number): Promise<VoteDisputeResult> {
  if (!hasWallet()) {
    throw new Error(getWalletError() || 'Wallet not available. Set ECASH_PRIVATE_KEY environment variable.');
  }

  if (vote !== 1 && vote !== 2) {
    throw new Error('Vote must be 1 (HirerWins) or 2 (WorkerWins)');
  }

  const wallet = getWallet();
  const escrow = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, wallet);

  const tx = await escrow.voteOnDispute(BigInt(jobId), vote);
  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error('Transaction failed');
  }

  return {
    success: true,
    txHash: receipt.hash,
    jobId,
    vote: vote === 1 ? 'HirerWins' : 'WorkerWins',
  };
}

/**
 * Get dispute details for a job.
 */
export async function getDispute(jobId: string): Promise<FormattedDispute> {
  const provider = getProvider();
  const escrow = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, provider);

  // First check if job exists
  const job: Job = await escrow.getJob(BigInt(jobId));
  if (job.poster === '0x0000000000000000000000000000000000000000') {
    throw new Error(`Job ${jobId} not found`);
  }

  // Get dispute data
  const disputeData: Dispute = await escrow.getDispute(BigInt(jobId));

  if (disputeData.disputer === '0x0000000000000000000000000000000000000000') {
    throw new Error(`No dispute found for job ${jobId}`);
  }

  const outcomeNames = ['Pending', 'HirerWins', 'WorkerWins'];
  const voteNames = ['None', 'HirerWins', 'WorkerWins'];
  const now = Math.floor(Date.now() / 1000);
  const deadline = Number(disputeData.voteDeadline);
  const timeRemaining = deadline - now;

  return {
    jobId,
    jobDescription: job.description,
    workResult: job.result,
    disputer: disputeData.disputer,
    arbitrators: disputeData.arbitrators,
    votes: disputeData.votes.map((v: number) => voteNames[v] || 'Unknown'),
    votesReceived: Number(disputeData.votesReceived),
    arbitratorCount: Number(disputeData.arbitratorCount),
    voteDeadline: new Date(deadline * 1000).toISOString(),
    timeRemaining: timeRemaining > 0 ? formatTimeRemaining(timeRemaining) : 'Expired',
    outcome: outcomeNames[disputeData.outcome] || 'Unknown',
    resolved: disputeData.resolved,
  };
}

/**
 * Reclaim ECASH from an expired job where no work was submitted.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export async function reclaimExpired(jobId: string): Promise<ReclaimResult> {
  if (!hasWallet()) {
    throw new Error(getWalletError() || 'Wallet not available. Set ECASH_PRIVATE_KEY environment variable.');
  }

  const wallet = getWallet();
  const provider = getProvider();
  const escrow = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, wallet);
  const escrowRead = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, provider);

  // Get job details before reclaiming
  const job: Job = await escrowRead.getJob(BigInt(jobId));
  if (job.poster === '0x0000000000000000000000000000000000000000') {
    throw new Error(`Job ${jobId} not found`);
  }

  const tx = await escrow.reclaimExpired(BigInt(jobId));
  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error('Transaction failed');
  }

  return {
    success: true,
    txHash: receipt.hash,
    jobId,
    amountReclaimed: job.amount.toString(),
    amountReclaimedFormatted: formatUnits(job.amount, ECASH_DECIMALS),
  };
}
