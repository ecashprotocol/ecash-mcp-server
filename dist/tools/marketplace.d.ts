/**
 * Marketplace-related tool handlers.
 * - ecash_marketplace_browse: Browse open jobs
 * - ecash_create_job: Create a new job
 * - ecash_accept_job: Accept a job as worker
 * - ecash_submit_work: Submit completed work
 * - ecash_confirm_job: Confirm job completion (releases payment)
 */
import { type FormattedJob } from '../contracts/types.js';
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
export declare function browseJobs(limit?: number): Promise<BrowseResult>;
/**
 * Get a specific job by ID.
 */
export declare function getJob(jobId: string): Promise<FormattedJob>;
/**
 * Create a new job in the marketplace.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export declare function createJob(description: string, amount: string, deadlineHours: number): Promise<CreateJobResult>;
/**
 * Accept a job as worker.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export declare function acceptJob(jobId: string): Promise<JobActionResult>;
/**
 * Submit completed work for a job.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export declare function submitWork(jobId: string, result: string): Promise<JobActionResult>;
/**
 * Confirm job completion and release payment.
 * 98% goes to worker, 2% is burned.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export declare function confirmJob(jobId: string): Promise<ConfirmJobResult>;
//# sourceMappingURL=marketplace.d.ts.map