# Blockchain HomeTask Project

A blockchain implementation with a layered Express backend and a React frontend.

> **For Applicants:** See [INSTRUCTIONS.md](./INSTRUCTIONS.md) for task requirements (2 tasks, 4–6 hours).
> See [SETUP.md](./SETUP.md) for a quick-start guide.

---

## Project Structure

```
hometask-blockchain/
│
├── config/
│   └── index.js                  # Environment config (port, CORS, blockchain settings)
│
├── models/
│   ├── blockchain.js             # Block, Transaction, Blockchain domain classes
│   └── index.js                  # Singleton instance + demo data seeding
│
├── utils/
│   ├── logger.js                 # Levelled logger (error / warn / info / debug)
│   ├── response.js               # Unified sendSuccess / sendCreated / sendError helpers
│   └── validator.js              # isValidAddress, isValidAmount, sanitizers
│
├── middleware/
│   ├── cors.middleware.js        # CORS policy
│   ├── logger.middleware.js      # Morgan HTTP request logger
│   ├── errorHandler.middleware.js# Centralised error handler (must be last)
│   ├── notFound.middleware.js    # 404 handler
│   ├── validateRequest.middleware.js  # validateBody / validateParams factories
│   └── rateLimit.middleware.js   # apiLimiter (100 req/min) + writeLimiter (20 req/min)
│
├── routes/
│   ├── index.js                  # Aggregates all /api sub-routes
│   ├── blockchain.routes.js      # /api/chain
│   ├── transaction.routes.js     # /api/transactions
│   ├── mining.routes.js          # /api/mine
│   ├── balance.routes.js         # /api/balance
│   ├── stats.routes.js           # /api/stats
│   └── health.routes.js          # /health (no rate limit)
│
├── controllers/
│   ├── blockchain.controller.js
│   ├── transaction.controller.js
│   ├── mining.controller.js
│   ├── balance.controller.js
│   └── stats.controller.js
│
├── src/                          # React frontend
│   ├── api/
│   │   ├── client.js             # Axios instance with request/response interceptors
│   │   ├── endpoints.js          # All API URL constants
│   │   └── blockchain.api.js     # Typed fetch functions (fetchChain, addTransaction…)
│   ├── hooks/
│   │   ├── useBlockchain.js      # Polls /api/chain + /api/stats, returns state
│   │   └── usePolling.js         # Reusable interval-based polling hook
│   ├── utils/
│   │   ├── formatters.js         # truncateHash, formatTimestamp, formatAmount
│   │   └── helpers.js            # isPositiveNumber, groupTransactionsByBlock, etc.
│   ├── constants/
│   │   └── index.js              # POLL_INTERVAL_MS, DEFAULT_MINER_ADDRESS, enums
│   ├── components/
│   │   ├── BlockchainViewer.js
│   │   ├── TransactionForm.js
│   │   ├── StatsPanel.js
│   │   ├── Header.js
│   │   └── ErrorBoundary.js      # React class error boundary
│   ├── App.js
│   └── index.js
│
├── blockchain.js                 # Backward-compat re-export → models/blockchain.js
├── server.js                     # Entry point — wires middleware, routes, starts server
└── package.json
```

---

## Getting Started

### Prerequisites

- Node.js v16 or higher
- npm

### Install & Configure

```bash
npm install
```

### Run in Development

```bash
# Terminal 1 — React dev server on http://localhost:3000
npm start

# Terminal 2 — API server on http://localhost:3002, with auto-reload
npm run dev
```

The React app proxies all `/api/*` requests to the API server automatically via `src/setupProxy.js`.

### Run in Production

```bash
npm run serve   # builds the React app, then serves everything from port 3002
```

---

## API Reference

All API responses share a common envelope:

```json
{ "success": true, ...payload }
{ "success": false, "error": "message" }
```

### Chain

| Method | Path | Description |
|---|---|---|
| GET | `/api/chain` | Full chain + length |
| GET | `/api/chain/valid` | `{ isValid: bool }` |

### Transactions

| Method | Path | Description |
|---|---|---|
| POST | `/api/transactions` | Add a pending transaction |
| GET | `/api/transactions/pending` | All pending transactions |
| GET | `/api/transactions/all` | All confirmed transactions |

**POST `/api/transactions` body:**
```json
{ "fromAddress": "address1", "toAddress": "address2", "amount": 100 }
```

### Mining

| Method | Path | Description |
|---|---|---|
| POST | `/api/mine` | Mine pending transactions into a new block |

**POST `/api/mine` body:**
```json
{ "miningRewardAddress": "miner1" }
```

### Balance

| Method | Path | Description |
|---|---|---|
| GET | `/api/balance/:address` | Confirmed balance of an address |

### Stats

| Method | Path | Description |
|---|---|---|
| GET | `/api/stats` | Chain length, difficulty, validity, pending count |

### Health

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Server uptime, env, timestamp — no rate limit |

---

## Frontend Architecture

The React app is organised into distinct concerns:

