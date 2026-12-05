const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const ClassModel = require('../models/Class');
const Attendance = require('../models/Attendance');
const Fee = require('../models/Fee');
const Notification = require('../models/Notification');
const Event = require('../models/Event');
const asyncHandler = require('../utils/asyncHandler');

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * @route   GET /api/dashboard
 * @access  Private (Admin, Teacher)
 */
const getDashboardData = asyncHandler(async (_req, res) => {
  const todayKey = new Date().toISOString().slice(0, 10);

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const sevenDaysAgoKey = sevenDaysAgo.toISOString().slice(0, 10);

  const [
    totalStudents,
    activeStudents,
    totalTeachers,
    totalClasses,
    feeTotalsAgg,
    todayAttendanceRecords,
    enrollmentAgg,
    revenueAgg,
    attendanceTrendAgg,
    recentStudents,
    recentActivities,
    upcomingEvents,
  ] = await Promise.all([
    Student.countDocuments(),
    Student.countDocuments({ status: 'Active' }),
    Teacher.countDocuments(),
    ClassModel.countDocuments(),
    Fee.aggregate([
      {
        $group: {
          _id: null,
          totalCollected: { $sum: '$paidAmount' },
          pendingFees: { $sum: '$remainingAmount' },
          totalBilled: { $sum: '$totalFee' },
        },
      },
    ]),
    Attendance.find({ dateKey: todayKey }).lean(),
    Student.aggregate([
      { $match: { admissionDate: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$admissionDate' },
            month: { $month: '$admissionDate' },
          },
          students: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Fee.aggregate([
      { $match: { paymentDate: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$paymentDate' },
            month: { $month: '$paymentDate' },
          },
          collected: { $sum: '$paidAmount' },
          pending: { $sum: '$remainingAmount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Attendance.aggregate([
      { $match: { dateKey: { $gte: sevenDaysAgoKey } } },
      {
        $group: {
          _id: '$dateKey',
          Present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
          Absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
          Late: { $sum: { $cond: [{ $eq: ['$status', 'Late'] }, 1, 0] } },
          Leave: { $sum: { $cond: [{ $eq: ['$status', 'Leave'] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Student.find()
      .populate('classId', 'className classCode section')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Notification.find().sort({ createdAt: -1 }).limit(8).lean(),
    Event.find({ eventDate: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) } })
      .sort({ eventDate: 1 })
      .limit(5)
      .lean(),
  ]);

  const feeTotals = feeTotalsAgg[0] || {
    totalCollected: 0,
    pendingFees: 0,
    totalBilled: 0,
  };

  const todayPresent = todayAttendanceRecords.filter(
    (r) => r.status === 'Present' || r.status === 'Late'
  ).length;
  const todayMarked = todayAttendanceRecords.length;
  const todayPercentage =
    todayMarked > 0 ? Number(((todayPresent / todayMarked) * 100).toFixed(1)) : 0;

  // Fill 6-month sequence so charts always display continuous chronological labels
  const lastSixMonths = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    lastSixMonths.push({
      year: d.getFullYear(),
      monthNum: d.getMonth() + 1,
      label: MONTH_NAMES[d.getMonth()],
    });
  }

  const enrollmentChart = lastSixMonths.map((m) => {
    const found = enrollmentAgg.find(
      (item) => item._id.year === m.year && item._id.month === m.monthNum
    );
    return {
      month: m.label,
      students: found ? found.students : 0,
    };
  });

  const revenueChart = lastSixMonths.map((m) => {
    const found = revenueAgg.find(
      (item) => item._id.year === m.year && item._id.month === m.monthNum
    );
    return {
      month: m.label,
      collected: found ? found.collected : 0,
      pending: found ? found.pending : 0,
    };
  });

  const attendanceAnalytics = attendanceTrendAgg.map((row) => ({
    date: row._id.slice(5), // MM-DD
    Present: row.Present,
    Absent: row.Absent,
    Late: row.Late,
    Leave: row.Leave,
  }));

  res.status(200).json({
    success: true,
    data: {
      cards: {
        totalStudents,
        activeStudents,
        totalTeachers,
        totalClasses,
        totalFeesCollected: feeTotals.totalCollected,
        pendingFees: feeTotals.pendingFees,
        todayAttendance: {
          percentage: todayPercentage,
          presentCount: todayPresent,
          markedCount: todayMarked,
          dateKey: todayKey,
        },
      },
      enrollmentChart,
      revenueChart,
      attendanceAnalytics,
      recentStudents,
      recentActivities,
      upcomingEvents,
    },
  });
});

/**
 * @route   POST /api/dashboard/events
 * @access  Private (Admin)
 */
const createEvent = asyncHandler(async (req, res) => {
  const { title, description, eventDate, category, location } = req.body;
  const event = await Event.create({
    title,
    description,
    eventDate,
    category,
    location,
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Event scheduled successfully.',
    data: event,
  });
});

module.exports = { getDashboardData, createEvent };
