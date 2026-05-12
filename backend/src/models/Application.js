const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  placement: { type: mongoose.Schema.Types.ObjectId, ref: 'Placement', required: true },
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  status: {
    type: String,
    enum: ['applied', 'shortlisted', 'aptitude_test', 'technical_round', 'hr_round', 'offer_extended', 'accepted', 'rejected', 'withdrawn'],
    default: 'applied'
  },
  fitScore: { type: Number, min: 0, max: 100 }, // AI-calculated compatibility
  rounds: [{
    roundType: String,
    scheduledDate: Date,
    actualDate: Date,
    status: { type: String, enum: ['scheduled', 'completed', 'passed', 'failed', 'cancelled'] },
    feedback: String,
    interviewer: String,
    score: Number,
    notes: String
  }],
  documents: {
    resume: String,
    coverLetter: String,
    certificates: [String],
    offerLetter: String
  },
  offerDetails: {
    package: String,
    joiningDate: Date,
    location: String,
    role: String,
    benefits: [String]
  },
  appliedAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  notes: String, // For placement officer notes
});

applicationSchema.index({ student: 1, placement: 1 }, { unique: true });
applicationSchema.index({ status: 1 });
applicationSchema.index({ placement: 1, status: 1 });

module.exports = mongoose.model('Application', applicationSchema);
