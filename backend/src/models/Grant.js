const mongoose = require('mongoose');

const grantSchema = new mongoose.Schema({
  title: { type: String, required: true },
  fundingAgency: String,
  grantType: {
    type: String,
    enum: ['research', 'travel', 'equipment', 'fellowship', 'collaboration']
  },
  amount: {
    min: Number,
    max: Number,
    currency: { type: String, default: 'USD' }
  },
  deadline: Date,
  eligibilityCriteria: {
    researchAreas: [String],
    academicLevel: [String],
    citizenship: [String],
    institutionType: [String]
  },
  description: String,
  applicationUrl: String,
  contactEmail: String,
  tags: [String],
  matchedFaculty: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // AI-matched
  savedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

grantSchema.index({ deadline: 1 });
grantSchema.index({ 'eligibilityCriteria.researchAreas': 1 });
grantSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Grant', grantSchema);
