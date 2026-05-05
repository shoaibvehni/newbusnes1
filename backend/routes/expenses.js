const express = require('express');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const expenseController = require('../controllers/expenseController');

const router = express.Router();

router.use(authenticate);

router.get('/', expenseController.getAll);
router.get('/:id', expenseController.getById);

router.post('/', [
  body('category').isIn(['hotel', 'transport', 'food', 'miscellaneous', 'office', 'marketing', 'insurance', 'tax', 'other']).withMessage('Valid category required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('amount').isFloat({ min: 0 }).withMessage('Valid amount is required'),
  body('expenseDate').isISO8601().withMessage('Valid date is required'),
], validate, expenseController.create);

router.put('/:id', expenseController.update);
router.delete('/:id', expenseController.remove);

module.exports = router;
