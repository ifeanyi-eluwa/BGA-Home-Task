const crypto = require('crypto');
const { secp256k1 } = require('@noble/curves/secp256k1');

class Block {
  constructor(timestamp, transactions, previousHash = '') {
    this.timestamp = timestamp;
    this.transactions = transactions;
    this.previousHash = previousHash;
    this.nonce = 0;
    this.hash = this.calculateHash();
  }

  calculateHash() {
    return crypto
      .createHash('sha256')
      .update(
        this.previousHash +
          this.timestamp +
          JSON.stringify(this.transactions) +
          this.nonce
      )
      .digest('hex');
  }

  mineBlock(difficulty) {
    const target = Array(difficulty + 1).join('0');

    while (this.hash.substring(0, difficulty) !== target) {
      this.nonce++;
      this.hash = this.calculateHash();
    }
  }

  hasValidTransactions() {
    for (const tx of this.transactions) {
      if (!tx.isValid()) {
        return false;
      }
    }
    return true;
  }
}

class Transaction {
  /**
   * @param {string|null} fromAddress Sender wallet address (compressed public
   *   key hex). `null` denotes a mining-reward (coinbase) transaction.
   * @param {string} toAddress Recipient wallet address.
   * @param {number} amount Transferred amount.
   * @param {number} [timestamp] Creation time in epoch ms. Accepted explicitly
   *   so a signed transaction can be reconstructed with the exact timestamp it
   *   was signed against (the signature covers the timestamp).
   */
  constructor(fromAddress, toAddress, amount, timestamp = Date.now()) {
    this.fromAddress = fromAddress;
    this.toAddress = toAddress;
    this.amount = amount;
    this.timestamp = timestamp;
    this.signature = '';
  }

  calculateHash() {
    return crypto
      .createHash('sha256')
      .update(this.fromAddress + this.toAddress + this.amount + this.timestamp)
      .digest('hex');
  }

  /**
   * Signs this transaction's hash with the sender's private key.
   *
   * @param {string} privateKeyHex secp256k1 private key (raw scalar hex).
   * @throws {Error} If the key does not correspond to `fromAddress`.
   */
  signTransaction(privateKeyHex) {
    const derivedAddress = Buffer.from(
      secp256k1.getPublicKey(privateKeyHex, true)
    ).toString('hex');

    if (derivedAddress !== this.fromAddress) {
      throw new Error('You cannot sign transactions for other wallets!');
    }

    this.signature = secp256k1
      .sign(this.calculateHash(), privateKeyHex)
      .toCompactHex();
  }

  /**
   * Verifies the transaction's signature against its sender address.
   *
   * @returns {boolean} `true` if the transaction is a mining reward or carries
   *   a valid signature produced by the owner of `fromAddress`.
   */
  isValid() {
    // Mining-reward transactions have no sender and are minted by the chain.
    if (this.fromAddress === null) return true;

    // An unsigned transaction is never valid.
    if (!this.signature || this.signature.length === 0) {
      return false;
    }

    try {
      return secp256k1.verify(
        this.signature,
        this.calculateHash(),
        this.fromAddress
      );
    } catch {
      return false;
    }
  }
}

class Blockchain {
  constructor(difficulty, miningReward) {
    this.chain = [this.createGenesisBlock()];
    this.difficulty = difficulty || 2;
    this.pendingTransactions = [];
    this.miningReward = miningReward || 100;
  }

  createGenesisBlock() {
    return new Block(Date.now(), [], '0');
  }

  getLatestBlock() {
    return this.chain[this.chain.length - 1];
  }

  minePendingTransactions(miningRewardAddress) {
    const rewardTx = new Transaction(null, miningRewardAddress, this.miningReward);
    this.pendingTransactions.push(rewardTx);

    const block = new Block(
      Date.now(),
      this.pendingTransactions,
      this.getLatestBlock().hash
    );
    block.mineBlock(this.difficulty);

    this.chain.push(block);
    this.pendingTransactions = [];
  }

  addTransaction(transaction) {
    if (!transaction.fromAddress || !transaction.toAddress) {
      throw new Error('Transaction must include from and to address');
    }

    if (!transaction.signature || transaction.signature.length === 0) {
      throw new Error('Cannot add an unsigned transaction to the chain');
    }

    if (!transaction.isValid()) {
      throw new Error('Cannot add invalid transaction to chain');
    }

    this.pendingTransactions.push(transaction);
  }

  getBalanceOfAddress(address) {
    let balance = 0;

    for (const block of this.chain) {
      for (const trans of block.transactions) {
        if (trans.fromAddress === address) balance -= trans.amount;
        if (trans.toAddress === address) balance += trans.amount;
      }
    }

    return balance;
  }

  isChainValid() {
    for (let i = 1; i < this.chain.length; i++) {
      const current = this.chain[i];
      const previous = this.chain[i - 1];

      if (!current.hasValidTransactions()) return false;
      if (current.hash !== current.calculateHash()) return false;
      if (current.previousHash !== previous.hash) return false;
    }

    return true;
  }

  getAllTransactions() {
    return this.chain.flatMap((block) => block.transactions);
  }
}

module.exports = { Blockchain, Block, Transaction };
