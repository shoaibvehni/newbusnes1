const express = require('express');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const invoiceController = require('../controllers/invoiceController');

const router = express.Router();

router.use(authenticate);

router.get('/', invoiceController.getAll);
router.get('/:id', invoiceController.getById);

router.post('/', [
  body('clientId').notEmpty().withMessage('Client ID is required'),
  body('issueDate').isISO8601().withMessage('Valid issue date is required'),
], validate, invoiceController.create);

router.put('/:id', invoiceController.update);
router.delete('/:id', invoiceController.remove);
router.get('/:id/pdf', invoiceController.generatePdf);

module.exports = router;
