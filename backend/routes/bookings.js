const express = require('express');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const bookingController = require('../controllers/bookingController');

const router = express.Router();

router.use(authenticate);

router.get('/', bookingController.getAll);
router.get('/:id', bookingController.getById);

router.post('/', [
  body('clientId').notEmpty().withMessage('Client ID is required'),
  body('bookingDate').isISO8601().withMessage('Valid booking date is required'),
  body('bookingAmount').isFloat({ min: 0 }).withMessage('Valid booking amount is required'),
], validate, bookingController.create);

router.put('/:id', bookingController.update);
router.delete('/:id', bookingController.remove);

module.exports = router;
