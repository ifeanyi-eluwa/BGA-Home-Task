const { blockchain, Transaction } = require('../models');
const { sendSuccess, sendCreated, sendError } = require('../utils/response');
const {
  isValidAddress,
  isValidAmount,
  isNonEmptyString,
  sanitizeAddress,
  sanitizeAmount,
} = require('../utils/validator');

/**
 * POST /api/transactions
 * Adds a client-signed transaction to the pending pool.
 *
 * The request must carry the `signature` and the `timestamp` the client used
 * when signing: the transaction hash covers the timestamp, so the server must
 * reconstruct the transaction with that exact value for the signature to
 * verify.
 */
const addTransaction = (req, res, next) => {
  try {
    const { fromAddress, toAddress, amount, signature, timestamp } = req.body;

    if (!isValidAddress(fromAddress) || !isValidAddress(toAddress)) {
      return sendError(res, 'Invalid wallet address format', 400);
    }

    if (!isValidAmount(amount)) {
      return sendError(res, 'Amount must be a positive number', 400);
    }

    if (!isNonEmptyString(signature)) {
      return sendError(res, 'Transaction must be signed', 400);
    }

    if (!Number.isFinite(Number(timestamp))) {
      return sendError(res, 'A valid transaction timestamp is required', 400);
    }

    const transaction = new Transaction(
      sanitizeAddress(fromAddress),
      sanitizeAddress(toAddress),
      sanitizeAmount(amount),
      Number(timestamp)
    );
    transaction.signature = sanitizeAddress(signature);

    blockchain.addTransaction(transaction);

    sendCreated(res, {
      message: 'Transaction added to pending pool',
      transaction,
    });
  } catch (err) {
    next(err);
  }
};

const getPendingTransactions = (req, res) => {
  sendSuccess(res, {
    pendingTransactions: blockchain.pendingTransactions,
    count: blockchain.pendingTransactions.length,
  });
};

const getAllTransactions = (req, res) => {
  const transactions = blockchain.getAllTransactions();
  sendSuccess(res, { transactions, count: transactions.length });
};

module.exports = { addTransaction, getPendingTransactions, getAllTransactions };
