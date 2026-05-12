/**
 * Comprehensive Seed Script for Multi-Stakeholder Academic Intelligence Platform
 * ENHANCED VERSION - Includes CSV data integration from placement analysis
 *
 * CSV FILES (all optional): Place in backend/csv_data/
 * See csv_data/README.md for exact column structure of each file.
 *
 * File list:
 * - 2_job_postings.csv     → Companies (unique names) + Placements
 * - 3_placement_statistics.csv → Loaded but not yet used in creation
 * - 5_coding_platform_data.csv → CodingProfile (LeetCode, CodeChef, GitHub, etc.)
 * - 6_mock_interview_data.csv  → MockInterview
 * - 7_resume_data.csv      → Resume (ATS score, grade, keywords)
 * - 8_skill_assessment_data.csv → SkillAssessment
 * - 9_referral_data.csv    → Referral (alumni referrals)
 * - interview_experiences_200.csv → InterviewExperience
 */

require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser'); // npm install csv-parser

const User = require('./src/models/User');
const Company = require('./src/models/Company');
const Placement = require('./src/models/Placement');
const Application = require('./src/models/Application');
const Interview = require('./src/models/Interview');
const Document = require('./src/models/Document');
const Announcement = require('./src/models/Announcement');
const Syllabus = require('./src/models/Syllabus');
const ResearchPaper = require('./src/models/ResearchPaper');
const QuestionPaper = require('./src/models/QuestionPaper');
const Skill = require('./src/models/Skill');
const Grant = require('./src/models/Grant');

// New models for enhanced features
const CodingProfile = require('./src/models/CodingProfile');
const MockInterview = require('./src/models/MockInterview');
const Resume = require('./src/models/Resume');
const SkillAssessment = require('./src/models/SkillAssessment');
const Referral = require('./src/models/Referral');
const InterviewExperience = require('./src/models/InterviewExperience');
const PlacementStatistics = require('./src/models/PlacementStatistics');

const {
  companyData,
  skillData,
  studentFirstNames,
  studentLastNames,
  projectTitles,
  projectTech,
  internshipCompanies,
  leetCodeLevels,
  grantData,
  researchPaperData,
  announcementData,
  documentData,
  syllabusStreams,
  syllabusSubjectsByStream,
} = require('./seedData');

