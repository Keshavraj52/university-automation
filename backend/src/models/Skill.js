const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  category: {
    type: String,
    enum: ['technical', 'soft', 'language', 'domain', 'tool'],
    required: true
  },
  subcategory: String, // e.g., 'programming', 'database', 'cloud'
  description: String,
  industryDemand: {
    type: Number,
    min: 0,
    max: 100,
    default: 50
  },
  trending: { type: Boolean, default: false },
  relatedSkills: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Skill' }],
  learningResources: [{
    type: {
      type: String,
      enum: ['course', 'tutorial', 'book', 'project', 'certification']
    },
    title: String,
    url: String,
    platform: String,
    difficulty: String
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

skillSchema.index({ name: 'text', description: 'text' });
skillSchema.index({ category: 1 });

module.exports = mongoose.model('Skill', skillSchema);
