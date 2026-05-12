const express = require('express');
const InterviewExperience = require('../models/InterviewExperience');
const { auth } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/interview-experiences?companyName=...
 * Returns interview experiences for a company (by name). Used for Interview Prep page.
 * companyName can be exact or partial (case-insensitive).
 */
router.get('/', auth, async (req, res) => {
  try {
    const companyName = (req.query.companyName || '').trim();
    if (!companyName) {
      return res.json([]);
    }
    const experiences = await InterviewExperience.find({
      companyName: new RegExp(companyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
    })
      .sort({ interviewDate: -1 })
      .limit(20)
      .lean();
    res.json(experiences);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
