# Multi-Stakeholder Academic Intelligence Platform

A comprehensive academic intelligence platform that integrates AI, MCP servers, RAG capabilities, and multi-channel communication to solve fragmented academic workflows for students, faculty, placement officers, and administrators.

## 🎯 Features

### For Students
- **Personalized Company-Student Fit Analysis**: AI-powered matching between student profiles and company requirements
- **Skill Gap Identification**: Identify missing skills and get personalized recommendations
- **Interview Schedule Tracking**: Track all interview schedules in one place
- **Automated Interview Preparation**: Get company-specific preparation guides and practice problems
- **Application Status Tracking**: Real-time tracking of application status across all companies
- **Personalized Learning Paths**: Step-by-step roadmap to bridge skill gaps

### For Faculty
- **Smart Literature Review**: Search research papers from Google Scholar with AI summarization
- **Question Paper Generation**: AI-powered question paper creation from textbooks and previous papers
- **Automated Answer Sheet Evaluation**: OCR + NLP-based evaluation of handwritten answer sheets
- **Research Collaboration Finder**: Find researchers with similar interests globally
- **Grant Opportunity Tracking**: Automated alerts for funding opportunities
- **WhatsApp Notifications**: Instant communication with students via WhatsApp Business API
- **Student Performance Analytics**: Comprehensive analytics and insights

### For Placement Officers
- **Bulk Application Management**: Manage 500+ student applications efficiently
- **Interview Scheduling Optimizer**: Automatic conflict resolution and optimal scheduling
- **Mass Communication System**: Send WhatsApp + Email notifications simultaneously
- **Application Tracking System (ATS)**: Real-time status tracking through the placement pipeline
- **Automated Follow-ups**: Smart reminders for students and companies
- **Comprehensive Analytics**: Placement reports, success rates, and department-wise insights

### For Administrators
- **Institutional Analytics Dashboard**: Cross-department insights and performance metrics
- **Compliance Report Generation**: Automated reports for accreditation bodies
- **Department Performance Analysis**: Detailed performance metrics by department
- **Resource Allocation Optimization**: Data-driven resource allocation recommendations
- **Strategic Insights**: Predictive analytics and recommendations

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│         Frontend (React + TypeScript + Material-UI)        │
│  Student App │ Faculty Portal │ Placement Dashboard │ Admin│
└─────────────────────┬───────────────────────────────────────┘
                      │ REST API
┌─────────────────────▼───────────────────────────────────────┐
│              Backend (Node.js + Express)                    │
│                   MCP Server Core                           │
├─────────────────────────────────────────────────────────────┤
│  Academic APIs     │  Research APIs     │  Communication    │
│  - Grade Systems   │  - Google Scholar  │  - WhatsApp API   │
│  - Attendance      │  - ArXiv           │  - Email (SMTP)   │
│  - Course Data     │  - Paper Indexing  │  - SMS Gateway    │
├─────────────────────────────────────────────────────────────┤
│  Placement APIs    │  Industry APIs     │  Analytics APIs   │
│  - Job Portals     │  - Company DBs     │  - Performance    │
│  - Interview Sched │  - Salary Data     │  - Predictive ML  │
│  - ATS System      │  - Skill Trends    │  - Reporting      │
├─────────────────────────────────────────────────────────────┤
│         AI & RAG Engine (Groq API Powered)                 │
│  - Question Generation  │  - Answer Evaluation             │
│  - Research Summarization│ - Skill Matching                │
│  - Interview Prep      │  - Document Search (RAG)          │
└─────────────────────────────────────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────────────┐
│                  Data Layer (MongoDB)                       │
│  Users │ Students │ Faculty │ Companies │ Documents │       │
│  Applications │ Schedules │ Analytics │ Messages             │
└─────────────────────────────────────────────────────────────┘
```

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js (v16+)
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **AI/LLM**: Groq API (Mixtral-8x7b-32768 / Llama3-70b-8192)
- **OCR**: EasyOCR (Python) / Tesseract.js (Node.js) - Mock for MVP
- **Research**: Google Scholar API (SearchAPI.io)
- **Communication**: 
  - WhatsApp Business API (Interakt.ai)
  - Nodemailer (SMTP)
  - SMS (Mock for MVP)

### Frontend
- **Framework**: React 19 with TypeScript
- **UI Library**: Material-UI (MUI)
- **Routing**: React Router v7
- **State Management**: React Context API
- **Build Tool**: Vite

### Authentication
- JWT tokens with bcrypt password hashing

## 📋 Prerequisites

- **Node.js** v16 or higher
- **MongoDB** (local or cloud instance)
- **Git**
- **API Keys**:
  - Groq API key (get from https://console.groq.com)
  - WhatsApp Business API credentials (optional, mock available)
  - Google Scholar API key (optional, mock available)
  - Email SMTP credentials (Gmail or SendGrid)

## 🚀 Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd university
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the `backend` directory:

```env
# Database
MONGODB_URI=mongodb://localhost:27017/university

