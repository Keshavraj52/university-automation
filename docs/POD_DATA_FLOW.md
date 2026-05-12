# POD AI Data Flow – Implementation Summary

This document describes how the **POD AI campus placement data flow** is implemented in the University Portal.

---

## 1. Data Input Stage

### Student data entry
- **Student profile** (`/profile` – students): Academic (name, enrollment, branch, year, section, CGPA, backlogs, **attendance %**, 10th/12th %), **skills** (comma-separated), **certifications**, **projects**. Stored in `User.profile`; used for eligibility.
- **Bulk upload** (`/bulk-upload` – placement officers / admin): CSV upload with columns `email`, `name`, `enrollment_number`, `branch`, `cgpa`, `backlogs`, **attendance**, `tenth_percent`, `twelfth_percent`, `year`. Creates or updates students; default password from env `BULK_STUDENT_DEFAULT_PASSWORD`.
- **Backend:** `POST /api/users/bulk-students` (multipart CSV or JSON `{ students: [...] }`).

### Company requirements entry
- **Placement drive create** (Placements → Create): Company name, role, package, location, **eligibility criteria**: CGPA, max backlogs, **min attendance %** (default 80), **branches allowed** (comma-separated), **skills required** (comma-separated), application deadline.
- Stored in `Placement.eligibilityCriteria` and optional `interviewRounds`.

---

## 2. Processing & Filtering Stage

### Automated eligibility
- **Service:** `backend/src/services/eligibilityService.js`  
  - `checkEligibility(student, criteria)`: CGPA (or %→CGPA), backlogs, branch, 10th/12th %, **attendance ≥ attendanceMin**, **skills match**. Returns `{ eligible, reasons }`.
  - `getEligibleStudentIds(criteria)`: Returns list of student IDs that pass criteria (for PO shortlist).
- **Student view:** `GET /api/placements?eligibleOnly=true` – returns only drives for which the logged-in student is eligible.
- **Not eligible:** Students do not see ineligible drives; on apply they get `400` with `reasons` if they try anyway.

### Smart shortlisting
- **PO:** `GET /api/placements/:id/eligible` – list of eligible students for that drive (placement officer / admin).

---

## 3. Application & Registration Stage

- **Eligible students** see only eligible drives when using “eligible only” (default for students on Placements page).
- **Apply:** `POST /api/placements/:id/apply` – checks **placement policy** (already has accepted offer → reject), then eligibility, then creates `Placement.applications[]` entry and syncs to **Application** collection for round tracking.
- **Not eligible** cannot apply; API returns 400 with reasons.

---

## 4. Interview Workflow Stage

- **Round-by-round:** PO updates status from Placements → View details → Applications: status dropdown (Applied, Shortlisted, Aptitude, Technical, HR, Offer extended, Accepted/Rejected/Selected).
- **Backend:** `PUT /api/placements/:id/applications/:appId` with `{ status, roundType?, offerDetails? }`. Updates both `Placement.applications[].status` and **Application** document (status + `rounds[]` + `offerDetails` when accepted).
- **Student:** Application Tracking page shows round-wise status and **offer details** when accepted/offer extended.

---

## 5. Selection & Offer Stage

- **Placed:** When PO sets status to **Accepted (Placed)**, backend accepts `offerDetails` (package, joiningDate, etc.) and stores in **Application.offerDetails**.
- **Placement policy:** Before allowing apply, backend checks if student already has an **Application** with `status: 'accepted'`; if yes, returns 400 (no new applications).

---

## 6. Communication Flow

- Existing **MCP/communication** flows: send selection emails, automated reminders, company follow-ups (see `communicationService`, MCP routes). Notifications (email/WhatsApp) are already wired for selection and reminders; same flows apply to POD-driven placements.

---

## 7. Analytics & Reporting

- **Placement Analytics** and **Admin Analytics** pages and MCP endpoints already provide placement rates, company-wise and department-wise stats, and exports. They use **Application** and **Placement** data; POD flow feeds the same models, so analytics stay consistent.

---

## Key Backend Files

| Area              | File / Route |
|-------------------|--------------|
| Eligibility       | `backend/src/services/eligibilityService.js` |
| Placements API    | `backend/src/routes/placements.js` (eligibleOnly, apply policy, Application sync, round update) |
| Bulk students     | `backend/src/routes/users.js` (`POST /users/bulk-students`) |
| Models            | `User.js` (profile.attendance, semesterGrades, resumeUrl), `Placement.js` (eligibilityCriteria.attendanceMin, skillsRequired, application status enum) |

## Key Frontend Files

| Area               | File / Route |
|--------------------|--------------|
| Student profile    | `pages/StudentProfile.tsx` – `/profile` |
| Bulk upload       | `pages/BulkUpload.tsx` – `/bulk-upload` |
| Placements         | `pages/Placements.tsx` – eligibleOnly for students, create form (attendance, branches, skills), apply error reasons, Details dialog with status update |
| Application track  | `pages/ApplicationTracking.tsx` – rounds + offer details |

---

Data flows automatically: **student profile + bulk upload** → **eligibility filtering** → **registration (apply)** → **round-wise status updates** → **placement recording (offer)** → **analytics**, without manual spreadsheet transfers.
