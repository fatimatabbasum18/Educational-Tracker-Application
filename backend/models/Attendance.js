const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student reference is required'],
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: [true, 'Class reference is required'],
    },
    date: {
      type: Date,
      required: [true, 'Attendance date is required'],
    },
    // Normalized YYYY-MM-DD key prevents timezone drift and duplicate daily records
    dateKey: {
      type: String,
      required: [true, 'Date key is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'dateKey must be YYYY-MM-DD'],
    },
    status: {
      type: String,
      enum: ['Present', 'Absent', 'Late', 'Leave'],
      required: [true, 'Attendance status is required'],
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

attendanceSchema.index({ student: 1, dateKey: 1 }, { unique: true });
attendanceSchema.index({ classId: 1, dateKey: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
