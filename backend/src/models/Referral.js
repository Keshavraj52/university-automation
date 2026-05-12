const mongoose = require('mongoose');

const referralSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company' },
  companyName: String,
  referredBy: String,
  referralDate: { type: Date, required: true },
  status: String,
  alumniCollege: String,
  alumniGraduationYear: Number,
  alumniCurrentRole: String,
  notes: String,
}, { timestamps: true });

referralSchema.index({ student: 1, companyName: 1 });

module.exports = mongoose.model('Referral', referralSchema);
