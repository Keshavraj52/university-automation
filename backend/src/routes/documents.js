const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { PDFParse } = require('pdf-parse');
const { pipeline } = require('@xenova/transformers');
const Document = require('../models/Document');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  },
});
const upload = multer({ storage });

// Upload document (teachers/faculty/admin/placement; students: note for RAG, or category personal/academic for own docs)
router.post('/upload', auth, (req, res, next) => {
  const allowed = ['teacher', 'faculty', 'admin', 'placement_officer'].includes(req.user.role);
  const studentNote = req.user.role === 'student' && (req.body.type === 'note' || req.body.metadata?.type === 'note');
  const studentPersonalOrAcademic = req.user.role === 'student' && (req.body.category === 'personal' || req.body.category === 'academic');
  if (allowed || studentNote || studentPersonalOrAcademic) return next();
  return res.status(403).json({ message: 'Access denied' });
}, upload.single('file'), async (req, res) => {
  try {
    let { title, description, type, visibility, category, subType, ...rest } = req.body;
    const metadata = { ...rest };
    if (req.user.role === 'student') {
      if (category === 'personal' || category === 'academic') {
        visibility = 'private';
        metadata.category = category;
        if (subType) metadata.subType = subType;
        if (subType && String(subType).startsWith('marksheet_')) metadata.type = 'marksheet';
        else if (type) metadata.type = type;
        else metadata.type = subType || 'other';
      } else {
        type = 'note';
        visibility = 'students';
      }
    }
    if (type && metadata.type === undefined) metadata.type = type;
    if (visibility) metadata.visibility = visibility;
    if (category && metadata.category === undefined) metadata.category = category;
    if (subType) metadata.subType = subType;
    const filePath = req.file.path;
    const fileName = req.file.originalname;
    const fileType = path.extname(fileName).toLowerCase();

    // Extract text
    let text = '';
    if (fileType === '.pdf') {
      const dataBuffer = fs.readFileSync(filePath);
      const parser = new PDFParse({ data: dataBuffer });
      const result = await parser.getText();
      text = result?.text || '';
      await parser.destroy();
    } else if (fileType === '.txt') {
      text = fs.readFileSync(filePath, 'utf8');
    } else {
      // For other types, assume text or skip
      text = 'Text extraction not supported for this file type.';
    }

    // Chunk text (simple split by sentences) with approximate page numbers for citations
    const rawChunks = text.split(/[.!?]+/).filter(c => c.trim().length > 10);
    const CHUNKS_PER_PAGE = 15; // approximate sentences per page for citation
    const chunks = rawChunks.map((c, i) => ({
      text: c.trim(),
      page: Math.floor(i / CHUNKS_PER_PAGE) + 1,
    }));

    // Generate embeddings (using a simple model, for MVP)
    const extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    for (const chunk of chunks) {
      const output = await extractor(chunk.text, { pooling: 'mean', normalize: true });
      chunk.embedding = Array.from(output.data);
    }

    const document = new Document({
      title: title || req.file.originalname,
      description,
      filePath: '/uploads/' + req.file.filename,
      fileName,
      fileType,
      size: req.file.size,
      metadata: { ...metadata, type: metadata.type || 'note', visibility: metadata.visibility || 'students' },
      uploader: req.user._id,
      chunks,
    });

    await document.save();
    res.status(201).json(document);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
});

// Get documents
router.get('/', auth, async (req, res) => {
  try {
    const { department, semester, subject, type, category, uploadedBy } = req.query;
    let query = {};

    // Role-based visibility: students see public, students, and their own uploads (my notes)
    if (req.user.role === 'student') {
      query.$or = [
        { 'metadata.visibility': { $in: ['public', 'students'] } },
        { uploader: req.user._id },
      ];
    } else if (req.user.role === 'teacher') {
      query['metadata.visibility'] = { $in: ['public', 'students', 'teachers'] };
    }

    if (department) query['metadata.department'] = department;
    if (semester) query['metadata.semester'] = semester;
    if (subject) query['metadata.subject'] = subject;
    if (type) query['metadata.type'] = type;
    if (category) query['metadata.category'] = category;

    // Only documents uploaded by teachers/faculty (for student dashboard "notes by teachers")
    if (uploadedBy === 'teachers') {
      const User = require('../models/User');
      const teacherIds = await User.find({ role: { $in: ['teacher', 'faculty'] } }).select('_id').lean();
      query.uploader = { $in: teacherIds.map((u) => u._id) };
    }

    const documents = await Document.find(query).populate('uploader', 'profile.name').sort({ createdAt: -1 });
    res.json(documents);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get document by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) return res.status(404).json({ message: 'Document not found' });

    // Check visibility
    if (req.user.role === 'student' && !['public', 'students'].includes(document.metadata.visibility)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(document);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update document metadata
router.put('/:id', auth, authorize('teacher', 'faculty', 'admin', 'placement_officer'), async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document || document.uploader.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const updates = req.body;
    Object.assign(document, updates);
    document.updatedAt = new Date();
    await document.save();
    res.json(document);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;