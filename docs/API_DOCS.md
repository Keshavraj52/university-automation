# API Documentation

Complete API reference for the Multi-Stakeholder Academic Intelligence Platform.

## Base URL

```
http://localhost:5000/api
```

## Authentication

All MCP endpoints require JWT authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

Get a token by logging in:

```bash
POST /api/auth/login
{
  "email": "admin@university.edu",
  "password": "password"
}
```

Response:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "...",
    "email": "admin@university.edu",
    "role": "admin",
    "profile": { ... }
  }
}
```

## Authentication Endpoints

### POST /api/auth/login
Login and get JWT token.

**Request Body:**
```json
{
  "email": "user@university.edu",
  "password": "password"
}
```

**Response:**
```json
{
  "token": "jwt_token_here",
  "user": { ... }
}
```

### POST /api/auth/register
Register a new user.

**Request Body:**
```json
{
  "email": "user@university.edu",
  "password": "password",
  "role": "student",
  "profile": {
    "name": "John Doe",
    ...
  }
}
```

### GET /api/auth/profile
Get current user profile (requires authentication).

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "_id": "...",
  "email": "user@university.edu",
  "role": "student",
  "profile": { ... }
}
```

## MCP Functions

All MCP functions are POST endpoints under `/api/mcp/` and require authentication.

### Student Functions

#### POST /api/mcp/get_student_profile
Get student profile details.

**Request Body:**
```json
{
  "studentId": "student_id_here" // optional, uses current user if not provided
}
```

**Response:**
```json
{
  "_id": "...",
  "email": "student@university.edu",
  "role": "student",
  "profile": {
    "name": "John Doe",
    "enrollmentNumber": "CS2024001",
    "branch": "Computer Science",
    "cgpa": 8.5,
    "skills": [...],
    ...
  }
}
```

#### POST /api/mcp/get_placement_opportunities
Get placement opportunities with optional filters.

**Request Body:**
```json
{
  "filters": {
    "branch": "Computer Science",
    "cgpa": 7.5,
    "location": "Bangalore"
  }
}
```

**Response:**
```json
[
  {
    "_id": "...",
    "companyName": "Microsoft",
    "role": "Software Engineer",
    "package": "20 LPA",
    "location": "Bangalore",
    "eligibilityCriteria": {
      "cgpa": 7.5,
      "branches": ["Computer Science", "IT"]
    },
    ...
  }
]
```

#### POST /api/mcp/analyze_student_company_fit
Analyze compatibility between student and company.

**Request Body:**
```json
{
  "studentId": "student_id",
  "companyId": "company_id"
}
```

**Response:**
```json
{
  "studentId": "...",
  "companyId": "...",
  "companyName": "Microsoft",
  "fitScore": 85,
  "eligible": true,
  "skillMatch": 0.75,
  "strengths": ["Strong programming skills", "Good CGPA"],
  "gaps": ["System Design", "Database Systems"],
  "recommendations": [...],
  "confidence": 0.80,
  "detailedAnalysis": "..."
}
```

#### POST /api/mcp/get_skill_recommendations
Get skill recommendations for target role.

**Request Body:**
```json
{
  "studentId": "student_id",
  "targetRole": "Software Engineer"
}
```

**Response:**
```json
{
  "missingSkills": [...],
  "skillsToImprove": [...],
  "strongSkills": [...],
  "learningPath": [...],
  "recommendedResources": [...],
  "estimatedTime": "...",
  "priorityOrder": [...]
}
```

#### POST /api/mcp/schedule_interview_prep
Get interview preparation guide.

**Request Body:**
```json
{
  "studentId": "student_id",
  "companyId": "company_id"
}
```

**Response:**
```json
{
  "companyName": "Google",
  "preparationGuide": {
    "commonQuestions": [...],
    "practiceProblems": [...],
    "topicsToReview": [...],
    "mockInterview": {...},
    "confidenceBoosters": [...],
    "lastMinuteTips": [...]
  }
}
```

