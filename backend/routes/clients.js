const express = require('express');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const clientController = require('../controllers/clientController');

const router = express.Router();

router.use(authenticate);

router.get('/', clientController.getAll);
router.get('/:id', clientController.getById);

router.post('/', [
  body('name').trim().notEmpty().withMessage('Client name is required'),
  body('email').optional().isEmail().withMessage('Valid email required'),
  body('currency').optional().isIn(['USD', 'GBP', 'EUR', 'PKR']).withMessage('Invalid currency'),
], validate, clientController.create);

router.put('/:id', clientController.update);
router.delete('/:id', clientController.remove);

module.exports = router;
