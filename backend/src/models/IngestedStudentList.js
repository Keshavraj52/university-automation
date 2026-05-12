const mongoose = require('mongoose');

const ingestedStudentListSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  source: { type: String, enum: ['email', 'upload', 'paste'], default: 'paste' },
  companyName: { type: String, default: '' },
  rawContent: { type: String, default: '' },
  parsedStudents: [{
    name: String,
    email: { type: String, required: true },
    enrollmentNumber: String,
    branch: String,
    rollNo: String,
  }],
  emailCount: { type: Number, default: 0 },
}, { timestamps: true });

ingestedStudentListSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('IngestedStudentList', ingestedStudentListSchema);
