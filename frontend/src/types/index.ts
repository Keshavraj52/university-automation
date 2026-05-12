export interface User {
  _id: string;
  email: string;
  role: 'student' | 'teacher' | 'faculty' | 'placement_officer' | 'admin';
  profile: {
    name: string;
    phone?: string;
    address?: string;
    enrollmentNumber?: string;
    branch?: string;
    department?: string;
    year?: number;
    section?: string;
    cgpa?: number;
    backlogs?: number;
    attendance?: number;
    tenthPercent?: number;
    twelfthPercent?: number;
    semesterGrades?: Array<{ semester: number; gpa?: number; cgpa?: number }>;
    resumeUrl?: string;
    internships?: Array<{
      company: string;
      role: string;
      duration: string;
      description?: string;
    }>;
    certifications?: Array<{
      name: string;
      issuer: string;
      date?: string;
      url?: string;
    }>;
    skills?: Array<{
      name: string;
      proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert';
      verified?: boolean;
    }>;
    projects?: Array<{
      title: string;
      description: string;
      technologies?: string[];
      githubUrl?: string;
      liveUrl?: string;
    }>;
    subjectsHandled?: string[];
    researchInterests?: string[];
    designation?: string;
    whatsappNumber?: string;
  };
  preferences?: {
    notificationEmail?: boolean;
    notificationWhatsApp?: boolean;
    notificationSMS?: boolean;
    preferredLocation?: string[];
    salaryExpectations?: {
      min: number;
      max: number;
      currency?: string;
    };
  };
  isActive: boolean;
}

export interface Company {
  _id: string;
  name: string;
  industry?: string;
  website?: string;
  location?: string;
  description?: string;
  contactPerson?: {
    name: string;
    email: string;
    phone: string;
    designation: string;
  };
  hiringPatterns?: {
    preferredBranches?: string[];
    typicalCGPA?: number;
    commonSkills?: string[];
    interviewProcess?: Array<{
      round: string;
      description: string;
      duration: number;
    }>;
  };
  salaryRange?: {
    min: number;
    max: number;
    currency: string;
  };
  isActive: boolean;
}

export interface Application {
  _id: string;
  student: string | User;
  placement: string | Placement;
  company?: string | Company;
  status: 'applied' | 'shortlisted' | 'aptitude_test' | 'technical_round' | 'hr_round' | 'offer_extended' | 'accepted' | 'rejected' | 'withdrawn';
  fitScore?: number;
  rounds?: Array<{
    roundType: string;
    scheduledDate?: string;
    actualDate?: string;
    status: 'scheduled' | 'completed' | 'passed' | 'failed' | 'cancelled';
    feedback?: string;
    interviewer?: string;
    score?: number;
    notes?: string;
  }>;
  appliedAt: string;
  updatedAt: string;
}

export interface Document {
  _id: string;
  title: string;
  description?: string;
  filePath: string;
  fileName: string;
  fileType: string;
  size: number;
  metadata: {
    department?: string;
    semester?: number;
    subject?: string;
    year?: number;
    type?: string;
    visibility?: 'public' | 'students' | 'teachers' | 'admins' | 'private';
    category?: 'personal' | 'academic';
    subType?: string;
  };
  uploader: User;
  createdAt: string;
}

export interface Placement {
  _id: string;
  companyName: string;
  role: string;
  package: string;
  location?: string;
  jobDescription?: string;
  eligibilityCriteria: {
    cgpa?: number;
    backlogs?: number;
    branches?: string[];
    tenthPercent?: number;
    twelfthPercent?: number;
    attendanceMin?: number;
    skillsRequired?: string[];
  };
  applicationDeadline?: string;
  testDate?: string;
  interviewDate?: string;
  interviewRounds?: Array<{ name: string; type: string; scheduledDate?: string }>;
  status: 'upcoming' | 'active' | 'closed';
  applications: {
    student: User;
    status: 'applied' | 'shortlisted' | 'aptitude_test' | 'technical_round' | 'hr_round' | 'offer_extended' | 'rejected' | 'selected';
    appliedAt: string;
    roundUpdates?: Array<{ roundType: string; status: string; updatedAt: string }>;
  }[];
  createdBy: User;
}

export interface Announcement {
  _id: string;
  title: string;
  body: string;
  targetGroups: string[];
  attachments?: { fileName: string; filePath: string }[];
  createdBy: User;
  startDate: string;
  endDate?: string;
  isActive: boolean;
}

export interface Message {
  _id: string;
  sender: User;
  recipients: User[];
  subject?: string;
  body: string;
  channels: string[];
  sentAt: string;
}

export interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

export interface Syllabus {
  _id: string;
  stream: string;
  year: number;
  semester: number;
  academicYear: string;
  totalCredits: number;
  subjects: {
    code: string;
    name: string;
    type: 'Theory' | 'Practical' | 'Project' | 'Audit';
    credits: number;
    syllabus?: {
      units?: {
        title: string;
        hours: number;
        topics?: string[];
      }[];
      textbooks?: string[];
      referenceBooks?: string[];
      prerequisites?: string[];
    };
  }[];
}