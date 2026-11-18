# Phase 3 Implementation Plan: Backend Business Modules & CRUD Architecture

**Project:** Containerized Student Management System Deployment Using Docker and Google Kubernetes Engine (GKE)  
**Phase:** 3 — Backend Business Modules (REST APIs & Business Logic)  
**Document:** `docs/PHASE_3_IMPLEMENTATION_PLAN.md`  
**Date:** November 18, 2026  
**Status:** ✅ COMPLETE — ALL MILESTONES (3.1, 3.2, 3.3, 3.4 & 3.5) FULLY IMPLEMENTED & VERIFIED  

---

## 1. Executive Summary & Architectural Scope

Phase 3 transitions the Student Management System from authentication and foundational plumbing into full academic business operations. This phase implements the complete RESTful business tier for all core university functions: student academic tracking, faculty instruction management, central administration operations, and institutional communications.

All business modules will be built within the existing Node.js + Express + TypeScript backend, using parameterized queries on the existing MySQL 8.0 schema via `mysql2/promise`. Zero-trust authorization, strict horizontal record-ownership boundaries, transaction-safe account provisioning, and input validation will be enforced across every endpoint under `/api/v1/`.

---

## 2. Existing Schema Assessment & Data Model Alignment

A rigorous audit of `database/migrations/001_initial_schema.sql` and the active MySQL instance confirms that **all 11 relational tables completely support Phase 3 requirements with zero schema changes required**:

| Table | Relevant Columns for Phase 3 | Status |
|-------|------------------------------|:------:|
| `users` | `id`, `email`, `password_hash`, `role`, `is_active`, `created_at` | ✅ Complete |
| `students` | `id`, `user_id`, `first_name`, `last_name`, `enrollment_number`, `date_of_birth`, `gender`, `phone`, `address`, `department`, `semester`, `admission_date` | ✅ Complete |
| `teachers` | `id`, `user_id`, `first_name`, `last_name`, `employee_id`, `department`, `designation`, `phone`, `qualification`, `specialization`, `joining_date` | ✅ Complete |
| `courses` | `id`, `course_code`, `course_name`, `description`, `department`, `semester`, `credits`, `teacher_id`, `academic_year`, `is_active` | ✅ Complete |
| `enrollments` | `id`, `student_id`, `course_id`, `enrolled_at`, `status` (`enrolled`, `completed`, `dropped`) | ✅ Complete |
| `attendance_sessions` | `id`, `course_id`, `session_date`, `created_by`, `created_at` | ✅ Complete |
| `attendance_records` | `id`, `session_id`, `student_id`, `status` (`present`, `absent`, `late`) | ✅ Complete |
| `assessments` | `id`, `course_id`, `title`, `type` (`quiz`, `midterm`, `final`, `assignment`, `project`), `max_marks`, `assessment_date`, `created_by` | ✅ Complete |
| `marks` | `id`, `assessment_id`, `student_id`, `marks_obtained`, `remarks` | ✅ Complete |
| `notices` | `id`, `title`, `content`, `target_role` (`all`, `admin`, `teacher`, `student`), `published_by`, `is_published`, `publish_date` | ✅ Complete |
| `files` | `id`, `filename`, `original_name`, `mime_type`, `file_size`, `storage_path`, `uploaded_by`, `course_id`, `description` | ✅ Prepared for uploads |

> **Conclusion on Schema:** No schema migrations or alter-table statements are necessary. Existing foreign keys (`ON DELETE CASCADE`), indexes, and unique constraints (`uk_enrollment_student_course`, `uk_att_session_student`, `uk_marks_assessment_student`) directly satisfy all business integrity constraints.

---

## 3. Module Specifications

---

### Module 1: Student Module (`/api/v1/students`)

Provides student academic self-service and administrative student inspection.

