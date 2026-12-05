const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const ClassModel = require('../models/Class');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../utils/notificationHelper');

const normalizeDateKey = (inputDate) => {
  if (!inputDate) {
    return new Date().toISOString().slice(0, 10);
  }
  const str = String(inputDate).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError(400, 'Invalid date format. Use YYYY-MM-DD.');
  }
  return parsed.toISOString().slice(0, 10);
};

/**
 * @route   GET /api/attendance/sheet
 * @access  Private (Admin, Teacher)
 */
const getAttendanceSheet = asyncHandler(async (req, res) => {
  const { classId, date } = req.query;
  if (!classId) {
    throw new ApiError(400, 'Class ID is required to load the attendance sheet.');
  }

  const dateKey = normalizeDateKey(date);
  const [cls, students, existingRecords] = await Promise.all([
    ClassModel.findById(classId).select('className classCode section').lean(),
    Student.find({ classId, status: 'Active' })
      .select('fullName studentId email gender profileImage')
      .sort({ fullName: 1 })
      .lean(),
    Attendance.find({ classId, dateKey }).lean(),
  ]);

  if (!cls) {
    throw new ApiError(404, 'Class not found.');
  }

  const recordMap = new Map(existingRecords.map((rec) => [String(rec.student), rec]));

  const sheet = students.map((student) => {
    const record = recordMap.get(String(student._id));
    return {
      student,
      status: record?.status || '',
      remarks: record?.remarks || '',
      attendanceId: record?._id || null,
      marked: Boolean(record),
    };
  });

  const summary = {
    totalStudents: sheet.length,
    markedCount: existingRecords.length,
    Present: existingRecords.filter((r) => r.status === 'Present').length,
    Absent: existingRecords.filter((r) => r.status === 'Absent').length,
    Late: existingRecords.filter((r) => r.status === 'Late').length,
    Leave: existingRecords.filter((r) => r.status === 'Leave').length,
  };

  res.status(200).json({
    success: true,
    data: {
      classInfo: cls,
      dateKey,
      alreadyMarked: existingRecords.length > 0,
      summary,
      sheet,
    },
  });
});

/**
 * @route   POST /api/attendance/mark
 * @access  Private (Admin, Teacher)
 */
const saveAttendance = asyncHandler(async (req, res) => {
  const { classId, date, records } = req.body;
  if (!classId || !Array.isArray(records) || records.length === 0) {
    throw new ApiError(400, 'Class ID and at least one student attendance entry are required.');
  }

  const cls = await ClassModel.findById(classId);
  if (!cls) {
    throw new ApiError(404, 'Class not found.');
  }

  const dateKey = normalizeDateKey(date);
  const normalizedDate = new Date(`${dateKey}T00:00:00.000Z`);

  const seenStudents = new Set();
  const allowedStatuses = new Set(['Present', 'Absent', 'Late', 'Leave']);
  const operations = [];

  for (const entry of records) {
    const sid = String(entry.studentId || '');
    if (!sid || !allowedStatuses.has(entry.status)) {
      throw new ApiError(400, 'Each attendance record must include a valid studentId and status.');
    }
    if (seenStudents.has(sid)) {
      throw new ApiError(409, 'Duplicate attendance entry detected for the same student and date.');
    }
    seenStudents.add(sid);

    operations.push({
      updateOne: {
        filter: { student: sid, dateKey },
        update: {
          $set: {
            student: sid,
            classId,
            date: normalizedDate,
            dateKey,
            status: entry.status,
            remarks: entry.remarks || '',
            markedBy: req.user._id,
          },
        },
        upsert: true,
      },
    });
  }

  await Attendance.bulkWrite(operations, { ordered: false });

  const absentCount = records.filter((r) => r.status === 'Absent').length;
  if (absentCount >= 3 || (records.length >= 4 && absentCount / records.length > 0.25)) {
    await createNotification({
      title: 'Attendance Alert',
      message: `${absentCount} student(s) marked Absent in ${cls.className} - ${cls.section} on ${dateKey}.`,
      type: 'attendance',
      severity: 'alert',
      relatedModel: 'Class',
      relatedId: cls._id,
      user: req.user,
    });
  } else {
    await createNotification({
      title: 'Attendance Recorded',
      message: `Attendance saved for ${cls.className} - ${cls.section} (${dateKey}, ${records.length} students).`,
      type: 'attendance',
      severity: 'info',
      relatedModel: 'Class',
      relatedId: cls._id,
      user: req.user,
    });
  }

  res.status(200).json({
    success: true,
    message: `Attendance saved for ${records.length} student(s) on ${dateKey}.`,
  });
});

