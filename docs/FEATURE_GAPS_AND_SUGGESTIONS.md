# University Portal – Feature Gaps & Suggestions (College Automation View)

This document lists **missing/incomplete features**, **suggested new features**, and **priorities** from a full college automation perspective.

---

## 1. Missing or Incomplete Features

### 1.1 Messages (Faculty/Admin)
- **Status:** Backend exists (send by target groups, get inbox); **frontend is a stub** (only title text).
- **Gap:** No UI to compose messages, select recipients (students/teachers/branch/year), or view sent/inbox. No email/SMS delivery (only in-app store + console log).
- **Needed:** Full Messages page: compose, target groups, channel choice (in-app / email), inbox + sent list, and optionally wire email/SMS via existing `communicationService`.

### 1.2 Answer Sheet Evaluator – Question Paper ID
- **Status:** Page asks for "Question Paper ID" as free text; backend expects a **valid MongoDB ObjectId**.
- **Gap:** Users enter "123" and get `Cast to ObjectId failed`. There is no way to pick a question paper from the system.
- **Needed:** Dropdown or search that lists **saved question papers** (from Question Paper Generator) and sends the real `_id`. Alternatively, allow "evaluate without reference paper" with generic rubric.

### 1.3 Document Upload – Faculty Role
- **Status:** Frontend allows faculty to upload (Documents page `canUpload` includes faculty); backend `documents.js` authorizes only `teacher`, `admin`, `placement_officer`.
- **Gap:** Faculty get 403 on upload.
- **Needed:** Add `faculty` to `authorize('teacher', 'faculty', 'admin', 'placement_officer')` in documents upload/update routes.

### 1.4 Syllabus – Create/Edit UI
- **Status:** Backend has full CRUD; Syllabus page only **lists and filters** (no create/edit).
- **Gap:** Only admins can create/update via API; there is no UI. Faculty/students cannot see an "admin syllabus management" flow.
- **Needed:** Admin-only "Manage syllabus" UI: create/edit/delete syllabus entries (stream, year, semester, subjects, units).

### 1.5 Message Delivery (Email/SMS)
- **Status:** Messages are stored and target users resolved; actual **sending** is not implemented (only logging).
- **Gap:** No real email/SMS to recipients; channels exist in schema but are not used.
- **Needed:** On message send, call `communicationService` to send email (and optionally SMS) to resolved recipients where channels include `email`/`sms`.

### 1.6 Notifications – Scope
- **Status:** Notifications exist for "company list ingested" and in-app bell.
- **Gap:** No notifications for: new announcement, new placement, application status change, message received, deadline reminders.
- **Needed:** Emit notifications on these events and show them in the existing bell dropdown.

### 1.7 Dashboard – Role-Specific Data
- **Status:** Dashboard shows announcements, placements, documents for all; some creator actions.
- **Gap:** Students don’t see "My applications" or "Upcoming deadlines"; faculty don’t see "My question papers" or "Recent answer batches"; placement doesn’t see "Drive pipeline" at a glance.
- **Needed:** Widgets or sections by role: e.g. student (applications, deadlines), faculty (recent papers, batches), placement (active drives, pending actions).

### 1.8 OCR / Answer Evaluation
- **Status:** OCR service is **mock**; answer evaluation uses mock extracted text.
- **Gap:** Production-ready OCR (e.g. Tesseract/EasyOCR) and real NLP comparison with question paper answer key not fully wired.
- **Needed:** Configurable real OCR + evaluation step that compares student answers to expected/key from question paper.

### 1.9 Research Papers / Grants
- **Status:** Research papers search and grant tracker call MCP; scholar/grant services can be mock or external API.
- **Gap:** If APIs are mock, users see empty or fake data; no "save to library" or "subscribe to this grant" for faculty.
- **Needed:** Clarify mock vs live APIs; add "Save paper" / "Track grant" so faculty can build a personal library and get reminders.

### 1.10 Student – Resume Upload
- **Status:** User profile has `profile.resumeUrl`; Resume model exists.
- **Gap:** No clear flow on Student Profile or Placements to **upload a resume file** and set `resumeUrl`.
- **Needed:** Resume upload in profile or placements, store file, set `resumeUrl` (and optionally run ATS/parsing later).

---

## 2. Suggested New Features (College Automation)

