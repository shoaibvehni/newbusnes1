const express = require('express');
const { authenticate } = require('../middleware/auth');
const reportController = require('../controllers/reportController');

const router = express.Router();

router.use(authenticate);

router.get('/dashboard', reportController.getDashboardStats);
router.get('/monthly', reportController.getMonthlyReport);
router.get('/yearly', reportController.getYearlyReport);
router.get('/tax', reportController.getTaxSummary);

module.exports = router;
