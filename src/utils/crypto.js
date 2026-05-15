/**
 * Client-side transaction signing.
 *
 * Uses `@noble/curves` (secp256k1) so the private key never leaves the
 * browser — the same curve and compact hex encoding the backend uses for
 * verification.
 */

import { secp256k1 } from '@noble/curves/secp256k1';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';

/**
 * Computes a transaction hash identical to the backend's
 * `Transaction.calculateHash()` — SHA-256 over the concatenated fields.
 *
 * @param {{ fromAddress: string, toAddress: string, amount: number, timestamp: number }} tx
 * @returns {string} Hex-encoded SHA-256 hash.
 */
export const calculateTransactionHash = ({
  fromAddress,
  toAddress,
  amount,
  timestamp,
}) =>
  bytesToHex(
    sha256(utf8ToBytes(`${fromAddress}${toAddress}${amount}${timestamp}`))
  );

/**
 * Signs a transaction with the wallet's private key.
 *
 * The returned object includes the `timestamp` used for signing — the backend
 * needs it to reconstruct the same hash when verifying the signature.
 *
 * @param {{ fromAddress: string, toAddress: string, amount: number, privateKey: string }} params
 * @returns {{ fromAddress: string, toAddress: string, amount: number,
 *             timestamp: number, signature: string }} Signed transaction payload.
 */
export const signTransaction = ({
  fromAddress,
  toAddress,
  amount,
  privateKey,
}) => {
  const timestamp = Date.now();
  const hash = calculateTransactionHash({
    fromAddress,
    toAddress,
    amount,
    timestamp,
  });
  const signature = secp256k1.sign(hash, privateKey).toCompactHex();

  return { fromAddress, toAddress, amount, timestamp, signature };
};
