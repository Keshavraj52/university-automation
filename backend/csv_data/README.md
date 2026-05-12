# CSV Data for Seed Script

This folder contains CSV files used by `seed.js` to populate the database. All files are **optional** – if a file is missing, the seed skips it and continues.

---

## File List & Expected Structure

### 1. `2_job_postings.csv`  
**Purpose:** Job postings → Companies (unique names) + Placements (drives).

| Column | Type | Required | Notes |
|--------|------|----------|--------|
| job_id | string | No | Unique ID |
| company_name | string | **Yes** | Must match across CSVs for company lookup |
| role_title | string | **Yes** | e.g. "Software Engineer", "ML Engineer" |
| location | string | No | e.g. "Bangalore", "Pune" |
| experience_required | string | No | e.g. "0-2 years" |
| skills_required | string | No | Comma-separated: "Python, Java, Data Structures" |
| preferred_skills | string | No | Comma-separated |
| job_description | string | No | |
| responsibilities | string | No | |
| min_cgpa | number | No | Default 7.0 |
| ctc_offered_lpa | number | No | Default 10 (LPA) |
| employment_type | string | No | |
| posted_date | string | No | ISO date |
| application_deadline | string | **Yes** | ISO date – used for placement deadline |
| application_link | string | No | |
| status | string | No | "Open" → placement status `active` |
| openings | number | No | |
| work_mode | string | No | e.g. "Hybrid", "WFH" |

---

### 2. `3_placement_statistics.csv`  
**Purpose:** College/year-wise placement stats (loaded by seed; **not yet used** in creation logic).

| Column | Type | Notes |
|--------|------|--------|
| year | number | e.g. 2020 |
| college_name | string | |
| total_students | number | |
| students_placed | number | |
| placement_percentage | number | |
| average_ctc_lpa | number | |
| median_ctc_lpa | number | |
| highest_ctc_lpa | number | |
| lowest_ctc_lpa | number | |
| top_recruiters | string | Comma-separated |
| most_offered_roles | string | |
| branch_cse_placement | number | |
| branch_ece_placement | number | |
| branch_ee_placement | number | |
| branch_mech_placement | number | |

---

### 3. `5_coding_platform_data.csv`  
**Purpose:** One row per student → **CodingProfile** (LeetCode, CodeChef, Codeforces, GitHub, HackerRank).  
**Row order:** Row `i` maps to `students[i]` (student index 0-based). Student IDs should be STU0001, STU0002, … (at least 100 for 100 students).

| Column | Type | Required | Notes |
|--------|------|----------|--------|
| student_id | string | No | e.g. STU0001 (used for reference only; seed uses row index) |
| leetcode_username | string | No | Fallback: user_stu0001 |
| leetcode_easy_solved | number | No | |
| leetcode_medium_solved | number | No | |
| leetcode_hard_solved | number | No | |
| leetcode_total_solved | number | No | |
| leetcode_contest_rating | number | No | |
| codechef_username | string | No | |
| codechef_rating | number | No | Default 1400 |
| codechef_stars | string | No | e.g. "2★" |
| codeforces_username | string | No | Optional platform |
| codeforces_rating | number | No | |
| hackerrank_badges | string | No | e.g. "Problem Solving (Gold)" |
| github_username | string | No | Fallback: stu0001 |
| github_repos | number | No | |
| github_stars | number | No | |
| github_followers | number | No | |
| github_contributions_last_year | number | No | |

---

### 4. `6_mock_interview_data.csv`  
**Purpose:** **MockInterview** records per student.

| Column | Type | Required | Notes |
|--------|------|----------|--------|
| mock_id | string | No | |
| student_id | string | **Yes** | STU0001, STU0002, … (numeric part = 1-based student index) |
| interviewer_name | string | No | |
| date | string | **Yes** | Parseable date |
| type | string | No | e.g. "Technical (DSA)", "Behavioral" |
| questions_asked | string | No | Comma-separated |
| performance_score | number | No | 0–10 |
| rating | string | No | e.g. "⭐⭐⭐⭐" |
| feedback | string | No | |
| improvement_areas | string | No | Comma-separated |
| strong_points | string | No | Comma-separated |
| duration_minutes | number | No | Default 45 |
| passed | string/bool | No | "True"/"true"/true → passed |

---

### 5. `7_resume_data.csv`  
**Purpose:** **Resume** records (ATS score, grade, keywords, etc.) per student.

