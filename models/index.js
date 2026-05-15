const config = require('../config');
const logger = require('../utils/logger');
const { Blockchain, Block, Transaction } = require('./blockchain');
const persistence = require('../services/persistence.service');
const { generateKeyPair } = require('../services/wallet.service');

/**
 * Seeds the given blockchain with demo data.
 *
 * Because real cryptographic signatures are now required, the demo
 * transactions are funded by freshly generated wallets and properly signed —
 * plain string addresses would be rejected by `addTransaction`.
 *
 * @param {Blockchain} chain The blockchain instance to seed.
 */
const seedDemoData = (chain) => {
  if (!config.demoData.enabled) {
    return;
  }

  const wallets = {};
  const walletFor = (name) => {
    if (!wallets[name]) {
      wallets[name] = generateKeyPair();
    }
    return wallets[name];
  };

  for (const { from, to, amount } of config.demoData.transactions) {
    const sender = walletFor(from);
    const transaction = new Transaction(
      sender.publicKey,
      walletFor(to).publicKey,
      amount
    );
    transaction.signTransaction(sender.privateKey);
    chain.addTransaction(transaction);
  }

  if (chain.pendingTransactions.length > 0) {
    chain.minePendingTransactions(config.blockchain.initialMinerAddress);
    logger.info('Seeded demo blockchain data with cryptographic wallets');
  }
};

// Restore from disk if a saved state exists; otherwise start fresh + seed.
let blockchain = persistence.load();

if (!blockchain) {
  blockchain = new Blockchain(
    config.blockchain.difficulty,
    config.blockchain.miningReward
  );
  seedDemoData(blockchain);
  persistence.save(blockchain);
}

// ── Persistence wiring ─────────────────────────────────────────────────────
// Persist automatically after every state-changing operation. This is done
// here, in the composition layer, so neither the domain model nor the
// controllers are coupled to the file system.
for (const method of ['addTransaction', 'minePendingTransactions']) {
  const original = blockchain[method].bind(blockchain);
  blockchain[method] = (...args) => {
    const result = original(...args);
    persistence.save(blockchain);
    return result;
  };
}

module.exports = {
  blockchain,
  Blockchain,
  Block,
  Transaction,
};
