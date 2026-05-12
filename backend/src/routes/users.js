const express = require('express');
const multer = require('multer');
const path = require('path');
const csv = require('csv-parser');
const fs = require('fs');
const stream = require('stream');
const User = require('../models/User');
const { auth, authorize } = require('../middleware/auth');
const { extractAndParseResume } = require('../services/resumeParserService');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const resumeStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads')),
  filename: (req, file, cb) => cb(null, `resume-${req.user._id}-${Date.now()}${path.extname(file.originalname) || '.pdf'}`),
});
const uploadResume = multer({ storage: resumeStorage }).single('resume');

const photoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads')),
  filename: (req, file, cb) => cb(null, `photo-${req.user._id}-${Date.now()}${path.extname(file.originalname) || '.jpg'}`),
});
const uploadPhoto = multer({ storage: photoStorage }).single('photo');

// POD: Bulk upload students (placement officer or admin) – CSV: email, name, enrollmentNumber, branch, cgpa, backlogs, attendance, tenthPercent, twelfthPercent
router.post('/bulk-students', auth, authorize('placement_officer', 'admin'), upload.single('file'), async (req, res) => {
  try {
    let rows = [];
    if (req.file && req.file.buffer) {
      const bufferStream = new stream.PassThrough();
      bufferStream.end(req.file.buffer);
      await new Promise((resolve, reject) => {
        bufferStream
          .pipe(csv({ mapHeaders: ({ header }) => header.trim().toLowerCase().replace(/\s+/g, '_') }))
          .on('data', (row) => rows.push(row))
          .on('end', resolve)
          .on('error', reject);
      });
    } else if (Array.isArray(req.body.students)) {
      rows = req.body.students;
    } else {
      return res.status(400).json({ message: 'Upload a CSV file or send JSON { students: [...] }' });
    }

    const results = { created: 0, updated: 0, errors: [] };
    const defaultPassword = process.env.BULK_STUDENT_DEFAULT_PASSWORD || 'Student@123';
    const bcrypt = require('bcryptjs');
    const hashedDefault = await bcrypt.hash(defaultPassword, 10);

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const email = (row.email || row.mail || '').toString().trim();
      if (!email) {
        results.errors.push({ row: i + 1, message: 'Missing email' });
        continue;
      }
      const name = (row.name || row.full_name || '').toString().trim() || email.split('@')[0];
      const profile = {
        name,
        enrollmentNumber: (row.enrollmentnumber || row.enrollment_number || row.enrollment || '').toString().trim() || undefined,
        branch: (row.branch || row.department || '').toString().trim() || undefined,
        cgpa: row.cgpa != null && row.cgpa !== '' ? parseFloat(row.cgpa) : undefined,
        backlogs: row.backlogs != null && row.backlogs !== '' ? parseInt(row.backlogs, 10) : undefined,
        attendance: row.attendance != null && row.attendance !== '' ? parseFloat(row.attendance) : undefined,
        tenthPercent: row.tenthpercent != null && row.tenthpercent !== '' ? parseFloat(row.tenthpercent) : undefined,
        twelfthPercent: row.twelfthpercent != null && row.twelfthpercent !== '' ? parseFloat(row.twelfthpercent) : undefined,
        year: row.year != null && row.year !== '' ? parseInt(row.year, 10) : undefined,
        section: (row.section || '').toString().trim() || undefined,
      };
      try {
        let user = await User.findOne({ email });
        if (user) {
          if (user.role !== 'student') {
            results.errors.push({ row: i + 1, email, message: 'User exists with non-student role' });
            continue;
          }
          user.profile = { ...user.profile.toObject(), ...profile };
          await user.save();
          results.updated++;
        } else {
          user = new User({
            email,
            password: hashedDefault,
            role: 'student',
            profile,
          });
          await user.save();
          results.created++;
        }
      } catch (err) {
        results.errors.push({ row: i + 1, email, message: err.message });
      }
    }

    res.json({
      message: `Processed ${rows.length} rows: ${results.created} created, ${results.updated} updated`,
      ...results,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Upload resume (student only): save file, extract text, parse with Groq and auto-update profile (skills, projects, etc.)
router.post('/me/resume', auth, uploadResume, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'Only students can upload resume' });
    }
    if (!req.file || !req.file.path) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    const filePath = '/uploads/' + path.basename(req.file.path);
    const setFields = { 'profile.resumeUrl': filePath };

    try {
      const { profileUpdate } = await extractAndParseResume(req.file.path);
      if (Object.keys(profileUpdate).length) {
        Object.assign(setFields, profileUpdate);
      }
    } catch (parseErr) {
      console.error('Resume parse/update failed (profile URL still saved):', parseErr);
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: setFields },
      { new: true }
    ).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Upload profile photo (student only)
router.post('/me/photo', auth, uploadPhoto, async (req, res) => {
  try {
    if (req.user.role !== 'student') return res.status(403).json({ message: 'Only students can upload profile photo' });
    if (!req.file?.path) return res.status(400).json({ message: 'No file uploaded' });
    const photoPath = '/uploads/' + path.basename(req.file.path);
    const user = await User.findByIdAndUpdate(req.user._id, { $set: { 'profile.photoUrl': photoPath } }, { new: true }).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all users (admin only)
router.get('/', auth, authorize('admin'), async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get user by ID
router.get('/:id', auth, async (req, res) => {
  try {
    // Students can only see their own, teachers/admins can see students/teachers
    if (req.user.role === 'student' && req.params.id !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update user
router.put('/:id', auth, async (req, res) => {
  try {
    if (req.user.role === 'student' && req.params.id !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const updates = req.body;
    delete updates.password; // Prevent password update here
    delete updates.role; // Prevent role change
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Deactivate user (admin only)
router.delete('/:id', auth, authorize('admin'), async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'User deactivated' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;