#### 1.1 API Endpoints
| HTTP Verb | Path | Auth / Role | Description |
|-----------|------|-------------|-------------|
| `GET` | `/api/v1/students/me` | `student` | Retrieve the authenticated student's full profile |
| `GET` | `/api/v1/students/me/courses` | `student` | Retrieve authenticated student's enrolled courses |
| `GET` | `/api/v1/students/me/attendance` | `student` | Retrieve aggregated and subject-wise attendance stats |
| `GET` | `/api/v1/students/me/marks` | `student` | Retrieve assessments, marks obtained, and GPA metrics |
| `GET` | `/api/v1/students` | `admin`, `teacher` | List students with pagination, search, and department filters |
| `GET` | `/api/v1/students/:id` | `admin`, `teacher`, own `student` | Get student details by Student Profile ID |
| `GET` | `/api/v1/students/:id/courses` | `admin`, `teacher`, own `student` | Get enrolled courses for student `:id` |
| `GET` | `/api/v1/students/:id/attendance` | `admin`, `teacher`, own `student` | Get attendance breakdown for student `:id` |
| `GET` | `/api/v1/students/:id/marks` | `admin`, `teacher`, own `student` | Get assessment marks for student `:id` |

#### 1.2 Data Structures & Response Formats
- **Attendance Aggregation Response:**
  ```json
  {
    "success": true,
    "data": {
      "overall": {
        "totalSessions": 20,
        "presentCount": 17,
        "absentCount": 2,
        "lateCount": 1,
        "attendancePercentage": 87.5
      },
      "byCourse": [
        {
          "courseId": 1,
          "courseCode": "CS-501",
          "courseName": "Cloud Computing & DevOps",
          "totalSessions": 10,
          "presentCount": 9,
          "absentCount": 1,
          "lateCount": 0,
          "percentage": 90.0
        }
      ]
    }
  }
  ```

- **Subject Marks Response:**
  ```json
  {
    "success": true,
    "data": {
      "summary": {
        "totalAssessments": 4,
        "totalMaxMarks": 150.0,
        "totalMarksObtained": 132.5,
        "overallPercentage": 88.33
      },
      "records": [
        {
          "courseCode": "CS-501",
          "courseName": "Cloud Computing & DevOps",
          "assessmentTitle": "Midterm Exam: Docker & Kubernetes",
          "assessmentType": "midterm",
          "maxMarks": 50.0,
          "marksObtained": 48.5,
          "percentage": 97.0,
          "remarks": "Outstanding grasp of containerization and orchestration.",
          "assessmentDate": "2026-10-25"
        }
      ]
    }
  }
  ```

#### 1.3 Authorization & Anti-Tampering Logic
- Student requests to `/api/v1/students/:id/*` enforce `requireSelfOrAdmin('id')`:
  - If role is `student`, `req.user.profileId` must strictly equal `parseInt(req.params.id, 10)`.
  - Attempts to supply another student's ID return **HTTP 403 Forbidden**.
  - Teachers may view student academic summaries only if the student is currently enrolled in a course taught by that teacher.
  - Admins have unrestricted read access.

---

### Module 2: Teacher & Academic Instruction Module (`/api/v1/teachers` & `/api/v1/courses`)

Provides faculty class instruction, attendance session taking, and assessment scoring.

#### 2.1 API Endpoints
| HTTP Verb | Path | Auth / Role | Description |
|-----------|------|-------------|-------------|
| `GET` | `/api/v1/teachers/me` | `teacher` | Retrieve authenticated faculty profile |
| `GET` | `/api/v1/teachers/me/courses` | `teacher` | Retrieve courses assigned to the authenticated teacher |
| `GET` | `/api/v1/teachers` | `admin` | List all faculty members (paginated) |
| `GET` | `/api/v1/teachers/:id` | `admin`, own `teacher` | Get teacher details by ID |
| `GET` | `/api/v1/teachers/:id/courses` | `admin`, own `teacher` | Get assigned courses for teacher `:id` |
| `GET` | `/api/v1/courses/:courseId/students` | `admin`, assigned `teacher` | List enrolled students in a course |
| `POST` | `/api/v1/courses/:courseId/attendance` | `admin`, assigned `teacher` | Create attendance session & record student statuses |
| `GET` | `/api/v1/courses/:courseId/attendance` | `admin`, assigned `teacher` | List past attendance sessions and attendance logs |
| `POST` | `/api/v1/courses/:courseId/assessments` | `admin`, assigned `teacher` | Create an exam, quiz, or project assessment |
| `GET` | `/api/v1/courses/:courseId/assessments` | `admin`, assigned `teacher`, `student` | List assessments for a course |
| `POST` | `/api/v1/assessments/:assessmentId/marks` | `admin`, assigned `teacher` | Enter or batch-record student marks for an assessment |
| `GET` | `/api/v1/assessments/:assessmentId/marks` | `admin`, assigned `teacher` | List entered marks for an assessment |

