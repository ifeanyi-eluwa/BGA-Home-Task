import React, { useState } from 'react';
import './TransactionForm.css';
import { addTransaction } from '../api/blockchain.api';
import { signTransaction } from '../utils/crypto';
import { truncateHash } from '../utils/formatters';

/**
 * Transaction form.
 *
 * The sender is always the active wallet. On submit, the transaction is
 * signed locally with the wallet's private key (see `utils/crypto`) and only
 * the signed payload is sent to the server.
 *
 * @param {object} props
 * @param {{ publicKey: string, privateKey: string }|null} props.wallet Active wallet.
 * @param {() => void} props.onTransactionAdded Called after a successful submit.
 */
const TransactionForm = ({ wallet, onTransactionAdded }) => {
  const [formData, setFormData] = useState({ toAddress: '', amount: '' });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!wallet) {
      setMessage('Create a wallet first to send a transaction.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const signedTransaction = signTransaction({
        fromAddress: wallet.publicKey,
        toAddress: formData.toAddress.trim(),
        amount: parseFloat(formData.amount),
        privateKey: wallet.privateKey,
      });

      await addTransaction(signedTransaction);
      setMessage('Transaction signed and added successfully!');
      setFormData({ toAddress: '', amount: '' });
      onTransactionAdded();
    } catch (err) {
      setMessage(err.message || 'Failed to add transaction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="transaction-form">
      <h2 className="panel-title">Create Transaction</h2>

      {!wallet ? (
        <p className="form-hint">
          Generate a wallet above to start sending signed transactions.
        </p>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="fromAddress">From Address (your wallet)</label>
            <input
              type="text"
              id="fromAddress"
              name="fromAddress"
              value={truncateHash(wallet.publicKey, 12)}
              title={wallet.publicKey}
              readOnly
              disabled
            />
          </div>

          <div className="form-group">
            <label htmlFor="toAddress">To Address</label>
            <input
              type="text"
              id="toAddress"
              name="toAddress"
              value={formData.toAddress}
              onChange={handleChange}
              placeholder="Recipient public key"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="amount">Amount</label>
            <input
              type="number"
              id="amount"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              placeholder="e.g., 100"
              step="0.01"
              min="0"
              required
            />
          </div>

          {message && (
            <div
              className={`form-message ${
                message.includes('success') ? 'success' : 'error'
              }`}
            >
              {message}
            </div>
          )}

          <button type="submit" className="submit-button" disabled={loading}>
            {loading ? 'Signing & Adding...' : 'Sign & Add Transaction'}
          </button>
        </form>
      )}
    </div>
  );
};

export default TransactionForm;
