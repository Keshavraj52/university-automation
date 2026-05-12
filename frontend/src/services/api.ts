import axios from 'axios';
import type { User, Document, Placement, Announcement, Message } from '../types';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const authAPI = {
  login: (email: string, password: string) => api.post('/auth/login', { email, password }),
  register: (data: Record<string, unknown>) => api.post('/auth/register', data),
  getProfile: () => api.get('/auth/profile'),
};

// Users (POD: bulk student upload)
export const usersAPI = {
  getAll: () => api.get<User[]>('/users'),
  getById: (id: string) => api.get<User>(`/users/${id}`),
  update: (id: string, data: Partial<User>) => api.put(`/users/${id}`, data),
  deactivate: (id: string) => api.delete(`/users/${id}`),
  uploadResume: (file: File) => {
    const form = new FormData();
    form.append('resume', file);
    return api.post<User>('/users/me/resume', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  uploadPhoto: (file: File) => {
    const form = new FormData();
    form.append('photo', file);
    return api.post<User>('/users/me/photo', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  bulkStudents: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post<{ message: string; created: number; updated: number; errors: unknown[] }>('/users/bulk-students', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  bulkStudentsJson: (students: Record<string, unknown>[]) =>
    api.post<{ message: string; created: number; updated: number; errors: unknown[] }>('/users/bulk-students', { students }, { headers: { 'Content-Type': 'application/json' } }),
};

// Documents
export const documentsAPI = {
  getAll: (params?: Record<string, unknown>) => api.get<Document[]>('/documents', { params }),
  getById: (id: string) => api.get<Document>(`/documents/${id}`),
  upload: (formData: FormData) => api.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  update: (id: string, data: Partial<Document>) => api.put(`/documents/${id}`, data),
};

// Placements (POD: eligibleOnly for students, checkEligibility, round + offerDetails update)
export interface PlacementWithMatch extends Placement {
  matchPercent?: number;
  matchedKeywords?: string[];
  missingKeywords?: string[];
}

export interface CompanyFitAnalysisResponse {
  placementId: string;
  companyName: string;
  role: string;
  matchPercent: number;
  skillsYouHave: string[];
  skillsYouNeed: string[];
  resumeSuggestions: string[];
  resources: {
    youtubeChannels: Array<{ name: string; description?: string; urlHint?: string }>;
    books: Array<{ title: string; author?: string; why?: string }>;
    other: Array<{ name: string; type?: string; why?: string }>;
  };
  interviewExperiences: InterviewExperienceType[];
}
export const placementsAPI = {
  getAll: (params?: { eligibleOnly?: 'true' }) => api.get<Placement[]>('/placements', { params }),
  /** Students only: placements with keyword match % for current user */
  getMatchScores: () => api.get<PlacementWithMatch[]>('/placements/match-scores'),
  /** Full fit analysis: skills you have/need, resume suggestions, resources (YouTube, books). */
  getFitAnalysis: (placementId: string) =>
    api.post<CompanyFitAnalysisResponse>(`/placements/${placementId}/fit-analysis`),
  getById: (id: string) => api.get<Placement>(`/placements/${id}`),
  /** TPO: download CSV of applied students for a company (for sending to company HR). */
  exportForCompany: (companyName: string) =>
    api.get<Blob>(`/placements/export/for-company`, { params: { companyName }, responseType: 'blob' }),
  create: (data: Omit<Placement, '_id' | 'createdAt' | 'updatedAt' | 'createdBy' | 'status' | 'applications'>) => api.post('/placements', data),
  /** Apply for placement; optional resume file (or uses profile resume). */
  apply: (id: string, resumeFile?: File) => {
    if (resumeFile) {
      const form = new FormData();
      form.append('resume', resumeFile);
      return api.post(`/placements/${id}/apply`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
    }
    return api.post(`/placements/${id}/apply`);
  },
  updateApplication: (id: string, appId: string, payload: { status?: string; offerDetails?: Record<string, unknown>; roundType?: string }) =>
    api.put(`/placements/${id}/applications/${appId}`, payload),
  getEligible: (id: string) => api.get<{ eligibleCount: number; students: unknown[] }>(`/placements/${id}/eligible`),
  checkEligibility: (id: string) => api.get<{ eligible: boolean; reasons: string[] }>(`/placements/${id}/check-eligibility`),
};

// Interview experiences (for Interview Prep – company-specific experiences from data)
export interface InterviewExperienceType {
  _id: string;
  companyName: string;
  role?: string;
  location?: string;
  experienceLevel?: string;
  interviewDate: string;
  outcome?: string;
  numRounds?: number;
  roundsDetail?: string;
  preparationMonths?: number;
  leetcodeSolved?: number;
  preparationResources?: string[];
  difficulty?: string;
  rating?: number;
  tipsAndLearnings?: string;
  source?: string;
}
export const interviewExperiencesAPI = {
  getByCompany: (companyName: string) =>
    api.get<InterviewExperienceType[]>('/interview-experiences', { params: { companyName } }),
};

// Announcements
export const announcementsAPI = {
  getAll: () => api.get<Announcement[]>('/announcements'),
  create: (data: Omit<Announcement, '_id' | 'createdAt' | 'updatedAt'>) => api.post('/announcements', data),
  update: (id: string, data: Partial<Announcement>) => api.put(`/announcements/${id}`, data),
  delete: (id: string) => api.delete(`/announcements/${id}`),
};

// Messages
export const messagesAPI = {
  getAll: () => api.get<Message[]>('/messages'),
  getSent: () => api.get<Message[]>('/messages/sent'),
  send: (data: Record<string, unknown>) => api.post('/messages', data),
};

// Notifications (e.g. "You received a new company list")
export interface NotificationType {
  _id: string;
  type: string;
  title: string;
  body: string;
  refId?: string;
  read: boolean;
  createdAt: string;
}
export const notificationsAPI = {
  getAll: (unreadOnly?: boolean) =>
    api.get<NotificationType[]>('/notifications', { params: unreadOnly ? { unreadOnly: 'true' } : {} }),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
};

// Ingested student lists (placement: paste/upload company list)
export const ingestedListsAPI = {
  create: (rawContent: string, companyName?: string) =>
    api.post('/ingested-lists', { rawContent, companyName }),
  upload: (file: File, companyName?: string) => {
    const form = new FormData();
    form.append('file', file);
    if (companyName) form.append('companyName', companyName);
    return api.post('/ingested-lists/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  getAll: () => api.get('/ingested-lists'),
};

// Chat
export const chatAPI = {
  send: (message: string) => api.post('/chat/send', { message }),
  /** AI actions: natural language -> tool calling -> MCP. Pass conversation history for multi-turn (e.g. "approved, email it"). */
  action: (message: string, messages?: { role: 'user' | 'assistant'; content: string }[]) =>
    api.post<{ response: string; actions?: unknown[]; toolResults?: unknown[] }>('/chat/action', { message, messages }),
};

// Syllabus
export const syllabusAPI = {
  getAll: () => api.get('/syllabus'),
  getById: (id: string) => api.get(`/syllabus/${id}`),
  create: (data: Record<string, unknown>) => api.post('/syllabus', data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/syllabus/${id}`, data),
  delete: (id: string) => api.delete(`/syllabus/${id}`),
};

// RAG (source: general | resume | syllabus | notes)
export const ragAPI = {
  ask: (question: string, filters?: Record<string, unknown>, source?: 'general' | 'resume' | 'syllabus' | 'notes') =>
    api.post('/rag/ask', { question, filters: filters || {}, source: source || 'general' }),
};

// MCP Functions
export const mcpAPI = {
  // Student Functions
  getStudentProfile: (studentId?: string) => api.post('/mcp/get_student_profile', { studentId }),
  getPlacementOpportunities: (filters?: Record<string, unknown>) => 
    api.post('/mcp/get_placement_opportunities', { filters }),
  analyzeStudentCompanyFit: (studentId: string, companyId: string) =>
    api.post('/mcp/analyze_student_company_fit', { studentId, companyId }),
  getSkillRecommendations: (studentId?: string, targetRole?: string) =>
    api.post('/mcp/get_skill_recommendations', { studentId, targetRole }),
  scheduleInterviewPrep: (studentId: string, companyId: string) =>
    api.post('/mcp/schedule_interview_prep', { studentId, companyId }),
  trackApplicationStatus: (studentId?: string) =>
    api.post('/mcp/track_application_status', { studentId }),
  getPersonalizedLearningPath: (studentId?: string, skillGap?: Record<string, unknown>, targetRole?: string) =>
    api.post('/mcp/get_personalized_learning_path', { studentId, skillGap, targetRole }),

  // Faculty Functions
  searchResearchPapers: (query: string, yearRange?: { start: number; end?: number }, citationsMin?: number) =>
    api.post('/mcp/search_research_papers', { query, yearRange, citationsMin }),
  generateQuestionPaper: (formData: FormData) =>
    api.post('/mcp/generate_question_paper', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  /** List question papers (for dashboard) */
  getQuestionPapers: () => api.get<{ _id: string; title: string; subject: string; totalMarks: number; duration: number; generatedAt: string }[]>('/mcp/question-papers'),
  /** Export question paper as HTML (download / print to PDF) */
  exportQuestionPaper: (id: string) =>
    api.get(`/mcp/question-paper/${id}/export`, { responseType: 'blob' }),
  evaluateAnswerSheets: (formData: FormData) =>
    api.post('/mcp/evaluate_answer_sheets', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  findCollaborationOpportunities: (researchArea: string, location?: string) =>
    api.post('/mcp/find_collaboration_opportunities', { researchArea, location }),
  createCourseContent: (syllabus: Record<string, unknown>, learningOutcomes: string[]) =>
    api.post('/mcp/create_course_content', { syllabus, learningOutcomes }),
  sendWhatsAppNotifications: (recipients: string[], messageType: string, content: Record<string, unknown>) =>
    api.post('/mcp/send_whatsapp_notifications', { recipients, messageType, content }),
  analyzeStudentPerformance: (classId: string, assessmentType?: string) =>
    api.post('/mcp/analyze_student_performance', { classId, assessmentType }),
  uploadCourseMaterials: (formData: FormData) =>
    api.post('/mcp/upload_course_materials', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  trackGrantOpportunities: (researchArea: string) =>
    api.post('/mcp/track_grant_opportunities', { researchArea }),

  // Placement Officer Functions
  bulkApplicationManagement: (companyId: string, studentFilters: Record<string, unknown>) =>
    api.post('/mcp/bulk_application_management', { companyId, studentFilters }),
  scheduleInterviewRounds: (companyId: string, studentList: string[], timeSlots: Record<string, unknown>[]) =>
    api.post('/mcp/schedule_interview_rounds', { companyId, studentList, timeSlots }),
  sendAutomatedReminders: (eventType: string, recipients: string[], channel: string) =>
    api.post('/mcp/send_automated_reminders', { eventType, recipients, channel }),
  sendSelectionEmailsToCompany: (companyName: string, channel?: 'email' | 'whatsapp' | 'all', customMessage?: string) =>
    api.post('/mcp/send_selection_emails_to_company', { companyName, channel: channel || 'email', customMessage }),
  trackPlacementPipeline: (filters?: Record<string, unknown>) =>
    api.post('/mcp/track_placement_pipeline', { filters }),
  generatePlacementReports: (department?: string, timePeriod?: { start: string; end: string }) =>
    api.post('/mcp/generate_placement_reports', { department, timePeriod }),
  manageCompanyCommunications: (companyId: string, messageTemplate: Record<string, unknown>) =>
    api.post('/mcp/manage_company_communications', { companyId, messageTemplate }),
  filterEligibleStudents: (companyCriteria: Record<string, unknown>) =>
    api.post('/mcp/filter_eligible_students', { companyCriteria }),
  handleInterviewConflicts: (studentId: string, companySchedules: Record<string, unknown>[]) =>
    api.post('/mcp/handle_interview_conflicts', { studentId, companySchedules }),
  exportPlacementData: (format: 'json' | 'csv', filters?: Record<string, unknown>) =>
    api.post('/mcp/export_placement_data', { format, filters }),

  // Admin Functions
  getInstitutionalAnalytics: (metrics?: string[], timePeriod?: { start: string; end: string }) =>
    api.post('/mcp/get_institutional_analytics', { metrics, timePeriod }),
  generateComplianceReports: (accreditationBody: string) =>
    api.post('/mcp/generate_compliance_reports', { accreditationBody }),
  analyzeDepartmentPerformance: (departmentId: string) =>
    api.post('/mcp/analyze_department_performance', { departmentId }),
  resourceAllocationOptimization: (budgetConstraints?: Record<string, unknown>, timePeriod?: { start: string; end: string }) =>
    api.post('/mcp/resource_allocation_optimization', { budgetConstraints, timePeriod }),
};

export default api;