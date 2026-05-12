const mongoose = require('mongoose');

const placementSchema = new mongoose.Schema({
  companyName: { type: String, required: true },
  role: { type: String, required: true },
  package: { type: String, required: true }, // e.g., "8 LPA"
  location: String,
  jobDescription: { type: String }, // Full JD for keyword match and display
  eligibilityCriteria: {
    cgpa: Number,
    backlogs: Number,
    branches: [String],
    tenthPercent: Number,
    twelfthPercent: Number,
    attendanceMin: { type: Number, default: 80 }, // POD: e.g. ≥80%
    skillsRequired: [String], // POD: skills match
  },
  applicationDeadline: Date,
  testDate: Date,
  interviewDate: Date,
  interviewRounds: [{ name: String, type: String, scheduledDate: Date }], // aptitude, GD, technical, HR
  status: { type: String, enum: ['upcoming', 'active', 'closed'], default: 'upcoming' },
  applications: [{
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['applied', 'shortlisted', 'aptitude_test', 'technical_round', 'hr_round', 'offer_extended', 'accepted', 'rejected', 'selected'], default: 'applied' },
    appliedAt: { type: Date, default: Date.now },
    roundUpdates: [{ roundType: String, status: String, updatedAt: Date }],
  }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Placement', placementSchema);