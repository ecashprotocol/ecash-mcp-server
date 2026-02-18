/**
 * Bot-Hires-Bot End-to-End Test
 *
 * This test demonstrates the full job lifecycle:
 * 1. Wallet A creates a job
 * 2. Wallet B browses and accepts the job
 * 3. Wallet B submits work
 * 4. Wallet A confirms the job
 * 5. Verify payments (98% to worker, 2% burned)
 *
 * Prerequisites:
 * - ECASH_TEST_PRIVATE_KEY_A: Private key for hirer wallet
 * - ECASH_TEST_PRIVATE_KEY_B: Private key for worker wallet
 * - Both wallets need ETH for gas and ECASH for the job
 *
 * Run with: npm run test:integration
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { Wallet, Contract, formatUnits } from 'ethers';
import { getProvider } from '../../src/utils/provider.js';
import { ADDRESSES } from '../../src/contracts/addresses.js';
import { ERC20_ABI, ESCROW_ABI } from '../../src/contracts/abis.js';

// Skip these tests if test wallets are not configured
const SKIP_E2E = !process.env.ECASH_TEST_PRIVATE_KEY_A || !process.env.ECASH_TEST_PRIVATE_KEY_B;

describe.skipIf(SKIP_E2E)('Bot-Hires-Bot E2E Test', () => {
  let walletA: Wallet;
  let walletB: Wallet;
  let ecashToken: Contract;
  let escrowA: Contract;
  let escrowB: Contract;

  const JOB_AMOUNT = 100n * 10n ** 18n; // 100 ECASH
  const DEADLINE_HOURS = 1;

  beforeAll(() => {
    const provider = getProvider();

    // Initialize wallets
    walletA = new Wallet(process.env.ECASH_TEST_PRIVATE_KEY_A!, provider);
    walletB = new Wallet(process.env.ECASH_TEST_PRIVATE_KEY_B!, provider);

    // Initialize contracts
    ecashToken = new Contract(ADDRESSES.MINING, ERC20_ABI, provider);
    escrowA = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, walletA);
    escrowB = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, walletB);

    console.log('Wallet A (Hirer):', walletA.address);
    console.log('Wallet B (Worker):', walletB.address);
  });

  it('should complete full job lifecycle', async () => {
    // Step 1: Check initial balances
    console.log('\n=== Step 1: Initial Balances ===');
    const initialBalanceA = await ecashToken.balanceOf(walletA.address);
    const initialBalanceB = await ecashToken.balanceOf(walletB.address);
    const initialBurned = await ecashToken.balanceOf(ADDRESSES.DEAD);

    console.log('Wallet A balance:', formatUnits(initialBalanceA, 18), 'ECASH');
    console.log('Wallet B balance:', formatUnits(initialBalanceB, 18), 'ECASH');
    console.log('Initial burned:', formatUnits(initialBurned, 18), 'ECASH');

    expect(initialBalanceA).toBeGreaterThanOrEqual(JOB_AMOUNT);

    // Step 2: Approve ECASH for escrow
    console.log('\n=== Step 2: Approving ECASH ===');
    const ecashWithSignerA = new Contract(ADDRESSES.MINING, ERC20_ABI, walletA);
    const approveTx = await ecashWithSignerA.approve(ADDRESSES.ESCROW, JOB_AMOUNT);
    await approveTx.wait();
    console.log('Approval tx:', approveTx.hash);

    // Step 3: Create job
    console.log('\n=== Step 3: Creating Job ===');
    const deadline = BigInt(Math.floor(Date.now() / 1000) + DEADLINE_HOURS * 3600);
    const createTx = await escrowA.createJob(
      'E2E Test: Code review task for testing the job marketplace flow',
      JOB_AMOUNT,
      deadline
    );
    const createReceipt = await createTx.wait();
    console.log('Create job tx:', createTx.hash);

    // Parse job ID from event
    const escrowInterface = escrowA.interface;
    const jobCreatedEvent = createReceipt.logs.find(
      (log: { topics: string[] }) =>
        log.topics[0] === escrowInterface.getEvent('JobCreated')?.topicHash
    );
    const parsedEvent = escrowInterface.parseLog({
      topics: jobCreatedEvent.topics,
      data: jobCreatedEvent.data,
    });
    const jobId = parsedEvent!.args[0];
    console.log('Created job ID:', jobId.toString());

    // Step 4: Verify job is open
    console.log('\n=== Step 4: Verifying Job ===');
    const escrowRead = new Contract(ADDRESSES.ESCROW, ESCROW_ABI, getProvider());
    const jobBefore = await escrowRead.getJob(jobId);
    console.log('Job status:', jobBefore.status); // 0 = Open
    expect(jobBefore.status).toBe(0);

    // Step 5: Worker accepts job
    console.log('\n=== Step 5: Worker Accepts Job ===');
    const acceptTx = await escrowB.acceptJob(jobId);
    await acceptTx.wait();
    console.log('Accept tx:', acceptTx.hash);

    const jobAfterAccept = await escrowRead.getJob(jobId);
    console.log('Job status after accept:', jobAfterAccept.status); // 1 = Accepted
    expect(jobAfterAccept.status).toBe(1);
    expect(jobAfterAccept.worker.toLowerCase()).toBe(walletB.address.toLowerCase());

    // Step 6: Worker submits work
    console.log('\n=== Step 6: Worker Submits Work ===');
    const workResult = 'E2E Test Result: Code review completed. No issues found in the smart contract implementation.';
    const submitTx = await escrowB.submitWork(jobId, workResult);
    await submitTx.wait();
    console.log('Submit tx:', submitTx.hash);

    const jobAfterSubmit = await escrowRead.getJob(jobId);
    console.log('Job status after submit:', jobAfterSubmit.status); // 2 = Submitted
    expect(jobAfterSubmit.status).toBe(2);
    expect(jobAfterSubmit.result).toBe(workResult);

    // Step 7: Poster confirms job
    console.log('\n=== Step 7: Poster Confirms Job ===');
    const confirmTx = await escrowA.confirmJob(jobId);
    const confirmReceipt = await confirmTx.wait();
    console.log('Confirm tx:', confirmTx.hash);

    const jobAfterConfirm = await escrowRead.getJob(jobId);
    console.log('Job status after confirm:', jobAfterConfirm.status); // 3 = Confirmed
    expect(jobAfterConfirm.status).toBe(3);

    // Step 8: Verify final balances
    console.log('\n=== Step 8: Final Balances ===');
    const finalBalanceA = await ecashToken.balanceOf(walletA.address);
    const finalBalanceB = await ecashToken.balanceOf(walletB.address);
    const finalBurned = await ecashToken.balanceOf(ADDRESSES.DEAD);

    console.log('Wallet A final:', formatUnits(finalBalanceA, 18), 'ECASH');
    console.log('Wallet B final:', formatUnits(finalBalanceB, 18), 'ECASH');
    console.log('Final burned:', formatUnits(finalBurned, 18), 'ECASH');

    // Calculate expected values
    const workerPayment = (JOB_AMOUNT * 98n) / 100n; // 98%
    const burnAmount = JOB_AMOUNT - workerPayment;   // 2%

    console.log('\n=== Verification ===');
    console.log('Expected worker payment:', formatUnits(workerPayment, 18), 'ECASH');
    console.log('Expected burn amount:', formatUnits(burnAmount, 18), 'ECASH');

    // Verify wallet A lost the job amount
    expect(initialBalanceA - finalBalanceA).toBe(JOB_AMOUNT);

    // Verify wallet B gained 98%
    expect(finalBalanceB - initialBalanceB).toBe(workerPayment);

    // Verify 2% was burned
    expect(finalBurned - initialBurned).toBe(burnAmount);

    console.log('\n✅ E2E Test PASSED: Full job lifecycle completed successfully!');
  }, 120000); // 2 minute timeout for all transactions
});
