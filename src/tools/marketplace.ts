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
import { JobStatus, type Job, type FormattedJob } from '../contracts/types.js';

const ECASH_DECIMALS = 18;

/**
 * Format a job for API response.
 */
function formatJob(job: Job): FormattedJob {
  const statusNames = ['Open', 'Accepted', 'Submitted', 'Confirmed', 'Cancelled'];

  return {
    id: job.id.toString(),
    poster: job.poster,
    worker: job.worker === '0x0000000000000000000000000000000000000000' ? '' : job.worker,
    amount: job.amount.toString(),
    amountFormatted: formatUnits(job.amount, ECASH_DECIMALS),
    deadline: job.deadline.toString(),
    deadlineDate: new Date(Number(job.deadline) * 1000).toISOString(),
    description: job.description,
    result: job.result,
    status: statusNames[job.status] || 'Unknown',
  };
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
 */
export async function browseJobs(limit: number = 50): Promise<BrowseResult> {
  const provider = getProvider();
  const escrow = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, provider);

  const jobs: Job[] = await escrow.getOpenJobs(0, limit);

  const formattedJobs = jobs
    .filter((job: Job) => job.status === JobStatus.Open)
    .map(formatJob);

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

  if (amountWei <= 0n) {
    throw new Error('Amount must be greater than 0');
  }

  if (deadlineHours <= 0) {
    throw new Error('Deadline must be greater than 0 hours');
  }

  if (!description.trim()) {
    throw new Error('Description cannot be empty');
  }

  // Calculate deadline timestamp
  const deadlineTimestamp = BigInt(Math.floor(Date.now() / 1000) + deadlineHours * 3600);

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

  // Create the job
  const tx = await escrow.createJob(description, amountWei, deadlineTimestamp);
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
