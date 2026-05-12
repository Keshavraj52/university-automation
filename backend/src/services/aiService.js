/**
 * AI Service using Groq API
 * Handles all LLM tasks: question generation, answer evaluation, summarization, etc.
 */

const axios = require('axios');

class AIService {
  constructor() {
    this.groqKey = process.env.GROQ_API_KEY;
    this.openaiKey = process.env.OPENAI_API_KEY;
    this.groqURL = 'https://api.groq.com/openai/v1';
    this.openaiURL = 'https://api.openai.com/v1';
    this.groqModel = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
    this.openaiModel = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  }

  /**
   * Generate text using Groq or OpenAI (OpenAI fallback when Groq fails)
   * @param {string} prompt - The prompt to send
   * @param {object} options - Additional options
   * @returns {Promise<string>} Generated text
   */
  async generateText(prompt, options = {}) {
    const messages = [
      { role: 'system', content: options.systemPrompt || 'You are a helpful academic assistant.' },
      { role: 'user', content: prompt },
    ];
    const body = {
      messages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens || 2000,
      top_p: options.topP ?? 1,
    };
    if (this.groqKey) {
      try {
        const response = await axios.post(
          `${this.groqURL}/chat/completions`,
          { ...body, model: this.groqModel },
          { headers: { Authorization: `Bearer ${this.groqKey}`, 'Content-Type': 'application/json' } }
        );
        return response.data.choices[0].message.content;
      } catch (err) {
        console.error('Groq API Error:', err.response?.data || err.message);
        if (this.openaiKey) {
          try {
            const res = await axios.post(
              `${this.openaiURL}/chat/completions`,
              { ...body, model: this.openaiModel },
              { headers: { Authorization: `Bearer ${this.openaiKey}`, 'Content-Type': 'application/json' } }
            );
            return res.data.choices[0].message.content;
          } catch (e) {
            throw new Error(`AI generation failed: ${e.message}`);
          }
        }
        throw new Error(`AI generation failed: ${err.message}`);
      }
    }
    if (this.openaiKey) {
      const res = await axios.post(
        `${this.openaiURL}/chat/completions`,
        { ...body, model: this.openaiModel },
        { headers: { Authorization: `Bearer ${this.openaiKey}`, 'Content-Type': 'application/json' } }
      );
      return res.data.choices[0].message.content;
    }
    throw new Error('No AI API key (GROQ_API_KEY or OPENAI_API_KEY) configured.');
  }

  /**
   * Analyze reference content to detect question paper pattern (sections, marks per type, instructions)
   */
  async analyzeQuestionPaperPattern(content) {
    const text = (content || '').substring(0, 8000);
    const prompt = `Analyze this question paper / exam content and extract its STRUCTURE and TEMPLATE. Return ONLY a JSON object (no markdown):
{
  "sections": ["Section A: Short answer", "Section B: Long answer", etc.] or [],
  "marksPerQuestionType": { "mcq": 2, "short_answer": 5, "long_answer": 10 } or {},
  "instructionLines": ["Answer all questions", "Marks are indicated in brackets", etc.] or [],
  "totalQuestions": approximate number,
  "patternSummary": "one line describing the format"
}
If you cannot detect a clear pattern, return empty arrays/objects. Content:
${text}`;
    try {
      const response = await this.generateText(prompt, { temperature: 0.2, maxTokens: 600 });
      const m = response.match(/\{[\s\S]*\}/);
      if (m) return JSON.parse(m[0]);
    } catch (e) {
      console.error('Pattern analysis error:', e);
    }
    return { sections: [], marksPerQuestionType: {}, instructionLines: [], patternSummary: '' };
  }

