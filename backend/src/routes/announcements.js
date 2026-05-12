const express = require('express');
const Announcement = require('../models/Announcement');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Create announcement (default targetGroups by creator: placement → students+teachers, teacher → students)
router.post('/', auth, authorize('teacher', 'faculty', 'admin', 'placement_officer'), async (req, res) => {
  try {
    const body = { ...req.body, createdBy: req.user._id };
    if (!body.targetGroups || body.targetGroups.length === 0) {
      if (req.user.role === 'placement_officer' || req.user.role === 'admin') {
        body.targetGroups = ['students', 'teachers'];
      } else {
        body.targetGroups = ['students'];
      }
    }
    const announcement = new Announcement(body);
    await announcement.save();

    // Notify users in target groups
    const targetGroups = body.targetGroups || [];
    let userQuery = { isActive: true };
    if (targetGroups.length && !targetGroups.includes('all')) {
      const roles = [];
      if (targetGroups.includes('students')) roles.push('student');
      if (targetGroups.includes('teachers')) roles.push('teacher', 'faculty');
      if (targetGroups.includes('admins')) roles.push('admin');
      if (targetGroups.includes('placement_officer')) roles.push('placement_officer');
      if (roles.length) userQuery.role = roles.length === 1 ? roles[0] : { $in: roles };
    }
    const userIds = await User.find(userQuery).select('_id').lean();
    await Notification.insertMany(
      userIds.map((u) => ({
        user: u._id,
        type: 'announcement',
        title: 'New announcement',
        body: body.title || body.body?.slice(0, 100) || '',
        refId: announcement._id,
        refModel: 'Announcement',
      }))
    );

    res.status(201).json(announcement);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get announcements
router.get('/', auth, async (req, res) => {
  try {
    let query = { isActive: true };

    // Filter: students see students/all; teachers see students + teachers + all (placement & teacher announcements)
    if (req.user.role === 'student') {
      query.$or = [
        { targetGroups: 'all' },
        { targetGroups: 'students' },
        { targetGroups: 'branch', 'targetFilters.branch': req.user.profile?.branch },
        { targetGroups: 'year', 'targetFilters.year': req.user.profile?.year },
        { targetGroups: 'section', 'targetFilters.section': req.user.profile?.section },
      ];
    } else if (req.user.role === 'teacher' || req.user.role === 'faculty') {
      query.$or = [
        { targetGroups: 'all' },
        { targetGroups: 'teachers' },
        { targetGroups: 'students' },
      ];
    }
    // placement_officer and admin see all (no extra filter)

    const announcements = await Announcement.find(query).populate('createdBy', 'profile.name').sort({ createdAt: -1 });
    res.json(announcements);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update announcement
router.put('/:id', auth, authorize('teacher', 'faculty', 'admin', 'placement_officer'), async (req, res) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement || announcement.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    Object.assign(announcement, req.body);
    await announcement.save();
    res.json(announcement);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete announcement
router.delete('/:id', auth, authorize('teacher', 'faculty', 'admin', 'placement_officer'), async (req, res) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement || announcement.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    announcement.isActive = false;
    await announcement.save();
    res.json({ message: 'Announcement deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;