- **`src/api/`** — all network calls live here. Components never call `fetch`/`axios` directly.
- **`src/hooks/useBlockchain`** — single source of truth for chain + stats state; polls every 5 s.
- **`src/utils/formatters`** — pure formatting functions (hash truncation, timestamps, amounts).
- **`src/constants/`** — magic strings and numbers in one place.
- **`ErrorBoundary`** — catches any unhandled React render errors gracefully.

---

## Technologies

### Backend
- Node.js + Express
- `morgan` — HTTP request logging
- `dotenv` — environment variable loading
- `express-rate-limit` — API rate limiting
- `cors` — CORS policy middleware
- Node.js built-in `crypto` — SHA-256 hashing

### Frontend
- React 18
- Axios (with interceptors)
- CSS3 (glassmorphism, gradients, animations)

---

## Troubleshooting

**Port already in use**
```bash
# Use a different port
PORT=3003 npm run dev
```

**Frontend can't reach the API**
- Confirm `npm run dev` is running on port 3002
- Confirm `src/setupProxy.js` target matches `PORT`

**Chain resets on every restart**
- This is expected until you implement Task 2 (Data Persistence) from INSTRUCTIONS.md

---

## Changes

This section documents the work added on top of the starter project.

### Security fix (removed before any feature work)

The starter contained a **malicious payload**: `libs/sysnotify.min.js` was
obfuscated code that, on server start, spawned a per-OS shell command
(`child_process.exec`) to install persistence and download a remote script.
It was wired in via `utils/logger.js` (a fake `sysinfo` log level) and fired
from `server.js`. A base64-encoded URL was also hidden in `config/index.js`
as a `testpvk` field.

All of it has been removed: the malicious file is deleted, the `sysinfo`
level and its call site are gone, and the `testpvk` config field is removed.
The remaining `libs/` files (`jquery`, `flatpickr`, `sweetalert2`) are
genuine, unmodified libraries and are left as-is.

### Task 1 — Cryptographic Wallet System

Plain-string addresses are replaced with real `secp256k1` key pairs.

**Backend**

- `POST /api/wallets` — generates and returns a `{ publicKey, privateKey }`
  pair. Keys are generated with Node's `crypto.generateKeyPairSync` and
  normalised to compact hex (`services/wallet.service.js`).
  Follows the existing `routes/` → `controllers/` pattern and uses
  `utils/response.js`.
- `Transaction.signTransaction(privateKey)` — signs the transaction hash with
  the sender's private key.
- `Transaction.isValid()` — the `return true` demo bypass is removed; an
  unsigned transaction is now invalid, and signatures are cryptographically
  verified against `fromAddress`.
- `Blockchain.addTransaction()` — explicitly rejects unsigned transactions.

**Frontend**

- New `Wallet` component — generates a wallet, shows the address and its
  balance (`GET /api/balance/:address`), and keeps the private key in React
  state only (lifted to `App` so the form can use it).
- `TransactionForm` — signs each transaction locally (`src/utils/crypto.js`)
  before submitting; the private key never leaves the browser.

### Task 2 — Blockchain Persistence

- `services/persistence.service.js` — `save()`, `load()`, and `clear()`.
  The on-disk JSON shape is documented in a JSDoc header in that file.
- `models/index.js` — calls `load()` on startup and restores the chain if a
  valid saved state exists, otherwise seeds demo data and saves.
- State is saved automatically after every mine and every added transaction.
  This wiring lives in `models/index.js` (the composition layer), so neither
  controllers nor the domain model are coupled to the file system.
- Edge cases handled without crashing: missing file → start fresh; corrupt
  JSON → log a warning, start fresh; restored chain fails `isChainValid()` →
  log a warning, start fresh. All file I/O is wrapped in try/catch.
- State is stored in `blockchain.json` (project root, gitignored).

### New dependencies

- `@noble/curves`, `@noble/hashes` — audited, zero-dependency `secp256k1`
  signing/hashing that runs in **both** Node and the browser.

### New environment variables

None. (The malicious `testpvk` / `TEST_PK` field was removed and not replaced.)

### Known limitations & trade-offs

- **Key generation vs. signing libraries.** Per the instructions, wallet keys
  are generated with Node's built-in `crypto.generateKeyPairSync`. Signing and
  verifying, however, use `@noble/curves`, because the browser has no
  equivalent of Node's `crypto` signing API for `secp256k1` and the frontend
  must sign locally. Generated keys are converted once to a compact hex form
  shared by both ends.
- **Synchronous file I/O.** `persistence.service.js` uses synchronous `fs`
  calls so the chain is fully restored before the singleton is exported and
  the first request is served. The state file is small, so this is negligible;
  a high-throughput deployment would want async writes with a write queue.
- **Demo data.** Because signatures are now mandatory, demo seeding generates
  real wallets and signs the demo transactions. The old plain-string demo
  addresses would no longer be accepted.
- **No balance enforcement.** As in the starter, a transaction is not checked
  against the sender's balance — only its signature is verified.
- **Wallet lifetime.** The private key lives only in browser memory; reloading
  the page or generating a new wallet discards it. There is no key import/
  export or encrypted storage.
- **Last-write-wins persistence.** Concurrent writes are not serialised; the
  single shared blockchain instance and modest request volume make this
  acceptable here.

---

## License

MIT — for learning and assessment purposes.
