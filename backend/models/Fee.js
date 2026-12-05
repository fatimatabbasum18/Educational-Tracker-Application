const mongoose = require('mongoose');

const paymentEntrySchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    paymentDate: { type: Date, default: Date.now },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'Card', 'Bank Transfer', 'Online', 'Check'],
      default: 'Cash',
    },
    note: { type: String, trim: true, default: '' },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { _id: true }
);

const feeSchema = new mongoose.Schema(
  {
    receiptNumber: {
      type: String,
      unique: true,
      trim: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student is required'],
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: [true, 'Class is required'],
    },
    feeTitle: {
      type: String,
      trim: true,
      default: 'Tuition Fee',
    },
    totalFee: {
      type: Number,
      required: [true, 'Total fee is required'],
      min: [0, 'Total fee cannot be negative'],
    },
    paidAmount: {
      type: Number,
      required: [true, 'Paid amount is required'],
      min: [0, 'Paid amount cannot be negative'],
      default: 0,
    },
    remainingAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'Card', 'Bank Transfer', 'Online', 'Check'],
      default: 'Cash',
    },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Partial', 'Unpaid'],
      default: 'Unpaid',
    },
    paymentHistory: {
      type: [paymentEntrySchema],
      default: [],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

feeSchema.pre('validate', function syncBalancesAndReceipt(next) {
  if (!this.receiptNumber) {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randPart = Math.floor(1000 + Math.random() * 9000);
    this.receiptNumber = `REC-${datePart}-${randPart}`;
  }

  const total = Number(this.totalFee) || 0;
  const paid = Math.min(Number(this.paidAmount) || 0, total);
  this.paidAmount = paid;
  this.remainingAmount = Math.max(0, Number((total - paid).toFixed(2)));

  if (paid <= 0) {
    this.paymentStatus = 'Unpaid';
  } else if (this.remainingAmount === 0) {
    this.paymentStatus = 'Paid';
  } else {
    this.paymentStatus = 'Partial';
  }

  next();
});

feeSchema.index({ student: 1, paymentStatus: 1 });
feeSchema.index({ classId: 1, paymentDate: -1 });

module.exports = mongoose.model('Fee', feeSchema);
