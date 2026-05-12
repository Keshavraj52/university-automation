const mongoose = require('mongoose');

const companySchema = new mongoose.Schema({
  name: { type: String, required: true },
  industry: String,
  website: String,
  location: String,
  description: String,
  contactPerson: {
    name: String,
    email: String,
    phone: String,
    designation: String
  },
  hiringPatterns: {
    preferredBranches: [String],
    typicalCGPA: Number,
    commonSkills: [String],
    interviewProcess: [{
      round: String,
      description: String,
      duration: Number
    }]
  },
  salaryRange: {
    min: Number,
    max: Number,
    currency: { type: String, default: 'INR' }
  },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Company', companySchema);
