const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipients: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  subject: String,
  body: { type: String, required: true },
  channels: [{ type: String, enum: ['in_app', 'email', 'sms'] }],
  targetGroups: [{ type: String, enum: ['all', 'students', 'teachers', 'admins', 'branch', 'year', 'section', 'subject'] }],
  targetFilters: {
    branch: String,
    year: Number,
    section: String,
    subject: String,
  },
  sentAt: { type: Date, default: Date.now },
  // For MVP, actual sending is logged, not implemented
  deliveryStatus: { type: String, enum: ['sent', 'failed'], default: 'sent' },
});

module.exports = mongoose.model('Message', messageSchema);