/**
 * @route   GET /api/attendance/history
 * @access  Private (Admin, Teacher)
 */
const getAttendanceHistory = asyncHandler(async (req, res) => {
  const { classId, studentId, status, startDate, endDate, page = 1, limit = 20 } = req.query;

  const filter = {};
  if (classId) filter.classId = classId;
  if (studentId) filter.student = studentId;
  if (status) filter.status = status;

  if (startDate || endDate) {
    filter.dateKey = {};
    if (startDate) filter.dateKey.$gte = normalizeDateKey(startDate);
    if (endDate) filter.dateKey.$lte = normalizeDateKey(endDate);
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [records, total] = await Promise.all([
    Attendance.find(filter)
      .populate('student', 'fullName studentId profileImage')
      .populate('classId', 'className classCode section')
      .populate('markedBy', 'name role')
      .sort({ dateKey: -1, updatedAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Attendance.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: records,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum) || 1,
    },
  });
});

/**
 * @route   GET /api/attendance/report
 * @access  Private (Admin, Teacher)
 */
const getAttendanceReport = asyncHandler(async (req, res) => {
  const { classId, month, date } = req.query;

  const match = {};
  if (classId) {
    const mongoose = require('mongoose');
    match.classId = new mongoose.Types.ObjectId(classId);
  }

  if (date) {
    match.dateKey = normalizeDateKey(date);
  } else if (month && /^\d{4}-\d{2}$/.test(month)) {
    match.dateKey = { $regex: `^${month}` };
  }

  const summaryByStudent = await Attendance.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$student',
        classId: { $first: '$classId' },
        totalDays: { $sum: 1 },
        present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
        absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
        late: { $sum: { $cond: [{ $eq: ['$status', 'Late'] }, 1, 0] } },
        leave: { $sum: { $cond: [{ $eq: ['$status', 'Leave'] }, 1, 0] } },
      },
    },
    {
      $lookup: {
        from: 'students',
        localField: '_id',
        foreignField: '_id',
        as: 'student',
      },
    },
    { $unwind: '$student' },
    {
      $lookup: {
        from: 'classes',
        localField: 'classId',
        foreignField: '_id',
        as: 'classInfo',
      },
    },
    { $unwind: { path: '$classInfo', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 1,
        studentName: '$student.fullName',
        studentCode: '$student.studentId',
        className: {
          $concat: [
            { $ifNull: ['$classInfo.className', ''] },
            ' ',
            { $ifNull: ['$classInfo.section', ''] },
          ],
        },
        totalDays: 1,
        present: 1,
        absent: 1,
        late: 1,
        leave: 1,
        attendancePercentage: {
          $cond: [
            { $gt: ['$totalDays', 0] },
            {
              $round: [
                {
                  $multiply: [
                    { $divide: [{ $add: ['$present', '$late'] }, '$totalDays'] },
                    100,
                  ],
                },
                1,
              ],
            },
            0,
          ],
        },
      },
    },
    { $sort: { studentName: 1 } },
  ]);

  const totals = summaryByStudent.reduce(
    (acc, row) => {
      acc.totalRecords += row.totalDays;
      acc.present += row.present;
      acc.absent += row.absent;
      acc.late += row.late;
      acc.leave += row.leave;
      return acc;
    },
    { totalRecords: 0, present: 0, absent: 0, late: 0, leave: 0 }
  );

  totals.overallRate =
    totals.totalRecords > 0
      ? Number((((totals.present + totals.late) / totals.totalRecords) * 100).toFixed(1))
      : 0;

  res.status(200).json({
    success: true,
    data: {
      totals,
      students: summaryByStudent,
    },
  });
});

module.exports = {
  getAttendanceSheet,
  saveAttendance,
  getAttendanceHistory,
  getAttendanceReport,
};
