const express = require('express');
const { body } = require('express-validator');
const { getDashboardData, createEvent } = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getDashboardData);
router.post(
  '/events',
  authorize('Admin'),
  [
    body('title').trim().notEmpty().withMessage('Event title is required'),
    body('eventDate').notEmpty().withMessage('Event date is required'),
  ],
  validateRequest,
  createEvent
);

module.exports = router;
