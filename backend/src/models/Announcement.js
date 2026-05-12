const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true },
  body: { type: String, required: true },
  targetGroups: [{ type: String, enum: ['all', 'students', 'teachers', 'admins', 'branch', 'year', 'section'] }],
  targetFilters: {
    branch: String,
    year: Number,
    section: String,
  },
  attachments: [{
    fileName: String,
    filePath: String,
  }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startDate: { type: Date, default: Date.now },
  endDate: Date,
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Announcement', announcementSchema);