# JWT Secret
JWT_SECRET=your_jwt_secret_here_change_in_production

# Server
PORT=5000

# Groq API (Required for AI features)
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=mixtral-8x7b-32768

# WhatsApp Business API (Optional - mock available)
WHATSAPP_API_KEY=your_whatsapp_api_key
WHATSAPP_API_URL=https://api.interakt.ai/v1/public
WHATSAPP_PHONE_ID=your_phone_id

# Email Configuration (Optional - mock available)
EMAIL_SERVICE=gmail
EMAIL_USER=your_email@gmail.com
EMAIL_APP_PASSWORD=your_app_password
EMAIL_FROM=noreply@university.edu

# Alternative SMTP Configuration
# SMTP_HOST=smtp.gmail.com
# SMTP_PORT=587
# SMTP_SECURE=false
# SMTP_USER=your_email@gmail.com
# SMTP_PASSWORD=your_password

# Google Scholar API (Optional - mock available)
SEARCHAPI_KEY=your_searchapi_key
# or
SCHOLAR_API_KEY=your_scholar_api_key

# OCR Engine (default: mock)
OCR_ENGINE=mock
# Options: mock, tesseract, easyocr

# SMS (Mock for MVP)
SMS_ENABLED=false
```

**Get Groq API Key:**
1. Visit https://console.groq.com
2. Sign up or log in
3. Navigate to API Keys section
4. Create a new API key
5. Copy and paste into `.env` file

**Get Gmail App Password (for email):**
1. Enable 2-Step Verification on your Google Account
2. Go to Google Account settings > Security
3. Under "2-Step Verification", click "App passwords"
4. Generate a new app password for "Mail"
5. Use this password in `EMAIL_APP_PASSWORD`

### 3. Seed Sample Data

```bash
npm run seed
```

This will create:
- 1 admin user
- 1 placement officer
- 2 faculty members
- 50 students with varied profiles
- 5 companies (Microsoft, Google, Amazon, TCS, Infosys)
- 5 placement drives
- 20+ applications
- Sample skills, research papers, grants, announcements

**Default Login Credentials:**
- Admin: `admin@university.edu` / `password`
- Placement Officer: `placement@university.edu` / `password`
- Faculty: `faculty1@university.edu` / `password`
- Students: `student1@university.edu` to `student50@university.edu` / `password`

### 4. Start Backend Server

```bash
npm run dev
```

The backend will run on `http://localhost:5000`

### 5. Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
```

Create a `.env` file in the `frontend` directory:

```env
VITE_API_URL=http://localhost:5000/api
```

### 6. Start Frontend Development Server

```bash
npm run dev
```

The frontend will run on `http://localhost:5173` (or another port if 5173 is busy)

### 7. Claude Desktop (optional)

