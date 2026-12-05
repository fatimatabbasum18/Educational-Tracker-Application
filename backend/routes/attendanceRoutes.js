const express = require('express');
const { body } = require('express-validator');
const {
  getAttendanceSheet,
  saveAttendance,
  getAttendanceHistory,
  getAttendanceReport,
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/sheet', getAttendanceSheet);
router.post(
  '/mark',
  [
    body('classId').notEmpty().withMessage('Class ID is required'),
    body('date').notEmpty().withMessage('Date is required'),
    body('records').isArray({ min: 1 }).withMessage('Attendance records are required'),
  ],
  validateRequest,
  saveAttendance
);
router.get('/history', getAttendanceHistory);
router.get('/report', getAttendanceReport);

module.exports = router;
