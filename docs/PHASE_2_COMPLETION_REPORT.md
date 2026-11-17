# Phase 2 Completion Report: Database Integration & Authentication System

**Project:** Containerized Student Management System Deployment Using Docker and Google Kubernetes Engine (GKE)  
**Phase:** 2 — Database Integration & Authentication System  
**Date:** November 18, 2026  
**Status:** ✅ COMPLETE  

---

## Executive Summary

Phase 2 successfully established the foundational data layer and zero-trust authentication infrastructure for the Student Management System. The Node.js/Express backend was connected to a MySQL 8.0 instance via connection pooling (`mysql2/promise`). The relational schema comprising all 11 tables was migrated, seeded with realistic academic records, and verified. A secure authentication pipeline was built incorporating bcrypt password hashing, JWT signing/verification, rate limiting, and Role-Based Access Control (RBAC) with anti-tampering record ownership validation. On the frontend, a dedicated academic login page (`/login`), React authentication context (`AuthContext`), route protection guard (`ProtectedRoute` with HTTP 403 handling), and dynamic role-based navigation were implemented. All 15 automated integration tests and end-to-end browser workflows passed with zero errors.

---

## 1. Database Integration Status

The backend was integrated with MySQL 8.0 using `mysql2/promise` connection pooling with automatic reconnection, keep-alives, and health probing.

- **Engine:** MySQL Server 8.0.x
- **Host / Port:** `127.0.0.1:3306`
- **Database Name:** `student_management`
- **Connection Strategy:** Parameterized connection pool with configurable limits (`DB_CONNECTION_LIMIT=10`).
- **Health Probing:** `GET /api/v1/health` accurately probes the live MySQL connection using a lightweight `SELECT 1` ping.
  - When MySQL is running: Returns HTTP 200 with `{ connected: true, host: "127.0.0.1", database: "student_management" }`.
  - When MySQL is unreachable: Returns HTTP 200 with `{ connected: false, message: "Database connection failed" }` while keeping the API operational.
  - Zero sensitive database credentials (passwords, usernames) are exposed in any API response.

---

## 2. Schema Migration & Table Verification

Database migrations were executed using `database/run-migrations.js` which safely applied `database/migrations/001_initial_schema.sql` and `database/seed/sample_data.sql`.

### Relational Schema Verification (All 11 Tables)

| # | Table Name | Purpose | Primary Key | Foreign Keys / Relationships |
|---|------------|---------|-------------|------------------------------|
| 1 | `users` | Core user identity & authentication credentials | `id` (INT AUTO_INCREMENT) | None (Master identity table) |
| 2 | `students` | Student demographic & academic profiles | `id` (INT AUTO_INCREMENT) | `user_id` -> `users(id)` ON DELETE CASCADE |
| 3 | `teachers` | Faculty department & designation records | `id` (INT AUTO_INCREMENT) | `user_id` -> `users(id)` ON DELETE CASCADE |
| 4 | `courses` | Academic course catalog & credit weights | `id` (INT AUTO_INCREMENT) | `department` index |
| 5 | `enrollments` | Student course registrations & semesters | `id` (INT AUTO_INCREMENT) | `student_id` -> `students(id)`, `course_id` -> `courses(id)` |
| 6 | `attendance_sessions` | Class lecture session definitions | `id` (INT AUTO_INCREMENT) | `course_id` -> `courses(id)`, `teacher_id` -> `teachers(id)` |
| 7 | `attendance_records` | Individual student presence marks | `id` (INT AUTO_INCREMENT) | `session_id` -> `attendance_sessions(id)`, `student_id` -> `students(id)` |
| 8 | `assessments` | Exams, quizzes, and project evaluations | `id` (INT AUTO_INCREMENT) | `course_id` -> `courses(id)` |
| 9 | `marks` | Student assessment scores & feedback | `id` (INT AUTO_INCREMENT) | `assessment_id` -> `assessments(id)`, `student_id` -> `students(id)` |
| 10 | `notices` | Institution announcements & notifications | `id` (INT AUTO_INCREMENT) | `author_id` -> `users(id)` |
| 11 | `files` | Staged file uploads & metadata | `id` (INT AUTO_INCREMENT) | `uploaded_by` -> `users(id)` |

### Seeded Table Row Counts

| Table Name | Row Count | Sample Data Description |
|------------|-----------|-------------------------|
| `users` | 5 | 1 Administrator, 2 Faculty Teachers, 2 Enrolled Students |
| `teachers` | 2 | Prof. Sarah Jenkins (CS), Dr. Alan Turing (Math) |
| `students` | 2 | Omkar Gavali (TY-CS), Priya Sharma (SY-CS) |
| `courses` | 4 | Cloud Computing (CS301), Database Systems (CS302), Distributed Systems (CS401), OS (CS201) |
| `enrollments` | 4 | Student 1 & Student 2 enrolled in Semester 5 courses |
| `attendance_sessions` | 4 | Class attendance tracking sessions for CS301 & CS302 |
| `attendance_records` | 8 | Attendance logs (`present`, `absent`, `late`) |
| `assessments` | 3 | Mid-Term Exam (40%), Lab Practical (30%), Final Project (30%) |
| `marks` | 6 | Student scores mapped to assessments with faculty feedback |
| `notices` | 3 | Academic calendar notices, Cloud Computing lab schedules |
| `files` | 0 | File upload registry initialized |

