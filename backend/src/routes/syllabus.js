const express = require('express');
const Syllabus = require('../models/Syllabus');
const { auth } = require('../middleware/auth');

const router = express.Router();

// Get syllabus by stream, year, semester
router.get('/', auth, async (req, res) => {
  try {
    const { stream, year, semester } = req.query;

    let query = {};
    if (stream) query.stream = stream;
    if (year) query.year = parseInt(year);
    if (semester) query.semester = parseInt(semester);

    const syllabi = await Syllabus.find(query).sort({ year: 1, semester: 1 });
    res.json(syllabi);
  } catch (error) {
    console.error('Error fetching syllabus:', error);
    res.status(500).json({ message: 'Error fetching syllabus' });
  }
});

// Get syllabus by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const syllabus = await Syllabus.findById(req.params.id);
    if (!syllabus) {
      return res.status(404).json({ message: 'Syllabus not found' });
    }
    res.json(syllabus);
  } catch (error) {
    console.error('Error fetching syllabus:', error);
    res.status(500).json({ message: 'Error fetching syllabus' });
  }
});

// Create syllabus (admin only)
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can create syllabus' });
    }

    const syllabus = new Syllabus(req.body);
    await syllabus.save();
    res.status(201).json(syllabus);
  } catch (error) {
    console.error('Error creating syllabus:', error);
    res.status(500).json({ message: 'Error creating syllabus' });
  }
});

// Update syllabus (admin only)
router.put('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can update syllabus' });
    }

    const syllabus = await Syllabus.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!syllabus) {
      return res.status(404).json({ message: 'Syllabus not found' });
    }

    res.json(syllabus);
  } catch (error) {
    console.error('Error updating syllabus:', error);
    res.status(500).json({ message: 'Error updating syllabus' });
  }
});

// Delete syllabus (admin only)
router.delete('/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can delete syllabus' });
    }

    const syllabus = await Syllabus.findByIdAndDelete(req.params.id);
    if (!syllabus) {
      return res.status(404).json({ message: 'Syllabus not found' });
    }

    res.json({ message: 'Syllabus deleted successfully' });
  } catch (error) {
    console.error('Error deleting syllabus:', error);
    res.status(500).json({ message: 'Error deleting syllabus' });
  }
});

module.exports = router;