const Student = require('../models/Student');
const ClassModel = require('../models/Class');
const Attendance = require('../models/Attendance');
const Fee = require('../models/Fee');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../utils/notificationHelper');
const { removeUploadedFile } = require('../utils/fileHelper');

/**
 * @route   GET /api/students
 * @access  Private (Admin, Teacher)
 */
const getStudents = asyncHandler(async (req, res) => {
  const { q = '', classId, gender, status, page = 1, limit = 10 } = req.query;

  const filter = {};
  if (q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [
      { fullName: regex },
      { studentId: regex },
      { email: regex },
      { parentName: regex },
    ];
  }
  if (classId) filter.classId = classId;
  if (gender) filter.gender = gender;
  if (status) filter.status = status;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [students, total] = await Promise.all([
    Student.find(filter)
      .populate('classId', 'className classCode section roomNumber')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Student.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: students,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum) || 1,
    },
  });
});

/**
 * @route   GET /api/students/:id
 * @access  Private (Admin, Teacher)
 */
const getStudentById = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id)
    .populate({
      path: 'classId',
      select: 'className classCode section roomNumber academicYear classTeacher',
      populate: { path: 'classTeacher', select: 'fullName email subject' },
    })
    .lean();

  if (!student) {
    throw new ApiError(404, 'Student not found.');
  }

  const [attendanceRecords, feeRecords] = await Promise.all([
    Attendance.find({ student: student._id }).sort({ date: -1 }).limit(30).lean(),
    Fee.find({ student: student._id }).sort({ createdAt: -1 }).lean(),
  ]);

  const totalDays = attendanceRecords.length;
  const presentDays = attendanceRecords.filter((a) => a.status === 'Present' || a.status === 'Late').length;
  const attendancePercentage = totalDays > 0 ? Number(((presentDays / totalDays) * 100).toFixed(1)) : 0;

  const feeSummary = feeRecords.reduce(
    (acc, f) => {
      acc.totalFee += f.totalFee || 0;
      acc.paidAmount += f.paidAmount || 0;
      acc.remainingAmount += f.remainingAmount || 0;
      return acc;
    },
    { totalFee: 0, paidAmount: 0, remainingAmount: 0 }
  );

  res.status(200).json({
    success: true,
    data: {
      ...student,
      attendanceSummary: {
        totalDays,
        presentDays,
        attendancePercentage,
        recentRecords: attendanceRecords.slice(0, 10),
      },
      feeSummary: {
        ...feeSummary,
        records: feeRecords,
      },
    },
  });
});

/**
 * @route   POST /api/students
 * @access  Private (Admin)
 */
const createStudent = asyncHandler(async (req, res) => {
  const payload = { ...req.body };

  const targetClass = await ClassModel.findById(payload.classId);
  if (!targetClass) {
    throw new ApiError(400, 'Selected class does not exist.');
  }

  const normalizedStudentId = String(payload.studentId || '').trim().toUpperCase();
  const normalizedEmail = String(payload.email || '').trim().toLowerCase();

  const existing = await Student.findOne({
    $or: [{ studentId: normalizedStudentId }, { email: normalizedEmail }],
  });
  if (existing) {
    const field = existing.studentId === normalizedStudentId ? 'Student ID' : 'Email';
    throw new ApiError(409, `A student with this ${field} already exists.`);
  }

  if (req.file) {
    payload.profileImage = `/uploads/students/${req.file.filename}`;
  }

  const student = await Student.create({
    ...payload,
    studentId: normalizedStudentId,
    email: normalizedEmail,
  });

  const populated = await Student.findById(student._id)
    .populate('classId', 'className classCode section')
    .lean();

  await createNotification({
    title: 'New Student Registered',
    message: `${student.fullName} (${student.studentId}) enrolled in ${targetClass.className} - ${targetClass.section}.`,
    type: 'student',
    severity: 'success',
    relatedModel: 'Student',
    relatedId: student._id,
    user: req.user,
  });

  res.status(201).json({
    success: true,
    message: 'Student registered successfully.',
    data: populated,
  });
});

/**
 * @route   PUT /api/students/:id
 * @access  Private (Admin)
 */
const updateStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    throw new ApiError(404, 'Student not found.');
  }

  const updates = { ...req.body };
  if (updates.classId) {
    const targetClass = await ClassModel.findById(updates.classId);
    if (!targetClass) {
      throw new ApiError(400, 'Selected class does not exist.');
    }
  }

  if (updates.studentId) {
    updates.studentId = String(updates.studentId).trim().toUpperCase();
    const dupId = await Student.findOne({
      studentId: updates.studentId,
      _id: { $ne: student._id },
    });
    if (dupId) {
      throw new ApiError(409, 'Another student already uses this Student ID.');
    }
  }

  if (updates.email) {
    updates.email = String(updates.email).trim().toLowerCase();
    const dupEmail = await Student.findOne({
      email: updates.email,
      _id: { $ne: student._id },
    });
    if (dupEmail) {
      throw new ApiError(409, 'Another student already uses this email address.');
    }
  }

  if (req.file) {
    removeUploadedFile(student.profileImage);
    updates.profileImage = `/uploads/students/${req.file.filename}`;
  }

  Object.assign(student, updates);
  await student.save();

  const updated = await Student.findById(student._id)
    .populate('classId', 'className classCode section')
    .lean();

  res.status(200).json({
    success: true,
    message: 'Student record updated successfully.',
    data: updated,
  });
});

/**
 * @route   DELETE /api/students/:id
 * @access  Private (Admin)
 */
const deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    throw new ApiError(404, 'Student not found.');
  }

  removeUploadedFile(student.profileImage);
  await Promise.all([
    Attendance.deleteMany({ student: student._id }),
    Fee.deleteMany({ student: student._id }),
    student.deleteOne(),
  ]);

  await createNotification({
    title: 'Student Record Removed',
    message: `${student.fullName} (${student.studentId}) was removed from the directory.`,
    type: 'student',
    severity: 'warning',
    user: req.user,
  });

  res.status(200).json({
    success: true,
    message: 'Student deleted successfully.',
  });
});

module.exports = {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
};
