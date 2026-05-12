const express = require('express');
const Message = require('../models/Message');
const User = require('../models/User');
const { auth, authorize } = require('../middleware/auth');
const communicationService = require('../services/communicationService');

const router = express.Router();

function buildRecipientQuery(targetGroups, targetFilters) {
  const query = { isActive: true };
  const roles = [];
  if (targetGroups.includes('all')) return query;
  if (targetGroups.includes('students')) roles.push('student');
  if (targetGroups.includes('teachers')) roles.push('teacher', 'faculty');
  if (targetGroups.includes('admins')) roles.push('admin');
  if (roles.length) query.role = roles.length === 1 ? roles[0] : { $in: [...new Set(roles)] };
  if (targetFilters) {
    if (targetFilters.branch) query['profile.branch'] = targetFilters.branch;
    if (targetFilters.year) query['profile.year'] = targetFilters.year;
    if (targetFilters.section) query['profile.section'] = targetFilters.section;
    if (targetFilters.subject) query['profile.subjectsHandled'] = { $in: [targetFilters.subject] };
  }
  return query;
}

// Send message
router.post('/', auth, authorize('teacher', 'faculty', 'admin', 'placement_officer'), async (req, res) => {
  try {
    const { recipients, targetGroups, targetFilters, channels, subject, body, ...rest } = req.body;
    const messageData = { subject, body, ...rest };

    let recipientIds = Array.isArray(recipients) ? recipients : [];

    if (targetGroups && targetGroups.length > 0) {
      const query = buildRecipientQuery(
        Array.isArray(targetGroups) ? targetGroups : [targetGroups],
        targetFilters || {}
      );
      const users = await User.find(query).select('_id email');
      recipientIds = users.map(u => u._id.toString()).filter(id => id !== req.user._id.toString());
    }

    const channelsList = channels && channels.length ? channels : ['in_app'];
    const message = new Message({
      ...messageData,
      body: body || messageData.body,
      subject: subject || messageData.subject,
      sender: req.user._id,
      recipients: recipientIds,
      channels: channelsList,
      targetGroups: targetGroups || [],
      targetFilters: targetFilters || {},
    });

    await message.save();

    // Send email via communicationService when channel includes email (do not touch MCP mail flow)
    if (channelsList.includes('email') && recipientIds.length > 0) {
      try {
        const recipientsWithEmail = await User.find({ _id: { $in: recipientIds } }).select('email').lean();
        const emails = recipientsWithEmail.map(r => r.email).filter(Boolean);
        if (emails.length > 0) {
          await communicationService.sendEmail(emails, message.subject || 'Message from University Portal', message.body);
        }
      } catch (emailErr) {
        console.error('Message email delivery error:', emailErr);
      }
    }

    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get messages (inbox)
router.get('/', auth, async (req, res) => {
  try {
    const messages = await Message.find({ recipients: req.user._id }).populate('sender', 'profile.name email').sort({ sentAt: -1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get sent messages
router.get('/sent', auth, authorize('teacher', 'faculty', 'admin', 'placement_officer'), async (req, res) => {
  try {
    const messages = await Message.find({ sender: req.user._id })
      .populate('recipients', 'profile.name email')
      .sort({ sentAt: -1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;