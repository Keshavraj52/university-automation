const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  filePath: { type: String, required: true },
  fileName: String,
  fileType: String, // pdf, txt, etc.
  size: Number,
  metadata: {
    department: String,
    semester: Number,
    subject: String,
    year: Number,
    type: { type: String, enum: ['note', 'question_paper', 'ut_paper', 'book', 'solution', 'policy', 'guideline', 'assignment', 'aadhar', 'pan', 'caste_certificate', 'marksheet', 'other'] },
    visibility: { type: String, enum: ['public', 'students', 'teachers', 'admins', 'private'], default: 'public' },
    /** Student docs: 'personal' | 'academic' */
    category: { type: String, enum: ['personal', 'academic'], default: null },
    /** e.g. aadhar, pan, caste_certificate, marksheet_sem1..8, note, assignment */
    subType: String,
  },
  uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  chunks: [{
    text: String,
    embedding: [Number], // vector embedding
    page: Number, // for PDFs
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Document', documentSchema);