#### POST /api/mcp/track_application_status
Track all applications for a student.

**Request Body:**
```json
{
  "studentId": "student_id"
}
```

**Response:**
```json
[
  {
    "_id": "...",
    "placement": {
      "companyName": "Microsoft",
      "role": "Software Engineer",
      "package": "20 LPA"
    },
    "status": "technical_round",
    "fitScore": 85,
    "rounds": [...],
    "appliedAt": "2024-01-15T10:00:00Z"
  }
]
```

### Faculty Functions

#### POST /api/mcp/search_research_papers
Search research papers from Google Scholar.

**Request Body:**
```json
{
  "query": "federated learning in healthcare",
  "yearRange": {
    "start": 2022,
    "end": 2024
  },
  "citationsMin": 50
}
```

**Response:**
```json
[
  {
    "title": "Deep Learning for Computer Vision",
    "authors": ["John Doe", "Jane Smith"],
    "abstract": "...",
    "publicationYear": 2023,
    "citations": 125,
    "url": "...",
    "pdfUrl": "..."
  }
]
```

#### POST /api/mcp/generate_question_paper
Generate question paper from textbooks and previous papers.

**Request:** `multipart/form-data`

**Form Data:**
- `subject`: Subject name
- `difficulty`: JSON string with difficulty distribution
- `topicCoverage`: JSON string with topic coverage
- `totalMarks`: Total marks
- `duration`: Duration in minutes
- `files`: Array of PDF files (textbooks, previous papers)

**Example:**
```bash
curl -X POST http://localhost:5000/api/mcp/generate_question_paper \
  -H "Authorization: Bearer <token>" \
  -F "subject=Data Structures" \
  -F "difficulty={\"easy\":30,\"medium\":50,\"hard\":20}" \
  -F "totalMarks=100" \
  -F "duration=180" \
  -F "files=@textbook.pdf"
```

**Response:**
```json
{
  "_id": "...",
  "title": "Data Structures Question Paper",
  "subject": "Data Structures",
  "questions": [
    {
      "questionNumber": 1,
      "type": "mcq",
      "difficulty": "easy",
      "marks": 5,
      "questionText": "...",
      "modelAnswer": "...",
      "markingScheme": {...}
    }
  ],
  "totalMarks": 100,
  "duration": 180,
  "instructions": [...]
}
```

#### POST /api/mcp/evaluate_answer_sheets
Evaluate answer sheets using OCR + NLP.

**Request:** `multipart/form-data`

**Form Data:**
- `batchId`: Batch identifier
- `answerKey`: Answer key (JSON)
- `questionPaperId`: Question paper ID
- `images`: Array of scanned answer sheet images

**Response:**
```json
{
  "results": [
    {
      "_id": "...",
      "student": {...},
      "evaluation": {
        "status": "evaluated",
        "answers": [
          {
            "questionNumber": 1,
            "similarityScore": 0.85,
            "marksAwarded": 4,
            "maxMarks": 5,
            "feedback": "..."
          }
        ],
        "totalMarks": 85,
        "maxMarks": 100,
        "percentage": 85,
        "grade": "A"
      }
    }
  ],
  "total": 10,
  "successful": 10
}
```

#### POST /api/mcp/find_collaboration_opportunities
Find research collaboration opportunities.

**Request Body:**
```json
{
  "researchArea": "Machine Learning",
  "location": "India"
}
```

**Response:**
```json
{
  "collaborators": [
    {
      "name": "Dr. John Doe",
      "papers": [...],
      "citations": 500
    }
  ],
  "researchArea": "Machine Learning"
}
```

#### POST /api/mcp/send_whatsapp_notifications
Send WhatsApp notifications to recipients.

**Request Body:**
```json
{
  "recipients": ["user_id_1", "user_id_2"],
  "messageType": "interview",
  "content": {
    "message": "You have an interview scheduled tomorrow."
  }
}
```

