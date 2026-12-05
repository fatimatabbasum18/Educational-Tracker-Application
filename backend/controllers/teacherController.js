const Teacher = require('../models/Teacher');
const ClassModel = require('../models/Class');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../utils/notificationHelper');
const { removeUploadedFile } = require('../utils/fileHelper');

/**
 * @route   GET /api/teachers
 * @access  Private (Admin, Teacher)
 */
const getTeachers = asyncHandler(async (req, res) => {
  const { q = '', status, page = 1, limit = 12 } = req.query;

  const filter = {};
  if (q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [
      { fullName: regex },
      { email: regex },
      { subject: regex },
      { qualification: regex },
    ];
  }
  if (status) filter.status = status;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [teachers, total, classes] = await Promise.all([
    Teacher.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    Teacher.countDocuments(filter),
    ClassModel.find({}, 'className classCode section classTeacher assignedTeachers').lean(),
  ]);

  const enriched = teachers.map((teacher) => {
    const teacherIdStr = String(teacher._id);
    const assignedClasses = classes.filter(
      (cls) =>
        String(cls.classTeacher || '') === teacherIdStr ||
        (cls.assignedTeachers || []).some((tid) => String(tid) === teacherIdStr)
    );
    return {
      ...teacher,
      assignedClasses: assignedClasses.map((c) => ({
        _id: c._id,
        className: c.className,
        classCode: c.classCode,
        section: c.section,
        isClassTeacher: String(c.classTeacher || '') === teacherIdStr,
      })),
    };
  });

  res.status(200).json({
    success: true,
    data: enriched,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum) || 1,
    },
  });
});

/**
 * @route   GET /api/teachers/:id
 * @access  Private (Admin, Teacher)
 */
const getTeacherById = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id).lean();
  if (!teacher) {
    throw new ApiError(404, 'Teacher not found.');
  }

  const assignedClasses = await ClassModel.find({
    $or: [{ classTeacher: teacher._id }, { assignedTeachers: teacher._id }],
  })
    .select('className classCode section roomNumber academicYear classTeacher')
    .lean();

  res.status(200).json({
    success: true,
    data: {
      ...teacher,
      assignedClasses,
    },
  });
});

/**
 * @route   POST /api/teachers
 * @access  Private (Admin)
 */
const createTeacher = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  const normalizedEmail = String(payload.email || '').trim().toLowerCase();

  const existing = await Teacher.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'A teacher with this email address already exists.');
  }

  if (req.file) {
    payload.profileImage = `/uploads/teachers/${req.file.filename}`;
  }

  const teacher = await Teacher.create({
    ...payload,
    email: normalizedEmail,
  });

  if (payload.assignClassId) {
    await ClassModel.findByIdAndUpdate(payload.assignClassId, {
      $addToSet: { assignedTeachers: teacher._id },
    });
  }

  await createNotification({
    title: 'New Teacher Onboarded',
    message: `${teacher.fullName} (${teacher.subject}) joined the faculty.`,
    type: 'teacher',
    severity: 'success',
    relatedModel: 'Teacher',
    relatedId: teacher._id,
    user: req.user,
  });

  res.status(201).json({
    success: true,
    message: 'Teacher added successfully.',
    data: teacher,
  });
});

/**
 * @route   PUT /api/teachers/:id
 * @access  Private (Admin)
 */
const updateTeacher = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) {
    throw new ApiError(404, 'Teacher not found.');
  }

  const updates = { ...req.body };
  if (updates.email) {
    updates.email = String(updates.email).trim().toLowerCase();
    const dup = await Teacher.findOne({
      email: updates.email,
      _id: { $ne: teacher._id },
    });
    if (dup) {
      throw new ApiError(409, 'Another teacher already uses this email address.');
    }
  }

  if (req.file) {
    removeUploadedFile(teacher.profileImage);
    updates.profileImage = `/uploads/teachers/${req.file.filename}`;
  }

  Object.assign(teacher, updates);
  await teacher.save();

  res.status(200).json({
    success: true,
    message: 'Teacher profile updated successfully.',
    data: teacher,
  });
});

/**
 * @route   POST /api/teachers/:id/assign-class
 * @access  Private (Admin)
 */
const assignTeacherToClass = asyncHandler(async (req, res) => {
  const { classId, asClassTeacher = false } = req.body;
  const [teacher, targetClass] = await Promise.all([
    Teacher.findById(req.params.id),
    ClassModel.findById(classId),
  ]);

  if (!teacher) throw new ApiError(404, 'Teacher not found.');
  if (!targetClass) throw new ApiError(404, 'Class not found.');

  if (asClassTeacher) {
    targetClass.classTeacher = teacher._id;
  }
  if (!targetClass.assignedTeachers.some((id) => String(id) === String(teacher._id))) {
    targetClass.assignedTeachers.push(teacher._id);
  }
  await targetClass.save();

  res.status(200).json({
    success: true,
    message: `${teacher.fullName} assigned to ${targetClass.className} - ${targetClass.section}.`,
    data: targetClass,
  });
});

/**
 * @route   DELETE /api/teachers/:id
 * @access  Private (Admin)
 */
const deleteTeacher = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) {
    throw new ApiError(404, 'Teacher not found.');
  }

  removeUploadedFile(teacher.profileImage);

  await Promise.all([
    ClassModel.updateMany({ classTeacher: teacher._id }, { $set: { classTeacher: null } }),
    ClassModel.updateMany(
      { assignedTeachers: teacher._id },
      { $pull: { assignedTeachers: teacher._id } }
    ),
    teacher.deleteOne(),
  ]);

  res.status(200).json({
    success: true,
    message: 'Teacher deleted successfully.',
  });
});

module.exports = {
  getTeachers,
  getTeacherById,
  createTeacher,
  updateTeacher,
  assignTeacherToClass,
  deleteTeacher,
};
