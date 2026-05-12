const mongoose = require('mongoose');

const answerSheetSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questionPaper: { type: mongoose.Schema.Types.ObjectId, ref: 'QuestionPaper', required: true },
  subject: String,
  examType: String,
  submittedAt: { type: Date, default: Date.now },
  
  // OCR extracted content
  ocrResult: {
    extractedText: String,
    confidence: Number,
    imageQuality: String,
    ocrEngine: { type: String, default: 'easyocr' },
    processedAt: Date
  },
  
  // Evaluation results
  evaluation: {
    status: {
      type: String,
      enum: ['pending', 'processing', 'evaluated', 'reviewed', 'failed'],
      default: 'pending'
    },
    answers: [{
      questionNumber: Number,
      extractedAnswer: String,
      similarityScore: Number, // 0-1 similarity with model answer
      keywordMatch: [String],
      conceptCoverage: Number, // 0-1
      marksAwarded: Number,
      maxMarks: Number,
      feedback: String,
      aiEvaluation: String // Detailed AI feedback
    }],
    totalMarks: Number,
    maxMarks: Number,
    percentage: Number,
    grade: String,
    overallFeedback: String,
    evaluatedAt: Date,
    evaluatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    evaluationMethod: {
      type: String,
      enum: ['ai_automated', 'ai_assisted', 'manual'],
      default: 'ai_automated'
    }
  },
  
  // File storage
  imageFiles: [String], // Paths to scanned images
  pdfFile: String, // Combined PDF if available
  
  // Review status
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: Date,
  reviewNotes: String,
});

answerSheetSchema.index({ student: 1, questionPaper: 1 });
answerSheetSchema.index({ 'evaluation.status': 1 });
answerSheetSchema.index({ subject: 1, submittedAt: -1 });

module.exports = mongoose.model('AnswerSheet', answerSheetSchema);
