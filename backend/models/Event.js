const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    eventDate: { type: Date, required: true },
    category: {
      type: String,
      enum: ['Academic', 'Exam', 'Holiday', 'Meeting', 'Sports', 'Cultural'],
      default: 'Academic',
    },
    location: { type: String, trim: true, default: 'Main Campus' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

eventSchema.index({ eventDate: 1 });

module.exports = mongoose.model('Event', eventSchema);
