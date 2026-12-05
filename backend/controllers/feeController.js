const Fee = require('../models/Fee');
const Student = require('../models/Student');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../utils/notificationHelper');

/**
 * @route   GET /api/fees
 * @access  Private (Admin, Teacher)
 */
const getFees = asyncHandler(async (req, res) => {
  const { q = '', paymentStatus, classId, page = 1, limit = 12 } = req.query;

  const filter = {};
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (classId) filter.classId = classId;

  if (q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    const matchingStudents = await Student.find({
      $or: [{ fullName: regex }, { studentId: regex }, { email: regex }],
    })
      .select('_id')
      .lean();
    const studentIds = matchingStudents.map((s) => s._id);

    filter.$or = [
      { receiptNumber: regex },
      { feeTitle: regex },
      ...(studentIds.length > 0 ? [{ student: { $in: studentIds } }] : []),
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [fees, total, summaryAgg] = await Promise.all([
    Fee.find(filter)
      .populate('student', 'fullName studentId email phone parentName parentContact profileImage')
      .populate('classId', 'className classCode section')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Fee.countDocuments(filter),
    Fee.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalBilled: { $sum: '$totalFee' },
          totalCollected: { $sum: '$paidAmount' },
          totalPending: { $sum: '$remainingAmount' },
        },
      },
    ]),
  ]);

  const summary = summaryAgg[0] || {
    totalBilled: 0,
    totalCollected: 0,
    totalPending: 0,
  };

  res.status(200).json({
    success: true,
    data: fees,
    summary,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum) || 1,
    },
  });
});

/**
 * @route   GET /api/fees/:id
 * @access  Private (Admin, Teacher)
 */
const getFeeById = asyncHandler(async (req, res) => {
  const fee = await Fee.findById(req.params.id)
    .populate('student', 'fullName studentId email phone address parentName parentContact')
    .populate('classId', 'className classCode section academicYear')
    .populate('paymentHistory.recordedBy', 'name role')
    .lean();

  if (!fee) {
    throw new ApiError(404, 'Fee record not found.');
  }

  res.status(200).json({
    success: true,
    data: fee,
  });
});

/**
 * @route   POST /api/fees
 * @access  Private (Admin)
 */
const createFee = asyncHandler(async (req, res) => {
  const { student: studentId, classId, feeTitle, totalFee, paidAmount = 0, paymentDate, dueDate, paymentMethod, notes } =
    req.body;

  const student = await Student.findById(studentId);
  if (!student) {
    throw new ApiError(404, 'Selected student not found.');
  }

  const total = Number(totalFee);
  const paid = Number(paidAmount) || 0;
  if (paid > total) {
    throw new ApiError(400, 'Paid amount cannot exceed the total fee.');
  }

  const paymentHistory =
    paid > 0
      ? [
          {
            amount: paid,
            paymentDate: paymentDate || new Date(),
            paymentMethod: paymentMethod || 'Cash',
            note: notes || 'Initial payment',
            recordedBy: req.user._id,
          },
        ]
      : [];

  const fee = await Fee.create({
    student: student._id,
    classId: classId || student.classId,
    feeTitle: feeTitle || 'Tuition Fee',
    totalFee: total,
    paidAmount: paid,
    paymentDate: paymentDate || new Date(),
    dueDate: dueDate || null,
    paymentMethod: paymentMethod || 'Cash',
    paymentHistory,
    notes: notes || '',
  });

  const populated = await Fee.findById(fee._id)
    .populate('student', 'fullName studentId email')
    .populate('classId', 'className classCode section')
    .lean();

  await createNotification({
    title: paid > 0 ? 'Fee Payment Recorded' : 'Fee Invoice Created',
    message: `${student.fullName} (${student.studentId}): $${paid.toLocaleString()} paid of $${total.toLocaleString()} (${fee.paymentStatus}).`,
    type: 'fee',
    severity: fee.paymentStatus === 'Paid' ? 'success' : 'info',
    relatedModel: 'Fee',
    relatedId: fee._id,
    user: req.user,
  });

  res.status(201).json({
    success: true,
    message: 'Fee record created successfully.',
    data: populated,
  });
});

