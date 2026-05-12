const express = require('express');
const multer = require('multer');
const IngestedStudentList = require('../models/IngestedStudentList');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');
const aiService = require('../services/aiService');

const router = express.Router();
router.use(auth);

const upload = multer({ storage: multer.memoryStorage() });

/** POST /api/ingested-lists - create from pasted content (rawContent + optional companyName) */
router.post('/', async (req, res) => {
  try {
    if (!['placement_officer', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Only placement officers or admins can ingest lists.' });
    }
    const { rawContent, companyName } = req.body;
    if (!rawContent || typeof rawContent !== 'string') {
      return res.status(400).json({ message: 'rawContent is required.' });
    }
    const { parsedStudents } = await aiService.parseStudentListFromText(rawContent);
    const list = await IngestedStudentList.create({
      user: req.user._id,
      source: 'paste',
      companyName: companyName || '',
      rawContent: rawContent.substring(0, 50000),
      parsedStudents,
      emailCount: parsedStudents.filter(s => s.email).length,
    });
    await Notification.create({
      user: req.user._id,
      type: 'new_company_list',
      title: 'New student list received',
      body: companyName ? `List from ${companyName} (${list.parsedStudents.length} entries). View in AI Chat: "Show me the list of students."` : `Parsed list with ${list.parsedStudents.length} entries.`,
      refId: list._id,
      refModel: 'IngestedStudentList',
    });
    res.status(201).json(list);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/** POST /api/ingested-lists/upload - create from CSV file */
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!['placement_officer', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Only placement officers or admins can ingest lists.' });
    }
    const { companyName } = req.body || {};
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ message: 'CSV file is required.' });
    }
    const text = req.file.buffer.toString('utf8');
    const lines = text.split(/\r?\n/).filter(l => l.trim());
    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
    const rows = lines.slice(1).map(line => {
      const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
      const row = {};
      headers.forEach((h, i) => { row[h] = values[i] || ''; });
      return row;
    });
    const parsedStudents = rows.map(row => ({
      name: row.name || row.Name || row.student_name || row['Student Name'] || '',
      email: row.email || row.Email || row['Email Id'] || row['E-mail'] || '',
      enrollmentNumber: row.enrollment || row.enrollment_number || row['Enrollment No'] || row.enrollmentNumber || '',
      branch: row.branch || row.Branch || '',
      rollNo: row.rollno || row.roll_no || row['Roll No'] || row.rollNo || '',
    })).filter(s => s.email || s.name);
    const list = await IngestedStudentList.create({
      user: req.user._id,
      source: 'upload',
      companyName: companyName || '',
      rawContent: text.substring(0, 50000),
      parsedStudents,
      emailCount: parsedStudents.filter(s => s.email).length,
    });
    await Notification.create({
      user: req.user._id,
      type: 'new_company_list',
      title: 'New student list uploaded',
      body: companyName ? `List from ${companyName} (${list.parsedStudents.length} entries).` : `Uploaded list with ${list.parsedStudents.length} entries.`,
      refId: list._id,
      refModel: 'IngestedStudentList',
    });
    res.status(201).json(list);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/** GET /api/ingested-lists - my lists */
router.get('/', async (req, res) => {
  try {
    if (!['placement_officer', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied.' });
    }
    const lists = await IngestedStudentList.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    res.json(lists);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
