/**
 * Wallet service — cryptographic key-pair generation.
 *
 * Keys are generated with Node's built-in `crypto.generateKeyPairSync` on the
 * `secp256k1` curve, then normalised to a compact hex representation:
 *
 *   - publicKey  → 33-byte compressed point, hex-encoded (the wallet address)
 *   - privateKey → 32-byte scalar, hex-encoded
 *
 * This compact format is intentionally library-agnostic: the same strings are
 * consumed by `@noble/curves` for signing/verifying on both the Node backend
 * and the React frontend (the browser has no equivalent of Node's `crypto`
 * signing API for secp256k1).
 */

const crypto = require('crypto');
const { secp256k1 } = require('@noble/curves/secp256k1');

/**
 * Generates a fresh secp256k1 wallet key pair.
 *
 * @returns {{ publicKey: string, privateKey: string }}
 *   `publicKey` is the compressed public key (wallet address); `privateKey`
 *   is the raw private scalar. Both are lowercase hex strings.
 */
function generateKeyPair() {
  const { privateKey } = crypto.generateKeyPairSync('ec', {
    namedCurve: 'secp256k1',
  });

  // The JWK export exposes the raw private scalar `d` as base64url.
  const { d } = privateKey.export({ format: 'jwk' });
  const privateKeyHex = Buffer.from(d, 'base64url').toString('hex');

  // Derive the compressed public key so it matches what the verifier expects.
  const publicKeyHex = Buffer.from(
    secp256k1.getPublicKey(privateKeyHex, true)
  ).toString('hex');

  return { publicKey: publicKeyHex, privateKey: privateKeyHex };
}

module.exports = { generateKeyPair };