/**
 * @route   PUT /api/fees/:id
 * @access  Private (Admin)
 */
const updateFee = asyncHandler(async (req, res) => {
  const fee = await Fee.findById(req.params.id).populate('student', 'fullName studentId');
  if (!fee) {
    throw new ApiError(404, 'Fee record not found.');
  }

  const { addPayment, totalFee, paidAmount, paymentDate, dueDate, paymentMethod, feeTitle, notes } =
    req.body;

  if (totalFee !== undefined) {
    fee.totalFee = Number(totalFee);
  }
  if (feeTitle !== undefined) fee.feeTitle = feeTitle;
  if (dueDate !== undefined) fee.dueDate = dueDate;
  if (notes !== undefined) fee.notes = notes;
  if (paymentMethod !== undefined) fee.paymentMethod = paymentMethod;

  if (addPayment !== undefined && Number(addPayment) > 0) {
    const increment = Number(addPayment);
    if (fee.paidAmount + increment > fee.totalFee) {
      throw new ApiError(
        400,
        `Payment of $${increment} exceeds remaining balance of $${fee.remainingAmount}.`
      );
    }
    fee.paidAmount = Number((fee.paidAmount + increment).toFixed(2));
    fee.paymentDate = paymentDate || new Date();
    fee.paymentHistory.push({
      amount: increment,
      paymentDate: fee.paymentDate,
      paymentMethod: paymentMethod || fee.paymentMethod,
      note: notes || 'Installment payment',
      recordedBy: req.user._id,
    });

    await createNotification({
      title: 'Fee Payment Received',
      message: `Received $${increment.toLocaleString()} from ${fee.student?.fullName || 'Student'} (${fee.receiptNumber}).`,
      type: 'fee',
      severity: 'success',
      relatedModel: 'Fee',
      relatedId: fee._id,
      user: req.user,
    });
  } else if (paidAmount !== undefined) {
    const nextPaid = Number(paidAmount);
    if (nextPaid > fee.totalFee) {
      throw new ApiError(400, 'Paid amount cannot exceed total fee.');
    }
    fee.paidAmount = nextPaid;
    if (paymentDate) fee.paymentDate = paymentDate;
  }

  await fee.save();

  const updated = await Fee.findById(fee._id)
    .populate('student', 'fullName studentId email phone parentName parentContact')
    .populate('classId', 'className classCode section')
    .lean();

  res.status(200).json({
    success: true,
    message: 'Fee record updated successfully.',
    data: updated,
  });
});

/**
 * @route   DELETE /api/fees/:id
 * @access  Private (Admin)
 */
const deleteFee = asyncHandler(async (req, res) => {
  const fee = await Fee.findById(req.params.id);
  if (!fee) {
    throw new ApiError(404, 'Fee record not found.');
  }
  await fee.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Fee record deleted successfully.',
  });
});

/**
 * @route   GET /api/fees/reports/monthly
 * @access  Private (Admin, Teacher)
 */
const getMonthlyCollectionReport = asyncHandler(async (_req, res) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const monthly = await Fee.aggregate([
    { $match: { paymentDate: { $gte: sixMonthsAgo } } },
    {
      $group: {
        _id: {
          year: { $year: '$paymentDate' },
          month: { $month: '$paymentDate' },
        },
        collected: { $sum: '$paidAmount' },
        billed: { $sum: '$totalFee' },
        pending: { $sum: '$remainingAmount' },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const formatted = monthly.map((m) => ({
    month: `${monthNames[m._id.month - 1]} ${m._id.year}`,
    collected: m.collected,
    billed: m.billed,
    pending: m.pending,
    count: m.count,
  }));

  res.status(200).json({
    success: true,
    data: formatted,
  });
});

module.exports = {
  getFees,
  getFeeById,
  createFee,
  updateFee,
  deleteFee,
  getMonthlyCollectionReport,
};