  /**
   * Generate questions from textbook content; use template from references and enforce marks distribution
   * @param {string} content - Textbook or reference material content
   * @param {object} requirements - Question requirements
   * @param {object} template - Optional pattern from analyzeQuestionPaperPattern
   * @returns {Promise<Array>} Generated questions
   */
  async generateQuestions(content, requirements, template = {}) {
    const totalMarks = parseInt(requirements.totalMarks, 10) || 100;
    const difficulty = requirements.difficultyDistribution || { easy: 30, medium: 50, hard: 20 };
    const templateNote = template.patternSummary
      ? `\nIMPORTANT - Match this template from the uploaded papers:\nSections: ${JSON.stringify(template.sections)}\nMarks per type: ${JSON.stringify(template.marksPerQuestionType)}\nInstructions to include: ${JSON.stringify(template.instructionLines)}\nGenerate in the SAME format and structure.\n`
      : '';

    const prompt = `Generate a question paper based on the following requirements.${templateNote}

Subject: ${requirements.subject || 'General'}
Difficulty distribution: Easy ${difficulty.easy || 30}%, Medium ${difficulty.medium || 50}%, Hard ${difficulty.hard || 20}%
Total Marks: ${totalMarks} (you MUST ensure the sum of all question marks equals exactly ${totalMarks})
Duration: ${requirements.duration || 180} minutes

Reference content:
${content.substring(0, 12000)} ${content.length > 12000 ? '... (truncated)' : ''}

Rules:
1. Sum of all question "marks" must equal exactly ${totalMarks}. Distribute marks across questions accordingly.
2. Include a mix of types: mcq, short_answer, long_answer, essay. Provide model answers and markingScheme.
3. If a template was provided above, follow the same sections and mark distribution.
4. instructions array should list exam instructions (e.g. "Answer all questions", "Marks per question are shown in brackets").

Return ONLY a valid JSON object with this structure:
{
  "questions": [
    {
      "questionNumber": 1,
      "type": "mcq|short_answer|long_answer|essay",
      "difficulty": "easy|medium|hard",
      "topic": "topic name",
      "marks": 5,
      "questionText": "question text",
      "modelAnswer": "detailed model answer",
      "markingScheme": {
        "criteria": ["criterion 1", "criterion 2"],
        "pointDistribution": [2, 3]
      },
      "bloomLevel": "remember|understand|apply|analyze|evaluate|create"
    }
  ],
  "instructions": ["instruction 1", "instruction 2"],
  "totalMarks": 100
}`;

    try {
      const response = await this.generateText(prompt, {
        temperature: 0.7,
        maxTokens: 4000,
      });

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('Invalid JSON response from AI');
      const parsed = JSON.parse(jsonMatch[0]);
      const questions = parsed.questions || [];
      if (questions.length === 0) return parsed;

      // Enforce marks sum to totalMarks
      let sum = questions.reduce((s, q) => s + (parseInt(q.marks, 10) || 0), 0);
      if (sum !== totalMarks && sum > 0) {
        const scale = totalMarks / sum;
        for (let i = 0; i < questions.length; i++) {
          if (i < questions.length - 1) {
            const m = parseInt(questions[i].marks, 10) || 1;
            questions[i].marks = Math.max(1, Math.round(m * scale));
          } else {
            const rest = questions.slice(0, -1).reduce((s, x) => s + (x.marks || 0), 0);
            questions[i].marks = Math.max(1, totalMarks - rest);
          }
        }
      }
      parsed.totalMarks = totalMarks;
      parsed.questions = questions;
      return parsed;
    } catch (error) {
      console.error('Question generation error:', error);
      throw error;
    }
  }

