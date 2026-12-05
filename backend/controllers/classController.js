const ClassModel = require('../models/Class');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../utils/notificationHelper');

/**
 * @route   GET /api/classes
 * @access  Private (Admin, Teacher)
 */
const getClasses = asyncHandler(async (req, res) => {
  const { q = '', academicYear } = req.query;
  const filter = {};
  if (q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [{ className: regex }, { classCode: regex }, { section: regex }, { roomNumber: regex }];
  }
  if (academicYear) filter.academicYear = academicYear;

  const [classes, studentCounts] = await Promise.all([
    ClassModel.find(filter)
      .populate('classTeacher', 'fullName email subject profileImage')
      .populate('assignedTeachers', 'fullName subject email')
      .populate('schedule.teacher', 'fullName subject')
      .sort({ className: 1, section: 1 })
      .lean(),
    Student.aggregate([
      { $match: { status: { $ne: 'Graduated' } } },
      { $group: { _id: '$classId', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(studentCounts.map((item) => [String(item._id), item.count]));

  const data = classes.map((cls) => ({
    ...cls,
    studentCount: countMap.get(String(cls._id)) || 0,
  }));

  res.status(200).json({
    success: true,
    data,
  });
});

/**
 * @route   GET /api/classes/:id
 * @access  Private (Admin, Teacher)
 */
const getClassById = asyncHandler(async (req, res) => {
  const cls = await ClassModel.findById(req.params.id)
    .populate('classTeacher', 'fullName email phone subject profileImage')
    .populate('assignedTeachers', 'fullName email subject qualification profileImage')
    .populate('schedule.teacher', 'fullName subject')
    .lean();

  if (!cls) {
    throw new ApiError(404, 'Class not found.');
  }

  const students = await Student.find({ classId: cls._id })
    .select('fullName studentId email phone gender status profileImage')
    .sort({ fullName: 1 })
    .lean();

  res.status(200).json({
    success: true,
    data: {
      ...cls,
      students,
      studentCount: students.length,
    },
  });
});

/**
 * @route   POST /api/classes
 * @access  Private (Admin)
 */
const createClass = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  const normalizedCode = String(payload.classCode || '').trim().toUpperCase();

  const existing = await ClassModel.findOne({ classCode: normalizedCode });
  if (existing) {
    throw new ApiError(409, 'A class with this Class Code already exists.');
  }

  if (payload.classTeacher) {
    const teacher = await Teacher.findById(payload.classTeacher);
    if (!teacher) throw new ApiError(400, 'Selected class teacher does not exist.');
  }

  const created = await ClassModel.create({
    ...payload,
    classCode: normalizedCode,
    classTeacher: payload.classTeacher || null,
  });

  const populated = await ClassModel.findById(created._id)
    .populate('classTeacher', 'fullName email subject')
    .populate('assignedTeachers', 'fullName subject')
    .lean();

  await createNotification({
    title: 'New Class Created',
    message: `${created.className} - ${created.section} (${created.classCode}) added for ${created.academicYear}.`,
    type: 'class',
    severity: 'info',
    relatedModel: 'Class',
    relatedId: created._id,
    user: req.user,
  });

  res.status(201).json({
    success: true,
    message: 'Class created successfully.',
    data: { ...populated, studentCount: 0 },
  });
});

/**
 * @route   PUT /api/classes/:id
 * @access  Private (Admin)
 */
const updateClass = asyncHandler(async (req, res) => {
  const cls = await ClassModel.findById(req.params.id);
  if (!cls) {
    throw new ApiError(404, 'Class not found.');
  }

  const updates = { ...req.body };
  if (updates.classCode) {
    updates.classCode = String(updates.classCode).trim().toUpperCase();
    const dup = await ClassModel.findOne({
      classCode: updates.classCode,
      _id: { $ne: cls._id },
    });
    if (dup) {
      throw new ApiError(409, 'Another class already uses this Class Code.');
    }
  }

  if (updates.classTeacher === '') {
    updates.classTeacher = null;
  }

  Object.assign(cls, updates);
  await cls.save();

  const [populated, studentCount] = await Promise.all([
    ClassModel.findById(cls._id)
      .populate('classTeacher', 'fullName email subject')
      .populate('assignedTeachers', 'fullName subject')
      .populate('schedule.teacher', 'fullName subject')
      .lean(),
    Student.countDocuments({ classId: cls._id }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Class updated successfully.',
    data: { ...populated, studentCount },
  });
});

/**
 * @route   POST /api/classes/:id/assign-students
 * @access  Private (Admin)
 */
const assignStudentsToClass = asyncHandler(async (req, res) => {
  const { studentIds } = req.body;
  const cls = await ClassModel.findById(req.params.id);
  if (!cls) throw new ApiError(404, 'Class not found.');

  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    throw new ApiError(400, 'Please select at least one student to assign.');
  }

  const result = await Student.updateMany(
    { _id: { $in: studentIds } },
    { $set: { classId: cls._id } }
  );

  res.status(200).json({
    success: true,
    message: `Assigned ${result.modifiedCount} student(s) to ${cls.className} - ${cls.section}.`,
  });
});

/**
 * @route   DELETE /api/classes/:id
 * @access  Private (Admin)
 */
const deleteClass = asyncHandler(async (req, res) => {
  const cls = await ClassModel.findById(req.params.id);
  if (!cls) {
    throw new ApiError(404, 'Class not found.');
  }

  const enrolledCount = await Student.countDocuments({ classId: cls._id });
  if (enrolledCount > 0) {
    throw new ApiError(
      400,
      `Cannot delete class with ${enrolledCount} enrolled student(s). Please reassign them first.`
    );
  }

  await cls.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Class deleted successfully.',
  });
});

module.exports = {
  getClasses,
  getClassById,
  createClass,
  updateClass,
  assignStudentsToClass,
  deleteClass,
};
