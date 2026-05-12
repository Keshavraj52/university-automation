const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: ['new_company_list', 'placement_update', 'announcement', 'application_status', 'general'],
    default: 'general',
  },
  title: { type: String, required: true },
  body: { type: String, default: '' },
  refId: { type: mongoose.Schema.Types.ObjectId, refPath: 'refModel' },
  refModel: { type: String, enum: ['IngestedStudentList', 'Placement', 'Announcement', 'Application', ''], default: '' },
  read: { type: Boolean, default: false },
  readAt: Date,
}, { timestamps: true });

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