---

## 3. Authentication System Architecture

```
[ Frontend Client ] 
       │ 
       │  POST /api/v1/auth/login { email, password }
       ▼
[ Rate Limiter ] ── (15 attempts / 15 mins per IP)
       │
[ Input Validator ] ── (Email regex, string constraints)
       │
[ Database Pool ] ── SELECT FROM users WHERE email = ? (Parameterized SQL)
       │
[ bcrypt.compare() ] ── Constant-time salt & hash verification
       │
[ JWT Generator ] ── Signs payload { id, email, role } with 24h expiration
       │
       ▼
{ success: true, token: "Bearer eyJhbG...", user: { id, email, role, profile } }
```

### Key Security & Implementation Details
1. **Password Hashing:** Passwords hashed with `bcryptjs` using cost factor 10. Plaintext passwords are never stored or logged.
2. **User Enumeration Prevention:** Login endpoint responds with generic `"Invalid email or password"` (HTTP 401) for non-existent users, incorrect passwords, or inactive accounts.
3. **Stateless JWT Authorization:** Decoupled JWT tokens signed using HMAC SHA-256 with 24-hour expiration (`24h`). Includes user ID, email, and role.
4. **Token Interception:** Frontend Axios client attaches `Authorization: Bearer <token>` automatically on authenticated requests.
5. **Rate Limiting:** Mounted `express-rate-limit` on `/api/v1/auth/login` to prevent credential stuffing and brute-force attacks (15 attempts per 15 minutes per IP).

---

## 4. Role-Based Access Control (RBAC) & Anti-Tampering

RBAC is enforced via modular Express middlewares:

### Middleware Stack
- `authenticate`: Validates HTTP `Authorization: Bearer <token>`, verifies JWT signature and expiry, and binds `req.user` to the request context.
- `authorize(...allowedRoles)`: Rejects unprivileged roles with HTTP 403 Forbidden: `"Forbidden: Insufficient role permissions"`.
- `requireSelfOrAdmin(paramKey)`: Ownership protection middleware. Validates that student and teacher users can only view and mutate their own profile IDs. Admins are permitted universal access.

### Role Permission Matrix

| Operation / Scope | Student (`student`) | Teacher (`teacher`) | Admin (`admin`) |
|-------------------|:-------------------:|:-------------------:|:---------------:|
| **Public Health Check** (`/api/v1/health`) | ✅ Allowed | ✅ Allowed | ✅ Allowed |
| **Authenticate / Login / Logout** | ✅ Allowed | ✅ Allowed | ✅ Allowed |
| **View Own Identity & Profile** (`/auth/me`) | ✅ Allowed | ✅ Allowed | ✅ Allowed |
| **Access Student Dashboard & Grades** | ✅ Allowed | ❌ Forbidden (403) | ✅ Allowed |
| **Access Other Student's Records** | ❌ Forbidden (403) | ❌ Forbidden (403) | ✅ Allowed |
| **Access Faculty Portal & Mark Attendance** | ❌ Forbidden (403) | ✅ Allowed | ✅ Allowed |
| **Access Administrative Portal & User CRUD** | ❌ Forbidden (403) | ❌ Forbidden (403) | ✅ Allowed |

---

## 5. Automated Backend Integration Test Results

Test suite: `backend/tests/auth.test.js` executed via `npm test`.

```
==================================================
🧪 RUNNING PHASE 2 AUTHENTICATION & RBAC TEST SUITE
==================================================

✅ PASS: 1. Invalid login returns 401 with generic error
✅ PASS: 2. Malformed input (missing password) returns 400
✅ PASS: 3. Admin login succeeds with JWT and masks password hash
✅ PASS: 4. Teacher login succeeds and returns faculty profile
✅ PASS: 5. Student login succeeds and returns student profile
✅ PASS: 6. Unauthenticated /me request rejected with 401
✅ PASS: 7. Authenticated /me returns profile data
✅ PASS: 8. RBAC: Student permitted on student endpoint
✅ PASS: 9. RBAC: Student denied on teacher endpoint (403)
✅ PASS: 10. RBAC: Student denied on admin endpoint (403)
✅ PASS: 11. RBAC: Admin permitted on admin endpoint
✅ PASS: 12. Ownership: Student can access own record (#1)
✅ PASS: 13. Ownership: Student denied access to other student record (#2)
✅ PASS: 14. Ownership: Admin permitted on any student record
✅ PASS: 15. Logout returns HTTP 200

==================================================
📊 TEST SUMMARY: 15 Passed, 0 Failed
==================================================
```

