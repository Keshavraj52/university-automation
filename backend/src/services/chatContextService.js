/**
 * RAG-style context for AI Chat: fetch current system data from DB so the LLM
 * can answer general questions without a separate tool for every question.
 * Data is injected into the system prompt and parsed/structured by Groq/OpenAI.
 */

const User = require('../models/User');
const Company = require('../models/Company');
const Placement = require('../models/Placement');
const Application = require('../models/Application');
const Announcement = require('../models/Announcement');

const MAX_NAMES_PER_BRANCH = 12;
const MAX_COMPANIES = 25;
const MAX_PLACEMENTS = 15;
const MAX_SAMPLE_STUDENTS = 80;

/**
 * Build a plain-text snapshot of current system data for the LLM.
 * @param {string} role - User role (to optionally scope data)
 * @returns {Promise<string>} Formatted context string
 */
async function getSystemDataContext(role = '') {
  const sections = [];

  try {
    // --- Users (students) ---
    const studentCount = await User.countDocuments({ role: 'student', isActive: { $ne: false } });
    const studentsByBranch = await User.aggregate([
      { $match: { role: 'student', isActive: { $ne: false }, 'profile.branch': { $exists: true, $ne: '' } } },
      { $group: { _id: '$profile.branch', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 25 },
    ]);
    const branchLines = studentsByBranch.map(b => `  - ${b._id || 'Unknown'}: ${b.count}`).join('\n');
    sections.push(`## Students\nTotal: ${studentCount}\nBy branch:\n${branchLines || '  (no branch data)'}`);

    // Sample student names by branch (for "list students starting with A" type context)
    const branchList = studentsByBranch.map(b => b._id).filter(Boolean);
    if (branchList.length > 0) {
      const sampleByBranch = await User.aggregate([
        { $match: { role: 'student', isActive: { $ne: false }, 'profile.branch': { $in: branchList }, 'profile.name': { $exists: true, $ne: '' } } },
        { $sort: { 'profile.name': 1 } },
        { $limit: MAX_SAMPLE_STUDENTS },
        { $project: { name: '$profile.name', branch: '$profile.branch', email: 1, enrollment: '$profile.enrollmentNumber' } },
      ]);
      const byBranch = {};
      sampleByBranch.forEach(s => {
        const br = s.branch || 'Other';
        if (!byBranch[br]) byBranch[br] = [];
        if (byBranch[br].length < MAX_NAMES_PER_BRANCH) byBranch[br].push(s.name || s.email);
      });
      const namesSection = Object.entries(byBranch).map(([br, names]) => `  ${br}: ${names.join(', ')}`).join('\n');
      if (namesSection) sections.push(`## Student names (sample by branch)\n${namesSection}`);
    }

    // --- Companies ---
    const companyCount = await Company.countDocuments();
    const companies = await Company.find().select('name industry').limit(MAX_COMPANIES).lean();
    const companyNames = companies.map(c => c.name).join(', ');
    sections.push(`## Companies\nTotal: ${companyCount}\nNames: ${companyNames || 'None'}`);

    // --- Placements ---
    const placementCount = await Placement.countDocuments();
    const placements = await Placement.find().select('companyName role package status applicationDeadline').sort({ createdAt: -1 }).limit(MAX_PLACEMENTS).lean();
    const placementLines = placements.map(p => `  - ${p.companyName} | ${p.role} | ${p.package} | ${p.status}`).join('\n');
    sections.push(`## Placements\nTotal: ${placementCount}\nRecent:\n${placementLines || '  None'}`);

    // --- Applications (optional: counts) ---
    try {
      const appCount = await Application.countDocuments();
      const acceptedCount = await Application.countDocuments({ status: 'accepted' });
      sections.push(`## Applications\nTotal applications: ${appCount}\nAccepted/placed: ${acceptedCount}`);
    } catch (e) {
      // Application model might not exist or have different schema
    }

    // --- Announcements (last few) ---
    const announcements = await Announcement.find({ isActive: true }).sort({ startDate: -1 }).limit(5).select('title body startDate').lean();
    if (announcements.length > 0) {
      const annLines = announcements.map(a => `  - ${a.title} (${a.startDate ? new Date(a.startDate).toLocaleDateString() : ''})`).join('\n');
      sections.push(`## Recent announcements\n${annLines}`);
    }

    return sections.join('\n\n');
  } catch (err) {
    console.error('chatContextService error:', err);
    return '## System data\n(Unable to load current data. You can still use tools to query.)';
  }
}

module.exports = { getSystemDataContext };
