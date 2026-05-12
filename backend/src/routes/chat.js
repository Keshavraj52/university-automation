const express = require('express');
const axios = require('axios');
const { ChatOpenAI } = require('@langchain/openai');
const { HumanMessage, SystemMessage } = require('@langchain/core/messages');
const { auth } = require('../middleware/auth');
const Document = require('../models/Document');
const Placement = require('../models/Placement');
const Announcement = require('../models/Announcement');
const User = require('../models/User');
const Message = require('../models/Message');
const Syllabus = require('../models/Syllabus');
const { getSystemDataContext } = require('../services/chatContextService');
const aiService = require('../services/aiService');

const router = express.Router();

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';

// Tool definitions for placement officers and teachers (OpenAI-compatible for Groq)
const PLACEMENT_ACTION_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'get_student_count',
      description: 'Get the total number of students in the system. Use when user asks "how many students", "student count", "how many students do we have", etc.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_company_count',
      description: 'Get the total number of companies in the system. Use when user asks "how many companies", "company count", "how many companies do we have", etc.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_students',
      description: 'List students from the database with optional filters. Use when user asks to "list students", "show students", "students starting with A", "students from Machine learning", "students by branch", etc. Returns name, email, branch, enrollment.',
      parameters: {
        type: 'object',
        properties: {
          namePrefix: { type: 'string', description: 'Filter by name starting with this letter or string, e.g. "A"' },
          branch: { type: 'string', description: 'Filter by branch/department, e.g. "Machine Learning", "CSE", "Computer Science"' },
          limit: { type: 'string', description: 'Max number to return, e.g. "50" (default 50)' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_ingested_student_lists',
      description: 'Get the list(s) of students that were received from company emails or pasted/uploaded by the placement officer. Use when the user asks to "show me the list of students", "show list from mail", "what list did I get", "any new updates", etc.',
      parameters: { type: 'object', properties: { limit: { type: 'string', description: 'Max lists to return, e.g. "5" (optional)' } } },
    },
  },
  {
    type: 'function',
    function: {
      name: 'send_email_to_student_list',
      description: 'Send an email (e.g. congratulations) to each person in a previously ingested student list. Use when the user says "send congrats to each", "email everyone in the list", "send congratulations email to all", etc. You must have the listId from a previous get_ingested_student_lists call.',
      parameters: {
        type: 'object',
        properties: {
          listId: { type: 'string', description: 'The _id of the ingested list (from get_ingested_student_lists)' },
          messageType: { type: 'string', enum: ['congrats', 'custom'], description: 'Use congrats for congratulations; custom for custom message' },
          customSubject: { type: 'string', description: 'Optional custom subject' },
          customBody: { type: 'string', description: 'Optional custom HTML body; use {name} for recipient name' },
        },
        required: ['listId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'send_selection_emails_to_company',
      description: 'Send selection/offer emails to students who were selected (accepted) for a specific company\'s placement drive. Use when the user asks to send selection emails for a company by name (e.g. Google, Microsoft).',
      parameters: {
        type: 'object',
        properties: {
          companyName: { type: 'string', description: 'Company name, e.g. Google, Microsoft' },
          channel: { type: 'string', enum: ['email', 'whatsapp', 'all'], description: 'Channel to send (default: email)' },
        },
        required: ['companyName'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_applied_students_for_company',
      description: 'Get the list of students who have applied to a company\'s placement drive. Use when the user asks to "send applied students data to company", "list of students who applied to [company]", "export applied students for [company]", "send data to company HR". Returns names, emails, branch, CGPA so TPO can send to company. Tell the user to use Placements > [Company] drive > "Export for company (CSV)" to download the Excel/CSV file to send to company HR.',
      parameters: {
        type: 'object',
        properties: {
          companyName: { type: 'string', description: 'Company name, e.g. Google, Accenture, Microsoft' },
        },
        required: ['companyName'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'email_student_list',
      description: 'Extract students from our data (by branch or name prefix) and email that list to a recipient. Use when the user says "email the list of students of [department/branch] to [email]", "mail the electronics department list to X", "send student list to avinash@example.com", or follow-up "mail it to X" after listing students. Does both: fetch list + send email.',
      parameters: {
        type: 'object',
        properties: {
          to: { type: 'string', description: 'Recipient email address (e.g. avinash.dyp26@gmail.com)' },
          branch: { type: 'string', description: 'Filter by branch/department, e.g. Electronics, Computer Science, CSE' },
          namePrefix: { type: 'string', description: 'Optional: filter by name starting with (e.g. A)' },
          subject: { type: 'string', description: 'Optional email subject; default: "Student list - [branch]"' },
        },
        required: ['to'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'generate_question_paper_from_library',
      description: 'Generate a question paper from available previous year papers and documents. Use when a teacher says "prepare a question paper", "create medium level paper for subject X, Y marks", "generate question paper for Data Structures 100 marks", etc.',
      parameters: {
        type: 'object',
        properties: {
          subject: { type: 'string', description: 'Subject name, e.g. Data Structures, Mathematics' },
          difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'], description: 'Overall difficulty (default medium)' },
          totalMarks: { type: 'number', description: 'Total marks (e.g. 100)' },
          duration: { type: 'number', description: 'Duration in minutes (e.g. 180)' },
        },
        required: ['subject', 'totalMarks'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'send_question_paper_to_exam_dept',
      description: 'Email the generated question paper to the examination department. Use when the teacher says "approved, email it to exam dept", "send this paper to examination department", "email the question paper to exam dept". You need the questionPaperId from a previous generate_question_paper_from_library call.',
      parameters: {
        type: 'object',
        properties: {
          questionPaperId: { type: 'string', description: 'The _id of the question paper (from previous generation)' },
          recipientEmails: { type: 'array', items: { type: 'string' }, description: 'Optional list of emails; if omitted, uses exam dept config' },
        },
        required: ['questionPaperId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'draft_email',
      description: 'Create a draft email from a natural language prompt. E.g. "I want to mail to john@example.com about meeting tomorrow." Returns to, subject, body. User can then confirm with send_email.',
      parameters: {
        type: 'object',
        properties: { prompt: { type: 'string', description: 'Natural language email request, e.g. mail to X about Y' } },
        required: ['prompt'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'send_email',
      description: 'Send an email to a recipient. Use after draft_email or when user says "send email to X with subject Y and body Z".',
      parameters: {
        type: 'object',
        properties: {
          to: { type: 'string', description: 'Recipient email address' },
          subject: { type: 'string', description: 'Email subject' },
          body: { type: 'string', description: 'Email body (plain text)' },
        },
        required: ['to', 'subject'],
      },
    },
  },
];

// Claude API tool format (name, description, input_schema)
const CLAUDE_PLACEMENT_TOOLS = PLACEMENT_ACTION_TOOLS.map(t => ({
  name: t.function.name,
  description: t.function.description,
  input_schema: {
    type: 'object',
    properties: t.function.parameters.properties,
    required: t.function.parameters.required || [],
  },
}));

// LangChain chat model (used only for /action by placement officers). Student /send uses aiService below.
const chatModel = new ChatOpenAI({
  openaiApiKey: GROQ_API_KEY || OPENAI_API_KEY,
  modelName: process.env.GROQ_CHAT_MODEL || 'llama-3.3-70b-versatile',
  temperature: 0.1,
  configuration: { baseURL: 'https://api.groq.com/openai/v1' },
  timeout: 30000,
});

// System prompt for university portal assistant
const SYSTEM_PROMPT = `You are an AI assistant for a university portal. You help students, teachers, and admins with various tasks.

Available actions you can perform:
1. Query documents and syllabus information
2. Check placement opportunities
3. View announcements
4. Send messages to users
5. Apply for placements
6. View user profiles
7. Navigate to different sections
8. Query SPPU syllabus information

User roles: student, teacher, admin
Current user role: {role}

When responding, be helpful and provide actionable buttons when appropriate. If the user asks for something you can do directly, perform the action. If they need to navigate somewhere, provide navigation options.

Always respond in a conversational way and offer to help with other tasks.`;

const extractIntent = async (message, user) => {
  const prompt = `Analyze this user message and determine what action they want to perform on the university portal.

User message: "${message}"
User role: ${user.role}

Available actions:
- query_documents: Search for documents, syllabus, notes
- check_placements: View placement opportunities
- view_announcements: See latest announcements
- send_message: Send message to another user
- apply_placement: Apply for a placement
- view_profile: Check user profile information
- navigate: Go to a specific section
- query_syllabus: Get SPPU syllabus information for subjects
- general_help: General questions about the portal

Return ONLY a JSON object with this exact format:
{
  "intent": "action_type",
  "parameters": { "key": "value" },
  "confidence": 0.0-1.0
}

Do not include any other text or explanation.`;

  try {
    const content = await aiService.generateText(prompt + '\n\nUser message: ' + message, { temperature: 0.2, maxTokens: 400 });
    if (content && typeof content === 'string') {
      const jsonMatch = content.trim().match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.intent) {
          console.log('Parsed intent:', parsed);
          return parsed;
        }
      }
    }
  } catch (error) {
    console.error('Intent extraction error:', error?.message || error);
  }

  // Fallback to simple keyword matching
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes('syllabus') || lowerMessage.includes('subjects') || lowerMessage.includes('courses')) {
    const params = {};
    if (lowerMessage.includes('computer engineering') || lowerMessage.includes('comp')) {
      params.stream = 'Computer Engineering';
    }
    if (lowerMessage.includes('year 3') || lowerMessage.includes('3rd year')) {
      params.year = 3;
    }
    if (lowerMessage.includes('semester 5') || lowerMessage.includes('sem 5')) {
      params.semester = 5;
    }
    return { intent: 'query_syllabus', parameters: params, confidence: 0.9 };
  }

  if (lowerMessage.includes('placement') || lowerMessage.includes('job')) {
    return { intent: 'check_placements', parameters: {}, confidence: 0.8 };
  }

  if (lowerMessage.includes('document') || lowerMessage.includes('notes') || lowerMessage.includes('paper')) {
    return { intent: 'query_documents', parameters: { query: message }, confidence: 0.8 };
  }

  if (lowerMessage.includes('announcement')) {
    return { intent: 'view_announcements', parameters: {}, confidence: 0.8 };
  }

  return { intent: 'general_help', parameters: {}, confidence: 0.5 };
};

const executeAction = async (intent, parameters, user) => {
  const actions = [];

  try {
    switch (intent) {
      case 'query_documents':
        const documents = await Document.find({
          $or: [
            { title: { $regex: parameters.query || '', $options: 'i' } },
            { 'metadata.subject': { $regex: parameters.query || '', $options: 'i' } },
            { 'metadata.description': { $regex: parameters.query || '', $options: 'i' } }
          ]
        }).limit(5);

        let response = `I found ${documents.length} documents related to your query:\n\n`;
        documents.forEach((doc, index) => {
          response += `${index + 1}. ${doc.title}\n`;
          response += `   Subject: ${doc.metadata.subject}\n`;
          response += `   Type: ${doc.metadata.type}\n\n`;
        });

        actions.push({
          type: 'navigate',
          label: 'View Documents',
          path: '/documents'
        });

        return { response, actions };

      case 'check_placements':
        const placements = await Placement.find({
          status: 'active',
          applicationDeadline: { $gte: new Date() }
        }).limit(5);

        let placementResponse = `Here are the current active placements:\n\n`;
        placements.forEach((placement, index) => {
          placementResponse += `${index + 1}. ${placement.companyName} - ${placement.role}\n`;
          placementResponse += `   Package: ${placement.package}\n`;
          placementResponse += `   Deadline: ${new Date(placement.applicationDeadline).toLocaleDateString()}\n\n`;
        });

        actions.push({
          type: 'navigate',
          label: 'View All Placements',
          path: '/placements'
        });

        return { response: placementResponse, actions };

      case 'view_announcements':
        const announcements = await Announcement.find({
          isActive: true,
          $or: [
            { targetGroups: { $in: [user.role, 'all'] } },
            { targetGroups: { $size: 0 } }
          ]
        }).sort({ startDate: -1 }).limit(3);

        let announcementResponse = `Recent announcements:\n\n`;
        announcements.forEach((ann, index) => {
          announcementResponse += `${index + 1}. ${ann.title}\n`;
          announcementResponse += `   ${ann.body.substring(0, 100)}...\n\n`;
        });

        actions.push({
          type: 'navigate',
          label: 'View Announcements',
          path: '/announcements'
        });

        return { response: announcementResponse, actions };

      case 'send_message':
        if (parameters.recipient && parameters.content) {
          const recipient = await User.findOne({
            $or: [
              { email: parameters.recipient },
              { 'profile.name': { $regex: parameters.recipient, $options: 'i' } }
            ]
          });

          if (recipient) {
            const newMessage = new Message({
              sender: user._id,
              recipient: recipient._id,
              content: parameters.content,
              timestamp: new Date()
            });
            await newMessage.save();

            return {
              response: `Message sent to ${recipient.profile.name} successfully!`,
              actions: []
            };
          } else {
            return {
              response: `Could not find user "${parameters.recipient}". Please check the name or email.`,
              actions: []
            };
          }
        }
        break;

      case 'apply_placement':
        if (parameters.placementId) {
          const placement = await Placement.findById(parameters.placementId);
          if (placement) {
            // Check if already applied
            const existingApplication = placement.applications.find(
              app => app.student.toString() === user._id.toString()
            );

            if (existingApplication) {
              return {
                response: `You have already applied for ${placement.companyName} - ${placement.role}.`,
                actions: []
              };
            }

            placement.applications.push({
              student: user._id,
              status: 'applied',
              appliedAt: new Date()
            });

            await placement.save();

            return {
              response: `Successfully applied for ${placement.companyName} - ${placement.role}!`,
              actions: []
            };
          }
        }
        break;

      case 'query_syllabus':
        const syllabusQuery = {};
        if (parameters.stream) syllabusQuery.stream = parameters.stream;
        if (parameters.year) syllabusQuery.year = parseInt(parameters.year);
        if (parameters.semester) syllabusQuery.semester = parseInt(parameters.semester);
        if (parameters.subject) {
          syllabusQuery['subjects.name'] = { $regex: parameters.subject, $options: 'i' };
        }

        const syllabi = await Syllabus.find(syllabusQuery).limit(3);

        if (syllabi.length === 0) {
          return {
            response: `I couldn't find syllabus information for the specified criteria. Available streams: Computer Engineering, Information Technology, Mechanical Engineering, Civil Engineering, Electrical Engineering, Electronics & Telecommunication.`,
            actions: []
          };
        }

        let syllabusResponse = `Here's the syllabus information:\n\n`;
        syllabi.forEach((syllabus, index) => {
          syllabusResponse += `${index + 1}. ${syllabus.stream} - Year ${syllabus.year}, Semester ${syllabus.semester}\n`;
          syllabusResponse += `   Subjects:\n`;
          syllabus.subjects.forEach(subject => {
            syllabusResponse += `   • ${subject.code}: ${subject.name} (${subject.credits} credits)\n`;
          });
          syllabusResponse += `\n`;
        });

        actions.push({
          type: 'navigate',
          label: 'View Detailed Syllabus',
          path: '/syllabus'
        });

        return { response: syllabusResponse, actions };

      case 'navigate':
        const navigationMap = {
          dashboard: '/dashboard',
          documents: '/documents',
          placements: '/placements',
          announcements: '/announcements',
          messages: '/messages',
          users: '/users'
        };

        const path = navigationMap[parameters.section] || '/dashboard';
        actions.push({
          type: 'navigate',
          label: `Go to ${parameters.section}`,
          path: path
        });

        return {
          response: `I'll help you navigate to the ${parameters.section} section.`,
          actions
        };

      default:
        return {
          response: `I'm here to help you with various tasks on the university portal. You can ask me about:

• Documents and syllabus information
• Placement opportunities
• Announcements and updates
• Sending messages
• Applying for placements
• General navigation

What would you like to do?`,
          actions: [
            { type: 'navigate', label: 'View Documents', path: '/documents' },
            { type: 'navigate', label: 'Check Placements', path: '/placements' },
            { type: 'navigate', label: 'View Announcements', path: '/announcements' }
          ]
        };
    }
  } catch (error) {
    console.error('Action execution error:', error);
    return {
      response: 'Sorry, I encountered an error while processing your request. Please try again.',
      actions: []
    };
  }

  return {
    response: 'I understand your request, but I need more specific information to help you.',
    actions: []
  };
};

// Send message endpoint
router.post('/send', auth, async (req, res) => {
  try {
    const { message } = req.body;
    const user = req.user;

    console.log('Chat request received:', message);

    // Extract intent from message
    let intentResult = { intent: 'general_help', parameters: {}, confidence: 0.5 };
    try {
      intentResult = await extractIntent(message, user);
      console.log('Intent extracted:', intentResult);
    } catch (intentError) {
      console.error('Intent extraction failed:', intentError);
    }

    // Execute the action
    let actionResult = {
      response: 'I understand your request, but I need more specific information to help you.',
      actions: []
    };
    try {
      actionResult = await executeAction(intentResult.intent, intentResult.parameters, user);
      console.log('Action executed successfully');
    } catch (actionError) {
      console.error('Action execution failed:', actionError);
      actionResult = {
        response: 'I encountered an error while processing your request, but I can still help with other tasks.',
        actions: [
          { type: 'navigate', label: 'View Documents', path: '/documents' },
          { type: 'navigate', label: 'Check Placements', path: '/placements' }
        ]
      };
    }

    // Generate conversational response using aiService (same Groq key as rest of app; always return something)
    let responseText = actionResult.response || 'I\'m here to help. What would you like to do?';
    try {
      const systemPrompt = 'You are a friendly university portal assistant. Reply in 1-3 short sentences. Be helpful and offer next steps.';
      const userPrompt = `User asked: "${message}"\nWe determined: intent=${intentResult.intent}, result=${actionResult.response}\n\nReply conversationally.`;
      const text = await aiService.generateText(userPrompt, { systemPrompt, temperature: 0.5, maxTokens: 300 });
      if (text && typeof text === 'string' && text.trim()) {
        responseText = text.trim();
      } else {
        responseText = responseText + (responseText.endsWith('?') ? ' ' : '. ') + 'How else can I help you?';
      }
    } catch (aiErr) {
      console.error('Chat AI response error:', aiErr?.message || aiErr);
      responseText = responseText + (responseText.endsWith('?') ? ' ' : '. ') + 'How else can I help you?';
    }

    res.json({
      response: responseText,
      actions: actionResult.actions || [],
      intent: intentResult.intent,
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(200).json({
      response: 'Sorry, I ran into an issue. Please try again or ask something else.',
      actions: [],
    });
  }
});

// Execute one MCP tool by name (shared by Groq and Claude flows)
async function executeMcpTool(baseUrl, authHeader, toolName, args) {
  const url = `${baseUrl}/api/mcp/${toolName}`;
  const res = await axios.post(url, args || {}, {
    headers: { 'Content-Type': 'application/json', Authorization: authHeader },
    timeout: 30000,
  });
  const data = res.data;
  if (typeof data === 'string') return data;
  if (data.message) return data.message;
  if (data.status) return data.status;
  if (data.lists) {
    if (data.lists.length === 0) return 'No student lists from company emails yet. The user can paste an email or upload a CSV in "Received a company list?" above, then ask again.';
    return JSON.stringify(data.lists);
  }
  if (data.students) {
    if (data.students.length === 0) return 'No students match the filter. Try a different branch or name letter.';
    return data.summary || JSON.stringify(data.students);
  }
  if (data._id) return `Success. Question paper ID: ${data._id}. You can say "approved, email it to exam dept" to send it.`;
  return JSON.stringify(data);
}

/**
 * AI Actions endpoint: natural language -> tool calling -> MCP execution.
 * Uses Claude API if ANTHROPIC_API_KEY is set, else Groq. All tools (MCP) work the same.
 */
router.post('/action', auth, async (req, res) => {
  try {
    const allowedRoles = ['placement_officer', 'admin', 'teacher', 'faculty'];
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        response: 'Only placement officers, faculty, or admins can use AI actions. Use the regular chat for other help.',
        actions: [],
      });
    }

    const { message, messages: conversationHistory } = req.body;
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ response: 'Please provide a message.', actions: [] });
    }
    // Build message list for LLM: optional history + current user message
    const history = Array.isArray(conversationHistory) ? conversationHistory : [];
    const userMessage = { role: 'user', content: message };
    const messagesForApi = history.length ? [...history, userMessage] : [userMessage];

    const useClaude = !!ANTHROPIC_API_KEY;
    const useOpenAI = !!OPENAI_API_KEY;
    const useGroq = !!GROQ_API_KEY;
    if (useOpenAI) console.log('[Chat] Using OpenAI for AI actions');
    else if (useGroq) console.log('[Chat] Using Groq for AI actions');
    if (!useClaude && !useOpenAI && !useGroq) {
      return res.status(503).json({
        response: 'AI actions are not configured. Set ANTHROPIC_API_KEY, OPENAI_API_KEY, or GROQ_API_KEY in backend .env.',
        actions: [],
      });
    }

    const host = req.get('host') || `localhost:${process.env.PORT || 5000}`;
    const protocol = req.get('x-forwarded-proto') || req.protocol || 'http';
    const baseUrl = process.env.API_BASE_URL || `${protocol}://${host}`;
    const authHeader = req.headers.authorization;

    // RAG-style: fetch current system data so you can answer any question from it
    let systemDataBlob = '';
    try {
      systemDataBlob = await getSystemDataContext(req.user.role);
    } catch (e) {
      console.error('Failed to fetch chat context:', e);
    }

    const systemPrompt = `You are an AI assistant for placement officers, teachers, and admins.

--- Current system data (use this to answer factual questions; format answers clearly) ---
${systemDataBlob}
--- End system data ---

Use the data above to answer questions about students, companies, placements, branches, counts, names, etc. If the user asks for a filtered list (e.g. "students starting with A", "students from Machine Learning") and the exact list is not in the data above, use the list_students tool with namePrefix or branch. For actions (send email, generate question paper, etc.) use the appropriate tool.

GENERAL: (0) get_student_count – "how many students". (0b) get_company_count – "how many companies". (0c) list_students – when they ask to list/show students, filter by name (e.g. "starting with A" → namePrefix: "A"), or by branch (e.g. "Machine learning background" → branch: "Machine Learning"). Use namePrefix and/or branch as needed. Returns actual students from the database.

PLACEMENT OFFICER: (1) get_ingested_student_lists – only for lists pasted/uploaded from company emails (not the main student DB). (2) send_email_to_student_list – for those pasted lists. (3) send_selection_emails_to_company – send selection emails for a company by name. (3b) get_applied_students_for_company – when they ask to send applied students data to company HR; tell them to use Placements > Export for company (CSV). (3c) email_student_list – when they say "email the list of students of [branch/department] to [email]" or "mail it to X": use to=recipient email, branch=e.g. Electronics (or namePrefix). This extracts from our data and sends the list to that email in one step.

TEACHER: (4) generate_question_paper_from_library – when they say "prepare a question paper", "create medium level paper for [subject], [marks]", use subject, difficulty (easy/medium/hard), totalMarks, duration. Reply with the question paper ID. (5) send_question_paper_to_exam_dept – when they say "approved, email it to exam dept" or "send this paper to examination department", use the questionPaperId from the previous generation in this conversation.

EMAIL (like EmailAgent): (6) draft_email – when they say "I want to mail to X about Y" or "draft an email to X about Y", use prompt with their words. (7) send_email – when they say "send that email" (use to, subject, body from previous draft) or "send email to X subject Y body Z".

Use the right tool based on the user's message and conversation context. If no tool fits, respond helpfully and list what you can do.`;

    if (useClaude) {
      // --- Claude API flow ---
      const anthropicHeaders = {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      };
      let claudeRes = await axios.post(
        ANTHROPIC_API_URL,
        {
          model: process.env.CLAUDE_MODEL || 'claude-sonnet-4-5-20250929',
          max_tokens: 1024,
          system: systemPrompt,
          messages: messagesForApi,
          tools: CLAUDE_PLACEMENT_TOOLS,
          tool_choice: { type: 'auto' },
        },
        { headers: anthropicHeaders, timeout: 60000 }
      );

      const content = claudeRes.data.content || [];
      const toolUseBlocks = content.filter(b => b.type === 'tool_use');

      if (toolUseBlocks.length > 0) {
        const toolResults = [];
        for (const block of toolUseBlocks) {
          const input = block.input || {};
          let summary;
          try {
            summary = await executeMcpTool(baseUrl, authHeader, block.name, input);
          } catch (err) {
            const data = err.response && err.response.data;
            summary = (data && data.message) || err.message || 'Request failed';
          }
          toolResults.push({ type: 'tool_result', tool_use_id: block.id, content: String(summary) });
        }

        const followUpMessages = [
          { role: 'assistant', content },
          { role: 'user', content: toolResults },
        ];
        claudeRes = await axios.post(
          ANTHROPIC_API_URL,
          {
            model: process.env.CLAUDE_MODEL || 'claude-sonnet-4-5-20250929',
            max_tokens: 1024,
            system: systemPrompt,
            messages: followUpMessages,
            tools: CLAUDE_PLACEMENT_TOOLS,
            tool_choice: { type: 'auto' },
          },
          { headers: anthropicHeaders, timeout: 60000 }
        );
      }

      const textBlocks = (claudeRes.data.content || []).filter(b => b.type === 'text');
      const responseText = textBlocks.map(b => b.text).join('').trim() || 'Done.';
      return res.json({ response: responseText, actions: [] });
    }

    // --- OpenAI or Groq flow (OpenAI-compatible API) ---
    const openAiMessages = [{ role: 'system', content: systemPrompt }, ...messagesForApi];
    const apiUrl = useOpenAI ? OPENAI_API_URL : GROQ_API_URL;
    const apiKey = useOpenAI ? OPENAI_API_KEY : GROQ_API_KEY;
    const model = useOpenAI ? (process.env.OPENAI_MODEL || 'gpt-4o-mini') : 'llama-3.3-70b-versatile';
    const response = await axios.post(
      apiUrl,
      {
        model,
        messages: openAiMessages,
        tools: PLACEMENT_ACTION_TOOLS,
        tool_choice: 'auto',
        max_tokens: 1024,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        timeout: 60000,
      }
    );

    const choice = response.data.choices && response.data.choices[0];
    if (!choice || !choice.message) {
      return res.json({
        response: 'I couldn\'t process that. Try: "Send selection emails to students selected in Google."',
        actions: [],
      });
    }

    const msg = choice.message;
    const toolCalls = msg.tool_calls;

    if (toolCalls && toolCalls.length > 0) {
      const results = [];
      for (const tc of toolCalls) {
        if (!tc.function) continue;
        let args = {};
        try {
          args = typeof tc.function.arguments === 'string' ? JSON.parse(tc.function.arguments) : (tc.function.arguments || {});
        } catch (e) {
          results.push({ tool: tc.function.name, error: 'Invalid arguments' });
          continue;
        }
        try {
          const summary = await executeMcpTool(baseUrl, authHeader, tc.function.name, args);
          results.push({ tool: tc.function.name, summary });
        } catch (err) {
          const data = err.response && err.response.data;
          const errMsg = (data && data.message) || err.message || 'Request failed';
          results.push({ tool: tc.function.name, error: errMsg });
        }
      }
      const summary = results
        .map(r => r.summary || (r.error ? `Error: ${r.error}` : ''))
        .filter(Boolean)
        .join('\n');
      return res.json({ response: summary || 'Done.', actions: [], toolResults: results });
    }

    const text = (msg.content && msg.content.trim()) || 'I can help with: (Placement) show list of students from mail, send congrats to the list, send selection emails for a company. (Teacher) prepare a question paper for a subject/marks, email it to exam dept. What would you like to do?';
    return res.json({ response: text, actions: [] });
  } catch (error) {
    console.error('Chat action error:', error);
    let msg = error.message || 'Please try again.';
    if (error.response && error.response.data) {
      const d = error.response.data;
      msg = d.error?.message || d.message || d.response || (typeof d.error === 'string' ? d.error : msg);
    }
    res.status(error.response && error.response.status ? error.response.status : 500).json({
      response: `Sorry, something went wrong: ${msg}`,
      actions: [],
    });
  }
});

module.exports = router;