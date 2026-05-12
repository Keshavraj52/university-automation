const mongoose = require('mongoose');

const questionPaperSchema = new mongoose.Schema({
  title: { type: String, required: true },
  subject: { type: String, required: true },
  courseCode: String,
  semester: Number,
  year: Number,
  examType: {
    type: String,
    enum: ['midterm', 'final', 'quiz', 'assignment', 'practice'],
    default: 'final'
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sourceMaterials: [{
    type: {
      type: String,
      enum: ['textbook', 'previous_paper', 'reference_book', 'syllabus']
    },
    name: String,
    fileUrl: String,
    pages: String
  }],
  difficultyDistribution: {
    easy: { type: Number, default: 30 }, // percentage
    medium: { type: Number, default: 50 },
    hard: { type: Number, default: 20 }
  },
  topicCoverage: [{
    topic: String,
    weightage: Number, // percentage
    questions: Number
  }],
  questions: [{
    questionNumber: Number,
    type: {
      type: String,
      enum: ['mcq', 'short_answer', 'long_answer', 'essay', 'coding', 'practical']
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard']
    },
    topic: String,
    marks: Number,
    questionText: String,
    modelAnswer: String,
    markingScheme: {
      criteria: [String],
      pointDistribution: [Number]
    },
    bloomLevel: {
      type: String,
      enum: ['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create']
    }
  }],
  totalMarks: { type: Number, required: true },
  duration: { type: Number, required: true }, // minutes
  instructions: [String],
  generatedAt: { type: Date, default: Date.now },
  approved: { type: Boolean, default: false },
  approvedAt: Date,
  distributed: { type: Boolean, default: false },
  distributedAt: Date,
  fileUrl: String, // PDF file
});

questionPaperSchema.index({ subject: 1, semester: 1 });
questionPaperSchema.index({ createdBy: 1 });
questionPaperSchema.index({ generatedAt: -1 });

module.exports = mongoose.model('QuestionPaper', questionPaperSchema);