#### 2.2 Business Logic & Validation Rules
1. **Course Instructor Guard:**
   Before creating attendance sessions, assessments, or recording marks, verify:
   ```sql
   SELECT teacher_id FROM courses WHERE id = ?
   ```
   If `courses.teacher_id !== req.user.profileId` and `req.user.role !== 'admin'`, immediately return **HTTP 403 Forbidden**: `"Access denied: You are not the assigned instructor for this course."`
2. **Batch Attendance Validation:**
   - Body requires: `sessionDate: YYYY-MM-DD`, `records: [{ studentId: number, status: 'present' | 'absent' | 'late' }]`.
   - Each `studentId` must be actively enrolled in `courseId` (`status = 'enrolled'`).
   - Transactional execution: creates session in `attendance_sessions` and inserts rows into `attendance_records` inside a single SQL transaction.
3. **Assessment Scoring Validation:**
   - Marks entered must satisfy: `0.00 <= marks_obtained <= max_marks`.
   - Rejects negative scores or scores exceeding `max_marks` with **HTTP 400 Bad Request**.

---

### Module 3: Central Administration Module (`/api/v1/admin`)

Provides central university administration, user provisioning, course catalog management, enrollments, and operational statistics.

#### 3.1 API Endpoints
| HTTP Verb | Path | Auth / Role | Description |
|-----------|------|-------------|-------------|
| `GET` | `/api/v1/admin/stats` | `admin` | Real-time system metrics (students, faculty, courses, attendance, db) |
| `POST` | `/api/v1/admin/students` | `admin` | Provision new student user account and academic profile |
| `PUT` | `/api/v1/admin/students/:id` | `admin` | Update student profile information |
| `PATCH` | `/api/v1/admin/students/:id/status` | `admin` | Toggle student user account `is_active` status |
| `POST` | `/api/v1/admin/teachers` | `admin` | Provision new faculty user account and profile |
| `PUT` | `/api/v1/admin/teachers/:id` | `admin` | Update teacher profile information |
| `PATCH` | `/api/v1/admin/teachers/:id/status` | `admin` | Toggle teacher user account `is_active` status |
| `GET` | `/api/v1/courses` | `admin`, `teacher`, `student` | Course catalog listing (filtered by department/semester) |
| `POST` | `/api/v1/courses` | `admin` | Create a new course in the catalog |
| `PUT` | `/api/v1/courses/:id` | `admin` | Update course details / assign instructor |
| `DELETE` | `/api/v1/courses/:id` | `admin` | Deactivate/delete course |
| `POST` | `/api/v1/enrollments` | `admin` | Enroll a student in a course |
| `DELETE` | `/api/v1/enrollments/:id` | `admin` | Drop / remove student enrollment |

#### 3.2 Transactional Provisioning Logic
When an Administrator creates a student or faculty account:
1. Begin database transaction.
2. Insert master identity into `users`:
   - Generate initial bcrypt hash (cost 10).
   - Set role (`student` or `teacher`), `is_active = true`.
3. Insert profile into `students` or `teachers` using the generated `user_id`.
4. Commit transaction. If any constraint fails (e.g., duplicate email or enrollment number), rollback transaction and return **HTTP 409 Conflict** or **HTTP 400 Bad Request**.
5. Zero password hashes or plain passwords returned in response.

---

### Module 4: Campus Notice Bulletin Module (`/api/v1/notices`)

Provides campus-wide announcements and targeted academic alerts.