To use **Claude Desktop** with your platform’s tools (e.g. “Send selection emails to Google”), set up the included MCP server and add it to Claude Desktop’s config. See **[docs/CLAUDE_DESKTOP_MCP.md](docs/CLAUDE_DESKTOP_MCP.md)** for step-by-step setup (backend `MCP_API_KEY`, mcp-server `.env`, and `claude_desktop_config.json`).

## 📚 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Authentication

All MCP endpoints require authentication via JWT token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

### Key Endpoints

#### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Register
- `GET /api/auth/profile` - Get current user profile

#### MCP Functions (All require authentication)

**Student Functions:**
- `POST /api/mcp/get_student_profile` - Get student profile
- `POST /api/mcp/get_placement_opportunities` - Get placement opportunities with filters
- `POST /api/mcp/analyze_student_company_fit` - Analyze student-company fit
- `POST /api/mcp/get_skill_recommendations` - Get skill recommendations
- `POST /api/mcp/schedule_interview_prep` - Get interview preparation guide
- `POST /api/mcp/track_application_status` - Track application status
- `POST /api/mcp/get_personalized_learning_path` - Get personalized learning path

**Faculty Functions:**
- `POST /api/mcp/search_research_papers` - Search research papers
- `POST /api/mcp/generate_question_paper` - Generate question paper (multipart/form-data)
- `POST /api/mcp/evaluate_answer_sheets` - Evaluate answer sheets (multipart/form-data)
- `POST /api/mcp/find_collaboration_opportunities` - Find research collaborations
- `POST /api/mcp/create_course_content` - Create course content
- `POST /api/mcp/send_whatsapp_notifications` - Send WhatsApp notifications
- `POST /api/mcp/analyze_student_performance` - Analyze student performance
- `POST /api/mcp/upload_course_materials` - Upload course materials
- `POST /api/mcp/track_grant_opportunities` - Track grant opportunities

**Placement Officer Functions:**
- `POST /api/mcp/bulk_application_management` - Bulk application management
- `POST /api/mcp/schedule_interview_rounds` - Schedule interview rounds
- `POST /api/mcp/send_automated_reminders` - Send automated reminders
- `POST /api/mcp/track_placement_pipeline` - Track placement pipeline
- `POST /api/mcp/generate_placement_reports` - Generate placement reports
- `POST /api/mcp/manage_company_communications` - Manage company communications
- `POST /api/mcp/filter_eligible_students` - Filter eligible students
- `POST /api/mcp/handle_interview_conflicts` - Handle interview conflicts
- `POST /api/mcp/export_placement_data` - Export placement data

**Admin Functions:**
- `POST /api/mcp/get_institutional_analytics` - Get institutional analytics
- `POST /api/mcp/generate_compliance_reports` - Generate compliance reports
- `POST /api/mcp/analyze_department_performance` - Analyze department performance

For detailed API documentation, see [API_DOCS.md](./docs/API_DOCS.md)

## 🧪 Testing the System

### 1. Test Authentication

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@university.edu","password":"password"}'
```

### 2. Test MCP Function (requires token)

```bash
curl -X POST http://localhost:5000/api/mcp/get_student_profile \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your_token>" \
  -d '{"studentId":"<student_id>"}'
```

### 3. Test Question Paper Generation (requires faculty token)

```bash
curl -X POST http://localhost:5000/api/mcp/generate_question_paper \
  -H "Authorization: Bearer <faculty_token>" \
  -F "subject=Data Structures" \
  -F "difficulty={\"easy\":30,\"medium\":50,\"hard\":20}" \
  -F "totalMarks=100" \
  -F "duration=180" \
  -F "files=@/path/to/textbook.pdf"
