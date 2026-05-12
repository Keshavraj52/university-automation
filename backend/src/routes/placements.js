const express = require('express');
const path = require('path');
const multer = require('multer');
const Placement = require('../models/Placement');
const User = require('../models/User');
const Application = require('../models/Application');
const InterviewExperience = require('../models/InterviewExperience');
const Company = require('../models/Company');
const { auth, authorize } = require('../middleware/auth');
const { checkEligibility, getEligibleStudentIds } = require('../services/eligibilityService');
const { computeMatch } = require('../services/matchService');
const aiService = require('../services/aiService');

const router = express.Router();

const applyResumeStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads')),
  filename: (req, file, cb) => cb(null, `apply-resume-${req.user._id}-${Date.now()}${path.extname(file.originalname) || '.pdf'}`),
});
const uploadApplyResume = multer({ storage: applyResumeStorage }).single('resume');

// Create placement drive (placement officer or admin)
router.post('/', auth, authorize('placement_officer', 'admin'), async (req, res) => {
  try {
    const placement = new Placement({ ...req.body, createdBy: req.user._id });
    await placement.save();
    res.status(201).json(placement);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all placement drives (students: optional ?eligibleOnly=true to see only drives they are eligible for)
router.get('/', auth, async (req, res) => {
  try {
    let placements = await Placement.find()
      .populate('createdBy', 'profile.name')
      .sort({ applicationDeadline: 1 });
    const user = req.user;

    if (user.role === 'student' && req.query.eligibleOnly === 'true') {
      placements = placements.filter((p) => {
        const { eligible } = checkEligibility(user, p.eligibilityCriteria || {});
        return eligible;
      });
    }

    res.json(placements);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all placements with keyword match % for current student (for fit analysis page)
router.get('/match-scores', auth, authorize('student'), async (req, res) => {
  try {
    const placements = await Placement.find()
      .populate('createdBy', 'profile.name')
      .sort({ applicationDeadline: 1 })
      .lean();
    const student = req.user;
    const result = placements.map((p) => {
      const { matchPercent, matchedKeywords, missingKeywords } = computeMatch(student, p);
      return {
        ...p,
        matchPercent,
        matchedKeywords,
        missingKeywords,
      };
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Full company fit analysis (students): skills you have/need, resume suggestions, prep resources (Groq)
router.post('/:placementId/fit-analysis', auth, authorize('student'), async (req, res) => {
  try {
    const placement = await Placement.findById(req.params.placementId).lean();
    if (!placement) return res.status(404).json({ message: 'Placement not found' });
    const student = req.user;
    const companyName = placement.companyName || '';
    const experiences = companyName
      ? await InterviewExperience.find({
          companyName: new RegExp(companyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
        })
        .sort({ interviewDate: -1 })
        .limit(20)
        .lean()
      : [];
    const analysis = await aiService.getCompanyFitFullAnalysis(
      placement,
      student.profile || {},
      experiences
    );
    res.json({
      placementId: placement._id,
      companyName: placement.companyName,
      role: placement.role,
      matchPercent: (() => {
        const { matchPercent } = computeMatch(student, placement);
        return matchPercent;
      })(),
      ...analysis,
      interviewExperiences: experiences,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Export applied students for a company (TPO) – CSV for sending to company HR
router.get('/export/for-company', auth, authorize('placement_officer', 'admin'), async (req, res) => {
  try {
    const companyName = (req.query.companyName || '').trim();
    if (!companyName) return res.status(400).json({ message: 'companyName is required' });

    const placements = await Placement.find({
      companyName: new RegExp(companyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
    }).select('_id companyName role').lean();

    const placementIds = placements.map((p) => p._id);
    const applications = await Application.find({ placement: { $in: placementIds }, status: { $nin: ['rejected', 'withdrawn'] } })
      .populate('student', 'email profile.name profile.enrollmentNumber profile.branch profile.cgpa profile.phone')
      .populate('placement', 'companyName role')
      .sort({ appliedAt: -1 })
      .lean();

    const rows = [
      ['Company', 'Role', 'Name', 'Email', 'Enrollment', 'Branch', 'CGPA', 'Phone', 'Resume', 'Applied At'],
      ...applications.map((app) => {
        const s = app.student?.profile || {};
        const doc = app.documents || {};
        const resume = doc.resume || app.student?.profile?.resumeUrl || '';
        const baseUrl = process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 5000}`;
        return [
          app.placement?.companyName || companyName,
          app.placement?.role || '',
          s.name || '',
          app.student?.email || '',
          s.enrollmentNumber || '',
          s.branch || '',
          s.cgpa != null ? s.cgpa : '',
          s.phone || '',
          resume ? `${baseUrl}${resume}` : '',
          app.appliedAt ? new Date(app.appliedAt).toISOString() : '',
        ];
      }),
    ];

    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="applied-students-${companyName.replace(/\s+/g, '-')}.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get placement by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const placement = await Placement.findById(req.params.id).populate(
      'applications.student',
      'profile.name profile.enrollmentNumber profile.branch profile.cgpa profile.resumeUrl email'
    );
    if (!placement) return res.status(404).json({ message: 'Placement not found' });
    res.json(placement);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Apply for placement (students only). Optional resume file; else uses profile resume. Application data visible to TPO.
router.post('/:id/apply', auth, authorize('student'), uploadApplyResume, async (req, res) => {
  try {
    const placement = await Placement.findById(req.params.id);
    if (!placement) return res.status(404).json({ message: 'Placement not found' });
    if (placement.status !== 'active' && placement.status !== 'upcoming') {
      return res.status(400).json({ message: 'This drive is not open for applications' });
    }
    if (placement.applicationDeadline && new Date(placement.applicationDeadline) < new Date()) {
      return res.status(400).json({ message: 'Application deadline has passed' });
    }

    const student = req.user;

    const existingAccepted = await Application.findOne({
      student: student._id,
      status: 'accepted',
    });
    if (existingAccepted) {
      return res.status(400).json({
        message: 'You already have an accepted offer. Placement policy does not allow new applications.',
      });
    }

    const { eligible, reasons } = checkEligibility(student, placement.eligibilityCriteria || {});
    if (!eligible) {
      return res.status(400).json({
        message: 'Not eligible for this drive',
        reasons: reasons || [],
      });
    }

    if (placement.applications.some((app) => app.student.toString() === student._id.toString())) {
      return res.status(400).json({ message: 'Already applied' });
    }

    placement.applications.push({ student: student._id, status: 'applied' });
    await placement.save();

    let resumePath = student.profile?.resumeUrl || null;
    if (req.file && req.file.path) {
      resumePath = '/uploads/' + path.basename(req.file.path);
    }

    const placementCompany = await Company.findOne({ name: placement.companyName }).select('_id').lean();
    const update = {
      student: student._id,
      placement: placement._id,
      company: placementCompany?._id,
      status: 'applied',
      appliedAt: new Date(),
      updatedAt: new Date(),
    };
    if (resumePath) update['documents.resume'] = resumePath;
    await Application.findOneAndUpdate(
      { student: student._id, placement: placement._id },
      update,
      { upsert: true, new: true }
    );

    res.json({ message: 'Applied successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update application status (round-by-round) + optional offerDetails when accepted
router.put('/:id/applications/:appId', auth, authorize('placement_officer', 'admin'), async (req, res) => {
  try {
    const { status, offerDetails, roundType } = req.body;
    const placement = await Placement.findById(req.params.id);
    if (!placement) return res.status(404).json({ message: 'Placement not found' });
    const application = placement.applications.id(req.params.appId);
    if (!application) return res.status(404).json({ message: 'Application not found' });

    application.status = status || application.status;
    if (roundType) {
      application.roundUpdates = application.roundUpdates || [];
      application.roundUpdates.push({ roundType, status, updatedAt: new Date() });
    }
    await placement.save();

    // Sync to Application collection
    const appRecord = await Application.findOne({
      student: application.student,
      placement: placement._id,
    });
    if (appRecord) {
      appRecord.status = status || appRecord.status;
      appRecord.updatedAt = new Date();
      if (offerDetails && (status === 'accepted' || status === 'selected')) {
        appRecord.offerDetails = { ...appRecord.offerDetails, ...offerDetails };
      }
      if (roundType) {
        appRecord.rounds = appRecord.rounds || [];
        appRecord.rounds.push({
          roundType,
          status: status === 'rejected' ? 'failed' : 'completed',
          actualDate: new Date(),
        });
      }
      await appRecord.save();
    }

    // Notify student of application status change
    const Notification = require('../models/Notification');
    await Notification.create({
      user: application.student,
      type: 'application_status',
      title: 'Application status updated',
      body: `${placement.companyName} – ${status || 'updated'}`,
      refId: placement._id,
      refModel: 'Placement',
    });

    res.json(placement);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get eligible students list (placement officer + admin) – POD: smart shortlisting
router.get('/:id/eligible', auth, authorize('placement_officer', 'admin'), async (req, res) => {
  try {
    const placement = await Placement.findById(req.params.id);
    if (!placement) return res.status(404).json({ message: 'Placement not found' });
    const criteria = placement.eligibilityCriteria || {};

    const eligibleIds = await getEligibleStudentIds(criteria);
    const students = await User.find({ _id: { $in: eligibleIds } })
      .select('profile.name profile.enrollmentNumber profile.branch profile.cgpa profile.attendance profile.backlogs profile.skills')
      .lean();

    res.json({ eligibleCount: students.length, students });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Check eligibility for current user (student) for a drive
router.get('/:id/check-eligibility', auth, authorize('student'), async (req, res) => {
  try {
    const placement = await Placement.findById(req.params.id);
    if (!placement) return res.status(404).json({ message: 'Placement not found' });
    const { eligible, reasons } = checkEligibility(req.user, placement.eligibilityCriteria || {});
    res.json({ eligible, reasons });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
