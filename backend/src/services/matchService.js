/**
 * Keyword-based match between student profile and placement (job description).
 * Returns match percentage, matched keywords, and missing keywords.
 */

function extractKeywords(text) {
  if (!text || typeof text !== 'string') return new Set();
  const normalized = text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = normalized.split(' ').filter((w) => w.length > 1);
  const stop = new Set(['the', 'and', 'for', 'with', 'from', 'this', 'that', 'are', 'was', 'were', 'have', 'has', 'been', 'will', 'your', 'you', 'our', 'can', 'all', 'any', 'not', 'but', 'etc', 'use', 'used', 'using']);
  return new Set(words.filter((w) => !stop.has(w) && w.length >= 2));
}

function getStudentKeywords(student) {
  const parts = [];
  const profile = student.profile || {};
  if (profile.skills && Array.isArray(profile.skills)) {
    profile.skills.forEach((s) => parts.push((s.name || '').toString()));
  }
  if (profile.branch) parts.push(profile.branch);
  if (profile.certifications && Array.isArray(profile.certifications)) {
    profile.certifications.forEach((c) => {
      parts.push(c.name || '', c.issuer || '');
    });
  }
  if (profile.projects && Array.isArray(profile.projects)) {
    profile.projects.forEach((p) => {
      parts.push(p.title || '', p.description || '', ...(p.technologies || []));
    });
  }
  if (profile.internships && Array.isArray(profile.internships)) {
    profile.internships.forEach((i) => parts.push(i.company || '', i.role || '', i.description || ''));
  }
  return extractKeywords(parts.join(' '));
}

function getPlacementKeywords(placement) {
  const parts = [];
  parts.push(placement.role || '', placement.companyName || '');
  if (placement.jobDescription) parts.push(placement.jobDescription);
  const criteria = placement.eligibilityCriteria || {};
  if (criteria.skillsRequired && Array.isArray(criteria.skillsRequired)) {
    criteria.skillsRequired.forEach((s) => parts.push(s));
  }
  if (criteria.branches && Array.isArray(criteria.branches)) {
    criteria.branches.forEach((b) => parts.push(b));
  }
  return extractKeywords(parts.join(' '));
}

/**
 * Compute match percentage between student and placement (keyword overlap).
 * @param {Object} student - User document (student)
 * @param {Object} placement - Placement document (with jobDescription, role, eligibilityCriteria)
 * @returns {{ matchPercent: number, matchedKeywords: string[], missingKeywords: string[] }}
 */
function computeMatch(student, placement) {
  const studentKeywords = getStudentKeywords(student);
  const jobKeywords = getPlacementKeywords(placement);
  if (jobKeywords.size === 0) {
    return { matchPercent: 50, matchedKeywords: [], missingKeywords: [] };
  }
  const matched = [];
  const missing = [];
  jobKeywords.forEach((kw) => {
    const found = [...studentKeywords].some((sk) => sk.includes(kw) || kw.includes(sk));
    if (found) matched.push(kw);
    else missing.push(kw);
  });
  const matchPercent = Math.round((matched.length / jobKeywords.size) * 100);
  return {
    matchPercent: Math.min(100, Math.max(0, matchPercent)),
    matchedKeywords: matched.slice(0, 30),
    missingKeywords: missing.slice(0, 30),
  };
}

module.exports = {
  extractKeywords,
  getStudentKeywords,
  getPlacementKeywords,
  computeMatch,
};
