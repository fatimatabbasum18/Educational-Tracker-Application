const express = require('express');
const {
  getStudentReport,
  getTeacherReport,
  getAttendanceReportData,
  getFeeReportData,
  getClassReportData,
} = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/students', getStudentReport);
router.get('/teachers', getTeacherReport);
router.get('/attendance', getAttendanceReportData);
router.get('/fees', getFeeReportData);
router.get('/classes', getClassReportData);

module.exports = router;
