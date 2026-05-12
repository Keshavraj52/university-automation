const mongoose = require('mongoose');

const skillAssessmentSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  skillName: { type: String, required: true },
  proficiencyLevel: String,
  assessmentScore: { type: Number, default: 0 },
  assessmentDate: { type: Date, default: Date.now },
  certificateLink: String,
  verified: { type: Boolean, default: false },
  projectsUsingSkill: { type: Number, default: 0 },
  yearsExperience: { type: Number, default: 0 },
  platform: { type: String, default: 'HackerRank' },
}, { timestamps: true });

skillAssessmentSchema.index({ student: 1, skillName: 1 });

module.exports = mongoose.model('SkillAssessment', skillAssessmentSchema);
