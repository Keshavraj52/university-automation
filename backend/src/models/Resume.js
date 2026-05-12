const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  version: { type: Number, default: 1 },
  uploadDate: { type: Date, default: Date.now },
  atsScore: { type: Number, default: 0 },
  atsGrade: String,
  keywordMatches: { type: Number, default: 0 },
  missingKeywords: [String],
  formatIssues: [String],
  sectionsPresent: [String],
  lengthPages: { type: Number, default: 1 },
  fileFormat: { type: String, default: 'PDF' },
  isLatest: { type: Boolean, default: false },
  filePath: String,
}, { timestamps: true });

resumeSchema.index({ student: 1, version: 1 });

module.exports = mongoose.model('Resume', resumeSchema);