#### 4.1 API Endpoints
| HTTP Verb | Path | Auth / Role | Description |
|-----------|------|-------------|-------------|
| `GET` | `/api/v1/notices` | `student`, `teacher`, `admin` | List notices visible to the user's role |
| `GET` | `/api/v1/notices/:id` | `student`, `teacher`, `admin` | Get notice details |
| `POST` | `/api/v1/notices` | `admin`, `teacher` | Publish a new notice |
| `PUT` | `/api/v1/notices/:id` | `admin`, author `teacher` | Edit an existing notice |
| `DELETE` | `/api/v1/notices/:id` | `admin`, author `teacher` | Delete a notice |

#### 4.2 Role-Based Visibility Query Logic
```sql
SELECT n.id, n.title, n.content, n.target_role, n.published_by, n.publish_date, n.created_at,
       u.email AS publisher_email
FROM notices n
JOIN users u ON n.published_by = u.id
WHERE (
  -- Admin sees all notices including drafts
  (? = 'admin')
  OR (
    n.is_published = TRUE
    AND n.publish_date <= CURDATE()
    AND (n.target_role = 'all' OR n.target_role = ?)
  )
)
ORDER BY n.publish_date DESC, n.created_at DESC;
```

---

## 4. Proposed API Endpoint Master Matrix

| Endpoint | Method | Min Role | Description | Tables Touched |
|----------|:------:|:--------:|-------------|----------------|
| `/api/v1/students/me` | `GET` | `student` | Own student profile | `students`, `users` |
| `/api/v1/students/me/courses` | `GET` | `student` | Own enrolled courses | `enrollments`, `courses`, `teachers` |
| `/api/v1/students/me/attendance` | `GET` | `student` | Own attendance summary | `attendance_records`, `attendance_sessions`, `courses` |
| `/api/v1/students/me/marks` | `GET` | `student` | Own marks & grades | `marks`, `assessments`, `courses` |
| `/api/v1/students` | `GET` | `teacher` | List students (paginated) | `students`, `users` |
| `/api/v1/students/:id` | `GET` | `student` (own) | Get student profile | `students`, `users` |
| `/api/v1/students/:id/courses` | `GET` | `student` (own) | Enrolled courses | `enrollments`, `courses`, `teachers` |
| `/api/v1/students/:id/attendance` | `GET` | `student` (own) | Attendance summary | `attendance_records`, `attendance_sessions`, `courses` |
| `/api/v1/students/:id/marks` | `GET` | `student` (own) | Assessment marks | `marks`, `assessments`, `courses` |
| `/api/v1/teachers/me` | `GET` | `teacher` | Own faculty profile | `teachers`, `users` |
| `/api/v1/teachers/me/courses` | `GET` | `teacher` | Own assigned classes | `courses` |
| `/api/v1/teachers` | `GET` | `admin` | List faculty members | `teachers`, `users` |
| `/api/v1/teachers/:id` | `GET` | `teacher` (own) | Get faculty profile | `teachers`, `users` |
| `/api/v1/teachers/:id/courses` | `GET` | `teacher` (own) | Assigned courses | `courses` |
| `/api/v1/courses` | `GET` | Authenticated | Catalog listing | `courses`, `teachers` |
| `/api/v1/courses/:id` | `GET` | Authenticated | Course details | `courses`, `teachers` |
| `/api/v1/courses` | `POST` | `admin` | Create new course | `courses` |
| `/api/v1/courses/:id` | `PUT` | `admin` | Update course details | `courses` |
| `/api/v1/courses/:courseId/students` | `GET` | Assigned `teacher` | Course enrolled roster | `enrollments`, `students`, `courses` |
| `/api/v1/courses/:courseId/attendance` | `POST` | Assigned `teacher` | Record class attendance | `attendance_sessions`, `attendance_records` |
| `/api/v1/courses/:courseId/attendance` | `GET` | Assigned `teacher` | Class attendance history | `attendance_sessions`, `attendance_records` |
| `/api/v1/courses/:courseId/assessments` | `POST` | Assigned `teacher` | Create exam/quiz | `assessments`, `courses` |
| `/api/v1/courses/:courseId/assessments` | `GET` | Authenticated | Course assessments | `assessments` |
| `/api/v1/assessments/:assessmentId/marks` | `POST` | Assigned `teacher` | Enter student marks | `marks`, `assessments`, `courses` |
| `/api/v1/assessments/:assessmentId/marks` | `GET` | Assigned `teacher` | View assessment scores | `marks`, `students` |
| `/api/v1/admin/stats` | `GET` | `admin` | Operational analytics | `users`, `students`, `teachers`, `courses`, `enrollments` |
| `/api/v1/admin/students` | `POST` | `admin` | Provision student | `users`, `students` |
| `/api/v1/admin/students/:id` | `PUT` | `admin` | Update student profile | `students` |
| `/api/v1/admin/students/:id/status` | `PATCH` | `admin` | Toggle active status | `users`, `students` |
| `/api/v1/admin/teachers` | `POST` | `admin` | Provision faculty | `users`, `teachers` |
| `/api/v1/admin/teachers/:id` | `PUT` | `admin` | Update faculty profile | `teachers` |
| `/api/v1/admin/teachers/:id/status` | `PATCH` | `admin` | Toggle active status | `users`, `teachers` |
| `/api/v1/enrollments` | `POST` | `admin` | Enroll student | `enrollments` |
| `/api/v1/enrollments/:id` | `DELETE` | `admin` | Drop enrollment | `enrollments` |
| `/api/v1/notices` | `GET` | Authenticated | Role-targeted notices | `notices`, `users` |
| `/api/v1/notices/:id` | `GET` | Authenticated | View notice | `notices` |
| `/api/v1/notices` | `POST` | `teacher`, `admin` | Publish notice | `notices` |
| `/api/v1/notices/:id` | `PUT` | Notice author | Update notice | `notices` |
| `/api/v1/notices/:id` | `DELETE` | Notice author / Admin | Delete notice | `notices` |

