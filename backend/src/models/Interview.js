const mongoose = require('mongoose');

const interviewSchema = new mongoose.Schema({
  application: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', required: true },
  placement: { type: mongoose.Schema.Types.ObjectId, ref: 'Placement', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  roundType: {
    type: String,
    enum: ['aptitude', 'technical', 'hr', 'managerial', 'final'],
    required: true
  },
  scheduledDate: { type: Date, required: true },
  duration: { type: Number, default: 60 }, // minutes
  location: String, // Physical or virtual (zoom link, etc.)
  interviewer: {
    name: String,
    email: String,
    designation: String,
    company: String
  },
  status: {
    type: String,
    enum: ['scheduled', 'rescheduled', 'completed', 'cancelled', 'no_show'],
    default: 'scheduled'
  },
  result: {
    type: String,
    enum: ['pass', 'fail', 'pending', 'on_hold']
  },
  feedback: String,
  score: Number,
  remindersSent: [Date], // Track reminder timestamps
  conflictResolved: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

interviewSchema.index({ scheduledDate: 1 });
interviewSchema.index({ student: 1, scheduledDate: 1 });
interviewSchema.index({ placement: 1, roundType: 1 });

module.exports = mongoose.model('Interview', interviewSchema);
