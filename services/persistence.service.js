/**
 * Persistence service — saves and restores blockchain state to/from disk.
 *
 * State is stored as a single plain-JSON file (`blockchain.json` in the
 * project root, gitignored). File shape:
 *
 * {
 *   "difficulty": number,            // proof-of-work difficulty
 *   "miningReward": number,          // coinbase reward per block
 *   "chain": [                       // ordered list of blocks
 *     {
 *       "timestamp": number,
 *       "transactions": Transaction[],
 *       "previousHash": string,
 *       "nonce": number,
 *       "hash": string
 *     }
 *   ],
 *   "pendingTransactions": Transaction[]
 * }
 *
 * where Transaction = {
 *   fromAddress: string|null,
 *   toAddress: string,
 *   amount: number,
 *   timestamp: number,
 *   signature: string
 * }
 *
 * All file I/O is wrapped in try/catch — a persistence failure is logged but
 * never propagates, so the server can never crash because of this module.
 * I/O is synchronous on purpose: `load()` runs while the blockchain singleton
 * is being constructed, so the chain must be fully restored before the first
 * request is served. The state file is tiny, so blocking I/O is negligible.
 */

const fs = require('fs');
const path = require('path');

const logger = require('../utils/logger');
const { Blockchain, Block, Transaction } = require('../models/blockchain');

/** Absolute path of the persisted state file. */
const STATE_FILE = path.join(__dirname, '..', 'blockchain.json');

/**
 * Rebuilds a {@link Transaction} instance from a plain saved object so its
 * methods (e.g. `isValid`, `calculateHash`) are available again.
 *
 * @param {object} data Serialised transaction.
 * @returns {Transaction}
 */
function reviveTransaction(data) {
  const tx = new Transaction(
    data.fromAddress,
    data.toAddress,
    data.amount,
    data.timestamp
  );
  tx.signature = data.signature || '';
  return tx;
}

/**
 * Rebuilds a {@link Block} instance from a plain saved object, preserving its
 * mined `nonce` and `hash` rather than recomputing them.
 *
 * @param {object} data Serialised block.
 * @returns {Block}
 */
function reviveBlock(data) {
  const block = new Block(
    data.timestamp,
    (data.transactions || []).map(reviveTransaction),
    data.previousHash
  );
  block.nonce = data.nonce;
  block.hash = data.hash;
  return block;
}

/**
 * Rebuilds a fully functional {@link Blockchain} from parsed JSON state.
 *
 * @param {object} state Parsed contents of the state file.
 * @returns {Blockchain}
 */
function deserialize(state) {
  const blockchain = new Blockchain(state.difficulty, state.miningReward);
  blockchain.chain = (state.chain || []).map(reviveBlock);
  blockchain.pendingTransactions = (state.pendingTransactions || []).map(
    reviveTransaction
  );
  return blockchain;
}

/**
 * Serialises the chain and pending transactions and writes them to disk.
 * Any failure is logged and swallowed.
 *
 * @param {Blockchain} blockchain The blockchain instance to persist.
 */
function save(blockchain) {
  try {
    const state = {
      difficulty: blockchain.difficulty,
      miningReward: blockchain.miningReward,
      chain: blockchain.chain,
      pendingTransactions: blockchain.pendingTransactions,
    };

    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
    logger.debug('Blockchain state saved to disk');
  } catch (err) {
    logger.error(`Failed to save blockchain state: ${err.message}`);
  }
}

/**
 * Reads and restores blockchain state from disk.
 *
 * Returns `null` (and the caller should start fresh) when:
 *   - no state file exists,
 *   - the file is corrupt / not valid JSON,
 *   - the restored chain fails `isChainValid()`.
 *
 * @returns {Blockchain|null} A restored blockchain, or `null`.
 */
function load() {
  try {
    if (!fs.existsSync(STATE_FILE)) {
      logger.info('No saved blockchain state found — starting fresh');
      return null;
    }

    const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
    const blockchain = deserialize(state);

    if (!blockchain.isChainValid()) {
      logger.warn('Saved blockchain failed validation — starting fresh');
      return null;
    }

    logger.info(
      `Restored blockchain state — ${blockchain.chain.length} block(s), ` +
        `${blockchain.pendingTransactions.length} pending`
    );
    return blockchain;
  } catch (err) {
    logger.warn(
      `Could not load blockchain state (${err.message}) — starting fresh`
    );
    return null;
  }
}

/**
 * Deletes the persisted state file, if present. Useful for tests and resets.
 */
function clear() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      fs.unlinkSync(STATE_FILE);
      logger.info('Cleared saved blockchain state');
    }
  } catch (err) {
    logger.error(`Failed to clear blockchain state: ${err.message}`);
  }
}

module.exports = { save, load, clear, STATE_FILE };
