/**
 * Wallet-related tool handlers.
 * - ecash_check_balance: Check ECASH balance for an address
 * - ecash_send: Send ECASH to another address
 */

import { Contract, getAddress, formatUnits, parseUnits } from 'ethers';
import { getProvider } from '../utils/provider.js';
import { getWallet, hasWallet, getWalletError } from '../utils/wallet.js';
import { ADDRESSES } from '../contracts/addresses.js';
import { ERC20_ABI } from '../contracts/abis.js';

const ECASH_DECIMALS = 18;

export interface BalanceResult {
  address: string;
  balance: string;
  balanceFormatted: string;
  symbol: string;
}

export interface SendResult {
  success: boolean;
  txHash: string;
  from: string;
  to: string;
  amount: string;
  amountFormatted: string;
  blockNumber: number;
}

/**
 * Validate and normalize an Ethereum address.
 * Throws if address is invalid.
 */
function validateAddress(address: string): string {
  try {
    return getAddress(address);
  } catch {
    throw new Error(`Invalid address format: ${address}`);
  }
}

/**
 * Check ECASH balance for an address.
 */
export async function checkBalance(address: string): Promise<BalanceResult> {
  const normalizedAddress = validateAddress(address);

  const provider = getProvider();
  const ecashContract = new Contract(ADDRESSES.MINING, ERC20_ABI, provider);

  const balance: bigint = await ecashContract.balanceOf(normalizedAddress);

  return {
    address: normalizedAddress,
    balance: balance.toString(),
    balanceFormatted: formatUnits(balance, ECASH_DECIMALS),
    symbol: 'ECASH',
  };
}

/**
 * Send ECASH to another address.
 * Requires ECASH_PRIVATE_KEY to be set.
 */
export async function sendEcash(
  to: string,
  amount: string
): Promise<SendResult> {
  // Check if wallet is available
  if (!hasWallet()) {
    const error = getWalletError();
    throw new Error(error || 'Wallet not available. Set ECASH_PRIVATE_KEY environment variable.');
  }

  const wallet = getWallet();
  const toAddress = validateAddress(to);

  // Parse amount (supports decimal input like "100.5")
  const amountWei = parseUnits(amount, ECASH_DECIMALS);

  if (amountWei <= 0n) {
    throw new Error('Amount must be greater than 0');
  }

  // Create contract instance with wallet for signing
  const ecashContract = new Contract(ADDRESSES.MINING, ERC20_ABI, wallet);

  // Check balance before sending
  const balance: bigint = await ecashContract.balanceOf(wallet.address);
  if (balance < amountWei) {
    throw new Error(
      `Insufficient balance. Have ${formatUnits(balance, ECASH_DECIMALS)} ECASH, ` +
      `trying to send ${formatUnits(amountWei, ECASH_DECIMALS)} ECASH`
    );
  }

  // Execute transfer
  const tx = await ecashContract.transfer(toAddress, amountWei);
  const receipt = await tx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error('Transaction failed');
  }

  return {
    success: true,
    txHash: receipt.hash,
    from: wallet.address,
    to: toAddress,
    amount: amountWei.toString(),
    amountFormatted: formatUnits(amountWei, ECASH_DECIMALS),
    blockNumber: receipt.blockNumber,
  };
}
