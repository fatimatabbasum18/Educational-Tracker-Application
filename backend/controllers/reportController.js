const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const ClassModel = require('../models/Class');
const Attendance = require('../models/Attendance');
const Fee = require('../models/Fee');
const asyncHandler = require('../utils/asyncHandler');

const buildDateRangeFilter = (field, startDate, endDate) => {
  if (!startDate && !endDate) return {};
  const range = {};
  if (startDate) range.$gte = new Date(`${startDate}T00:00:00.000Z`);
  if (endDate) range.$lte = new Date(`${endDate}T23:59:59.999Z`);
  return { [field]: range };
};

/**
 * @route   GET /api/reports/students
 * @access  Private (Admin, Teacher)
 */
const getStudentReport = asyncHandler(async (req, res) => {
  const { startDate, endDate, classId, status } = req.query;
  const filter = {
    ...buildDateRangeFilter('admissionDate', startDate, endDate),
  };
  if (classId) filter.classId = classId;
  if (status) filter.status = status;

  const students = await Student.find(filter)
    .populate('classId', 'className classCode section')
    .sort({ admissionDate: -1 })
    .lean();

  res.status(200).json({ success: true, data: students });
});

/**
 * @route   GET /api/reports/teachers
 * @access  Private (Admin, Teacher)
 */
const getTeacherReport = asyncHandler(async (req, res) => {
  const { startDate, endDate, status } = req.query;
  const filter = {
    ...buildDateRangeFilter('joiningDate', startDate, endDate),
  };
  if (status) filter.status = status;

  const [teachers, classes] = await Promise.all([
    Teacher.find(filter).sort({ fullName: 1 }).lean(),
    ClassModel.find({}, 'className classCode section classTeacher assignedTeachers').lean(),
  ]);

  const data = teachers.map((t) => {
    const tid = String(t._id);
    const assigned = classes
      .filter(
        (c) =>
          String(c.classTeacher || '') === tid ||
          (c.assignedTeachers || []).some((id) => String(id) === tid)
      )
      .map((c) => `${c.className}-${c.section}`)
      .join(', ');
    return { ...t, assignedClassesLabel: assigned || 'Unassigned' };
  });

  res.status(200).json({ success: true, data });
});

/**
 * @route   GET /api/reports/attendance
 * @access  Private (Admin, Teacher)
 */
const getAttendanceReportData = asyncHandler(async (req, res) => {
  const { startDate, endDate, classId } = req.query;
  const filter = {};
  if (classId) filter.classId = classId;
  if (startDate || endDate) {
    filter.dateKey = {};
    if (startDate) filter.dateKey.$gte = startDate;
    if (endDate) filter.dateKey.$lte = endDate;
  }

  const records = await Attendance.find(filter)
    .populate('student', 'fullName studentId')
    .populate('classId', 'className classCode section')
    .sort({ dateKey: -1 })
    .limit(500)
    .lean();

  res.status(200).json({ success: true, data: records });
});

/**
 * @route   GET /api/reports/fees
 * @access  Private (Admin, Teacher)
 */
const getFeeReportData = asyncHandler(async (req, res) => {
  const { startDate, endDate, paymentStatus, classId } = req.query;
  const filter = {
    ...buildDateRangeFilter('paymentDate', startDate, endDate),
  };
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (classId) filter.classId = classId;

  const fees = await Fee.find(filter)
    .populate('student', 'fullName studentId')
    .populate('classId', 'className classCode section')
    .sort({ paymentDate: -1 })
    .lean();

  res.status(200).json({ success: true, data: fees });
});

/**
 * @route   GET /api/reports/classes
 * @access  Private (Admin, Teacher)
 */
const getClassReportData = asyncHandler(async (req, res) => {
  const { academicYear } = req.query;
  const filter = academicYear ? { academicYear } : {};

  const [classes, counts] = await Promise.all([
    ClassModel.find(filter)
      .populate('classTeacher', 'fullName subject')
      .sort({ className: 1, section: 1 })
      .lean(),
    Student.aggregate([{ $group: { _id: '$classId', studentCount: { $sum: 1 } } }]),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.studentCount]));
  const data = classes.map((cls) => ({
    ...cls,
    studentCount: countMap.get(String(cls._id)) || 0,
  }));

  res.status(200).json({ success: true, data });
});

module.exports = {
  getStudentReport,
  getTeacherReport,
  getAttendanceReportData,
  getFeeReportData,
  getClassReportData,
};
