const mongoose = require('mongoose');

// SPPU Syllabus Schema
const syllabusSchema = new mongoose.Schema({
  stream: {
    type: String,
    required: true,
    enum: ['Computer Engineering', 'Information Technology', 'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering', 'Electronics & Telecommunication']
  },
  year: {
    type: Number,
    required: true,
    min: 1,
    max: 4
  },
  semester: {
    type: Number,
    required: true,
    min: 1,
    max: 8
  },
  subjects: [{
    code: String,
    name: String,
    credits: Number,
    type: {
      type: String,
      enum: ['Theory', 'Practical', 'Audit', 'Project']
    },
    syllabus: {
      units: [{
        title: String,
        topics: [String],
        hours: Number
      }],
      textbooks: [String],
      referenceBooks: [String],
      prerequisites: [String]
    }
  }],
  totalCredits: Number,
  academicYear: String
});

const Syllabus = mongoose.model('Syllabus', syllabusSchema);

module.exports = Syllabus;