// Helper function to read CSV files
function readCSV(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    if (!fs.existsSync(filePath)) {
      console.warn(`⚠️  CSV file not found: ${filePath} - Skipping...`);
      resolve([]);
      return;
    }

    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => {
        console.log(`✓ Loaded ${results.length} rows from ${path.basename(filePath)}`);
        resolve(results);
      })
      .on('error', (error) => {
        console.error(`Error reading ${filePath}:`, error);
        reject(error);
      });
  });
}

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/university');
    console.log('✓ Connected to MongoDB\n');

    // ============================================
    // CLEAR EXISTING DATA
    // ============================================
    console.log('🗑️  Clearing existing data...');

    await User.deleteMany({});
    await Company.deleteMany({});
    await Placement.deleteMany({});
    await Application.deleteMany({});
    await Interview.deleteMany({});
    await Document.deleteMany({});
    await Announcement.deleteMany({});
    await Syllabus.deleteMany({});
    await ResearchPaper.deleteMany({});
    await QuestionPaper.deleteMany({});
    await Skill.deleteMany({});
    await Grant.deleteMany({});

    // Clear new collections (if models exist)
    try {
      if (CodingProfile) await CodingProfile.deleteMany({});
      if (MockInterview) await MockInterview.deleteMany({});
      if (Resume) await Resume.deleteMany({});
      if (SkillAssessment) await SkillAssessment.deleteMany({});
      if (Referral) await Referral.deleteMany({});
      if (InterviewExperience) await InterviewExperience.deleteMany({});
      if (PlacementStatistics) await PlacementStatistics.deleteMany({});
      console.log('✓ Cleared all existing data\n');
    } catch (err) {
      console.log('⚠️  Some new models not found (create them first)\n');
    }

    const plainPassword = 'password';

    // ============================================
    // LOAD CSV DATA
    // ============================================
    console.log('📊 Loading CSV data from csv_data/ folder...\n');

    const csvBasePath = path.join(__dirname, 'csv_data');

    const jobPostingsCSV = await readCSV(path.join(csvBasePath, '2_job_postings.csv'));
    const placementStatsCSV = await readCSV(path.join(csvBasePath, '3_placement_statistics.csv'));
    const codingPlatformCSV = await readCSV(path.join(csvBasePath, '5_coding_platform_data.csv'));
    const mockInterviewCSV = await readCSV(path.join(csvBasePath, '6_mock_interview_data.csv'));
    const resumeDataCSV = await readCSV(path.join(csvBasePath, '7_resume_data.csv'));
    const skillAssessmentCSV = await readCSV(path.join(csvBasePath, '8_skill_assessment_data.csv'));
    const referralDataCSV = await readCSV(path.join(csvBasePath, '9_referral_data.csv'));
    const interviewExpCSV = await readCSV(path.join(csvBasePath, 'interview_experiences_200.csv'));

    console.log('');

    // ============================================
    // CREATE CORE USERS
    // ============================================
    console.log('👥 Creating users...\n');

    const admin = await User.create({
      email: 'admin@university.edu',
      password: plainPassword,
      role: 'admin',
      profile: {
        name: 'Admin User',
        designation: 'System Administrator',
        phone: '+919876543210',
      },
    });
    console.log('✓ Admin user created');

    const placementOfficer = await User.create({
      email: 'placement@university.edu',
      password: plainPassword,
      role: 'placement_officer',
      profile: {
        name: 'Placement Officer',
        designation: 'Placement Officer',
        phone: '+919876543211',
        whatsappNumber: '+919876543211',
      },
    });
    console.log('✓ Placement officer created');

    // Create Faculty
    const faculties = [];
    const facultyData = [
      {
        email: 'faculty1@university.edu',
        name: 'Dr. John Smith',
        branch: 'Computer Science',
        subjectsHandled: ['Data Structures', 'Algorithms', 'Machine Learning'],
        researchInterests: ['Machine Learning', 'Deep Learning', 'Computer Vision'],
        designation: 'Professor',
      },
      {
        email: 'faculty2@university.edu',
        name: 'Dr. Sarah Johnson',
        branch: 'Information Technology',
        subjectsHandled: ['Database Systems', 'Web Technologies'],
        researchInterests: ['Database Systems', 'Distributed Systems'],
        designation: 'Associate Professor',
      },
    ];

    for (const facData of facultyData) {
      const faculty = await User.create({
        email: facData.email,
        password: plainPassword,
        role: 'faculty',
        profile: {
          name: facData.name,
          branch: facData.branch,
          subjectsHandled: facData.subjectsHandled,
          researchInterests: facData.researchInterests,
          designation: facData.designation,
          phone: '+9198765432' + (Math.floor(Math.random() * 90) + 10),
        },
      });
      faculties.push(faculty);
    }
    console.log(`✓ Created ${faculties.length} faculty members\n`);

    // Create Students (100 students to match CSV data)
    console.log('🎓 Creating students...\n');
    const students = [];
    const branches = ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical'];
    const years = [2, 3, 4];
    const sections = ['A', 'B', 'C'];
    const skillNamesForStudents = ['Python', 'Java', 'JavaScript', 'React', 'Node.js', 'Data Structures', 'Algorithms', 'System Design'];

    for (let i = 1; i <= 100; i++) {
      const branch = branches[Math.floor(Math.random() * branches.length)];
      const year = years[Math.floor(Math.random() * years.length)];
      const section = sections[Math.floor(Math.random() * sections.length)];
      const cgpa = (Math.random() * 3 + 6).toFixed(2);
      const backlogs = Math.floor(Math.random() * 3);
      const firstName = studentFirstNames[(i - 1) % studentFirstNames.length];
      const lastName = studentLastNames[(i - 1) % studentLastNames.length];
      const fullName = `${firstName} ${lastName}`;

      const skillsCount = 3 + Math.floor(Math.random() * 5);
      const studentSkills = skillNamesForStudents
        .sort(() => Math.random() - 0.5)
        .slice(0, skillsCount)
        .map(name => ({
          name,
          proficiency: ['beginner', 'intermediate', 'advanced'][Math.floor(Math.random() * 3)]
        }));

      const student = await User.create({
        email: `student${i}@university.edu`,
        password: plainPassword,
        role: 'student',
        profile: {
          name: fullName,
          enrollmentNumber: `STU${String(i).padStart(4, '0')}`,
          branch,
          department: branch,
          year,
          section,
          cgpa: parseFloat(cgpa),
          backlogs,
          tenthPercent: Math.floor(Math.random() * 20 + 75),
          twelfthPercent: Math.floor(Math.random() * 20 + 75),
          phone: `+9198765${String(10000 + i).substring(1)}`,
          whatsappNumber: `+9198765${String(10000 + i).substring(1)}`,
          skills: studentSkills,
        },
        preferences: {
          notificationEmail: true,
          notificationWhatsApp: true,
          preferredLocation: ['Bangalore', 'Pune', 'Mumbai', 'Hyderabad'],
          salaryExpectations: {
            min: 500000 + (i % 5) * 200000,
            max: 1500000 + (i % 7) * 200000,
            currency: 'INR',
          },
        },
      });
      students.push(student);

      if (i % 20 === 0) console.log(`   Created ${i}/100 students...`);
    }
    // Add student selected in Google (for AI "send selection emails to Google" flow)
    const avinashStudent = await User.create({
      email: 'avinash106shinde@gmail.com',
      password: plainPassword,
      role: 'student',
      profile: {
        name: 'Avinash Shinde',
        enrollmentNumber: 'STU0101',
        branch: 'Computer Science',
        department: 'Computer Science',
        year: 4,
        section: 'A',
        cgpa: 8.5,
        backlogs: 0,
        tenthPercent: 90,
        twelfthPercent: 88,
        phone: '+919876543101',
        whatsappNumber: '+919876543101',
        skills: [{ name: 'Data Structures', proficiency: 'advanced' }, { name: 'Algorithms', proficiency: 'advanced' }],
      },
      preferences: {
        notificationEmail: true,
        notificationWhatsApp: true,
        preferredLocation: ['Bangalore', 'Pune'],
        salaryExpectations: { min: 1500000, max: 2500000, currency: 'INR' },
      },
    });
    students.push(avinashStudent);
    console.log('✓ Created student avinash106shinde@gmail.com (selected in Google)\n');
    console.log(`✓ Created ${students.length} students\n`);

    // ============================================
    // CREATE CODING PROFILES (from CSV)
    // ============================================
    if (CodingProfile && codingPlatformCSV.length > 0) {
      console.log('💻 Creating coding profiles...\n');
      let codingProfileCount = 0;

      for (let i = 0; i < Math.min(students.length, codingPlatformCSV.length); i++) {
        const student = students[i];
        const csvData = codingPlatformCSV[i];

        try {
          await CodingProfile.create({
            student: student._id,
            leetcode: {
              username: csvData.leetcode_username || `user_stu${String(i+1).padStart(4, '0')}`,
              easySolved: parseInt(csvData.leetcode_easy_solved) || 0,
              mediumSolved: parseInt(csvData.leetcode_medium_solved) || 0,
              hardSolved: parseInt(csvData.leetcode_hard_solved) || 0,
              totalSolved: parseInt(csvData.leetcode_total_solved) || 0,
              contestRating: csvData.leetcode_contest_rating ? parseInt(csvData.leetcode_contest_rating) : null,
              profileUrl: `https://leetcode.com/${csvData.leetcode_username}`
            },
            codechef: {
              username: csvData.codechef_username || `stu${String(i+1).padStart(4, '0')}_cc`,
              rating: parseInt(csvData.codechef_rating) || 1400,
              stars: csvData.codechef_stars || '2★',
              profileUrl: `https://codechef.com/users/${csvData.codechef_username}`
            },
            codeforces: csvData.codeforces_username ? {
              username: csvData.codeforces_username,
              rating: parseInt(csvData.codeforces_rating) || 1200,
              maxRating: parseInt(csvData.codeforces_rating) || 1200,
              profileUrl: `https://codeforces.com/profile/${csvData.codeforces_username}`
            } : undefined,
            github: {
              username: csvData.github_username || `stu${String(i+1).padStart(4, '0')}`,
              repos: parseInt(csvData.github_repos) || 5,
              stars: parseInt(csvData.github_stars) || 0,
              followers: parseInt(csvData.github_followers) || 5,
              contributions: parseInt(csvData.github_contributions_last_year) || 100,
              profileUrl: `https://github.com/${csvData.github_username || 'stu' + (i+1)}`
            },
            hackerrank: {
              badges: csvData.hackerrank_badges ? [csvData.hackerrank_badges] : ['Problem Solving (Gold)']
            },
            lastUpdated: new Date()
          });
          codingProfileCount++;
        } catch (err) {
          console.warn(`⚠️  Could not create coding profile for student ${i+1}: ${err.message}`);
        }
      }
      console.log(`✓ Created ${codingProfileCount} coding profiles\n`);
    }

    // ============================================
    // CREATE COMPANIES
    // ============================================
    console.log('🏢 Creating companies...\n');

    const companies = [];
    const companyMap = new Map();

    // Create companies from seedData
    for (const compData of companyData) {
      const company = await Company.create(compData);
      companies.push(company);
      companyMap.set(company.name, company);
    }

    // Add unique companies from job postings CSV
    if (jobPostingsCSV.length > 0) {
      const uniqueCompanyNames = [...new Set(jobPostingsCSV.map(j => j.company_name))];
      for (const companyName of uniqueCompanyNames) {
        if (!companyMap.has(companyName)) {
          const company = await Company.create({
            name: companyName,
            industry: 'Technology',
            location: 'Bangalore, India',
            website: `https://www.${companyName.toLowerCase().replace(/\s+/g, '')}.com`,
            description: `${companyName} is a leading technology company.`,
            size: 'large',
            salaryRange: { min: 600000, max: 2000000, currency: 'INR' }
          });
          companies.push(company);
          companyMap.set(companyName, company);
        }
      }
    }
    console.log(`✓ Created ${companies.length} companies\n`);

    // ============================================
    // CREATE PLACEMENTS (from CSV job postings)
    // ============================================
    console.log('📋 Creating placements from job postings...\n');

    const placements = [];
    // Process ALL job postings from CSV (no limit)
    for (const jobData of jobPostingsCSV) {
      try {
        const company = companyMap.get(jobData.company_name);
        if (!company) continue;

        const ctc = parseInt(jobData.ctc_offered_lpa) || 10;
        const minCGPA = parseFloat(jobData.min_cgpa) || 7.0;
        const deadline = new Date(jobData.application_deadline);

        const jobDescription = [
          (jobData.job_description || '').trim(),
          'Responsibilities: ' + (jobData.responsibilities || '').trim(),
          'Required skills: ' + (jobData.skills_required || '').trim(),
          (jobData.preferred_skills ? 'Preferred skills: ' + jobData.preferred_skills.trim() : ''),
          'Experience: ' + (jobData.experience_required || '0-2 years'),
          'Work mode: ' + (jobData.work_mode || 'Hybrid'),
        ].filter(Boolean).join('\n\n');

        const placement = await Placement.create({
          companyName: company.name,
          role: jobData.role_title,
          package: `${ctc} LPA`,
          location: jobData.location || company.location,
          jobDescription: jobDescription || undefined,
          eligibilityCriteria: {
            cgpa: minCGPA,
            backlogs: 2,
            branches: ['Computer Science', 'Information Technology', 'Electronics'],
            tenthPercent: 70,
            twelfthPercent: 70,
          },
          applicationDeadline: deadline,
          testDate: new Date(deadline.getTime() + 7 * 24 * 60 * 60 * 1000),
          interviewDate: new Date(deadline.getTime() + 14 * 24 * 60 * 60 * 1000),
          status: jobData.status === 'Open' ? 'active' : 'closed',
          createdBy: placementOfficer._id,
        });
        placements.push(placement);
      } catch (err) {
        console.warn(`⚠️  Could not create placement: ${err.message}`);
      }
    }
    // Ensure Google placement exists (for "send selection emails to Google" flow)
    let googlePlacement = placements.find(p => p.companyName === 'Google');
    if (!googlePlacement && companyMap.has('Google')) {
      const googleCompany = companyMap.get('Google');
      const deadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      googlePlacement = await Placement.create({
        companyName: 'Google',
        role: 'Software Engineer',
        package: '25 LPA',
        location: 'Hyderabad',
        jobDescription: 'Design, develop, and maintain scalable software applications. Collaborate with cross-functional teams to deliver high-quality products. Build and optimize systems for scale. Required skills: Python, Java, C++, Data Structures, Algorithms. Preferred: Distributed Systems, System Design. Responsibilities: Design and implement new features | Code reviews and design discussions | Debug production issues | Mentor junior engineers. Experience: 0-5 years. Work mode: Hybrid.',
        eligibilityCriteria: { cgpa: 7.5, backlogs: 0, branches: ['Computer Science', 'Information Technology'] },
        applicationDeadline: deadline,
        testDate: new Date(deadline.getTime() + 7 * 24 * 60 * 60 * 1000),
        interviewDate: new Date(deadline.getTime() + 14 * 24 * 60 * 60 * 1000),
        status: 'active',
        createdBy: placementOfficer._id,
      });
      placements.push(googlePlacement);
      console.log('✓ Created Google placement drive\n');
    }
    console.log(`✓ Created ${placements.length} placement drives\n`);

    // ============================================
    // CREATE PLACEMENT STATISTICS (from CSV)
    // ============================================
    if (PlacementStatistics && placementStatsCSV.length > 0) {
      console.log('📈 Creating placement statistics...\n');
      let statsCount = 0;
      for (const row of placementStatsCSV) {
        try {
          await PlacementStatistics.create({
            year: parseInt(row.year) || new Date().getFullYear(),
            collegeName: row.college_name || 'Unknown',
            totalStudents: parseInt(row.total_students) || 0,
            studentsPlaced: parseInt(row.students_placed) || 0,
            placementPercentage: parseFloat(row.placement_percentage) || 0,
            averageCtcLpa: parseFloat(row.average_ctc_lpa) || 0,
            medianCtcLpa: parseFloat(row.median_ctc_lpa) || 0,
            highestCtcLpa: parseFloat(row.highest_ctc_lpa) || 0,
            lowestCtcLpa: parseFloat(row.lowest_ctc_lpa) || 0,
            topRecruiters: row.top_recruiters ? row.top_recruiters.split(',').map(s => s.trim()) : [],
            mostOfferedRoles: row.most_offered_roles ? row.most_offered_roles.split(',').map(s => s.trim()) : [],
            branchCsePlacement: parseFloat(row.branch_cse_placement) || 0,
            branchEcePlacement: parseFloat(row.branch_ece_placement) || 0,
            branchEePlacement: parseFloat(row.branch_ee_placement) || 0,
            branchMechPlacement: parseFloat(row.branch_mech_placement) || 0,
          });
          statsCount++;
        } catch (err) {
          console.warn(`⚠️  Could not create placement stat row: ${err.message}`);
        }
      }
      console.log(`✓ Created ${statsCount} placement statistics\n`);
    }

    // ============================================
    // CREATE MOCK INTERVIEWS (from CSV)
    // ============================================
    if (MockInterview && mockInterviewCSV.length > 0) {
      console.log('🎤 Creating mock interviews...\n');
      let mockCount = 0;

      for (const mockData of mockInterviewCSV) {
        try {
          const studentId = mockData.student_id;
          const studentIndex = parseInt(studentId.replace('STU', '')) - 1;
          if (studentIndex < 0 || studentIndex >= students.length) continue;

          const student = students[studentIndex];

          await MockInterview.create({
            student: student._id,
            interviewer: mockData.interviewer_name,
            date: new Date(mockData.date),
            type: mockData.type,
            questionsAsked: mockData.questions_asked ? mockData.questions_asked.split(', ') : [],
            performanceScore: parseInt(mockData.performance_score) || 5,
            feedback: mockData.feedback,
            improvementAreas: mockData.improvement_areas ? mockData.improvement_areas.split(', ') : [],
            strongPoints: mockData.strong_points ? mockData.strong_points.split(', ') : [],
            duration: parseInt(mockData.duration_minutes) || 45,
            passed: mockData.passed === 'True' || mockData.passed === 'true' || mockData.passed === true,
          });
          mockCount++;
        } catch (err) {
          // Continue on error
        }
      }
      console.log(`✓ Created ${mockCount} mock interviews\n`);
    }

    // ============================================
    // CREATE RESUMES (from CSV)
    // ============================================
    if (Resume && resumeDataCSV.length > 0) {
      console.log('📄 Creating resume records...\n');
      let resumeCount = 0;

      for (const resumeData of resumeDataCSV) {
        try {
          const studentId = resumeData.student_id;
          const studentIndex = parseInt(studentId.replace('STU', '')) - 1;
          if (studentIndex < 0 || studentIndex >= students.length) continue;

          const student = students[studentIndex];

          await Resume.create({
            student: student._id,
            version: parseInt(resumeData.resume_version) || 1,
            uploadDate: new Date(resumeData.upload_date),
            atsScore: parseInt(resumeData.ats_score) || 0,
            atsGrade: resumeData.ats_grade,
            keywordMatches: parseInt(resumeData.keyword_matches) || 0,
            missingKeywords: resumeData.missing_keywords ? resumeData.missing_keywords.split(', ').filter(k => k) : [],
            formatIssues: resumeData.format_issues && resumeData.format_issues !== 'None' 
              ? resumeData.format_issues.split(', ') : [],
            sectionsPresent: resumeData.sections_present ? resumeData.sections_present.split(', ') : [],
            lengthPages: parseInt(resumeData.length_pages) || 1,
            fileFormat: resumeData.file_format || 'PDF',
            isLatest: resumeData.is_latest === 'True' || resumeData.is_latest === 'true' || resumeData.is_latest === true,
            filePath: `/uploads/resumes/${resumeData.resume_id}.pdf`
          });
          resumeCount++;
        } catch (err) {
          // Continue on error
        }
      }
      console.log(`✓ Created ${resumeCount} resume records\n`);
    }

    // ============================================
    // CREATE SKILL ASSESSMENTS (from CSV)
    // ============================================
    if (SkillAssessment && skillAssessmentCSV.length > 0) {
      console.log('🎯 Creating skill assessments...\n');
      let assessmentCount = 0;

      for (const assessmentData of skillAssessmentCSV) {
        try {
          const studentId = assessmentData.student_id;
          const studentIndex = parseInt(studentId.replace('STU', '')) - 1;
          if (studentIndex < 0 || studentIndex >= students.length) continue;

          const student = students[studentIndex];

          await SkillAssessment.create({
            student: student._id,
            skillName: assessmentData.skill_name,
            proficiencyLevel: assessmentData.proficiency_level,
            assessmentScore: parseInt(assessmentData.assessment_score) || 0,
            assessmentDate: new Date(assessmentData.assessment_date),
            certificateLink: assessmentData.certificate_link || null,
            verified: assessmentData.verified === 'True' || assessmentData.verified === 'true' || assessmentData.verified === true,
            projectsUsingSkill: parseInt(assessmentData.projects_using_skill) || 0,
            yearsExperience: parseFloat(assessmentData.years_experience) || 0,
            platform: assessmentData.assessment_platform || 'HackerRank'
          });
          assessmentCount++;
        } catch (err) {
          // Continue on error
        }
      }
      console.log(`✓ Created ${assessmentCount} skill assessments\n`);
    }

    // ============================================
    // CREATE REFERRALS (from CSV)
    // ============================================
    if (Referral && referralDataCSV.length > 0) {
      console.log('🤝 Creating referrals...\n');
      let referralCount = 0;

      for (const referralData of referralDataCSV) {
        try {
          const studentId = referralData.student_id;
          const studentIndex = parseInt(studentId.replace('STU', '')) - 1;
          if (studentIndex < 0 || studentIndex >= students.length) continue;

          const student = students[studentIndex];
          const company = companyMap.get(referralData.company_name);

          await Referral.create({
            student: student._id,
            company: company ? company._id : null,
            companyName: referralData.company_name,
            referredBy: referralData.referred_by,
            referralDate: new Date(referralData.referral_date),
            status: referralData.referral_status,
            alumniCollege: referralData.alumni_college,
            alumniGraduationYear: parseInt(referralData.alumni_graduation_year) || 2020,
            alumniCurrentRole: referralData.alumni_current_role,
            notes: referralData.notes || ''
          });
          referralCount++;
        } catch (err) {
          // Continue on error
        }
      }
      console.log(`✓ Created ${referralCount} referrals\n`);
    }

    // ============================================
    // CREATE INTERVIEW EXPERIENCES (from CSV, or fallback samples)
    // ============================================
    if (InterviewExperience) {
      console.log('📝 Creating interview experiences...\n');
      let expCount = 0;

      if (interviewExpCSV.length > 0) {
        for (const expData of interviewExpCSV) {
          try {
            const company = companyMap.get(expData.company);
            await InterviewExperience.create({
              company: company ? company._id : null,
              companyName: expData.company,
              role: expData.role,
              location: expData.location,
              experienceLevel: expData.experience_level,
              interviewDate: new Date(expData.interview_date),
              outcome: expData.outcome,
              numRounds: parseInt(expData.num_rounds) || 3,
              roundsDetail: expData.rounds_detail,
              preparationMonths: parseInt(expData.preparation_months) || 3,
              leetcodeSolved: parseInt(expData.leetcode_solved) || 0,
              preparationResources: expData.preparation_resources ? expData.preparation_resources.split(', ') : [],
              difficulty: expData.difficulty,
              rating: (expData.rating && String(expData.rating).match(/⭐/g) || []).length,
              tipsAndLearnings: expData.tips_and_learnings,
              source: expData.source || 'LeetCode Discuss',
              isVerified: false,
              upvotes: Math.floor(Math.random() * 100)
            });
            expCount++;
          } catch (err) {
            // Continue on error
          }
        }
      }

      // Fallback: add sample experiences for common companies when CSV is empty (so Interview Prep page works)
      if (expCount === 0) {
        const sampleExperiences = [
          { companyName: 'Accenture', role: 'Full Stack Developer', outcome: 'Offer', numRounds: 4, roundsDetail: 'Round 1 (Aptitude) || Round 2 (Coding - 2 medium) || Round 3 (Technical - DSA, projects) || Round 4 (HR)', tipsAndLearnings: 'Focus on DSA and system design. They ask about your projects in detail.', preparationResources: ['LeetCode', 'GeeksforGeeks'], difficulty: 'Medium' },
          { companyName: 'Google', role: 'Software Engineer', outcome: 'Offer', numRounds: 5, roundsDetail: 'Round 1 (OA - 2 coding) || Round 2 (Phone - DSA) || Round 3-4 (Onsite - Coding + System Design) || Round 5 (HR)', tipsAndLearnings: 'Practice medium-hard LeetCode. System design is important.', preparationResources: ['LeetCode', 'System Design Primer'], difficulty: 'Hard' },
          { companyName: 'Microsoft', role: 'SDE', outcome: 'Offer', numRounds: 4, roundsDetail: 'Round 1 (OA) || Round 2 (Technical) || Round 3 (Technical) || Round 4 (HR)', tipsAndLearnings: 'Be clear in communication. They value problem-solving approach.', preparationResources: ['LeetCode', 'InterviewBit'], difficulty: 'Medium' },
        ];
        for (const exp of sampleExperiences) {
          try {
            const company = companyMap.get(exp.companyName);
            await InterviewExperience.create({
              company: company ? company._id : null,
              companyName: exp.companyName,
              role: exp.role,
              outcome: exp.outcome,
              numRounds: exp.numRounds,
              roundsDetail: exp.roundsDetail,
              tipsAndLearnings: exp.tipsAndLearnings,
              preparationResources: exp.preparationResources || [],
              difficulty: exp.difficulty,
              interviewDate: new Date(Date.now() - Math.random() * 180 * 24 * 60 * 60 * 1000),
              source: 'LeetCode Discuss',
              isVerified: false,
              upvotes: Math.floor(Math.random() * 50),
            });
            expCount++;
          } catch (err) {
            // skip
          }
        }
        if (expCount > 0) console.log(`✓ Created ${expCount} sample interview experiences (no CSV)\n`);
      } else {
        console.log(`✓ Created ${expCount} interview experiences\n`);
      }
    }

    // ============================================
    // CREATE APPLICATIONS (Sample)
    // ============================================
    console.log('📤 Creating applications...\n');

    const applications = [];
    for (let i = 0; i < 30 && i < placements.length; i++) {
      const student = students[Math.floor(Math.random() * students.length)];
      const placement = placements[i];
      const company = companyMap.get(placement.companyName);
      if (!company) continue;

      const existing = await Application.findOne({
        student: student._id,
        placement: placement._id,
      });

      if (!existing && student.profile.cgpa >= (placement.eligibilityCriteria.cgpa || 0)) {
        const application = await Application.create({
          student: student._id,
          placement: placement._id,
          company: company._id,
          status: ['applied', 'shortlisted', 'technical_round'][Math.floor(Math.random() * 3)],
          fitScore: Math.floor(Math.random() * 30 + 70),
          appliedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        });
        applications.push(application);

        if (application.status === 'shortlisted' || application.status === 'technical_round') {
          await Interview.create({
            application: application._id,
            placement: placement._id,
            student: student._id,
            roundType: application.status === 'technical_round' ? 'technical' : 'aptitude',
            scheduledDate: new Date(Date.now() + (Math.random() * 7 + 1) * 24 * 60 * 60 * 1000),
            duration: 60,
            location: 'Online',
            status: 'scheduled',
          });
        }
      }
    }
    // Add Application: avinash106shinde@gmail.com selected in Google (for AI "send selection emails to Google")
    const googlePlacementForApp = placements.find(p => p.companyName === 'Google');
    const googleCompany = companyMap.get('Google');
    if (googlePlacementForApp && googleCompany && avinashStudent) {
      const existingAvinashApp = await Application.findOne({
        student: avinashStudent._id,
        placement: googlePlacementForApp._id,
      });
      if (!existingAvinashApp) {
        await Application.create({
          student: avinashStudent._id,
          placement: googlePlacementForApp._id,
          company: googleCompany._id,
          status: 'accepted',
          fitScore: 85,
          appliedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
          updatedAt: new Date(),
        });
        console.log('✓ Created Application: avinash106shinde@gmail.com accepted in Google\n');
      }
    }

    // Add multiple applications for Aarav Sharma (student1@university.edu) for Application Tracking demo
    const aaravStudent = students.find(s => s.profile.name === 'Aarav Sharma');
    if (aaravStudent && placements.length >= 10) {
      const aaravApplications = [
        { companyName: 'Google', status: 'applied', fitScore: 85, daysAgo: 5 },
        { companyName: 'Microsoft', status: 'shortlisted', fitScore: 82, daysAgo: 10, roundType: 'aptitude', roundStatus: 'scheduled', roundDate: 3 },
        { companyName: 'Amazon', status: 'aptitude_test', fitScore: 78, daysAgo: 12, roundType: 'aptitude', roundStatus: 'scheduled', roundDate: 2 },
        { companyName: 'Meta (Facebook)', status: 'aptitude_test', fitScore: 80, daysAgo: 15, roundType: 'aptitude', roundStatus: 'completed', roundDate: -2 },
        { companyName: 'Apple', status: 'technical_round', fitScore: 75, daysAgo: 18, roundType: 'technical', roundStatus: 'scheduled', roundDate: 5 },
        { companyName: 'Goldman Sachs', status: 'hr_round', fitScore: 88, daysAgo: 20, roundType: 'hr', roundStatus: 'scheduled', roundDate: 7 },
        { companyName: 'JP Morgan', status: 'offer_extended', fitScore: 90, daysAgo: 25, offerPkg: '18 LPA', joiningDate: 60 },
        { companyName: 'Uber', status: 'rejected', fitScore: 70, daysAgo: 30 },
        { companyName: 'Airbnb', status: 'shortlisted', fitScore: 76, daysAgo: 8 },
        { companyName: 'Netflix', status: 'applied', fitScore: 72, daysAgo: 3 },
      ];

      for (const appData of aaravApplications) {
        const placement = placements.find(p => p.companyName === appData.companyName);
        const company = companyMap.get(appData.companyName);
        if (placement && company) {
          const existingApp = await Application.findOne({ student: aaravStudent._id, placement: placement._id });
          if (!existingApp) {
            const rounds = [];
            if (appData.roundType && appData.roundStatus && appData.roundDate != null) {
              rounds.push({
                roundType: appData.roundType,
                scheduledDate: appData.roundDate > 0 ? new Date(Date.now() + appData.roundDate * 24 * 60 * 60 * 1000) : undefined,
                actualDate: appData.roundDate < 0 ? new Date(Date.now() + appData.roundDate * 24 * 60 * 60 * 1000) : undefined,
                status: appData.roundStatus,
              });
            }
            const offerDetails = appData.offerPkg ? {
              package: appData.offerPkg,
              joiningDate: appData.joiningDate ? new Date(Date.now() + appData.joiningDate * 24 * 60 * 60 * 1000) : undefined,
              location: placement.location || 'Bangalore',
            } : undefined;

            await Application.create({
              student: aaravStudent._id,
              placement: placement._id,
              company: company._id,
              status: appData.status,
              fitScore: appData.fitScore,
              rounds,
              offerDetails,
              appliedAt: new Date(Date.now() - appData.daysAgo * 24 * 60 * 60 * 1000),
              updatedAt: new Date(),
            });
            applications.push({ _id: 'aarav-' + appData.companyName });
          }
        }
      }
      console.log('✓ Created 10 applications for Aarav Sharma (student1@university.edu)\n');
    }

    console.log(`✓ Created ${applications.length} applications\n`);

    // ============================================
    // CREATE SKILLS
    // ============================================
    console.log('🎨 Creating skills...\n');

    const createdSkills = [];
    for (const s of skillData) {
      const skill = await Skill.create({
        name: s.name,
        category: s.category,
        subcategory: s.subcategory || null,
        description: s.description || null,
        industryDemand: s.industryDemand ?? 50,
        trending: s.trending ?? false,
        learningResources: s.learningResources || [],
      });
      createdSkills.push(skill);
    }
    console.log(`✓ Created ${createdSkills.length} skills\n`);

    // ============================================
    // CREATE RESEARCH PAPERS
    // ============================================
    console.log('📚 Creating research papers...\n');

    const researchPapers = [];
    for (const p of researchPaperData) {
      const paper = await ResearchPaper.create({
        title: p.title,
        authors: p.authors,
        abstract: p.abstract,
        keywords: p.keywords,
        publicationYear: p.publicationYear,
        venue: p.venue,
        citations: p.citations ?? 0,
        source: p.source || 'google_scholar',
        metadata: p.metadata || {},
      });
      researchPapers.push(paper);
    }
    console.log(`✓ Created ${researchPapers.length} research papers\n`);

    // ============================================
    // CREATE GRANTS
    // ============================================
    console.log('💰 Creating grants...\n');

    const grants = [];
    for (const g of grantData) {
      const grant = await Grant.create({
        title: g.title,
        fundingAgency: g.fundingAgency,
        grantType: g.grantType,
        amount: g.amount,
        deadline: g.deadline,
        eligibilityCriteria: g.eligibilityCriteria || {},
        description: g.description,
        applicationUrl: g.applicationUrl,
        tags: g.tags || [],
      });
      grants.push(grant);
    }
    console.log(`✓ Created ${grants.length} grant opportunities\n`);

    // ============================================
    // CREATE ANNOUNCEMENTS
    // ============================================
    console.log('📢 Creating announcements...\n');

    for (const a of announcementData) {
      await Announcement.create({
        title: a.title,
        body: a.body,
        targetGroups: a.targetGroups || ['all'],
        createdBy: admin._id,
        isActive: true,
      });
    }
    console.log(`✓ Created ${announcementData.length} announcements\n`);

    // ============================================
    // CREATE DOCUMENTS
    // ============================================
    console.log('📁 Creating documents...\n');

    for (let d = 0; d < documentData.length; d++) {
      const doc = documentData[d];
      await Document.create({
        title: doc.title,
        description: doc.description || '',
        filePath: `/uploads/sample-doc-${d + 1}.pdf`,
        fileName: `sample-doc-${d + 1}.pdf`,
        fileType: 'pdf',
        size: 1024000,
        metadata: { ...doc.metadata, visibility: doc.metadata?.visibility || 'public' },
        uploader: faculties[0]._id,
        chunks: [],
      });
    }
    console.log(`✓ Created ${documentData.length} documents\n`);

    // ============================================
    // CREATE SYLLABUS
    // ============================================
    console.log('📖 Creating syllabus...\n');

    let syllabusCount = 0;
    for (const stream of syllabusStreams) {
      const subjects = syllabusSubjectsByStream[stream];
      if (!subjects) continue;
      for (let year = 1; year <= 3; year++) {
        const semester = year * 2;
        const yearSubjects = subjects.slice(0, Math.min(3, subjects.length)).map((s) => ({
          code: s.code,
          name: s.name,
          credits: s.credits,
          type: s.type,
          syllabus: {
            units: s.units || [],
            textbooks: s.textbooks || [],
            referenceBooks: s.referenceBooks || [],
            prerequisites: s.prerequisites || [],
          },
        }));
        await Syllabus.create({
          stream,
          year,
          semester,
          subjects: yearSubjects,
          totalCredits: yearSubjects.reduce((sum, s) => sum + (s.credits || 0), 0),
          academicYear: `2024-${year + 1}`,
        });
        syllabusCount++;
      }
    }
    console.log(`✓ Created ${syllabusCount} syllabus entries\n`);

    // ============================================
    // SUMMARY
    // ============================================
    console.log('\n' + '='.repeat(60));
    console.log('✅ SEED DATA CREATED SUCCESSFULLY!');
    console.log('='.repeat(60));
    console.log('\n📊 Summary:');
    console.log(`   👥 Students: ${students.length}`);
    console.log(`   🏢 Companies: ${companies.length}`);
    console.log(`   📋 Placements: ${placements.length}`);
    console.log(`   📤 Applications: ${applications.length}`);
    console.log(`   💻 Coding Profiles: ${codingPlatformCSV.length > 0 ? Math.min(students.length, codingPlatformCSV.length) : 0}`);
    console.log(`   🎤 Mock Interviews: ${mockInterviewCSV.length}`);
    console.log(`   📄 Resume Records: ${resumeDataCSV.length}`);
    console.log(`   🎯 Skill Assessments: ${skillAssessmentCSV.length}`);
    console.log(`   🤝 Referrals: ${referralDataCSV.length}`);
    console.log(`   📝 Interview Experiences: ${interviewExpCSV.length}`);
    console.log(`   🎨 Skills: ${createdSkills.length}`);
    console.log(`   📚 Research Papers: ${researchPapers.length}`);
    console.log(`   💰 Grants: ${grants.length}`);
    console.log(`   📢 Announcements: ${announcementData.length}`);
    console.log(`   📁 Documents: ${documentData.length}`);
    console.log(`   📖 Syllabus Entries: ${syllabusCount}`);

    console.log('\n🔑 Sample Login Credentials:');
    console.log('   Admin: admin@university.edu / password');
    console.log('   Placement Officer: placement@university.edu / password');
    console.log('   Faculty: faculty1@university.edu / password');
    console.log(`   Students: student1@university.edu to student${students.length}@university.edu / password`);
    console.log('\n💡 Tip: Place CSV files in csv_data/ folder for full data integration');
    console.log('='.repeat(60) + '\n');

  } catch (error) {
    console.error('\n❌ Error seeding data:', error);
    throw error;
  } finally {
    await mongoose.disconnect();
    console.log('👋 Disconnected from MongoDB\n');
  }
}

seed();