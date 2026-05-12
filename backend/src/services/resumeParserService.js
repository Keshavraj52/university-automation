/**
 * Resume Parser Service
 * Extracts text from resume (PDF/txt) and uses Groq/OpenAI to parse into structured profile data.
 * Used to auto-update student profile (skills, projects, certifications, internships) for matching & skill gap.
 */

const path = require('path');
const fs = require('fs');
const { PDFParse } = require('pdf-parse');
const aiService = require('./aiService');

/**
 * Extract raw text from resume file (PDF or .txt)
 * @param {string} absoluteFilePath - Full path to file on disk
 * @returns {Promise<string>}
 */
async function extractResumeText(absoluteFilePath) {
  if (!absoluteFilePath || !fs.existsSync(absoluteFilePath)) return '';
  const ext = path.extname(absoluteFilePath).toLowerCase();
  if (ext === '.pdf') {
    const dataBuffer = fs.readFileSync(absoluteFilePath);
    const parser = new PDFParse({ data: dataBuffer });
    const result = await parser.getText();
    const text = result?.text || '';
    await parser.destroy();
    return text;
  }
  if (ext === '.txt') {
    return fs.readFileSync(absoluteFilePath, 'utf8');
  }
  // .doc/.docx: no native parser in Node without extra lib; return empty and rely on AI on partial content if any
  return '';
}

/**
 * Parse resume text into structured profile using Groq/OpenAI
 * @param {string} resumeText
 * @returns {Promise<object>} Profile update object (skills, projects, certifications, internships, name if found)
 */
async function parseResumeToProfile(resumeText) {
  if (!resumeText || resumeText.trim().length < 50) {
    return {};
  }
  const truncated = resumeText.substring(0, 12000);
  const prompt = `You are a resume parser. From the following resume text, extract structured data. Return ONLY a valid JSON object (no markdown, no code block) with these exact keys:

{
  "name": "Full name if found, else null",
  "skills": [ { "name": "skill name", "proficiency": "beginner|intermediate|advanced|expert" } ],
  "projects": [ { "title": "Project title", "description": "short description", "technologies": ["tech1","tech2"] } ],
  "certifications": [ { "name": "cert name", "issuer": "issuer" } ],
  "internships": [ { "company": "Company", "role": "Role", "duration": "e.g. 2 months", "description": "short" } ],
  "education": { "tenthPercent": number or null, "twelfthPercent": number or null, "cgpa": number or null }
}

Rules: Use only the proficiencies listed. If no data for a section use []. For education use null if not found. Extract all skills and projects mentioned. Resume text:

${truncated}`;

  try {
    const raw = await aiService.generateText(prompt, { temperature: 0.2, maxTokens: 2000 });
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return {};
    const parsed = JSON.parse(jsonMatch[0]);
    const update = {};

    if (parsed.name && typeof parsed.name === 'string') update['profile.name'] = parsed.name;
    if (Array.isArray(parsed.skills) && parsed.skills.length) {
      update['profile.skills'] = parsed.skills.map((s) => ({
        name: String(s.name || '').trim(),
        proficiency: ['beginner', 'intermediate', 'advanced', 'expert'].includes(s.proficiency) ? s.proficiency : 'intermediate',
        verified: false,
      })).filter((s) => s.name);
    }
    if (Array.isArray(parsed.projects) && parsed.projects.length) {
      update['profile.projects'] = parsed.projects.map((p) => ({
        title: String(p.title || '').trim(),
        description: String(p.description || '').trim(),
        technologies: Array.isArray(p.technologies) ? p.technologies.map((t) => String(t).trim()) : [],
      })).filter((p) => p.title);
    }
    if (Array.isArray(parsed.certifications) && parsed.certifications.length) {
      update['profile.certifications'] = parsed.certifications.map((c) => ({
        name: String(c.name || '').trim(),
        issuer: String(c.issuer || '').trim(),
      })).filter((c) => c.name);
    }
    if (Array.isArray(parsed.internships) && parsed.internships.length) {
      update['profile.internships'] = parsed.internships.map((i) => ({
        company: String(i.company || '').trim(),
        role: String(i.role || '').trim(),
        duration: String(i.duration || '').trim(),
        description: String(i.description || '').trim(),
      })).filter((i) => i.company);
    }
    if (parsed.education && typeof parsed.education === 'object') {
      if (parsed.education.tenthPercent != null) update['profile.tenthPercent'] = Number(parsed.education.tenthPercent);
      if (parsed.education.twelfthPercent != null) update['profile.twelfthPercent'] = Number(parsed.education.twelfthPercent);
      if (parsed.education.cgpa != null) update['profile.cgpa'] = Number(parsed.education.cgpa);
    }
    return update;
  } catch (e) {
    console.error('Resume parse error:', e);
    return {};
  }
}

/**
 * Extract text from resume file and parse into profile update; then return both text (for RAG) and profile update.
 * @param {string} absoluteFilePath
 * @returns {Promise<{ text: string, profileUpdate: object }>}
 */
async function extractAndParseResume(absoluteFilePath) {
  const text = await extractResumeText(absoluteFilePath);
  const profileUpdate = await parseResumeToProfile(text);
  return { text, profileUpdate };
}

module.exports = {
  extractResumeText,
  parseResumeToProfile,
  extractAndParseResume,
};
