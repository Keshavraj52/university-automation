const mongoose = require('mongoose');

const interviewExperienceSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  companyName: { type: String, required: true },
  role: String,
  location: String,
  experienceLevel: String,
  interviewDate: { type: Date, required: true },
  outcome: String,
  numRounds: { type: Number, default: 3 },
  roundsDetail: String,
  preparationMonths: { type: Number, default: 3 },
  leetcodeSolved: { type: Number, default: 0 },
  preparationResources: [String],
  difficulty: String,
  rating: { type: Number, default: 0 },
  tipsAndLearnings: String,
  source: { type: String, default: 'LeetCode Discuss' },
  isVerified: { type: Boolean, default: false },
  upvotes: { type: Number, default: 0 },
}, { timestamps: true });

interviewExperienceSchema.index({ companyName: 1, interviewDate: -1 });

module.exports = mongoose.model('InterviewExperience', interviewExperienceSchema);
