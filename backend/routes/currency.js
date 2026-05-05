const express = require('express');
const { authenticate } = require('../middleware/auth');
const currencyController = require('../controllers/currencyController');

const router = express.Router();

router.get('/supported', currencyController.getSupportedCurrencies);
router.get('/rates', currencyController.getRates);
router.get('/convert', currencyController.convert);
router.post('/refresh', authenticate, currencyController.refreshRates);

module.exports = router;
