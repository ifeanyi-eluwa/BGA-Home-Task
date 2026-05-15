const { generateKeyPair } = require('../services/wallet.service');
const { sendCreated } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * POST /api/wallets
 * Generates a new cryptographic wallet and returns its key pair.
 *
 * The private key is returned exactly once and is never stored server-side —
 * the client is responsible for keeping it.
 */
const createWallet = (req, res, next) => {
  try {
    const { publicKey, privateKey } = generateKeyPair();
    logger.info(`Generated new wallet ${publicKey}`);

    sendCreated(res, {
      message:
        'Wallet created. Store the private key securely — it is never saved by the server.',
      wallet: { publicKey, privateKey },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { createWallet };