**Response:**
```json
{
  "results": [
    {
      "phoneNumber": "+919876543210",
      "success": true,
      "messageId": "..."
    }
  ],
  "total": 2,
  "successful": 2
}
```

### Placement Officer Functions

#### POST /api/mcp/bulk_application_management
Manage bulk applications for a company.

**Request Body:**
```json
{
  "companyId": "company_id",
  "studentFilters": {
    "cgpa": 7.0,
    "backlogs": 2,
    "branches": ["Computer Science", "IT"]
  }
}
```

**Response:**
```json
{
  "totalEligible": 150,
  "newApplications": 145,
  "applications": [...]
}
```

#### POST /api/mcp/schedule_interview_rounds
Schedule interview rounds with conflict resolution.

**Request Body:**
```json
{
  "companyId": "company_id",
  "studentList": ["student_id_1", "student_id_2"],
  "timeSlots": [
    {
      "start": "2024-02-15T10:00:00Z",
      "end": "2024-02-15T11:00:00Z",
      "roundType": "technical",
      "duration": 60,
      "location": "Online"
    }
  ]
}
```

**Response:**
```json
{
  "scheduled": 2,
  "interviews": [...]
}
```

#### POST /api/mcp/track_placement_pipeline
Track placement pipeline with filters.

**Request Body:**
```json
{
  "filters": {
    "companyId": "company_id",
    "status": "shortlisted",
    "placementId": "placement_id"
  }
}
```

**Response:**
```json
{
  "applications": [...],
  "stats": {
    "total": 100,
    "byStatus": {
      "applied": 50,
      "shortlisted": 30,
      "technical_round": 15,
      "accepted": 5
    },
    "averageFitScore": 78.5
  }
}
```

#### POST /api/mcp/generate_placement_reports
Generate placement reports for departments/time periods.

**Request Body:**
```json
{
  "department": "Computer Science",
  "timePeriod": {
    "start": "2024-01-01T00:00:00Z",
    "end": "2024-12-31T23:59:59Z"
  }
}
```

**Response:**
```json
{
  "period": {...},
  "department": "Computer Science",
  "totalPlacements": 45,
  "byCompany": {
    "Microsoft": 15,
    "Google": 10,
    "Amazon": 20
  },
  "byDepartment": {...},
  "averagePackage": 1500000,
  "topPerformers": [...]
}
```

### Admin Functions

#### POST /api/mcp/get_institutional_analytics
Get comprehensive institutional analytics.

**Request Body:**
```json
{
  "metrics": ["students", "placements", "performance"],
  "timePeriod": {
    "start": "2024-01-01T00:00:00Z",
    "end": "2024-12-31T23:59:59Z"
  }
}
```

**Response:**
```json
{
  "totalStudents": 1000,
  "totalFaculty": 50,
  "totalPlacements": 450,
  "activeDrives": 25,
  "averageCGPA": 7.8,
  "placementRate": 45.0,
  "departmentStats": {
    "Computer Science": {
      "students": 300,
      "placements": 150,
      "placementRate": 50.0
    }
  }
}
```

## Error Responses

All endpoints return errors in this format:

```json
{
  "message": "Error description here"
}
```

**HTTP Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized (missing/invalid token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

## Rate Limiting

Currently, rate limiting is not implemented. For production, implement rate limiting to prevent abuse.

## Pagination

For list endpoints, pagination can be added with query parameters:
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20)

## File Uploads

File upload endpoints accept `multipart/form-data`. Maximum file size is configurable (default: 10MB).

Supported file types:
- PDFs for documents and question papers
- Images (JPG, PNG) for answer sheets
- Other formats as needed

## Webhooks

Webhooks are not yet implemented but can be added for:
- Application status updates
- Interview reminders
- Placement notifications

## Support

For API issues, please check:
1. Authentication token is valid
2. Request format matches documentation
3. Required permissions are granted
4. Server logs for detailed errors
