const { Router } = require('express');
const { createWallet } = require('../controllers/wallet.controller');
const { writeLimiter } = require('../middleware/rateLimit.middleware');

const router = Router();

// No request body is required, so `validateBody` is not applicable here.
router.post('/', writeLimiter, createWallet);

module.exports = router;
