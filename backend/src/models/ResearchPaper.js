const mongoose = require('mongoose');

const researchPaperSchema = new mongoose.Schema({
  title: { type: String, required: true },
  authors: [String],
  abstract: String,
  keywords: [String],
  publicationYear: Number,
  venue: String, // Conference or Journal name
  citations: { type: Number, default: 0 },
  doi: String,
  url: String,
  pdfUrl: String,
  source: {
    type: String,
    enum: ['google_scholar', 'arxiv', 'ieee', 'manual'],
    default: 'google_scholar'
  },
  metadata: {
    researchArea: [String],
    methodology: [String],
    applications: [String],
    summary: String, // AI-generated summary
    relevanceScore: Number // For ranking based on faculty interests
  },
  savedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: Date.now },
  indexedAt: { type: Date, default: Date.now },
});

researchPaperSchema.index({ title: 'text', abstract: 'text', keywords: 'text' });
researchPaperSchema.index({ publicationYear: -1 });
researchPaperSchema.index({ citations: -1 });

module.exports = mongoose.model('ResearchPaper', researchPaperSchema);
