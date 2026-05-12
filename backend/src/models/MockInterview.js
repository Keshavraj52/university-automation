const mongoose = require('mongoose');

const mockInterviewSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  interviewer: String,
  date: { type: Date, required: true },
  type: String,
  questionsAsked: [String],
  performanceScore: { type: Number, default: 0 },
  feedback: String,
  improvementAreas: [String],
  strongPoints: [String],
  duration: { type: Number, default: 45 },
  passed: { type: Boolean, default: false },
}, { timestamps: true });

mockInterviewSchema.index({ student: 1, date: -1 });

module.exports = mongoose.model('MockInterview', mockInterviewSchema);