  /**
   * Evaluate answer sheet by comparing with model answer
   * @param {string} studentAnswer - Student's extracted answer
   * @param {string} modelAnswer - Model answer for comparison
   * @param {object} criteria - Evaluation criteria
   * @returns {Promise<object>} Evaluation result
   */
  async evaluateAnswer(studentAnswer, modelAnswer, criteria = {}) {
    const prompt = `Evaluate the student's answer by comparing it with the model answer.

Student Answer:
${studentAnswer}

Model Answer:
${modelAnswer}

Evaluation Criteria:
- Semantic similarity (how well does the student answer capture the key concepts)
- Keyword matching (important terms and concepts)
- Concept coverage (completeness of answer)
- Clarity and structure
- Maximum Marks: ${criteria.maxMarks || 5}

Provide a detailed evaluation with:
1. Similarity score (0-1)
2. List of matched keywords
3. Concept coverage score (0-1)
4. Marks to award (0 to max marks)
5. Detailed feedback for the student
6. Areas of strength
7. Areas for improvement

Return as JSON:
{
  "similarityScore": 0.85,
  "keywordMatch": ["keyword1", "keyword2"],
  "conceptCoverage": 0.8,
  "marksAwarded": 4,
  "maxMarks": 5,
  "feedback": "detailed feedback text",
  "strengths": ["strength 1", "strength 2"],
  "improvements": ["improvement 1", "improvement 2"],
  "aiEvaluation": "detailed AI evaluation"
}`;

    try {
      const response = await this.generateText(prompt, {
        temperature: 0.3, // Lower temperature for more consistent evaluation
        maxTokens: 1000,
      });

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('Invalid JSON response from AI');
    } catch (error) {
      console.error('Answer evaluation error:', error);
      throw error;
    }
  }

  /**
   * Analyze student-company fit
   * @param {object} studentProfile - Student profile data
   * @param {object} companyRequirements - Company requirements
   * @returns {Promise<object>} Fit analysis
   */
  async analyzeStudentCompanyFit(studentProfile, companyRequirements) {
    const prompt = `Analyze the compatibility between a student and a company based on their profiles.

Student Profile:
- CGPA: ${studentProfile.cgpa || 'N/A'}
- Branch: ${studentProfile.branch || 'N/A'}
- Skills: ${JSON.stringify(studentProfile.skills || [])}
- Internships: ${JSON.stringify(studentProfile.internships || [])}
- Projects: ${JSON.stringify(studentProfile.projects || [])}
- Certifications: ${JSON.stringify(studentProfile.certifications || [])}
- Backlogs: ${studentProfile.backlogs || 0}

Company Requirements:
- Required CGPA: ${companyRequirements.cgpa || 'N/A'}
- Preferred Branches: ${JSON.stringify(companyRequirements.branches || [])}
- Required Skills: ${JSON.stringify(companyRequirements.skills || [])}
- Maximum Backlogs: ${companyRequirements.backlogs || 0}

Provide a detailed fit analysis with:
1. Overall fit score (0-100)
2. Eligibility status (eligible/not eligible)
3. Skill match percentage
4. Strengths that align with company
5. Gaps or weaknesses
6. Recommendations for improvement
7. Confidence level in placement success

Return as JSON:
{
  "fitScore": 85,
  "eligible": true,
  "skillMatch": 0.75,
  "strengths": ["strength 1", "strength 2"],
  "gaps": ["gap 1", "gap 2"],
  "recommendations": ["rec 1", "rec 2"],
  "confidence": 0.80,
  "detailedAnalysis": "detailed analysis text"
}`;

    try {
      const response = await this.generateText(prompt, {
        temperature: 0.5,
        maxTokens: 1500,
      });

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('Invalid JSON response from AI');
    } catch (error) {
      console.error('Fit analysis error:', error);
      throw error;
    }
  }

