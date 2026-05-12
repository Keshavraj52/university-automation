/**
 * MCP Server - Multi-Stakeholder Academic Intelligence Platform
 * All MCP functions exposed as REST API endpoints for AI integration
 */

const express = require('express');
const User = require('../models/User');
const Company = require('../models/Company');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const Placement = require('../models/Placement');
const Document = require('../models/Document');
const Announcement = require('../models/Announcement');
const Message = require('../models/Message');
const ResearchPaper = require('../models/ResearchPaper');
const QuestionPaper = require('../models/QuestionPaper');
const AnswerSheet = require('../models/AnswerSheet');
const Skill = require('../models/Skill');
const Grant = require('../models/Grant');
const IngestedStudentList = require('../models/IngestedStudentList');
const Notification = require('../models/Notification');

const { auth } = require('../middleware/auth');
const aiService = require('../services/aiService');
const ocrService = require('../services/ocrService');
const scholarService = require('../services/scholarService');
const communicationService = require('../services/communicationService');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads', req.user._id.toString());
    await fs.mkdir(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  },
});
const upload = multer({ storage });

// All MCP endpoints require auth
router.use(auth);

// ============================================
// STUDENT FUNCTIONS
// ============================================

/**
 * Get student profile
 */
router.post('/get_student_profile', async (req, res) => {
  try {
    const { studentId } = req.body;
    const targetId = studentId || req.user._id.toString();
    
    if (req.user.role === 'student' && req.user._id.toString() !== targetId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const student = await User.findById(targetId).select('-password');
    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    res.json(student);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Get placement opportunities with filters
 */
router.post('/get_placement_opportunities', async (req, res) => {
  try {
    const { filters } = req.body;
    let query = { status: { $in: ['upcoming', 'active'] } };
    
    if (filters) {
      if (filters.branch) query['eligibilityCriteria.branches'] = { $in: [filters.branch] };
      if (filters.cgpa) query['eligibilityCriteria.cgpa'] = { $lte: filters.cgpa };
      if (filters.location) query.location = new RegExp(filters.location, 'i');
    }
    
    const placements = await Placement.find(query)
      .populate('company', 'name industry')
      .sort({ applicationDeadline: 1 });
    
    res.json(placements);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Analyze student-company fit
 */
router.post('/analyze_student_company_fit', async (req, res) => {
  try {
    const { studentId, companyId } = req.body;
    const targetStudentId = studentId || req.user._id.toString();
    
    if (req.user.role === 'student' && req.user._id.toString() !== targetStudentId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const student = await User.findById(targetStudentId);
    const company = await Company.findById(companyId);
    const placement = await Placement.findOne({ company: companyId });
    
    if (!student || !company) {
      return res.status(404).json({ message: 'Student or company not found' });
    }
    
    const requirements = {
      cgpa: placement?.eligibilityCriteria?.cgpa || company.hiringPatterns?.typicalCGPA,
      branches: placement?.eligibilityCriteria?.branches || company.hiringPatterns?.preferredBranches,
      skills: company.hiringPatterns?.commonSkills || [],
      backlogs: placement?.eligibilityCriteria?.backlogs || 0,
    };
    
    const fitAnalysis = await aiService.analyzeStudentCompanyFit(
      student.profile || {},
      requirements
    );
    
    res.json({
      studentId: student._id,
      companyId: company._id,
      companyName: company.name,
      ...fitAnalysis,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Get full skill gap analysis: industry requirements, what you have (from profile/projects),
 * what you're missing, roadmap (roadmaps.sh style). One call returns everything.
 */
router.post('/get_skill_recommendations', async (req, res) => {
  try {
    const { studentId, targetRole } = req.body;
    const targetStudentId = studentId || req.user._id.toString();
    
    if (req.user.role === 'student' && req.user._id.toString() !== targetStudentId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const student = await User.findById(targetStudentId);
    if (!student) return res.status(404).json({ message: 'Student not found' });
    
    const role = (targetRole || 'Software Engineer').trim();
    const analysis = await aiService.getFullSkillGapAnalysis(student.profile || {}, role);
    
    res.json({
      targetRole: role,
      ...analysis,
      // Keep legacy keys for backward compatibility
      missingSkills: analysis.whatYouAreMissing,
      learningPath: (analysis.roadmap?.phases || []).flatMap((p) =>
        (p.items || []).map((item) => `${p.name}: ${item}`)
      ).slice(0, 15),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Schedule interview preparation
 */
router.post('/schedule_interview_prep', async (req, res) => {
  try {
    const { studentId, companyId } = req.body;
    const targetStudentId = studentId || req.user._id.toString();
    
    if (req.user.role === 'student' && req.user._id.toString() !== targetStudentId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const student = await User.findById(targetStudentId);
    const company = await Company.findById(companyId);
    const application = await Application.findOne({ 
      student: targetStudentId, 
      company: companyId 
    }).populate('placement');
    
    if (!student || !company) {
      return res.status(404).json({ message: 'Student or company not found' });
    }
    
    const prepGuide = await aiService.generateInterviewPrep(
      company.name,
      student.profile || {},
      {
        roundType: application?.rounds[0]?.roundType || 'technical',
        scheduledDate: application?.rounds[0]?.scheduledDate || new Date(),
      }
    );
    
    res.json({
      studentId: student._id,
      companyId: company._id,
      companyName: company.name,
      ...prepGuide,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Track application status
 */
router.post('/track_application_status', async (req, res) => {
  try {
    const { studentId } = req.body;
    const targetStudentId = studentId || req.user._id.toString();
    
    if (req.user.role === 'student' && req.user._id.toString() !== targetStudentId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const applications = await Application.find({ student: targetStudentId })
      .populate('placement', 'companyName role package')
      .populate('company', 'name')
      .sort({ appliedAt: -1 });
    
    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Get personalized learning path (roadmap). Uses same full analysis as skill recommendations.
 * If skillGap with missingSkills is passed, can refine; otherwise runs full analysis for targetRole.
 */
router.post('/get_personalized_learning_path', async (req, res) => {
  try {
    const { studentId, skillGap, targetRole } = req.body;
    const targetStudentId = studentId || req.user._id.toString();
    
    if (req.user.role === 'student' && req.user._id.toString() !== targetStudentId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const student = await User.findById(targetStudentId);
    if (!student) return res.status(404).json({ message: 'Student not found' });
    
    const role = (targetRole || 'Software Engineer').trim();
    const analysis = await aiService.getFullSkillGapAnalysis(student.profile || {}, role);
    
    res.json({
      targetRole: role,
      roadmap: analysis.roadmap,
      learningPath: (analysis.roadmap?.phases || []).flatMap((p) =>
        (p.items || []).map((item) => `${p.name}: ${item}`)
      ),
      estimatedTime: analysis.estimatedTime,
      priorityOrder: analysis.priorityOrder,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ============================================
// FACULTY FUNCTIONS
// ============================================

/**
 * Search research papers
 */
router.post('/search_research_papers', async (req, res) => {
  try {
    if (!['teacher', 'faculty', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { query, yearRange, citationsMin } = req.body;
    
    // Search via Google Scholar
    const papers = await scholarService.searchPapers({
      queryText: query,
      yearRange,
      citationsMin: citationsMin || 0,
      limit: 20,
    });
    
    // Save papers to database
    for (const paper of papers) {
      const existing = await ResearchPaper.findOne({ doi: paper.doi || paper.url });
      if (!existing) {
        const summary = await aiService.summarizePaper(paper.abstract || '');
        await ResearchPaper.create({
          ...paper,
          metadata: {
            ...paper.metadata,
            summary,
            researchArea: extractResearchAreas(query),
          },
        });
      }
    }
    
    res.json(papers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Generate question paper
 */
router.post('/generate_question_paper', upload.array('files'), async (req, res) => {
  try {
    if (!['teacher', 'faculty', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { subject, difficulty, topicCoverage, totalMarks, duration } = req.body;
    
    // Extract text from uploaded files
    let extractedContent = '';
    const { PDFParse } = require('pdf-parse');
    for (const file of req.files || []) {
      if (file.mimetype === 'application/pdf') {
        const pdfBuffer = await fs.readFile(file.path);
        const parser = new PDFParse({ data: pdfBuffer });
        const result = await parser.getText();
        extractedContent += '\n\n' + (result?.text || '');
        await parser.destroy();
      }
    }
    const reqTotalMarks = parseInt(totalMarks, 10) || 100;
    const difficultyDistribution = JSON.parse(difficulty || '{"easy":30,"medium":50,"hard":20}');
    // Recognize pattern from uploaded papers so new paper follows same template
    let template = {};
    if (extractedContent.trim()) {
      template = await aiService.analyzeQuestionPaperPattern(extractedContent);
    }
    // Generate questions using AI (template + strict marks distribution)
    const questionPaper = await aiService.generateQuestions(extractedContent, {
      subject,
      difficultyDistribution,
      topicCoverage: JSON.parse(topicCoverage || '[]'),
      totalMarks: reqTotalMarks,
      duration: parseInt(duration, 10) || 180,
    }, template);
    
    const savedPaper = await QuestionPaper.create({
      title: `${subject} Question Paper`,
      subject,
      createdBy: req.user._id,
      sourceMaterials: (req.files || []).map(f => ({
        type: 'textbook',
        name: f.originalname,
        fileUrl: f.path,
      })),
      difficultyDistribution,
      topicCoverage: JSON.parse(topicCoverage || '[]'),
      questions: questionPaper.questions || [],
      totalMarks: reqTotalMarks,
      duration: parseInt(duration, 10) || 180,
      instructions: questionPaper.instructions || [],
    });
    res.json(savedPaper);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * List question papers (for dashboard / faculty)
 */
router.get('/question-papers', async (req, res) => {
  try {
    if (!['teacher', 'faculty', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const list = await QuestionPaper.find(
      req.user.role === 'admin' ? {} : { createdBy: req.user._id }
    )
      .sort({ generatedAt: -1 })
      .limit(10)
      .select('title subject totalMarks duration generatedAt _id')
      .lean();
    res.json(list);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Export question paper as HTML (for download / print to PDF)
 */
router.get('/question-paper/:id/export', async (req, res) => {
  try {
    if (!['teacher', 'faculty', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const paper = await QuestionPaper.findById(req.params.id);
    if (!paper) return res.status(404).json({ message: 'Question paper not found' });
    const instructions = (paper.instructions || []).join('\n');
    const questionsHtml = (paper.questions || []).map(q => {
      const ms = q.markingScheme ? (q.markingScheme.pointDistribution || []).join('+') : '';
      return `<tr><td>Q${q.questionNumber}. (${q.marks} marks) ${q.difficulty || ''}</td></tr><tr><td style="padding-left:1em">${(q.questionText || '').replace(/</g, '&lt;')}</td></tr>`;
    }).join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${paper.title}</title><style>body{font-family:serif;max-width:800px;margin:2em auto;padding:1em} table{width:100%} td{padding:4px 0;vertical-align:top}</style></head><body>
<h1>${paper.title}</h1>
<p><strong>Subject:</strong> ${paper.subject} &nbsp;|&nbsp; <strong>Total Marks:</strong> ${paper.totalMarks} &nbsp;|&nbsp; <strong>Duration:</strong> ${paper.duration} minutes</p>
${instructions ? `<p><strong>Instructions:</strong><br/>${instructions.replace(/\n/g, '<br/>')}</p>` : ''}
<table>${questionsHtml}</table>
<p style="margin-top:2em;font-size:0.9em;color:#666">Generated from University Portal</p>
</body></html>`;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${(paper.title || 'question-paper').replace(/[^a-z0-9.-]/gi, '_')}.html"`);
    res.send(html);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Evaluate answer sheets
 */
router.post('/evaluate_answer_sheets', upload.array('images'), async (req, res) => {
  try {
    if (!['teacher', 'faculty', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { batchId, answerKey, questionPaperId } = req.body;
    
    const questionPaper = await QuestionPaper.findById(questionPaperId);
    if (!questionPaper) {
      return res.status(404).json({ message: 'Question paper not found' });
    }
    
    const results = [];
    
    // Process each answer sheet
    for (const file of req.files || []) {
      try {
        // Extract text using OCR
        const ocrResult = await ocrService.extractText(file.path);
        
        // Split by questions
        const answers = ocrService.splitByQuestions(ocrResult.extractedText);
        
        // Evaluate each answer
        const evaluatedAnswers = [];
        let totalMarks = 0;
        
        for (const qa of answers) {
          const question = questionPaper.questions.find(
            q => q.questionNumber === qa.questionNumber
          );
          
          if (question) {
            const evaluation = await aiService.evaluateAnswer(
              qa.answerText,
              question.modelAnswer,
              { maxMarks: question.marks }
            );
            
            evaluatedAnswers.push({
              questionNumber: qa.questionNumber,
              extractedAnswer: qa.answerText,
              ...evaluation,
            });
            
            totalMarks += evaluation.marksAwarded || 0;
          }
        }
        
        // Save answer sheet evaluation
        const answerSheet = await AnswerSheet.create({
          student: null, // Should be matched based on batchId
          questionPaper: questionPaperId,
          subject: questionPaper.subject,
          examType: questionPaper.examType,
          ocrResult,
          evaluation: {
            status: 'evaluated',
            answers: evaluatedAnswers,
            totalMarks,
            maxMarks: questionPaper.totalMarks,
            percentage: (totalMarks / questionPaper.totalMarks) * 100,
            evaluatedAt: new Date(),
            evaluatedBy: req.user._id,
            evaluationMethod: 'ai_automated',
          },
          imageFiles: [file.path],
        });
        
        results.push(answerSheet);
      } catch (error) {
        results.push({ error: error.message, file: file.originalname });
      }
    }
    
    res.json({ results, total: req.files.length, successful: results.filter(r => r._id).length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Find collaboration opportunities
 */
router.post('/find_collaboration_opportunities', async (req, res) => {
  try {
    if (!['teacher', 'faculty', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { researchArea, location } = req.body;
    
    // Search for papers in research area
    const papers = await scholarService.searchPapers({
      queryText: researchArea,
      limit: 50,
    });
    
    // Find authors with similar interests
    const collaborators = [];
    const authorMap = {};
    
    for (const paper of papers) {
      for (const author of paper.authors || []) {
        if (!authorMap[author]) {
          authorMap[author] = {
            name: author,
            papers: [],
            citations: 0,
          };
        }
        authorMap[author].papers.push(paper);
        authorMap[author].citations += paper.citations || 0;
      }
    }
    
    // Sort by citations and relevance
    collaborators.push(...Object.values(authorMap)
      .sort((a, b) => b.citations - a.citations)
      .slice(0, 10));
    
    res.json({ collaborators, researchArea });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Create course content
 */
router.post('/create_course_content', async (req, res) => {
  try {
    if (!['teacher', 'faculty', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { syllabus, learningOutcomes } = req.body;
    
    const content = await aiService.generateText(
      `Create course content based on the following syllabus and learning outcomes:\n\nSyllabus:\n${JSON.stringify(syllabus)}\n\nLearning Outcomes:\n${JSON.stringify(learningOutcomes)}\n\nGenerate structured course content including modules, topics, readings, and assignments.`,
      {
        temperature: 0.7,
        maxTokens: 3000,
      }
    );
    
    res.json({ content });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Send WhatsApp notifications
 */
router.post('/send_whatsapp_notifications', async (req, res) => {
  try {
    if (!['teacher', 'faculty', 'admin', 'placement_officer'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { recipients, messageType, content } = req.body;
    
    // Get recipient phone numbers
    const users = await User.find({ _id: { $in: recipients } });
    const phoneNumbers = users
      .map(u => u.profile?.whatsappNumber || u.profile?.phone)
      .filter(p => p);
    
    const result = await communicationService.sendWhatsApp(
      phoneNumbers,
      content.message || content,
      { template: content.template }
    );
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Analyze student performance
 */
router.post('/analyze_student_performance', async (req, res) => {
  try {
    if (!['teacher', 'faculty', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { classId, assessmentType } = req.body;
    
    // Get answer sheets for the class/assessment
    const answerSheets = await AnswerSheet.find({
      questionPaper: classId,
      'evaluation.status': 'evaluated',
    })
      .populate('student', 'profile.name enrollmentNumber')
      .sort({ 'evaluation.percentage': -1 });
    
    // Calculate statistics
    const stats = {
      total: answerSheets.length,
      average: answerSheets.reduce((sum, as) => sum + (as.evaluation.percentage || 0), 0) / answerSheets.length,
      highest: answerSheets[0]?.evaluation.percentage || 0,
      lowest: answerSheets[answerSheets.length - 1]?.evaluation.percentage || 0,
      passRate: (answerSheets.filter(as => (as.evaluation.percentage || 0) >= 40).length / answerSheets.length) * 100,
      answerSheets: answerSheets.slice(0, 50), // Limit for response size
    };
    
    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Upload course materials
 */
router.post('/upload_course_materials', upload.array('files'), async (req, res) => {
  try {
    if (!['teacher', 'faculty', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { metadata } = req.body;
    const meta = JSON.parse(metadata || '{}');
    
    const documents = [];
    for (const file of req.files || []) {
      const doc = await Document.create({
        title: file.originalname,
        fileUrl: file.path,
        uploader: req.user._id,
        metadata: {
          ...meta,
          filename: file.originalname,
          size: file.size,
          mimetype: file.mimetype,
        },
      });
      documents.push(doc);
    }
    
    res.json({ documents });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Track grant opportunities
 */
router.post('/track_grant_opportunities', async (req, res) => {
  try {
    if (!['teacher', 'faculty', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { researchArea } = req.body;
    
    // Search for grants (mock for MVP)
    const grants = await Grant.find({
      'eligibilityCriteria.researchAreas': { $in: [researchArea] },
      deadline: { $gte: new Date() },
    }).sort({ deadline: 1 });
    
    res.json(grants);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ============================================
// PLACEMENT OFFICER FUNCTIONS
// ============================================

/**
 * Bulk application management
 */
router.post('/bulk_application_management', async (req, res) => {
  try {
    if (req.user.role !== 'placement_officer' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { companyId, studentFilters } = req.body;
    
    const placement = await Placement.findOne({ company: companyId });
    if (!placement) return res.status(404).json({ message: 'Placement drive not found' });
    
    // Filter eligible students
    let query = { role: 'student', isActive: true };
    if (studentFilters.cgpa) query['profile.cgpa'] = { $gte: studentFilters.cgpa };
    if (studentFilters.backlogs !== undefined) query['profile.backlogs'] = { $lte: studentFilters.backlogs };
    if (studentFilters.branches) query['profile.branch'] = { $in: studentFilters.branches };
    
    const eligibleStudents = await User.find(query);
    
    // Create applications
    const applications = [];
    for (const student of eligibleStudents) {
      const existing = await Application.findOne({ student: student._id, placement: placement._id });
      if (!existing) {
        const fitAnalysis = await aiService.analyzeStudentCompanyFit(
          student.profile || {},
          placement.eligibilityCriteria || {}
        );
        
        const app = await Application.create({
          student: student._id,
          placement: placement._id,
          company: companyId,
          fitScore: fitAnalysis.fitScore,
          status: 'applied',
        });
        applications.push(app);
      }
    }
    
    res.json({ 
      totalEligible: eligibleStudents.length, 
      newApplications: applications.length,
      applications: applications.slice(0, 20),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Schedule interview rounds
 */
router.post('/schedule_interview_rounds', async (req, res) => {
  try {
    if (req.user.role !== 'placement_officer' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { companyId, studentList, timeSlots } = req.body;
    
    const placement = await Placement.findOne({ company: companyId });
    if (!placement) return res.status(404).json({ message: 'Placement drive not found' });
    
    const interviews = [];
    for (let i = 0; i < studentList.length && i < timeSlots.length; i++) {
      const studentId = studentList[i];
      const slot = timeSlots[i];
      
      // Check for conflicts
      const conflict = await Interview.findOne({
        student: studentId,
        scheduledDate: {
          $gte: new Date(slot.start),
          $lte: new Date(slot.end),
        },
        status: { $in: ['scheduled', 'rescheduled'] },
      });
      
      if (!conflict) {
        const application = await Application.findOne({ 
          student: studentId, 
          placement: placement._id 
        });
        
        if (application) {
          const interview = await Interview.create({
            application: application._id,
            placement: placement._id,
            student: studentId,
            roundType: slot.roundType || 'technical',
            scheduledDate: new Date(slot.start),
            duration: slot.duration || 60,
            location: slot.location || 'TBD',
            status: 'scheduled',
          });
          
          interviews.push(interview);
          
          // Update application round
          application.rounds.push({
            roundType: slot.roundType || 'technical',
            scheduledDate: new Date(slot.start),
            status: 'scheduled',
          });
          await application.save();
        }
      }
    }
    
    res.json({ scheduled: interviews.length, interviews });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Send automated reminders
 */
router.post('/send_automated_reminders', async (req, res) => {
  try {
    if (req.user.role !== 'placement_officer' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { eventType, recipients, channel } = req.body;
    
    // Get recipient details
    const users = await User.find({ _id: { $in: recipients } });
    
    const results = [];
    for (const user of users) {
      const message = generateReminderMessage(eventType, user);
      
      if (channel === 'whatsapp' || channel === 'all') {
        if (user.profile?.whatsappNumber || user.profile?.phone) {
          const result = await communicationService.sendWhatsApp(
            user.profile.whatsappNumber || user.profile.phone,
            message
          );
          results.push({ userId: user._id, channel: 'whatsapp', ...result });
        }
      }
      
      if (channel === 'email' || channel === 'all') {
        if (user.email) {
          const result = await communicationService.sendEmail(
            user.email,
            `Reminder: ${eventType}`,
            message.replace(/\n/g, '<br>')
          );
          results.push({ userId: user._id, channel: 'email', ...result });
        }
      }
    }
    
    res.json({ results, total: users.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Track placement pipeline
 */
router.post('/track_placement_pipeline', async (req, res) => {
  try {
    if (req.user.role !== 'placement_officer' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { filters } = req.body;
    let query = {};
    
    if (filters?.companyId) query.company = filters.companyId;
    if (filters?.status) query.status = filters.status;
    if (filters?.placementId) query.placement = filters.placementId;
    
    const applications = await Application.find(query)
      .populate('student', 'profile.name enrollmentNumber branch cgpa')
      .populate('placement', 'companyName role package')
      .populate('company', 'name')
      .sort({ appliedAt: -1 })
      .limit(100);
    
    // Calculate pipeline stats
    const stats = {
      total: applications.length,
      byStatus: {},
      averageFitScore: 0,
    };
    
    for (const app of applications) {
      stats.byStatus[app.status] = (stats.byStatus[app.status] || 0) + 1;
      stats.averageFitScore += app.fitScore || 0;
    }
    stats.averageFitScore = stats.averageFitScore / applications.length;
    
    res.json({ applications, stats });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Generate placement reports
 */
router.post('/generate_placement_reports', async (req, res) => {
  try {
    if (req.user.role !== 'placement_officer' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { department, timePeriod } = req.body;
    
    const startDate = new Date(timePeriod?.start || new Date().setMonth(new Date().getMonth() - 6));
    const endDate = new Date(timePeriod?.end || new Date());
    
    let query = {
      status: 'accepted',
      appliedAt: { $gte: startDate, $lte: endDate },
    };
    
    if (department) {
      query['student.profile.branch'] = department;
    }
    
    const applications = await Application.find(query)
      .populate('student', 'profile.name branch cgpa')
      .populate('placement', 'companyName role package')
      .populate('company', 'name industry');
    
    // Generate report
    const report = {
      period: { start: startDate, end: endDate },
      department: department || 'All',
      totalPlacements: applications.length,
      byCompany: {},
      byDepartment: {},
      averagePackage: 0,
      topPerformers: [],
    };
    
    for (const app of applications) {
      const companyName = app.placement?.companyName || app.company?.name || 'Unknown';
      report.byCompany[companyName] = (report.byCompany[companyName] || 0) + 1;
      
      const branch = app.student?.profile?.branch || 'Unknown';
      report.byDepartment[branch] = (report.byDepartment[branch] || 0) + 1;
      
      // Extract package (simplified)
      const packageStr = app.placement?.package || '';
      const packageNum = parseFloat(packageStr);
      if (packageNum) {
        report.averagePackage = (report.averagePackage * (report.totalPlacements - 1) + packageNum) / report.totalPlacements;
      }
    }
    
    // Get top performers
    report.topPerformers = applications
      .sort((a, b) => (b.student?.profile?.cgpa || 0) - (a.student?.profile?.cgpa || 0))
      .slice(0, 10)
      .map(app => ({
        name: app.student?.profile?.name,
        branch: app.student?.profile?.branch,
        cgpa: app.student?.profile?.cgpa,
        company: app.placement?.companyName,
        package: app.placement?.package,
      }));
    
    res.json(report);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Manage company communications
 */
router.post('/manage_company_communications', async (req, res) => {
  try {
    if (req.user.role !== 'placement_officer' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { companyId, messageTemplate } = req.body;
    
    const company = await Company.findById(companyId);
    if (!company) return res.status(404).json({ message: 'Company not found' });
    
    // Send message to company contact
    const result = await communicationService.sendEmail(
      company.contactPerson?.email || company.email || 'contact@example.com',
      messageTemplate.subject || 'University Placement Communication',
      messageTemplate.body || messageTemplate
    );
    
    res.json({ companyId, result });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Filter eligible students
 */
router.post('/filter_eligible_students', async (req, res) => {
  try {
    if (req.user.role !== 'placement_officer' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { companyCriteria } = req.body;
    
    let query = { role: 'student', isActive: true };
    
    if (companyCriteria.cgpa) query['profile.cgpa'] = { $gte: companyCriteria.cgpa };
    if (companyCriteria.backlogs !== undefined) query['profile.backlogs'] = { $lte: companyCriteria.backlogs };
    if (companyCriteria.branches) query['profile.branch'] = { $in: companyCriteria.branches };
    if (companyCriteria.tenthPercent) query['profile.tenthPercent'] = { $gte: companyCriteria.tenthPercent };
    if (companyCriteria.twelfthPercent) query['profile.twelfthPercent'] = { $gte: companyCriteria.twelfthPercent };
    
    const students = await User.find(query).select('-password').limit(500);
    
    res.json({ count: students.length, students });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Handle interview conflicts
 */
router.post('/handle_interview_conflicts', async (req, res) => {
  try {
    if (req.user.role !== 'placement_officer' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { studentId, companySchedules } = req.body;
    
    // Find existing interviews for student
    const existingInterviews = await Interview.find({
      student: studentId,
      status: { $in: ['scheduled', 'rescheduled'] },
    });
    
    // Find conflicts
    const conflicts = [];
    for (const schedule of companySchedules) {
      const conflict = existingInterviews.find(ei => {
        const eiTime = new Date(ei.scheduledDate);
        const scheduleTime = new Date(schedule.start);
        const timeDiff = Math.abs(eiTime - scheduleTime);
        return timeDiff < 2 * 60 * 60 * 1000; // 2 hours buffer
      });
      
      if (conflict) {
        conflicts.push({
          schedule,
          conflict: conflict._id,
          suggestedAlternatives: await findAlternativeSlots(studentId, schedule),
        });
      }
    }
    
    res.json({ conflicts, totalConflicts: conflicts.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Export placement data
 */
router.post('/export_placement_data', async (req, res) => {
  try {
    if (req.user.role !== 'placement_officer' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { format, filters } = req.body;
    
    let query = {};
    if (filters?.status) query.status = filters.status;
    if (filters?.companyId) query.company = filters.companyId;
    if (filters?.placementId) query.placement = filters.placementId;
    
    const applications = await Application.find(query)
      .populate('student', 'profile.name enrollmentNumber branch cgpa')
      .populate('placement', 'companyName role package')
      .populate('company', 'name');
    
    // Convert to requested format
    if (format === 'json') {
      res.json(applications);
    } else if (format === 'csv') {
      // Convert to CSV (simplified)
      const csv = applications.map(app => ({
        'Student Name': app.student?.profile?.name,
        'Enrollment': app.student?.profile?.enrollmentNumber,
        'Branch': app.student?.profile?.branch,
        'CGPA': app.student?.profile?.cgpa,
        'Company': app.placement?.companyName || app.company?.name,
        'Role': app.placement?.role,
        'Package': app.placement?.package,
        'Status': app.status,
      }));
      
      res.json(csv);
    } else {
      res.json(applications);
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ============================================
// ADMIN FUNCTIONS
// ============================================

/**
 * Get institutional analytics
 */
router.post('/get_institutional_analytics', async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { metrics, timePeriod } = req.body;
    
    const analytics = {
      totalStudents: await User.countDocuments({ role: 'student', isActive: true }),
      totalFaculty: await User.countDocuments({ role: { $in: ['teacher', 'faculty'] }, isActive: true }),
      totalPlacements: await Application.countDocuments({ status: 'accepted' }),
      activeDrives: await Placement.countDocuments({ status: { $in: ['upcoming', 'active'] } }),
      averageCGPA: 0, // Calculate from students
      placementRate: 0, // Calculate
      departmentStats: {},
    };
    
    // Calculate average CGPA
    const students = await User.find({ role: 'student', 'profile.cgpa': { $exists: true } });
    const cgpaSum = students.reduce((sum, s) => sum + (s.profile?.cgpa || 0), 0);
    analytics.averageCGPA = cgpaSum / students.length;
    
    // Calculate placement rate
    const totalEligible = await User.countDocuments({ role: 'student', 'profile.year': { $in: [3, 4] } });
    analytics.placementRate = (analytics.totalPlacements / totalEligible) * 100;
    
    // Department stats
    const departments = await User.distinct('profile.branch', { role: 'student' });
    for (const dept of departments) {
      const deptStudents = await User.countDocuments({ role: 'student', 'profile.branch': dept });
      const deptPlacements = await Application.countDocuments({ 
        status: 'accepted',
        'student.profile.branch': dept,
      });
      
      analytics.departmentStats[dept] = {
        students: deptStudents,
        placements: deptPlacements,
        placementRate: (deptPlacements / deptStudents) * 100,
      };
    }
    
    res.json(analytics);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Generate compliance reports
 */
router.post('/generate_compliance_reports', async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { accreditationBody } = req.body;
    
    // Generate compliance report (mock structure)
    const report = {
      accreditationBody,
      generatedAt: new Date(),
      institutionalData: {
        totalStudents: await User.countDocuments({ role: 'student' }),
        totalFaculty: await User.countDocuments({ role: { $in: ['teacher', 'faculty'] } }),
        departments: await User.distinct('profile.branch'),
      },
      placementData: {
        totalPlacements: await Application.countDocuments({ status: 'accepted' }),
        averagePackage: 0, // Calculate
        topCompanies: [], // Calculate
      },
      academicData: {
        averageCGPA: 0, // Calculate
        passRate: 0, // Calculate from answer sheets
      },
    };
    
    res.json(report);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Analyze department performance
 */
router.post('/analyze_department_performance', async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { departmentId } = req.body;
    
    const students = await User.find({ 
      role: 'student', 
      'profile.branch': departmentId 
    });
    
    const applications = await Application.find({
      student: { $in: students.map(s => s._id) },
    })
      .populate('placement', 'companyName package')
      .populate('company', 'name industry');
    
    const performance = {
      department: departmentId,
      totalStudents: students.length,
      totalApplications: applications.length,
      placements: applications.filter(a => a.status === 'accepted').length,
      averageCGPA: students.reduce((sum, s) => sum + (s.profile?.cgpa || 0), 0) / students.length,
      topCompanies: {},
      skillDistribution: {},
    };
    
    // Analyze top companies
    for (const app of applications) {
      if (app.status === 'accepted') {
        const company = app.placement?.companyName || app.company?.name;
        performance.topCompanies[company] = (performance.topCompanies[company] || 0) + 1;
      }
    }
    
    res.json(performance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ============================================
// HELPER FUNCTIONS
// ============================================

async function getRoleSkills(role) {
  // Mock function - in production, fetch from skills database
  return [
    { name: 'Programming', proficiency: 'intermediate' },
    { name: 'Data Structures', proficiency: 'advanced' },
  ];
}

function extractResearchAreas(query) {
  // Simple extraction - in production, use NLP
  return query.split(' ').filter(w => w.length > 4);
}

function generateReminderMessage(eventType, user) {
  const templates = {
    interview: `Hi ${user.profile?.name || 'Student'}, you have an interview scheduled tomorrow. Please be prepared and arrive on time.`,
    placement_drive: `Hi ${user.profile?.name || 'Student'}, a new placement drive is coming up. Check your dashboard for details.`,
    deadline: `Hi ${user.profile?.name || 'Student'}, you have a deadline approaching. Please submit your application soon.`,
  };
  
  return templates[eventType] || `Hi ${user.profile?.name || 'Student'}, this is a reminder about ${eventType}.`;
}

async function findAlternativeSlots(studentId, originalSlot) {
  // Find alternative time slots (mock for MVP)
  const alternatives = [];
  const originalDate = new Date(originalSlot.start);
  
  // Suggest slots 2 hours before and after
  alternatives.push({
    start: new Date(originalDate.getTime() - 2 * 60 * 60 * 1000),
    end: new Date(originalDate.getTime() - 2 * 60 * 60 * 1000 + (originalSlot.duration || 60) * 60 * 1000),
  });
  
  alternatives.push({
    start: new Date(originalDate.getTime() + 2 * 60 * 60 * 1000),
    end: new Date(originalDate.getTime() + 2 * 60 * 60 * 1000 + (originalSlot.duration || 60) * 60 * 1000),
  });
  
  return alternatives;
}

// ============================================
// GENERAL: STUDENT & COMPANY COUNTS
// ============================================

/**
 * Get total student count
 */
router.post('/get_student_count', async (req, res) => {
  try {
    const count = await User.countDocuments({ role: 'student', isActive: { $ne: false } });
    res.json({ message: `There are ${count} students in the system.`, count });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Get total company count
 */
router.post('/get_company_count', async (req, res) => {
  try {
    const count = await Company.countDocuments();
    res.json({ message: `There are ${count} companies in the system.`, count });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * List students from the database with optional filters (name prefix, branch)
 */
router.post('/list_students', async (req, res) => {
  try {
    if (!['placement_officer', 'admin', 'teacher', 'faculty'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { namePrefix, branch, limit } = req.body;
    const query = { role: 'student', isActive: { $ne: false } };
    if (namePrefix && typeof namePrefix === 'string' && namePrefix.trim()) {
      query['profile.name'] = new RegExp('^' + namePrefix.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }
    if (branch && typeof branch === 'string' && branch.trim()) {
      query['profile.branch'] = new RegExp(branch.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }
    const limitNum = Math.min(parseInt(limit, 10) || 50, 200);
    const students = await User.find(query)
      .select('email profile.name profile.branch profile.enrollmentNumber profile.year')
      .limit(limitNum)
      .lean();
    const list = students.map(s => ({
      name: s.profile?.name || '—',
      email: s.email,
      branch: s.profile?.branch || '—',
      enrollment: s.profile?.enrollmentNumber || '—',
      year: s.profile?.year,
    }));
    const summary = list.length === 0
      ? 'No students match the filter.'
      : `Found ${list.length} student(s). ${list.slice(0, 15).map(s => `${s.name} (${s.branch})`).join(', ')}${list.length > 15 ? '…' : ''}`;
    res.json({ students: list, summary, count: list.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Extract students (by branch/namePrefix) and email the list to a recipient. One-step "extract from our data and insert to mail".
 */
router.post('/email_student_list', async (req, res) => {
  try {
    if (!['placement_officer', 'admin', 'teacher', 'faculty'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { to, branch, namePrefix, subject: customSubject } = req.body;
    if (!to || typeof to !== 'string' || !to.trim()) {
      return res.status(400).json({ message: 'Recipient email (to) is required' });
    }
    const query = { role: 'student', isActive: { $ne: false } };
    if (namePrefix && typeof namePrefix === 'string' && namePrefix.trim()) {
      query['profile.name'] = new RegExp('^' + namePrefix.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }
    if (branch && typeof branch === 'string' && branch.trim()) {
      query['profile.branch'] = new RegExp(branch.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }
    const limitNum = 500;
    const students = await User.find(query)
      .select('email profile.name profile.branch profile.enrollmentNumber profile.year profile.cgpa')
      .limit(limitNum)
      .lean();
    const list = students.map((s) => ({
      name: s.profile?.name || '—',
      email: s.email || '—',
      branch: s.profile?.branch || '—',
      enrollment: s.profile?.enrollmentNumber || '—',
      year: s.profile?.year,
      cgpa: s.profile?.cgpa,
    }));
    const subject = customSubject && typeof customSubject === 'string' && customSubject.trim()
      ? customSubject.trim()
      : `Student list${branch ? ` - ${branch}` : ''}`;
    const bodyLines = ['Name, Email, Branch, Enrollment, Year, CGPA'];
    list.forEach((s) => {
      bodyLines.push([s.name, s.email, s.branch, s.enrollment, s.year ?? '', s.cgpa ?? ''].join(', '));
    });
    const bodyText = bodyLines.join('\n');
    const html = '<p>Please find the requested student list below.</p><pre style="white-space:pre-wrap;font-family:inherit;">' + bodyText.replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</pre><p>— University Portal Placement Cell</p>';
    const result = await communicationService.sendEmail(to.trim(), subject, html);
    const sent = result.successful > 0;
    res.json({
      message: sent ? `Email sent to ${to} with ${list.length} student(s).` : `Failed to send email to ${to}.`,
      success: sent,
      count: list.length,
      to: to.trim(),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ============================================
// PLACEMENT: INGESTED LISTS & EMAIL TO LIST
// ============================================

/**
 * Get ingested student lists (from company emails / paste) for current user
 */
router.post('/get_ingested_student_lists', async (req, res) => {
  try {
    if (!['placement_officer', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const limit = Math.min(parseInt(req.body.limit, 10) || 10, 20);
    const lists = await IngestedStudentList.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    res.json({ lists });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Send email to each person in an ingested student list (e.g. congrats)
 */
router.post('/send_email_to_student_list', async (req, res) => {
  try {
    if (!['placement_officer', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { listId, messageType, customSubject, customBody } = req.body;
    const list = await IngestedStudentList.findOne({ _id: listId, user: req.user._id });
    if (!list) return res.status(404).json({ message: 'List not found' });
    const withEmail = (list.parsedStudents || []).filter(s => s.email);
    if (withEmail.length === 0) {
      return res.status(400).json({ message: 'No email addresses in this list' });
    }
    const subject = customSubject || (messageType === 'congrats' ? 'Congratulations on your selection!' : 'Update from Placement Cell');
    const bodyTemplate = customBody || (messageType === 'congrats'
      ? '<p>Dear {name},</p><p>Congratulations on your selection! We are pleased to inform you of your success.</p><p>Best regards,<br/>Placement Cell</p>'
      : '<p>Dear {name},</p><p>Please find an update from the Placement Cell.</p><p>Best regards,<br/>Placement Cell</p>');
    const results = [];
    for (const s of withEmail) {
      const html = bodyTemplate.replace(/\{name\}/g, (s.name || 'Student').trim());
      try {
        const r = await communicationService.sendEmail(s.email, subject, html);
        results.push({ email: s.email, success: r.successful > 0 });
      } catch (e) {
        results.push({ email: s.email, success: false, error: e.message });
      }
    }
    const sent = results.filter(r => r.success).length;
    res.json({ message: `Sent ${sent} of ${withEmail.length} emails.`, sent, total: withEmail.length, results });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Send selection/offer emails to students who are accepted for a company (from Placement drive)
 */
router.post('/send_selection_emails_to_company', async (req, res) => {
  try {
    if (!['placement_officer', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { companyName, channel = 'email' } = req.body;
    const placement = await Placement.findOne({
      companyName: new RegExp(companyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
      status: { $in: ['active', 'closed'] },
    }).populate('company');
    if (!placement) return res.status(404).json({ message: 'Placement drive not found for this company' });
    const accepted = (placement.applications || []).filter(
      a => a.status === 'accepted' || a.status === 'selected' || a.status === 'offer_extended'
    );
    const studentIds = accepted.map(a => a.student);
    const students = await User.find({ _id: { $in: studentIds } }).select('email profile.name');
    const sent = [];
    const subject = `Congratulations – Selection at ${placement.companyName}`;
    const htmlBase = `<p>Dear {name},</p><p>Congratulations! You have been selected for <strong>${placement.companyName}</strong> – ${placement.role || 'Role'}.</p><p>Best regards,<br/>Placement Cell</p>`;
    for (const s of students) {
      if (s.email) {
        if (channel === 'email' || channel === 'all') {
          await communicationService.sendEmail(s.email, subject, htmlBase.replace(/\{name\}/g, (s.profile?.name || 'Student')));
          sent.push({ email: s.email, channel: 'email' });
        }
        if (channel === 'whatsapp' || channel === 'all') {
          const phone = s.profile?.whatsappNumber || s.profile?.phone;
          if (phone) {
            await communicationService.sendWhatsApp(phone, `Congratulations! You have been selected for ${placement.companyName}.`);
            sent.push({ email: s.email, channel: 'whatsapp' });
          }
        }
      }
    }
    res.json({ message: `Sent to ${sent.length} students for ${placement.companyName}.`, sent: sent.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Get list of students who applied to a company's placement drive (for TPO to send data to company HR).
 * Returns summary + list; TPO should use Placements > [Company] > "Export for company (CSV)" to download file.
 */
router.post('/get_applied_students_for_company', async (req, res) => {
  try {
    if (!['placement_officer', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { companyName } = req.body;
    if (!companyName || typeof companyName !== 'string') {
      return res.status(400).json({ message: 'companyName is required' });
    }
    const placements = await Placement.find({
      companyName: new RegExp(companyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
    }).select('_id companyName role').lean();
    const placementIds = placements.map((p) => p._id);
    const applications = await Application.find({ placement: { $in: placementIds }, status: { $nin: ['rejected', 'withdrawn'] } })
      .populate('student', 'email profile.name profile.enrollmentNumber profile.branch profile.cgpa')
      .populate('placement', 'companyName role')
      .sort({ appliedAt: -1 })
      .lean();
    const students = applications.map((app) => {
      const s = app.student?.profile || {};
      return {
        name: s.name || '',
        email: app.student?.email || '',
        enrollmentNumber: s.enrollmentNumber || '',
        branch: s.branch || '',
        cgpa: s.cgpa != null ? s.cgpa : '',
        role: app.placement?.role || '',
      };
    });
    res.json({
      message: `Found ${students.length} applied student(s) for ${companyName}. To send this data to company HR: go to Placements, open the drive for "${companyName}", and click "Export for company (CSV)" to download the Excel-ready file.`,
      companyName,
      count: students.length,
      students,
      downloadHint: 'Placements > ' + companyName + ' drive > Export for company (CSV)',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ============================================
// TEACHER: QUESTION PAPER FROM LIBRARY + EMAIL TO EXAM DEPT
// ============================================

/**
 * Generate question paper from previous year papers / documents in the system (no file upload)
 */
router.post('/generate_question_paper_from_library', async (req, res) => {
  try {
    if (!['teacher', 'faculty', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { subject, difficulty, totalMarks, duration } = req.body;
    const difficultyDistribution = difficulty === 'easy' ? { easy: 50, medium: 40, hard: 10 }
      : difficulty === 'hard' ? { easy: 10, medium: 40, hard: 50 }
      : { easy: 30, medium: 50, hard: 20 };
    let extractedContent = '';
    const subjectRegex = new RegExp((subject || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const docs = await Document.find({
      $or: [
        { title: subjectRegex },
        { 'metadata.subject': subjectRegex },
      ],
      chunks: { $exists: true, $ne: [] },
    }).limit(5);
    for (const doc of docs) {
      if (doc.chunks && doc.chunks.length) {
        extractedContent += doc.chunks.map(c => c.text).join('\n') + '\n\n';
      }
    }
    const papers = await QuestionPaper.find({ subject: subjectRegex }).limit(3);
    for (const p of papers) {
      if (p.questions && p.questions.length) {
        extractedContent += p.questions.map(q => `${q.questionNumber}. ${q.questionText}\nModel: ${q.modelAnswer || ''}`).join('\n') + '\n\n';
      }
    }
    if (!extractedContent.trim()) {
      extractedContent = `Subject: ${subject || 'General'}. No previous papers found in the system; generating from knowledge.`;
    }
    const questionPaper = await aiService.generateQuestions(extractedContent, {
      subject: subject || 'General',
      difficultyDistribution,
      topicCoverage: [],
      totalMarks: parseInt(totalMarks) || 100,
      duration: parseInt(duration) || 180,
    });
    const savedPaper = await QuestionPaper.create({
      title: `${subject || 'General'} Question Paper`,
      subject: subject || 'General',
      createdBy: req.user._id,
      sourceMaterials: [],
      difficultyDistribution,
      topicCoverage: [],
      questions: questionPaper.questions || [],
      totalMarks: parseInt(totalMarks) || 100,
      duration: parseInt(duration) || 180,
      instructions: questionPaper.instructions || [],
    });
    res.json(savedPaper);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Draft email from natural language (like first_mcp_server EmailAgent).
 * Example: "I want to mail to john@example.com about meeting tomorrow."
 */
router.post('/draft_email', async (req, res) => {
  try {
    if (!['placement_officer', 'admin', 'teacher', 'faculty'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ message: 'prompt is required' });
    }
    const result = await aiService.generateText(
      `From this request, extract: 1) recipient email (look for something like email@domain.com), 2) subject (what the email is about). Return ONLY a JSON object: {"to":"email@example.com","subject":"Subject line","body":"Hi,\\n\\nBody text here.\\n\\nRegards"}. Request: ${prompt}`,
      { temperature: 0.3, maxTokens: 500 }
    );
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return res.json({
        to: parsed.to || '',
        subject: parsed.subject || 'No subject',
        body: parsed.body || `Hi,\n\nThis is regarding: ${parsed.subject || 'your request'}.\n\nRegards`,
        status: 'Drafted. Use send_email tool to send.',
      });
    }
    res.json({ to: '', subject: 'No subject', body: result, status: 'Drafted. Use send_email to send.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Send email (like first_mcp_server). Uses portal SMTP/communicationService.
 */
router.post('/send_email', async (req, res) => {
  try {
    if (!['placement_officer', 'admin', 'teacher', 'faculty'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { to, subject, body } = req.body;
    if (!to || !subject) {
      return res.status(400).json({ message: 'to and subject are required' });
    }
    const html = (body || '').replace(/\n/g, '<br>');
    const result = await communicationService.sendEmail(to, subject, html || '<p>No body</p>');
    const sent = result.successful > 0;
    res.json({
      message: sent ? `Email sent successfully to ${to}` : `Failed to send to ${to}`,
      success: sent,
      successful: result.successful,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * Email a generated question paper to examination department (or given emails)
 */
router.post('/send_question_paper_to_exam_dept', async (req, res) => {
  try {
    if (!['teacher', 'faculty', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { questionPaperId, recipientEmails } = req.body;
    const paper = await QuestionPaper.findById(questionPaperId);
    if (!paper) return res.status(404).json({ message: 'Question paper not found' });
    let emails = Array.isArray(recipientEmails) ? recipientEmails : [];
    if (emails.length === 0) {
      const examDept = await User.find({ role: 'admin' }).select('email').limit(5);
      emails = examDept.map(u => u.email).filter(Boolean);
    }
    if (emails.length === 0 && process.env.EXAM_DEPT_EMAIL) {
      emails = process.env.EXAM_DEPT_EMAIL.split(',').map(e => e.trim());
    }
    if (emails.length === 0) {
      return res.status(400).json({ message: 'No exam department emails configured. Set EXAM_DEPT_EMAIL in .env or pass recipientEmails.' });
    }
    const subject = `Question Paper: ${paper.title}`;
    const html = `
      <p>Please find the approved question paper attached below.</p>
      <p><strong>Subject:</strong> ${paper.subject}<br/>
      <strong>Total Marks:</strong> ${paper.totalMarks}<br/>
      <strong>Duration:</strong> ${paper.duration} minutes</p>
      <p>Questions summary:</p>
      <ul>${(paper.questions || []).slice(0, 10).map(q => `<li>Q${q.questionNumber}: ${(q.questionText || '').substring(0, 80)}...</li>`).join('')}</ul>
      <p>— Generated from University Portal</p>
    `;
    const result = await communicationService.sendEmail(emails, subject, html);
    await QuestionPaper.findByIdAndUpdate(questionPaperId, { distributed: true, distributedAt: new Date() });
    res.json({ message: `Question paper sent to ${result.successful} recipient(s).`, sent: result.successful });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