---

## 5. Architectural Directory Layout

Phase 3 introduces cleanly decoupled modules under `backend/src/modules/`:

```
backend/src/modules/
├── auth/                 # (Complete in Phase 2)
├── health/               # (Complete in Phase 1)
├── students/             # [Milestone 3.1 - COMPLETE]
│   ├── students.controller.ts
│   ├── students.service.ts
│   ├── students.routes.ts
│   └── students.validation.ts
├── teachers/             # [Milestone 3.2]
│   ├── teachers.controller.ts
│   ├── teachers.service.ts
│   ├── teachers.routes.ts
│   └── teachers.validation.ts
├── courses/              # [Milestone 3.2]
│   ├── courses.controller.ts
│   ├── courses.service.ts
│   ├── courses.routes.ts
│   └── courses.validation.ts
├── attendance/           # [Milestone 3.2]
│   ├── attendance.controller.ts
│   ├── attendance.service.ts
│   ├── attendance.routes.ts
│   └── attendance.validation.ts
├── assessments/          # [Milestone 3.2]
│   ├── assessments.controller.ts
│   ├── assessments.service.ts
│   ├── assessments.routes.ts
│   └── assessments.validation.ts
├── admin/                # [Milestone 3.3]
│   ├── admin.controller.ts
│   ├── admin.service.ts
│   ├── admin.routes.ts
│   └── admin.validation.ts
└── notices/              # [Milestone 3.4]
    ├── notices.controller.ts
    ├── notices.service.ts
    ├── notices.routes.ts
    └── notices.validation.ts
```

---

## 6. Implementation Milestones & Recommended Order

To maintain stability and facilitate atomic commits and rigorous testing, Phase 3 is structured into 5 sequential milestones:

```mermaid
flowchart TD
    M1["Milestone 3.1: Student Module<br/>(Profile, Enrolled Courses, Attendance Summary, Marks)"] --> M2["Milestone 3.2: Teacher & Academic Instruction<br/>(Courses, Enrolled Rosters, Attendance Taking, Assessments & Marks)"]
    M2 --> M3["Milestone 3.3: Administration & Enrollments<br/>(System Stats, User Provisioning, Course Management, Enrollments)"]
    M3 --> M4["Milestone 3.4: Campus Notices Module<br/>(Publishing, Role Visibility Filtering, Management)"]
    M4 --> M5["Milestone 3.5: Comprehensive Integration Testing & Verification<br/>(Automated End-to-End Test Suite, Multi-Role Verification)"]
```