---

## 6. Frontend Authentication & RBAC UI Flow

The frontend was enhanced with complete end-to-end authentication workflows:

1. **Authentication Context (`AuthContext`):**
   - Persists JWT token in `localStorage`.
   - On application load, automatically verifies token against `/api/v1/auth/me` to restore the user session.
   - Centralizes `login` and `logout` operations across the React tree.

2. **Login View (`/login`):**
   - Clean, academic interface with institutional branding.
   - Password reveal/hide toggle, loading spinners, and inline error alerts.
   - Quick Demo Account buttons (`Admin`, `Teacher`, `Student`) with pre-configured seed credentials for rapid evaluation.

3. **Route Protection (`ProtectedRoute`):**
   - Unauthenticated visitors attempting to access `/student`, `/teacher`, or `/admin` are automatically redirected to `/login` with return-state preservation.
   - Authenticated users attempting to access routes outside their role receive an institutional **403 - Access Forbidden** view with a 1-click button to return to their authorized portal.

4. **Dynamic Header & Navigation:**
   - Previous temporary Phase 1 role switcher buttons were completely removed.
   - Top navbar displays live user profile avatar, full name, role badge, and a **Logout** button.
   - Sidebar filters navigation links dynamically based on the authenticated user's assigned role. Unauthenticated visitors see a prominent call-to-action to sign in.

---

## 7. Security Measures Implemented

| Security Domain | Mitigation Implemented |
|-----------------|------------------------|
| **SQL Injection** | Exclusively parameterized SQL queries (`?` placeholders) across all queries; no string concatenation. |
| **Credential Storage** | Adaptive cost bcrypt hashing (cost 10) with unique cryptographic salts. |
| **Brute Force & DoS** | Rate limiter configured for 15 login attempts per 15-minute window per IP. |
| **Session Hijacking** | Signed JWTs with strictly bounded 24-hour expiration. |
| **Data Leakage** | `password_hash` column is explicitly excluded from all SQL projections and API responses. |
| **Horizontal Privilege Escalation** | `requireSelfOrAdmin` middleware prevents students from viewing or tampering with peers' records. |
| **Credential Exposure in Git** | Database passwords and JWT secrets isolated in `.env` files; `.env` is verified in `.gitignore`. |

---

## 8. Files Created & Modified

### Backend
- `backend/src/types/express.d.ts` *(Created)*: Ambient type definitions for authenticated Express request.
- `backend/src/modules/auth/auth.validation.ts` *(Created)*: Input validation schemas for login requests.
- `backend/src/modules/auth/auth.service.ts` *(Created)*: Core authentication service with parameterized SQL & bcrypt.
- `backend/src/modules/auth/auth.middleware.ts` *(Created)*: Bearer token verification middleware.
- `backend/src/modules/auth/role.middleware.ts` *(Created)*: Role-based authorization & ownership enforcement.
- `backend/src/modules/auth/auth.controller.ts` *(Created)*: HTTP handlers for `/login`, `/logout`, `/me`.
- `backend/src/modules/auth/auth.routes.ts` *(Created)*: Auth route router with rate limiting.
- `backend/src/routes/index.ts` *(Modified)*: Mounted `/api/v1/auth` routes.
- `backend/tests/auth.test.js` *(Created)*: 15-test automated backend test suite.
- `backend/package.json` *(Modified)*: Added test script.

### Database
- `database/run-migrations.js` *(Created)*: Automated schema migration and table verification script.
- `database/seed/sample_data.sql` *(Modified)*: Updated with valid bcrypt hashes for default accounts.

### Frontend
- `frontend/src/services/api.ts` *(Modified)*: Added auth API interfaces and Axios request interceptor.
- `frontend/src/context/AuthContext.tsx` *(Created)*: React Auth context and hook provider.
- `frontend/src/routes/ProtectedRoute.tsx` *(Created)*: Role-based route guard and 403 Forbidden component.
- `frontend/src/pages/auth/Login.tsx` *(Created)*: Academic login portal with demo account fill buttons.
- `frontend/src/components/layout/Navbar.tsx` *(Modified)*: Removed role buttons; added profile info, role badge, and logout.
- `frontend/src/components/layout/Sidebar.tsx` *(Modified)*: Dynamic role-filtered navigation items.
- `frontend/src/App.tsx` *(Modified)*: Configured AuthProvider and ProtectedRoute wrappers.

---

## 9. Readiness for Phase 3

With Phase 2 fully complete and verified:
- **Phase 3: Backend Modules (CRUD Operations)** is ready to proceed.
- Next modules to implement:
  - Student Module (GET profile, enrolled courses, attendance summary, subject marks).
  - Teacher Module (GET assigned classes, mark attendance, enter student grades).
  - Admin Module (Manage student/teacher accounts, course assignments, publish notices).
