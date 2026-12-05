require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Teacher = require('../models/Teacher');
const ClassModel = require('../models/Class');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Fee = require('../models/Fee');
const Notification = require('../models/Notification');
const Event = require('../models/Event');

const daysAgoDate = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
};

const daysFromNowDate = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

const seedDatabase = async () => {
  await connectDB();

  console.log('Clearing existing EduTrack collections...');
  await Promise.all([
    User.deleteMany({}),
    Teacher.deleteMany({}),
    ClassModel.deleteMany({}),
    Student.deleteMany({}),
    Attendance.deleteMany({}),
    Fee.deleteMany({}),
    Notification.deleteMany({}),
    Event.deleteMany({}),
  ]);

  console.log('Seeding teachers...');
  const teachers = await Teacher.insertMany([
    {
      fullName: 'Dr. Eleanor Vance',
      email: 'eleanor.vance@edutrack.edu',
      phone: '+1 (555) 210-4410',
      subject: 'Mathematics',
      qualification: 'Ph.D. Applied Mathematics',
      experience: 12,
      address: '420 Oakridge Ave, Springfield',
      joiningDate: new Date('2019-08-15'),
      status: 'Active',
    },
    {
      fullName: 'Prof. Marcus Sterling',
      email: 'marcus.sterling@edutrack.edu',
      phone: '+1 (555) 210-4411',
      subject: 'Physics & Robotics',
      qualification: 'M.Sc. Physics',
      experience: 9,
      address: '118 Cedar Lane, Springfield',
      joiningDate: new Date('2020-09-01'),
      status: 'Active',
    },
    {
      fullName: 'Sarah Jenkins',
      email: 'sarah.jenkins@edutrack.edu',
      phone: '+1 (555) 210-4412',
      subject: 'English Literature',
      qualification: 'M.A. English Literature',
      experience: 7,
      address: '89 Maple Court, Springfield',
      joiningDate: new Date('2021-01-12'),
      status: 'Active',
    },
    {
      fullName: 'David Chen',
      email: 'david.chen@edutrack.edu',
      phone: '+1 (555) 210-4413',
      subject: 'Computer Science',
      qualification: 'M.Tech Computer Science',
      experience: 6,
      address: '305 Pine Boulevard, Springfield',
      joiningDate: new Date('2022-03-10'),
      status: 'Active',
    },
    {
      fullName: 'Amira Al-Mansoor',
      email: 'amira.almansoor@edutrack.edu',
      phone: '+1 (555) 210-4414',
      subject: 'Chemistry & Biology',
      qualification: 'M.Sc. Biochemistry',
      experience: 8,
      address: '712 Birchwood Drive, Springfield',
      joiningDate: new Date('2020-11-04'),
      status: 'Active',
    },
  ]);

  console.log('Seeding users...');
  const adminUser = await User.create({
    name: 'Victoria Mercer',
    email: 'admin@edutrack.edu',
    password: 'Password123!',
    role: 'Admin',
  });

  await User.create({
    name: 'Dr. Eleanor Vance',
    email: 'teacher@edutrack.edu',
    password: 'Password123!',
    role: 'Teacher',
    teacherProfile: teachers[0]._id,
  });

  console.log('Seeding classes...');
  const classes = await ClassModel.insertMany([
    {
      className: 'Grade 10',
      classCode: 'G10-A',
      section: 'A',
      classTeacher: teachers[0]._id,
      assignedTeachers: [teachers[0]._id, teachers[3]._id],
      roomNumber: 'Room 201',
      academicYear: '2026-2027',
      capacity: 35,
      schedule: [
        { day: 'Monday', startTime: '08:30', endTime: '09:30', subject: 'Mathematics', teacher: teachers[0]._id },
        { day: 'Monday', startTime: '09:45', endTime: '10:45', subject: 'Computer Science', teacher: teachers[3]._id },
        { day: 'Wednesday', startTime: '08:30', endTime: '09:30', subject: 'Mathematics', teacher: teachers[0]._id },
      ],
    },
    {
      className: 'Grade 10',
      classCode: 'G10-B',
      section: 'B',
      classTeacher: teachers[1]._id,
      assignedTeachers: [teachers[1]._id, teachers[2]._id],
      roomNumber: 'Room 202',
      academicYear: '2026-2027',
      capacity: 35,
      schedule: [
        { day: 'Tuesday', startTime: '08:30', endTime: '09:30', subject: 'Physics', teacher: teachers[1]._id },
        { day: 'Thursday', startTime: '10:00', endTime: '11:00', subject: 'English Literature', teacher: teachers[2]._id },
      ],
    },
    {
      className: 'Grade 11',
      classCode: 'G11-A',
      section: 'A',
      classTeacher: teachers[3]._id,
      assignedTeachers: [teachers[3]._id, teachers[4]._id],
      roomNumber: 'Lab 301',
      academicYear: '2026-2027',
      capacity: 30,
      schedule: [
        { day: 'Monday', startTime: '11:00', endTime: '12:00', subject: 'Computer Science', teacher: teachers[3]._id },
        { day: 'Friday', startTime: '09:00', endTime: '10:00', subject: 'Chemistry', teacher: teachers[4]._id },
      ],
    },
    {
      className: 'Grade 12',
      classCode: 'G12-A',
      section: 'A',
      classTeacher: teachers[4]._id,
      assignedTeachers: [teachers[4]._id, teachers[0]._id],
      roomNumber: 'Room 401',
      academicYear: '2026-2027',
      capacity: 30,
      schedule: [
        { day: 'Tuesday', startTime: '09:30', endTime: '10:30', subject: 'Biology', teacher: teachers[4]._id },
        { day: 'Wednesday', startTime: '11:00', endTime: '12:00', subject: 'Calculus', teacher: teachers[0]._id },
      ],
    },
  ]);

  console.log('Seeding students...');
  const studentSeed = [
    {
      fullName: 'Liam Anderson',
      studentId: 'STU-2026-001',
      email: 'liam.anderson@student.edutrack.edu',
      phone: '+1 (555) 301-1001',
      dateOfBirth: new Date('2010-04-12'),
      gender: 'Male',
      address: '14 Elm Street, Springfield',
      classId: classes[0]._id,
      parentName: 'Robert Anderson',
      parentContact: '+1 (555) 401-1001',
      admissionDate: daysAgoDate(140),
      status: 'Active',
    },
    {
      fullName: 'Sophia Patel',
      studentId: 'STU-2026-002',
      email: 'sophia.patel@student.edutrack.edu',
      phone: '+1 (555) 301-1002',
      dateOfBirth: new Date('2010-08-23'),
      gender: 'Female',
      address: '29 Willow Way, Springfield',
      classId: classes[0]._id,
      parentName: 'Priya Patel',
      parentContact: '+1 (555) 401-1002',
      admissionDate: daysAgoDate(120),
      status: 'Active',
    },
    {
      fullName: 'Noah Brooks',
      studentId: 'STU-2026-003',
      email: 'noah.brooks@student.edutrack.edu',
      phone: '+1 (555) 301-1003',
      dateOfBirth: new Date('2010-11-03'),
      gender: 'Male',
      address: '55 Oak Crest, Springfield',
      classId: classes[0]._id,
      parentName: 'Claire Brooks',
      parentContact: '+1 (555) 401-1003',
      admissionDate: daysAgoDate(95),
      status: 'Active',
    },
    {
      fullName: 'Olivia Morales',
      studentId: 'STU-2026-004',
      email: 'olivia.morales@student.edutrack.edu',
      phone: '+1 (555) 301-1004',
      dateOfBirth: new Date('2010-02-19'),
      gender: 'Female',
      address: '80 Sunset Blvd, Springfield',
      classId: classes[1]._id,
      parentName: 'Carlos Morales',
      parentContact: '+1 (555) 401-1004',
      admissionDate: daysAgoDate(88),
      status: 'Active',
    },
    {
      fullName: 'Ethan Kim',
      studentId: 'STU-2026-005',
      email: 'ethan.kim@student.edutrack.edu',
      phone: '+1 (555) 301-1005',
      dateOfBirth: new Date('2009-07-08'),
      gender: 'Male',
      address: '102 Meadowbrook Rd, Springfield',
      classId: classes[1]._id,
      parentName: 'Min-Jae Kim',
      parentContact: '+1 (555) 401-1005',
      admissionDate: daysAgoDate(65),
      status: 'Active',
    },
    {
      fullName: 'Maya Lin',
      studentId: 'STU-2026-006',
      email: 'maya.lin@student.edutrack.edu',
      phone: '+1 (555) 301-1006',
      dateOfBirth: new Date('2009-09-14'),
      gender: 'Female',
      address: '214 Silvercrest Ave, Springfield',
      classId: classes[2]._id,
      parentName: 'Wei Lin',
      parentContact: '+1 (555) 401-1006',
      admissionDate: daysAgoDate(48),
      status: 'Active',
    },
    {
      fullName: 'Lucas Wright',
      studentId: 'STU-2026-007',
      email: 'lucas.wright@student.edutrack.edu',
      phone: '+1 (555) 301-1007',
      dateOfBirth: new Date('2009-01-29'),
      gender: 'Male',
      address: '309 Heritage Ln, Springfield',
      classId: classes[2]._id,
      parentName: 'Hannah Wright',
      parentContact: '+1 (555) 401-1007',
      admissionDate: daysAgoDate(32),
      status: 'Active',
    },
    {
      fullName: 'Ava Robinson',
      studentId: 'STU-2026-008',
      email: 'ava.robinson@student.edutrack.edu',
      phone: '+1 (555) 301-1008',
      dateOfBirth: new Date('2008-06-17'),
      gender: 'Female',
      address: '418 Harbor View, Springfield',
      classId: classes[3]._id,
      parentName: 'Marcus Robinson',
      parentContact: '+1 (555) 401-1008',
      admissionDate: daysAgoDate(18),
      status: 'Active',
    },
    {
      fullName: 'Zayn Hassan',
      studentId: 'STU-2026-009',
      email: 'zayn.hassan@student.edutrack.edu',
      phone: '+1 (555) 301-1009',
      dateOfBirth: new Date('2008-12-05'),
      gender: 'Male',
      address: '511 Parkview Terrace, Springfield',
      classId: classes[3]._id,
      parentName: 'Tariq Hassan',
      parentContact: '+1 (555) 401-1009',
      admissionDate: daysAgoDate(7),
      status: 'Active',
    },
    {
      fullName: 'Chloe Bennett',
      studentId: 'STU-2026-010',
      email: 'chloe.bennett@student.edutrack.edu',
      phone: '+1 (555) 301-1010',
      dateOfBirth: new Date('2008-03-22'),
      gender: 'Female',
      address: '620 Summit Ridge, Springfield',
      classId: classes[3]._id,
      parentName: 'Laura Bennett',
      parentContact: '+1 (555) 401-1010',
      admissionDate: daysAgoDate(3),
      status: 'Inactive',
    },
  ];

  const students = await Student.insertMany(studentSeed);

  console.log('Seeding attendance...');
  const attendanceDocs = [];
  const statuses = ['Present', 'Present', 'Present', 'Present', 'Late', 'Absent', 'Present', 'Present', 'Leave', 'Present'];

  for (let dayOffset = 0; dayOffset < 6; dayOffset += 1) {
    const d = daysAgoDate(dayOffset);
    const dateKey = d.toISOString().slice(0, 10);
    const normalizedDate = new Date(`${dateKey}T00:00:00.000Z`);

    students.forEach((student, idx) => {
      if (student.status !== 'Active') return;
      const status = statuses[(idx + dayOffset) % statuses.length];
      attendanceDocs.push({
        student: student._id,
        classId: student.classId,
        date: normalizedDate,
        dateKey,
        status,
        remarks: status === 'Late' ? 'Arrived 10 mins after bell' : '',
        markedBy: adminUser._id,
      });
    });
  }
  await Attendance.insertMany(attendanceDocs);

  console.log('Seeding fees...');
  const feeSeeds = [
    {
      student: students[0]._id,
      classId: students[0].classId,
      feeTitle: 'Fall Semester Tuition',
      totalFee: 2400,
      paidAmount: 2400,
      paymentDate: daysAgoDate(120),
      paymentMethod: 'Bank Transfer',
      notes: 'Paid in full',
    },
    {
      student: students[1]._id,
      classId: students[1].classId,
      feeTitle: 'Fall Semester Tuition',
      totalFee: 2400,
      paidAmount: 1500,
      paymentDate: daysAgoDate(90),
      paymentMethod: 'Card',
      notes: 'First installment received',
    },
    {
      student: students[2]._id,
      classId: students[2].classId,
      feeTitle: 'Fall Semester Tuition',
      totalFee: 2400,
      paidAmount: 2400,
      paymentDate: daysAgoDate(60),
      paymentMethod: 'Online',
      notes: 'Portal payment',
    },
    {
      student: students[3]._id,
      classId: students[3].classId,
      feeTitle: 'Fall Semester Tuition',
      totalFee: 2400,
      paidAmount: 0,
      paymentDate: daysAgoDate(45),
      dueDate: daysFromNowDate(10),
      paymentMethod: 'Cash',
      notes: 'Invoice issued',
    },
    {
      student: students[4]._id,
      classId: students[4].classId,
      feeTitle: 'Lab & Tuition Bundle',
      totalFee: 2800,
      paidAmount: 2800,
      paymentDate: daysAgoDate(30),
      paymentMethod: 'Bank Transfer',
      notes: 'Annual stem fee',
    },
    {
      student: students[5]._id,
      classId: students[5].classId,
      feeTitle: 'Term 2 Tuition & Robotics',
      totalFee: 3000,
      paidAmount: 1800,
      paymentDate: daysAgoDate(14),
      paymentMethod: 'Card',
      notes: 'Partial installment',
    },
    {
      student: students[6]._id,
      classId: students[6].classId,
      feeTitle: 'Term 2 Tuition',
      totalFee: 2600,
      paidAmount: 2600,
      paymentDate: daysAgoDate(5),
      paymentMethod: 'Online',
      notes: 'Cleared on time',
    },
    {
      student: students[7]._id,
      classId: students[7].classId,
      feeTitle: 'Senior Capstone & Tuition',
      totalFee: 3200,
      paidAmount: 1600,
      paymentDate: daysAgoDate(2),
      dueDate: daysFromNowDate(15),
      paymentMethod: 'Bank Transfer',
      notes: '50% upfront payment',
    },
  ];

  for (const item of feeSeeds) {
    await Fee.create({
      ...item,
      paymentHistory:
        item.paidAmount > 0
          ? [
              {
                amount: item.paidAmount,
                paymentDate: item.paymentDate,
                paymentMethod: item.paymentMethod,
                note: item.notes,
                recordedBy: adminUser._id,
              },
            ]
          : [],
    });
  }

  console.log('Seeding events and notifications...');
  await Event.insertMany([
    {
      title: 'Mid-Term STEM Showcase',
      description: 'Grade 10 & 11 robotics and science project presentations.',
      eventDate: daysFromNowDate(3),
      category: 'Academic',
      location: 'Innovation Hall',
      createdBy: adminUser._id,
    },
    {
      title: 'Parent-Teacher Conference',
      description: 'Term progress review meetings with class advisors.',
      eventDate: daysFromNowDate(7),
      category: 'Meeting',
      location: 'Main Auditorium',
      createdBy: adminUser._id,
    },
    {
      title: 'Term 2 Tuition Deadline',
      description: 'Final due date for pending installment balances.',
      eventDate: daysFromNowDate(12),
      category: 'Academic',
      location: 'Finance Office',
      createdBy: adminUser._id,
    },
    {
      title: 'Annual Athletics Meet',
      description: 'Inter-house track and field championship.',
      eventDate: daysFromNowDate(18),
      category: 'Sports',
      location: 'Campus Stadium',
      createdBy: adminUser._id,
    },
  ]);

  await Notification.insertMany([
    {
      title: 'New Student Registered',
      message: 'Zayn Hassan (STU-2026-009) enrolled in Grade 12 - A.',
      type: 'student',
      severity: 'success',
      actor: adminUser._id,
      actorName: adminUser.name,
      isRead: false,
    },
    {
      title: 'Fee Payment Received',
      message: 'Ava Robinson paid $1,600 toward Senior Capstone & Tuition.',
      type: 'fee',
      severity: 'success',
      actor: adminUser._id,
      actorName: adminUser.name,
      isRead: false,
    },
    {
      title: 'Attendance Alert',
      message: '1 student marked Absent in Grade 10 - A today.',
      type: 'attendance',
      severity: 'warning',
      actor: adminUser._id,
      actorName: adminUser.name,
      isRead: false,
    },
    {
      title: 'Schedule Published',
      message: 'Academic Year 2026-2027 timetables finalized across 4 classes.',
      type: 'class',
      severity: 'info',
      actor: adminUser._id,
      actorName: adminUser.name,
      isRead: true,
    },
  ]);

  console.log('EduTrack database seeded successfully!');
  console.log('Demo Admin -> email: admin@edutrack.edu | password: Password123!');
  console.log('Demo Teacher -> email: teacher@edutrack.edu | password: Password123!');
  await mongoose.disconnect();
};

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
