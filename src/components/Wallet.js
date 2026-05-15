import React, { useState, useEffect, useCallback } from 'react';
import './Wallet.css';
import { createWallet, fetchBalance } from '../api/blockchain.api';
import { truncateHash, formatAmount } from '../utils/formatters';

/**
 * Wallet panel.
 *
 * Generates a cryptographic key pair via `POST /api/wallets`, shows the
 * public key (wallet address) and its confirmed balance, and keeps the
 * private key in component-lifted state only — it is never sent back to the
 * server.
 *
 * @param {object} props
 * @param {{ publicKey: string, privateKey: string }|null} props.wallet
 *   The active wallet, owned by the parent so `TransactionForm` can sign with it.
 * @param {(wallet: { publicKey: string, privateKey: string }) => void} props.onWalletCreated
 *   Called with the freshly generated wallet.
 */
const Wallet = ({ wallet, onWalletCreated }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [balance, setBalance] = useState(null);
  const [revealKey, setRevealKey] = useState(false);

  const refreshBalance = useCallback(async () => {
    if (!wallet) return;
    try {
      const data = await fetchBalance(wallet.publicKey);
      setBalance(data.balance);
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to fetch balance');
    }
  }, [wallet]);

  useEffect(() => {
    refreshBalance();
  }, [refreshBalance]);

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await createWallet();
      setBalance(null);
      setRevealKey(false);
      onWalletCreated(data.wallet);
    } catch (err) {
      setError(err.message || 'Failed to create wallet');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wallet-panel">
      <h2 className="panel-title">Wallet</h2>

      {error && <div className="wallet-error">{error}</div>}

      {!wallet ? (
        <>
          <p className="wallet-hint">
            Generate a cryptographic wallet to send signed transactions.
          </p>
          <button
            className="submit-button"
            onClick={handleGenerate}
            disabled={loading}
          >
            {loading ? 'Generating...' : 'Generate Wallet'}
          </button>
        </>
      ) : (
        <div className="wallet-details">
          <div className="wallet-field">
            <span className="wallet-label">Address (public key)</span>
            <code className="wallet-value" title={wallet.publicKey}>
              {truncateHash(wallet.publicKey, 12)}
            </code>
          </div>

          <div className="wallet-field">
            <span className="wallet-label">Confirmed balance</span>
            <span className="wallet-balance">
              {balance === null ? '…' : formatAmount(balance)}
            </span>
          </div>

          <div className="wallet-field">
            <span className="wallet-label">Private key (this browser only)</span>
            <code className="wallet-value wallet-private" title="Never shared">
              {revealKey ? wallet.privateKey : '•'.repeat(32)}
            </code>
            <button
              type="button"
              className="wallet-link"
              onClick={() => setRevealKey((v) => !v)}
            >
              {revealKey ? 'Hide' : 'Reveal'}
            </button>
          </div>

          <div className="wallet-actions">
            <button
              type="button"
              className="wallet-secondary"
              onClick={refreshBalance}
            >
              Refresh Balance
            </button>
            <button
              type="button"
              className="wallet-secondary"
              onClick={handleGenerate}
              disabled={loading}
            >
              {loading ? 'Generating...' : 'New Wallet'}
            </button>
          </div>

          <p className="wallet-warning">
            ⚠ The private key stays in this browser and is never saved by the
            server. If you reload the page or generate a new wallet, it is gone.
          </p>
        </div>
      )}
    </div>
  );
};

export default Wallet;