### 2.1 Academic
- **Attendance module:** Record/view attendance (subject-wise, date-wise); reports by student/course; link to placement eligibility (e.g. ≥80%).
- **Timetable:** Class/section timetable (faculty, room, slot); show on dashboard; optional export/calendar.
- **Exams & grades:** Define exams (mid-sem, end-sem), link to question papers; faculty enter marks; auto compute grade/CGPA; student grade sheet.
- **Course registration:** Optional: course list per branch/semester; student registration; cap/eligibility checks.

### 2.2 Fee & Finance
- **Fee structure:** Define fee per program/semester; due dates.
- **Fee payment:** Record payments (or integrate payment gateway); receipts; due vs paid view for student and admin.
- **Scholarships / concessions:** Link to student; waivers; reports for compliance.

### 2.3 Library
- **Book catalogue:** Titles, copies, issue/return; due dates and fines (optional).
- **E-resources:** Links to e-books/journals; optional integration with documents.

### 2.4 Hostel (Optional)
- **Rooms and allotment:** Allotment by student; leave requests; warden dashboard.

### 2.5 Grievance / Complaints
- **Tickets:** Student/faculty raise ticket (category, description); assign to department/admin; status and reply; simple audit trail.

### 2.6 Calendar & Events
- **Academic calendar:** Holidays, exam dates, placement events; show on dashboard and in announcements.
- **Events:** Workshops, guest lectures; registration (optional).

### 2.7 Faculty Workload & Leaves
- **Workload:** Subjects assigned to faculty; hours per week; simple report.
- **Leave:** Apply/approve leave; balance; visibility to HOD/admin.

### 2.8 Placement Enhancements
- **Company visits calendar:** Dates and companies; conflict checks (already partially in MCP).
- **Offer acceptance deadline:** Per student/offer; reminders; auto-reject if no response.
- **Placement reports:** Export by branch/year; salary stats; diversity (already partial in analytics).

### 2.9 Compliance & Accreditation
- **NAAC/NBA data:** You have compliance report generation; add structured data entry (outcomes, courses, faculty-student ratio) and auto-fill reports.
- **Audit log:** Who did what when (critical for audits); optional per module.

### 2.10 Communication
- **Announcement scheduling:** Publish at a future date/time.
- **SMS gateway:** Real SMS for critical alerts (exam, placement, fee) if not already planned.
- **WhatsApp:** You have hooks; complete flow for notifications and optional two-way.

### 2.11 Security & Access
- **Role-based UI:** Already good; ensure every new feature respects roles.
- **Audit log:** Login, sensitive actions (grade change, fee waiver, user deactivate).
- **Password policy:** Min length, expiry, reset flow.

### 2.12 Student Lifecycle
- **Admission:** Optional: application form, documents, merit list, fee payment for first semester.
- **Graduation:** Checklist (no dues, placements, library); generate provisional certificate / transcript.

---

## 3. Priority Overview

| Priority | Item | Why |
|----------|------|-----|
| **P0** | Fix Answer Sheet Evaluator (Question Paper dropdown / real ID) | Current flow is broken for faculty. |
| **P0** | Add faculty to document upload authorize | Button exists; API rejects. |
| **P0** | Messages full UI (compose, inbox, sent) | Backend ready; no way to use it. |
| **P1** | Notifications for announcement, placement, application status | Improves engagement and clarity. |
| **P1** | Message delivery (email) | Makes "Messages" actually reach users. |
| **P1** | Dashboard widgets by role | One place for "what I need to do". |
| **P1** | Resume upload for students | Core for placements. |
| **P2** | Syllabus admin UI (create/edit) | Admins need to manage syllabus without API. |
| **P2** | Attendance module | Required for many colleges and placement rules. |
| **P2** | Fee structure + payment recording | Core for automation. |
| **P2** | Exams & grades (entry + grade sheet) | Core academic automation. |
| **P2** | Academic calendar + events | Shared reference for everyone. |
| **P3** | Timetable, library, grievance, hostel, faculty workload/leave | Important for full automation. |
| **P3** | Real OCR + evaluation pipeline | Makes answer evaluation production-ready. |

---

## 4. Summary

- **Fix first:** Answer Sheet Evaluator (question paper selection), document upload for faculty, and full Messages UI so existing backend is usable.
- **Then:** Notifications, message delivery (email), role-based dashboard, resume upload, syllabus admin UI.
- **Then:** Attendance, fee, exams & grades, academic calendar – these form the core of college automation.
- **Longer term:** Library, grievance, hostel, workload, full compliance/audit, and admission/graduation lifecycle.

This order focuses on "make existing features work" first, then "complete automation" for academics and finance, then "full campus" features.
