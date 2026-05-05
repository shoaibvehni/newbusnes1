const express = require('express');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const commissionController = require('../controllers/commissionController');

const router = express.Router();

router.use(authenticate);

router.get('/', commissionController.getRules);

router.post('/', [
  body('name').trim().notEmpty().withMessage('Rule name is required'),
  body('type').isIn(['percentage', 'fixed']).withMessage('Type must be percentage or fixed'),
  body('value').isFloat({ min: 0 }).withMessage('Valid value is required'),
], validate, commissionController.createRule);

router.put('/:id', commissionController.updateRule);
router.delete('/:id', commissionController.deleteRule);

router.post('/calculate', [
  body('bookingAmount').isFloat({ min: 0 }).withMessage('Valid booking amount is required'),
], validate, commissionController.calculate);

module.exports = router;