  /**
   * Full company fit analysis: skills you have/need, resume suggestions, prep resources (YouTube, books).
   * @param {object} placement - { companyName, role, jobDescription, package, eligibilityCriteria }
   * @param {object} studentProfile - Student profile (skills, projects, internships, cgpa, branch, etc.)
   * @param {object[]} interviewExperiences - Array of interview experience docs from DB
   * @returns {Promise<object>} { skillsYouHave, skillsYouNeed, resumeSuggestions, resources }
   */
  async getCompanyFitFullAnalysis(placement, studentProfile, interviewExperiences = []) {
    const expSummary = interviewExperiences
      .slice(0, 10)
      .map((e) => ({
        role: e.role,
        rounds: e.roundsDetail || e.numRounds,
        tips: (e.tipsAndLearnings || '').slice(0, 200),
        resources: e.preparationResources || [],
        difficulty: e.difficulty,
      }))
      .filter((e) => e.role || e.tips || (e.resources && e.resources.length));

    const prompt = `You are an expert career coach. Analyze fit for this role and return ONLY valid JSON (no markdown, no extra text).

Placement/Role:
- Company: ${placement.companyName || 'Unknown'}
- Role: ${placement.role || 'N/A'}
- Package: ${placement.package || 'N/A'}
- Job description (excerpt): ${(placement.jobDescription || '').slice(0, 1500)}
- Required skills (if any): ${JSON.stringify(placement.eligibilityCriteria?.skillsRequired || [])}

Student profile:
- CGPA: ${studentProfile.cgpa ?? 'N/A'}, Branch: ${studentProfile.branch || 'N/A'}
- Skills: ${JSON.stringify(studentProfile.skills || [])}
- Projects: ${JSON.stringify((studentProfile.projects || []).slice(0, 5))}
- Internships: ${JSON.stringify(studentProfile.internships || [])}
- Certifications: ${JSON.stringify(studentProfile.certifications || [])}

Previous interview experiences for this company (if any):
${JSON.stringify(expSummary)}

Return a single JSON object with these exact keys (all arrays; use empty array if none):
{
  "skillsYouHave": ["skill1", "skill2"],
  "skillsYouNeed": ["skill1", "skill2"],
  "resumeSuggestions": ["suggestion1", "suggestion2"],
  "resources": {
    "youtubeChannels": [{"name": "Channel Name", "description": "Why useful for this role", "urlHint": "youtube.com/c/..."}],
    "books": [{"title": "Book Title", "author": "Author", "why": "Why relevant"}],
    "other": [{"name": "Resource name", "type": "website/course/platform", "why": "Why useful"}]
  }
}

Rules:
- skillsYouHave: only skills the student clearly has from profile that are relevant to this role (be specific, e.g. "Data Structures", "React").
- skillsYouNeed: gaps for this role/company that the student should learn or highlight (specific, actionable).
- resumeSuggestions: 3-6 concrete resume edit suggestions (e.g. "Add a project using X mentioned in JD", "Reorder skills to put Y first", "Quantify Z in internships").
- resources: use FAMOUS, well-known resources. For tech/placement prep: YouTube channels like Take U Forward, Striver, Abdul Bari, NeetCode, Tech Dummies; books like "Cracking the Coding Interview" (McDowell), "System Design Interview" (Xu), "Designing Data-Intensive Applications"; LeetCode, GeeksforGeeks. Include 4-8 YouTube channels, 2-4 books, 2-4 other. Keep descriptions brief.`;

    try {
      const response = await this.generateText(prompt, {
        temperature: 0.4,
        maxTokens: 2500,
      });
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          skillsYouHave: Array.isArray(parsed.skillsYouHave) ? parsed.skillsYouHave : [],
          skillsYouNeed: Array.isArray(parsed.skillsYouNeed) ? parsed.skillsYouNeed : [],
          resumeSuggestions: Array.isArray(parsed.resumeSuggestions) ? parsed.resumeSuggestions : [],
          resources: parsed.resources && typeof parsed.resources === 'object'
            ? {
                youtubeChannels: Array.isArray(parsed.resources.youtubeChannels) ? parsed.resources.youtubeChannels : [],
                books: Array.isArray(parsed.resources.books) ? parsed.resources.books : [],
                other: Array.isArray(parsed.resources.other) ? parsed.resources.other : [],
              }
            : { youtubeChannels: [], books: [], other: [] },
        };
      }
      throw new Error('Invalid JSON from AI');
    } catch (error) {
      console.error('Company fit full analysis error:', error);
      throw error;
    }
  }

  /**
   * Generate interview preparation guidance
   * @param {string} companyName - Company name
   * @param {object} studentProfile - Student profile
   * @param {object} interviewInfo - Interview details
   * @returns {Promise<object>} Preparation guide
   */
  async generateInterviewPrep(companyName, studentProfile, interviewInfo) {
    const prompt = `Create a personalized interview preparation guide for a student.

Company: ${companyName}
Interview Round: ${interviewInfo.roundType || 'Technical'}
Scheduled Date: ${interviewInfo.scheduledDate || 'Tomorrow'}

Student Profile:
- Skills: ${JSON.stringify(studentProfile.skills || [])}
- Previous Performance: ${JSON.stringify(studentProfile.previousInterviews || [])}
- Weak Areas: ${JSON.stringify(studentProfile.weakAreas || [])}

Provide:
1. Company-specific interview patterns
2. Common questions for this round
3. Personalized practice problems (5-10)
4. Topics to review based on student's profile
5. Mock interview suggestion
6. Confidence boosting points
7. Common mistakes to avoid
8. Last-minute tips

Return as JSON with detailed preparation plan.`;

    try {
      const response = await this.generateText(prompt, {
        temperature: 0.7,
        maxTokens: 2000,
      });

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return { preparationGuide: response };
    } catch (error) {
      console.error('Interview prep generation error:', error);
      throw error;
    }
  }

  /**
   * Summarize research papers
   * @param {string} paperContent - Paper abstract or content
   * @returns {Promise<string>} Summary
   */
  async summarizePaper(paperContent) {
    const prompt = `Summarize the following research paper in 3-4 paragraphs, highlighting:
1. Main research question/problem
2. Methodology used
3. Key findings
4. Significance and applications

Paper Content:
${paperContent}`;

    try {
      return await this.generateText(prompt, {
        temperature: 0.5,
        maxTokens: 500,
      });
    } catch (error) {
      console.error('Paper summarization error:', error);
      throw error;
    }
  }

  /**
   * Generate skill gap analysis
   * @param {object} studentSkills - Student's current skills
   * @param {object} targetRole - Target role requirements
   * @returns {Promise<object>} Gap analysis and recommendations
   */
  async analyzeSkillGaps(studentSkills, targetRole) {
    const prompt = `Analyze skill gaps between a student's current skills and target role requirements.

Current Skills:
${JSON.stringify(studentSkills, null, 2)}

Target Role Requirements:
${JSON.stringify(targetRole, null, 2)}

Provide:
1. Missing skills list
2. Skills that need improvement
3. Strong skills that align
4. Personalized learning path (step-by-step)
5. Recommended resources for each skill
6. Estimated time to bridge gaps
7. Priority order for skill development

Return as structured JSON.`;

    try {
      const response = await this.generateText(prompt, {
        temperature: 0.6,
        maxTokens: 2000,
      });

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return { analysis: response };
    } catch (error) {
      console.error('Skill gap analysis error:', error);
      throw error;
    }
  }

  /**
   * Full skill gap analysis: industry requirements, what you have (from profile/projects/resume),
   * what you're missing, and a roadmap (phases like roadmaps.sh).
   * @param {object} studentProfile - Full profile: skills, projects, internships, certifications, branch, cgpa
   * @param {string} targetRole - e.g. "Data Scientist", "Software Engineer"
   * @returns {Promise<object>} industryRequirements, whatYouHave, whatYouAreMissing, roadmap, etc.
   */
  async getFullSkillGapAnalysis(studentProfile, targetRole) {
    const profileSummary = {
      branch: studentProfile.branch,
      cgpa: studentProfile.cgpa,
      skills: studentProfile.skills || [],
      projects: (studentProfile.projects || []).slice(0, 10),
      internships: studentProfile.internships || [],
      certifications: studentProfile.certifications || [],
    };

    const prompt = `You are an expert career coach. For the role "${targetRole}", analyze this student's profile and return ONLY valid JSON (no markdown, no code block).

Student profile (from resume/profile):
${JSON.stringify(profileSummary, null, 2)}

Return a single JSON object with these exact keys:

1. "industryRequirements": array of 8-15 strings – what the industry typically expects for "${targetRole}" (skills, tools, knowledge areas). Be specific (e.g. "Python", "SQL", "Machine Learning", "A/B Testing", "Statistics").

2. "whatYouHave": object with:
   - "skills": array of strings – skills/tools they clearly have from profile
   - "fromProjects": array of strings – what they've done from projects (e.g. "Built X using Y")
   - "fromExperience": array of strings – from internships/certifications (brief)

3. "whatYouAreMissing": array of strings – gaps between industry requirements and what they have (prioritized, most important first).

4. "skillsToImprove": array of strings – skills they have but need to strengthen for this role.

5. "strongSkills": array of strings – skills that already align well with the role.

6. "roadmap": object – learning path in phases like roadmaps.sh. Structure:
   "phases": [
     { "name": "Phase title (e.g. Foundations)", "description": "1 line", "items": ["Topic 1", "Topic 2", ...] },
     ...
   ]
   Include 4-6 phases. Examples: "Basics & Prerequisites", "Core Domain Skills", "Tools & Platforms", "Projects & Portfolio", "Interview Prep". Each phase should have 4-8 concrete items (topics, tools, or actions). Be specific to "${targetRole}".

7. "estimatedTime": string – e.g. "3-6 months" or "6-12 months" to bridge main gaps.

8. "priorityOrder": array of 5-8 strings – ordered list of what to learn first.

Return only the JSON object.`;

    try {
      const response = await this.generateText(prompt, {
        temperature: 0.4,
        maxTokens: 3500,
      });
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('Invalid JSON from AI');
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        industryRequirements: Array.isArray(parsed.industryRequirements) ? parsed.industryRequirements : [],
        whatYouHave: parsed.whatYouHave && typeof parsed.whatYouHave === 'object'
          ? {
              skills: Array.isArray(parsed.whatYouHave.skills) ? parsed.whatYouHave.skills : [],
              fromProjects: Array.isArray(parsed.whatYouHave.fromProjects) ? parsed.whatYouHave.fromProjects : [],
              fromExperience: Array.isArray(parsed.whatYouHave.fromExperience) ? parsed.whatYouHave.fromExperience : [],
            }
          : { skills: [], fromProjects: [], fromExperience: [] },
        whatYouAreMissing: Array.isArray(parsed.whatYouAreMissing) ? parsed.whatYouAreMissing : [],
        skillsToImprove: Array.isArray(parsed.skillsToImprove) ? parsed.skillsToImprove : [],
        strongSkills: Array.isArray(parsed.strongSkills) ? parsed.strongSkills : [],
        roadmap: parsed.roadmap && Array.isArray(parsed.roadmap.phases)
          ? { phases: parsed.roadmap.phases }
          : { phases: [] },
        estimatedTime: typeof parsed.estimatedTime === 'string' ? parsed.estimatedTime : '',
        priorityOrder: Array.isArray(parsed.priorityOrder) ? parsed.priorityOrder : [],
      };
    } catch (error) {
      console.error('Full skill gap analysis error:', error);
      throw error;
    }
  }

  /**
   * Parse a list of students (name, email, etc.) from email body or pasted text
   * @param {string} rawContent - Email body or pasted text
   * @returns {Promise<{ parsedStudents: Array<{ name?: string, email: string, enrollmentNumber?: string, branch?: string }> }>}
   */
  async parseStudentListFromText(rawContent) {
    const prompt = `Extract a list of students from the following text (e.g. from a company shortlist email).
For each person, extract: name, email (required - guess or leave empty string if not found), and optionally enrollment number, branch, roll no if mentioned.
Return ONLY a JSON object with this exact structure (no markdown, no extra text):
{
  "parsedStudents": [
    { "name": "Full Name", "email": "email@example.com", "enrollmentNumber": "", "branch": "" },
    ...
  ]
}
If no emails are found but names are present, use empty string for email - we will try to match from our database later.
Text:
${rawContent.substring(0, 15000)}`;

    try {
      const response = await this.generateText(prompt, { temperature: 0.2, maxTokens: 2000 });
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        const list = Array.isArray(parsed.parsedStudents) ? parsed.parsedStudents : [];
        return { parsedStudents: list.filter(s => s && (s.email || s.name)) };
      }
      return { parsedStudents: [] };
    } catch (error) {
      console.error('Parse student list error:', error);
      return { parsedStudents: [] };
    }
  }
}

module.exports = new AIService();
