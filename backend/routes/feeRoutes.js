const express = require('express');
const { body } = require('express-validator');
const {
  getFees,
  getFeeById,
  createFee,
  updateFee,
  deleteFee,
  getMonthlyCollectionReport,
} = require('../controllers/feeController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getFees);
router.get('/reports/monthly', getMonthlyCollectionReport);
router.get('/:id', getFeeById);

router.post(
  '/',
  authorize('Admin'),
  [
    body('student').notEmpty().withMessage('Student is required'),
    body('totalFee').isFloat({ min: 0 }).withMessage('Total fee must be a positive number'),
    body('paidAmount')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Paid amount cannot be negative'),
  ],
  validateRequest,
  createFee
);

router.put('/:id', authorize('Admin'), updateFee);
router.delete('/:id', authorize('Admin'), deleteFee);

module.exports = router;
