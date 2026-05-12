const express = require('express');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');

const router = express.Router();
router.use(auth);

/** GET /api/notifications - list notifications for current user (unread first, then by date) */
router.get('/', async (req, res) => {
  try {
    const { unreadOnly } = req.query;
    const query = { user: req.user._id };
    if (unreadOnly === 'true') query.read = false;
    const notifications = await Notification.find(query)
      .sort({ read: 1, createdAt: -1 })
      .limit(50)
      .lean();
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/** PATCH /api/notifications/:id/read - mark as read */
router.patch('/:id/read', async (req, res) => {
  try {
    const n = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { read: true, readAt: new Date() },
      { new: true }
    );
    if (!n) return res.status(404).json({ message: 'Notification not found' });
    res.json(n);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/** POST /api/notifications (internal use or from ingest) - create notification */
router.post('/', async (req, res) => {
  try {
    const { user: userId, type, title, body, refId, refModel } = req.body;
    const targetUser = userId || req.user._id;
    const notification = await Notification.create({
      user: targetUser,
      type: type || 'general',
      title,
      body: body || '',
      refId,
      refModel: refModel || '',
    });
    res.status(201).json(notification);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
