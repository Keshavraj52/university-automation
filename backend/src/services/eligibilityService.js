/**
 * POD AI: Automated eligibility computation for campus placements.
 * Normalizes grading (percentage ↔ CGPA), applies criteria: CGPA, attendance, backlogs, branch, skills.
 */

const User = require('../models/User');

// Simple percentage to CGPA approximation (e.g. 10-point scale): 80% ≈ 8.0
function percentToCgpa(percent) {
  if (percent == null || percent === '') return null;
  const p = Number(percent);
  if (Number.isNaN(p)) return null;
  if (p >= 90) return 9.5;
  if (p >= 80) return 8.5;
  if (p >= 70) return 7.5;
  if (p >= 60) return 6.5;
  if (p >= 50) return 5.5;
  return Math.max(0, (p / 100) * 10);
}

/**
 * Check if a student is eligible for a placement drive.
 * @param {Object} student - User document (student)
 * @param {Object} criteria - placement.eligibilityCriteria
 * @returns {{ eligible: boolean, reasons: string[] }}
 */
function checkEligibility(student, criteria) {
  const reasons = [];
  const profile = student.profile || {};

  // CGPA: use profile.cgpa; if missing, derive from tenthPercent/twelfthPercent if criteria has cgpa
  let effectiveCgpa = profile.cgpa;
  if (effectiveCgpa == null && (profile.tenthPercent != null || profile.twelfthPercent != null)) {
    const tenth = percentToCgpa(profile.tenthPercent);
    const twelfth = percentToCgpa(profile.twelfthPercent);
    if (tenth != null && twelfth != null) effectiveCgpa = (tenth + twelfth) / 2;
    else if (tenth != null) effectiveCgpa = tenth;
    else if (twelfth != null) effectiveCgpa = twelfth;
  }
  if (criteria.cgpa != null && criteria.cgpa > 0) {
    if (effectiveCgpa == null) reasons.push('CGPA not set');
    else if (effectiveCgpa < criteria.cgpa) reasons.push(`CGPA ${effectiveCgpa} below required ${criteria.cgpa}`);
  }

  // Backlogs: active backlogs must be 0 (or ≤ max)
  const backlogs = profile.backlogs ?? 0;
  const maxBacklogs = criteria.backlogs ?? 0;
  if (backlogs > maxBacklogs) reasons.push(`Backlogs ${backlogs} exceed allowed ${maxBacklogs}`);

  // Branch
  if (criteria.branches && criteria.branches.length > 0) {
    const branch = (profile.branch || '').trim();
    if (!branch) reasons.push('Branch not set');
    else if (!criteria.branches.some(b => (b || '').toLowerCase() === branch.toLowerCase())) {
      reasons.push(`Branch ${branch} not in allowed list`);
    }
  }

  // 10th / 12th percentage if specified
  if (criteria.tenthPercent != null && criteria.tenthPercent > 0) {
    const tenth = profile.tenthPercent;
    if (tenth == null) reasons.push('10th percentage not set');
    else if (tenth < criteria.tenthPercent) reasons.push(`10th % ${tenth} below ${criteria.tenthPercent}`);
  }
  if (criteria.twelfthPercent != null && criteria.twelfthPercent > 0) {
    const twelfth = profile.twelfthPercent;
    if (twelfth == null) reasons.push('12th percentage not set');
    else if (twelfth < criteria.twelfthPercent) reasons.push(`12th % ${twelfth} below ${criteria.twelfthPercent}`);
  }

  // Attendance ≥ attendanceMin (default 80%)
  const attendanceMin = criteria.attendanceMin ?? 80;
  const attendance = profile.attendance;
  if (attendance != null && attendance < attendanceMin) {
    reasons.push(`Attendance ${attendance}% below required ${attendanceMin}%`);
  }
  if (attendance == null && attendanceMin > 0) {
    reasons.push('Attendance not set');
  }

  // Skills: at least one required skill should match (if skillsRequired specified)
  if (criteria.skillsRequired && criteria.skillsRequired.length > 0) {
    const studentSkills = (profile.skills || []).map(s => (s.name || '').toLowerCase().trim()).filter(Boolean);
    const required = criteria.skillsRequired.map(s => (s || '').toLowerCase().trim()).filter(Boolean);
    const hasMatch = required.some(r => studentSkills.some(ss => ss.includes(r) || r.includes(ss)));
    if (!hasMatch) reasons.push(`Skills do not match required: ${required.join(', ')}`);
  }

  return {
    eligible: reasons.length === 0,
    reasons,
  };
}

/**
 * Get list of student IDs that are eligible for a placement (for PO dashboard).
 * @param {Object} criteria - placement.eligibilityCriteria
 * @returns {Promise<string[]>} array of user IDs
 */
async function getEligibleStudentIds(criteria) {
  const query = { role: 'student', isActive: true };

  if (criteria.cgpa != null && criteria.cgpa > 0) {
    query.$or = [
      { 'profile.cgpa': { $gte: criteria.cgpa } },
      { 'profile.tenthPercent': { $gte: (criteria.cgpa / 10) * 100 - 5 } },
    ];
  }
  if (criteria.backlogs !== undefined) query['profile.backlogs'] = { $lte: criteria.backlogs };
  if (criteria.branches && criteria.branches.length > 0) {
    const branches = criteria.branches.map((b) => (b || '').trim()).filter(Boolean);
    query['profile.branch'] = { $in: branches };
  }
  if (criteria.tenthPercent != null) query['profile.tenthPercent'] = { $gte: criteria.tenthPercent };
  if (criteria.twelfthPercent != null) query['profile.twelfthPercent'] = { $gte: criteria.twelfthPercent };
  if (criteria.attendanceMin != null) query['profile.attendance'] = { $gte: criteria.attendanceMin };

  const students = await User.find(query).select('_id profile').lean();
  const eligibleIds = students
    .filter((s) => checkEligibility(s, criteria).eligible)
    .map((s) => s._id.toString());
  return eligibleIds;
}

module.exports = {
  checkEligibility,
  getEligibleStudentIds,
  percentToCgpa,
};