| Column | Type | Required | Notes |
|--------|------|----------|--------|
| resume_id | string | No | e.g. RESSTU0001_01 |
| student_id | string | **Yes** | STU0001, STU0002, … |
| resume_version | number | No | Default 1 |
| upload_date | string | **Yes** | Parseable date |
| ats_score | number | No | |
| ats_grade | string | No | e.g. "Excellent", "Needs Improvement" |
| keyword_matches | number | No | |
| missing_keywords | string | No | Comma-separated |
| format_issues | string | No | Comma-separated; "None" = no issues |
| sections_present | string | No | Comma-separated |
| length_pages | number | No | Default 1 |
| file_format | string | No | Default "PDF" |
| is_latest | string/bool | No | "True"/"true" → is latest |

---

### 6. `8_skill_assessment_data.csv`  
**Purpose:** **SkillAssessment** per student/skill.

| Column | Type | Required | Notes |
|--------|------|----------|--------|
| assessment_id | string | No | |
| student_id | string | **Yes** | STU0001, … |
| skill_name | string | **Yes** | |
| proficiency_level | string | No | e.g. "Expert", "Intermediate" |
| assessment_score | number | No | |
| assessment_date | string | **Yes** | Parseable date |
| certificate_link | string | No | URL |
| verified | string/bool | No | "True"/"true" → verified |
| projects_using_skill | number | No | |
| years_experience | number | No | |
| assessment_platform | string | No | e.g. "HackerRank", "Codility" |

---

### 7. `9_referral_data.csv`  
**Purpose:** **Referral** (alumni referrals) per student/company.

| Column | Type | Required | Notes |
|--------|------|----------|--------|
| referral_id | string | No | |
| student_id | string | **Yes** | STU0001, … |
| company_name | string | **Yes** | Should match a company in DB for `company` ref |
| referred_by | string | No | Alumni name |
| referral_date | string | **Yes** | Parseable date |
| referral_status | string | No | e.g. "Interview Scheduled", "Rejected" |
| alumni_college | string | No | |
| alumni_graduation_year | number | No | |
| alumni_current_role | string | No | |
| notes | string | No | |

---

### 8. `interview_experiences_200.csv`  
**Purpose:** **InterviewExperience** (crowdsourced experiences).  
**Company names** should match existing companies (from seedData or job postings) for `company` ref; others get `company: null`.

| Column | Type | Required | Notes |
|--------|------|----------|--------|
| experience_id | string | No | e.g. EXP0001 |
| company | string | **Yes** | Company name (for lookup) |
| role | string | No | e.g. "Senior Software Engineer" |
| location | string | No | e.g. "Bangalore, India" |
| experience_level | string | No | e.g. "2-3 YOE", "New Grad (0 YOE)" |
| interview_date | string | **Yes** | Parseable date |
| outcome | string | No | e.g. "Offer Accepted ✅", "Rejected After Final" |
| num_rounds | number | No | Default 3 |
| rounds_detail | string | No | Text description of rounds |
| preparation_months | number | No | Default 3 |
| leetcode_solved | number | No | Default 0 |
| preparation_resources | string | No | Comma-separated |
| difficulty | string | No | e.g. "Easy", "Medium", "Hard" |
| rating | string | No | e.g. "⭐⭐⭐⭐" (star count used) |
| tips_and_learnings | string | No | |
| source | string | No | e.g. "LeetCode Discuss", "GeeksForGeeks" |

---

## Folder structure (expected by seed)

```
backend/
  csv_data/
    2_job_postings.csv
    3_placement_statistics.csv
    5_coding_platform_data.csv
    6_mock_interview_data.csv
    7_resume_data.csv
    8_skill_assessment_data.csv
    9_referral_data.csv
    interview_experiences_200.csv
    README.md   (this file)
  seed.js
```

## Student ID convention

- Students are created as `student1@university.edu` … `student100@university.edu` with profile `enrollmentNumber: STU0001` … `STU0100`.
- In CSVs, **student_id** like `STU0001` means the **first student** (index 0). The seed resolves `STU0001` → index 0, `STU0042` → index 41, etc. via `parseInt(studentId.replace('STU', '')) - 1`.

## Running the seed

From `backend/`:

```bash
npm run seed
```

Missing CSV files are skipped with a warning; the rest of the seed runs normally.