```

## 🔧 Configuration

### OCR Service

By default, OCR uses mock mode for development. To enable real OCR:

1. **Tesseract.js (Node.js)**:
   ```bash
   npm install tesseract.js
   ```
   Set `OCR_ENGINE=tesseract` in `.env`

2. **EasyOCR (Python)**:
   Requires Python integration. Set `OCR_ENGINE=easyocr` in `.env`

### WhatsApp Business API

For production WhatsApp integration:

1. Sign up with Interakt.ai or similar BSP
2. Get API key and phone ID
3. Configure webhook for two-way messaging
4. Update `.env` with credentials

### Email Service

The system supports:
- Gmail (via App Password)
- SendGrid
- Custom SMTP servers

Configure in `.env` file.

## 📖 Demo Scenarios

### Scenario 1: Faculty - Generate Question Paper

1. Login as faculty (`faculty1@university.edu`)
2. Navigate to Question Paper Generator
3. Upload textbook PDF and previous year papers
4. Specify difficulty distribution and topic coverage
5. AI generates balanced question paper with solutions
6. Review and approve
7. Distribute via WhatsApp/Email

### Scenario 2: Placement Officer - Company Visit Management

1. Login as placement officer
2. Create new placement drive for Microsoft
3. Set eligibility criteria (CGPA ≥ 7.5, CSE/IT branches)
4. System automatically filters 150 eligible students
5. Send interview invitations via WhatsApp + Email
6. Schedule interview rounds with conflict resolution
7. Send automated reminders 24h and 2h before
8. Track application status in real-time
9. Generate post-interview reports

### Scenario 3: Student - Interview Preparation

1. Login as student
2. Select upcoming Google interview
3. AI analyzes:
   - Google's interview patterns
   - Student's weak areas
   - Company-specific requirements
4. Get personalized practice problems
5. Schedule mock interview
6. Receive preparation materials and tips
7. Get confidence boosting messages

## 🗂️ Project Structure

```
university/
├── backend/
│   ├── src/
│   │   ├── models/          # MongoDB schemas
│   │   │   ├── User.js
│   │   │   ├── Company.js
│   │   │   ├── Application.js
│   │   │   ├── Interview.js
│   │   │   ├── ResearchPaper.js
│   │   │   ├── QuestionPaper.js
│   │   │   ├── AnswerSheet.js
│   │   │   ├── Skill.js
│   │   │   └── Grant.js
│   │   ├── routes/          # API routes
│   │   │   ├── mcp.js       # MCP server functions
│   │   │   ├── auth.js
│   │   │   └── ...
│   │   ├── services/        # Business logic
│   │   │   ├── aiService.js      # Groq API integration
│   │   │   ├── ocrService.js     # OCR service
│   │   │   ├── scholarService.js # Google Scholar
│   │   │   └── communicationService.js # WhatsApp/Email
│   │   ├── middleware/
│   │   │   └── auth.js      # JWT authentication
│   │   └── utils/
│   ├── uploads/             # File uploads
│   ├── seed.js              # Seed data script
│   ├── index.js             # Server entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/           # Page components
│   │   ├── components/      # Reusable components
│   │   ├── contexts/        # React contexts
│   │   ├── services/        # API services
│   │   └── types/           # TypeScript types
│   └── package.json
├── docs/
│   ├── API_DOCS.md          # Detailed API documentation
│   └── MCP_TOOLS.md         # MCP functions reference
└── README.md
```

## 🔐 Security Notes

1. **Never commit `.env` files** - They contain sensitive credentials
2. **Change JWT_SECRET** in production
3. **Use strong passwords** in production
4. **Enable HTTPS** in production
5. **Rate limiting** should be implemented for production
6. **Input validation** is implemented but should be enhanced for production

## 🐛 Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running: `mongod` or check MongoDB service
- Verify `MONGODB_URI` in `.env`

### Groq API Errors
- Verify `GROQ_API_KEY` is correct
- Check API rate limits
- Ensure sufficient credits in Groq account

### File Upload Errors
- Ensure `uploads` directory exists with write permissions
- Check file size limits in multer configuration

### WhatsApp/Email Not Working
- Verify API credentials in `.env`
- Check mock mode is working first
- Review service logs for errors

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues and questions, please open an issue on GitHub.

## 🎉 Acknowledgments

- Groq for fast LLM inference
- Material-UI for beautiful components
- MongoDB for flexible data storage
- All open-source contributors

---