### Milestone 3.1: Student Module
- **Focus:** Student profile queries, enrolled course lookups, attendance calculation query with weighted percentage, marks aggregation.
- **Verification:** Unit and integration tests validating that Student 1 sees their courses and marks, and cannot access Student 2's data.

### Milestone 3.2: Teacher & Academic Instruction Module
- **Focus:** Assigned courses view, class roster retrieval, transaction-safe attendance recording, assessment creation, mark entry with bounds check.
- **Verification:** Test verifying Teacher 1 can record attendance for CS-501, but is forbidden (403) from mutating CS-502 (assigned to Teacher 2).

### Milestone 3.3: Administration & Enrollment Management
- **Focus:** System stats aggregation, atomic student/faculty creation with bcrypt, account activation toggling, course creation, enrollment linking.
- **Verification:** Admin successfully provisions a new student, enrolls them in CS-501, and verifies system metrics update.

### Milestone 3.4: Campus Notices Module
- **Focus:** Notice creation, role-based visibility filtering (`all`, `student`, `teacher`), updates, and deletions.
- **Verification:** Student sees student notices, Teacher sees teacher notices, unauthenticated visitor cannot access.

### Milestone 3.5: Test Suite Expansion & Phase 3 Verification
- **Focus:** Combine all module integration tests into `backend/tests/business.test.js`, run automated regression tests, execute production build.
- **Verification:** Zero test failures, zero regressions on Phase 2 auth.

---

## 7. Identified Technical Risks & Mitigations

| # | Risk | Impact | Mitigation Strategy |
|---|------|--------|---------------------|
| 1 | **Cross-Course Faculty Tampering** | Unauthorized teacher grading or recording attendance for peers' classes | Enforce a mandatory course-ownership check in middleware/service before any mutation query (`courses.teacher_id === req.user.profileId`). |
| 2 | **Horizontal IDOR on Student Queries** | Malicious student accessing peer grades by altering `:id` in URL | Enforce `requireSelfOrAdmin('id')` on every student endpoint. |
| 3 | **Partial Writes during User Creation** | User created in `users` but fails in `students` leaving orphaned credentials | Wrap user and profile creation inside an explicit SQL transaction (`START TRANSACTION`, `COMMIT`, `ROLLBACK`). |
| 4 | **Division by Zero in Attendance / Marks** | Crashes on newly enrolled courses with zero sessions | Use `COALESCE(NULLIF(total, 0), 0)` in SQL aggregations and return `0.0` percentage default. |
| 5 | **Out-of-Bounds Grade Input** | Faculty accidentally entering marks > max_marks or negative | Strict input validation middleware rejects invalid numbers before touching database. |
| 6 | **Cloud Resource Accrual** | Incurring unintended GCP billing | Strict Phase 3 boundary: All development and testing run locally on Docker / Node / MySQL; zero GCP provisioning. |

---

## 8. Milestone Execution & Phase 3 Verification Status

All 5 Phase 3 milestones have been fully implemented, tested, and empirically verified:

- ✅ **Milestone 3.1: Student Module** — 22/22 tests passing
- ✅ **Milestone 3.2: Teacher & Instruction Module** — 33/33 tests passing
- ✅ **Milestone 3.3: Administration & Enrollments** — 46/46 tests passing
- ✅ **Milestone 3.4: Campus Notices Module** — 36/36 tests passing
- ✅ **Milestone 3.5: Module Integration & Verification** — 23/23 end-to-end workflow tests passing

Total automated regression test suite: **179/179 passing tests across 6 suites**.
Backend and frontend production builds: **0 errors**. Database integrity: **0 orphaned records**.

Phase 3 is complete and ready for pre-commit review and Phase 4 initiation.
