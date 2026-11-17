# Implementation Plan

## Containerized Student Management System Deployment Using Docker and Google Kubernetes Engine

> **Document Version:** 1.0
> **Created:** 2024-12-01
> **Last Updated:** 2024-12-01
> **Status:** Active

---

## Table of Contents

1. [Plan Overview](#plan-overview)
2. [Phase 0 — Project Initialization](#phase-0--project-initialization-complete)
3. [Phase 1 — Application Skeleton](#phase-1--application-skeleton)
4. [Phase 2 — Database and Authentication](#phase-2--database-and-authentication)
5. [Phase 3 — Backend Modules](#phase-3--backend-modules)
6. [Phase 4 — Frontend Modules](#phase-4--frontend-modules)
7. [Phase 5 — Application Testing](#phase-5--application-testing)
8. [Phase 6 — Docker](#phase-6--docker)
9. [Phase 7 — Google Cloud Preparation](#phase-7--google-cloud-preparation)
10. [Phase 8 — GKE Autopilot Deployment](#phase-8--gke-autopilot-deployment)
11. [Phase 9 — Kubernetes Demonstration](#phase-9--kubernetes-demonstration)
12. [Phase 10 — Finalization](#phase-10--finalization)
13. [Gantt-Style Overview](#gantt-style-overview)
14. [Dependency Graph](#dependency-graph)
15. [Risk Register](#risk-register)

---

## Plan Overview

This implementation plan defines **11 phases (0–10)** that take the Student Management System from initial project setup through full production deployment on Google Kubernetes Engine (GKE) Autopilot. Each phase is self-contained with clear objectives, deliverables, and verification criteria.

### Technology Stack Summary

| Layer        | Technology                        |
| ------------ | --------------------------------- |
| Frontend     | React 18 + Vite + TypeScript      |
| Backend      | Express.js + TypeScript           |
| Database     | MySQL 8.0                         |
| Containers   | Docker + Docker Compose           |
| Orchestration| GKE Autopilot (Kubernetes)        |
| Cloud DB     | Cloud SQL for MySQL               |
| Registry     | Google Artifact Registry          |
| Charts       | Recharts                          |
| Auth         | JWT (Access + Refresh tokens)     |

### Roles

| Role          | Capabilities                                                     |
| ------------- | ---------------------------------------------------------------- |
| Administrator | Full CRUD on students, teachers, courses; enrollments; reports   |
| Teacher       | Manage attendance, marks/assessments for assigned courses; notices|
| Student       | View profile, courses, attendance, marks, notices (read-only)    |

---

## Phase 0 — Project Initialization (COMPLETE)

> **Status:** ✅ COMPLETE
> **Complexity:** Low

### Objectives

- Establish workspace, version control, and project documentation foundation.
- Define the full project specification and roadmap before writing any application code.

### Key Tasks

1. Inspect and audit the workspace directory structure.
2. Initialize Git repository with `.gitignore` for Node.js, Docker, and IDE files.
3. Write the project specification document (`PROJECT_SPEC.md`).
4. Write the implementation plan document (`IMPLEMENTATION_PLAN.md` — this file).
5. Create the documentation directory structure under `docs/`.
6. Define the project roadmap and milestone list.

### Dependencies

- None (this is the starting phase).

### Deliverables

| # | Deliverable                        | Path                          |
| - | ---------------------------------- | ----------------------------- |
| 1 | Project specification              | `docs/PROJECT_SPEC.md`        |
| 2 | Implementation plan                | `docs/IMPLEMENTATION_PLAN.md` |
| 3 | Initialized Git repository         | `.git/`                       |
| 4 | `.gitignore`                       | `.gitignore`                  |

### Verification Criteria

- [x] `git status` runs without errors.
- [x] All documentation files exist and render correctly.
- [x] Project specification covers all 8 modules and 11 tables.

---

## Phase 1 — Application Skeleton

> **Status:** 🔲 NOT STARTED
> **Complexity:** Medium

### Objectives

- Scaffold the frontend (React + Vite + TypeScript) and backend (Express + TypeScript) applications.
- Create Dockerfiles with multi-stage builds for both services.
- Write a Docker Compose file to orchestrate frontend, backend, and MySQL.
- Confirm the full stack runs locally in both dev mode and containerized mode.

### Key Tasks

1. **Frontend scaffold**
   - `npm create vite@latest frontend -- --template react-ts`
   - Install dependencies: `react-router-dom`, `axios`, `recharts`, `@mui/material` (or Tailwind CSS).
   - Create initial layout: `App.tsx`, `Router`, `Navbar`, `Footer`, `LoginPage` placeholder.
   - Configure Vite proxy to forward `/api` requests to the backend in dev mode.

2. **Backend scaffold**
   - Initialize: `npm init`, install `express`, `typescript`, `ts-node-dev`, `cors`, `dotenv`, `mysql2`, `jsonwebtoken`, `bcryptjs`.
   - Create folder structure: `src/`, `src/routes/`, `src/controllers/`, `src/middleware/`, `src/models/`, `src/config/`.
   - Implement health endpoint: `GET /api/v1/health` → `{ status: "ok", timestamp, uptime }`.
   - Configure MySQL connection pool using `mysql2/promise`.
   - Add `.env.example` with all required environment variables.

3. **Dockerfiles (multi-stage)**
   - `frontend/Dockerfile`: Stage 1 — build with Node; Stage 2 — serve with Nginx.
   - `backend/Dockerfile`: Stage 1 — build TS to JS; Stage 2 — run with Node alpine.
   - Add `.dockerignore` files to exclude `node_modules`, `.git`, etc.

4. **Docker Compose**
   - `docker-compose.yml` with three services: `frontend`, `backend`, `db` (MySQL 8.0).
   - Define volumes for MySQL data persistence.
   - Define network for inter-service communication.
   - Set environment variables via `.env` file.

5. **Local verification**
   - Run `npm run dev` on both frontend and backend — verify at `localhost:5173` and `localhost:3000`.
   - Run `docker compose up --build` — verify all three containers start and communicate.

### Dependencies

| Dependency         | From Phase |
| ------------------ | ---------- |
| Project repository | Phase 0    |

### Deliverables

| # | Deliverable                                 | Path                        |
| - | ------------------------------------------- | --------------------------- |
| 1 | Frontend application scaffold               | `frontend/`                 |
| 2 | Backend application scaffold                | `backend/`                  |
| 3 | Frontend Dockerfile (multi-stage)           | `frontend/Dockerfile`       |
| 4 | Backend Dockerfile (multi-stage)            | `backend/Dockerfile`        |
| 5 | Docker Compose configuration                | `docker-compose.yml`        |
| 6 | Environment variable template               | `.env.example`              |

### Verification Criteria

- [ ] `GET /api/v1/health` returns `200 OK` with valid JSON.
- [ ] Frontend loads at `localhost:5173` with a placeholder login page.
- [ ] Backend connects to MySQL and logs "Database connected".
- [ ] `docker compose up` starts all 3 containers with exit code 0.
- [ ] Frontend container serves via Nginx at `localhost:80`.
- [ ] Backend container responds at `localhost:3000/api/v1/health`.

---

## Phase 2 — Database and Authentication

> **Status:** 🔲 NOT STARTED
> **Complexity:** High

### Objectives

- Design and create all 11 database tables with proper relationships, constraints, and indexes.
- Implement database migration and seed scripts for reproducible setup.
- Build JWT-based authentication (login/logout) with role-based authorization middleware.
- Protect frontend routes based on user roles.

### Key Tasks

1. **MySQL schema creation (11 tables)**

   ```
   users            — id, email, password_hash, role, is_active, created_at, updated_at
   students         — id, user_id(FK), roll_number, name, email, phone, department, year, created_at
   teachers         — id, user_id(FK), employee_id, name, email, phone, department, designation, created_at
   courses          — id, course_code, name, department, semester, credits, teacher_id(FK), created_at
   enrollments      — id, student_id(FK), course_id(FK), enrolled_at, status
   attendance_sessions — id, course_id(FK), date, topic, created_by(FK), created_at
   attendance_records  — id, session_id(FK), student_id(FK), status(P/A/L), marked_at
   assessments      — id, course_id(FK), title, type(quiz/midterm/final/assignment), max_marks, date
   marks            — id, assessment_id(FK), student_id(FK), marks_obtained, remarks, graded_by(FK)
   notices          — id, title, content, target_role, created_by(FK), created_at, updated_at
   files            — id, filename, original_name, mime_type, size, uploaded_by(FK), entity_type, entity_id, created_at
   ```

2. **Migration scripts**
   - Create `backend/src/database/migrations/` directory.
   - Write `001_create_tables.sql` — full schema with foreign keys and indexes.
   - Write migration runner script in TypeScript to execute SQL files in order.

3. **Seed data**
   - Create `backend/src/database/seeds/` directory.
   - Seed an admin user: `admin@sms.com / admin123`.
   - Seed 3 sample teachers with user accounts.
   - Seed 10 sample students with user accounts.
   - Seed 5 sample courses linked to teachers.
   - Seed enrollments linking students to courses.
   - Passwords hashed with `bcryptjs`.

4. **Login / Logout implementation**
   - `POST /api/v1/auth/login` — validate credentials, return JWT access token (15 min) + refresh token (7 days).
   - `POST /api/v1/auth/logout` — invalidate refresh token.
   - `POST /api/v1/auth/refresh` — issue new access token using refresh token.
   - `GET /api/v1/auth/me` — return current user profile from token.

5. **JWT auth middleware**
   - Extract Bearer token from `Authorization` header.
   - Verify token signature and expiry.
   - Attach `req.user = { id, email, role }` to the request.
   - Return `401 Unauthorized` for missing/invalid tokens.

6. **Role-based authorization middleware**
   - `authorize(...roles: string[])` — middleware factory.
   - Check `req.user.role` against allowed roles array.
   - Return `403 Forbidden` if the role is not permitted.

7. **Frontend auth integration**
   - Login page with email/password form.
   - Store JWT in `localStorage` (or `httpOnly` cookie).
   - Axios interceptor to attach `Authorization` header.
   - Protected route wrapper (`<PrivateRoute roles={[...]} />`).
   - Redirect unauthenticated users to `/login`.
   - Role-based sidebar navigation.

### Dependencies

| Dependency               | From Phase |
| ------------------------ | ---------- |
| Backend scaffold         | Phase 1    |
| Frontend scaffold        | Phase 1    |
| MySQL container running  | Phase 1    |

### Deliverables

| # | Deliverable                        | Path                                      |
| - | ---------------------------------- | ----------------------------------------- |
| 1 | Database migration scripts         | `backend/src/database/migrations/`        |
| 2 | Seed data scripts                  | `backend/src/database/seeds/`             |
| 3 | Auth controller and routes         | `backend/src/routes/auth.routes.ts`       |
| 4 | Auth middleware                    | `backend/src/middleware/auth.middleware.ts`|
| 5 | RBAC middleware                    | `backend/src/middleware/role.middleware.ts`|
| 6 | Login page component               | `frontend/src/pages/Login.tsx`            |
| 7 | Route guards                       | `frontend/src/components/PrivateRoute.tsx`|

### Verification Criteria

- [ ] All 11 tables created with correct foreign key relationships.
- [ ] `npm run migrate` creates tables idempotently.
- [ ] `npm run seed` populates sample data successfully.
- [ ] Login returns valid JWT; decoded token contains `{ id, email, role }`.
- [ ] Protected endpoints return `401` without token.
- [ ] Admin endpoints return `403` when accessed by student/teacher role.
- [ ] Frontend redirects unauthenticated user to `/login`.
- [ ] After login, user sees role-appropriate dashboard.

---

## Phase 3 — Backend Modules

> **Status:** 🔲 NOT STARTED
> **Complexity:** High

### Objectives

- Implement all CRUD API endpoints for each module with proper validation, pagination, and role-based access.
- Follow RESTful conventions with API versioning under `/api/v1/`.

### Key Tasks

1. **Student APIs**
   - `GET    /api/v1/students`         — List students (Admin, Teacher) — paginated, search by name/roll/department.
   - `GET    /api/v1/students/:id`     — Get student details (Admin, Teacher, own Student).
   - `POST   /api/v1/students`         — Create student (Admin).
   - `PUT    /api/v1/students/:id`     — Update student (Admin).
   - `DELETE /api/v1/students/:id`     — Soft-delete student (Admin).

2. **Teacher APIs**
   - `GET    /api/v1/teachers`         — List teachers (Admin) — paginated, search.
   - `GET    /api/v1/teachers/:id`     — Get teacher details (Admin, own Teacher).
   - `POST   /api/v1/teachers`         — Create teacher (Admin).
   - `PUT    /api/v1/teachers/:id`     — Update teacher (Admin).
   - `DELETE /api/v1/teachers/:id`     — Soft-delete teacher (Admin).

3. **Course APIs**
   - `GET    /api/v1/courses`          — List courses (all roles) — filter by department, semester, teacher.
   - `GET    /api/v1/courses/:id`      — Get course details with enrolled students.
   - `POST   /api/v1/courses`          — Create course (Admin).
   - `PUT    /api/v1/courses/:id`      — Update course (Admin).
   - `DELETE /api/v1/courses/:id`      — Delete course (Admin).

4. **Enrollment APIs**
   - `GET    /api/v1/enrollments`                  — List enrollments (Admin).
   - `POST   /api/v1/courses/:courseId/enroll`      — Enroll student (Admin).
   - `DELETE /api/v1/courses/:courseId/unenroll/:studentId` — Unenroll student (Admin).
   - `GET    /api/v1/students/:id/courses`          — Get student's enrolled courses.

5. **Attendance APIs**
   - `POST   /api/v1/attendance/sessions`           — Create attendance session (Teacher).
   - `GET    /api/v1/attendance/sessions`            — List sessions by course (Teacher, Admin).
   - `POST   /api/v1/attendance/sessions/:id/records` — Mark attendance for all enrolled students (Teacher).
   - `GET    /api/v1/attendance/students/:id`        — Get student's attendance summary (Student, Teacher, Admin).
   - `GET    /api/v1/attendance/courses/:id/report`  — Get course attendance report (Teacher, Admin).

6. **Assessment APIs**
   - `POST   /api/v1/assessments`              — Create assessment (Teacher).
   - `GET    /api/v1/assessments`              — List assessments by course (Teacher, Admin, Student).
   - `PUT    /api/v1/assessments/:id`          — Update assessment (Teacher).
   - `DELETE /api/v1/assessments/:id`          — Delete assessment (Teacher).

7. **Marks APIs**
   - `POST   /api/v1/marks`                   — Enter marks for an assessment (Teacher).
   - `PUT    /api/v1/marks/:id`               — Update marks (Teacher).
   - `GET    /api/v1/marks/assessments/:id`    — Get all marks for an assessment (Teacher, Admin).
   - `GET    /api/v1/marks/students/:id`       — Get student's marks across courses (Student, Admin).
   - `GET    /api/v1/marks/courses/:id/report` — Course marks report (Teacher, Admin).

8. **Notice APIs**
   - `GET    /api/v1/notices`                  — List notices (filtered by target_role).
   - `GET    /api/v1/notices/:id`              — Get notice details.
   - `POST   /api/v1/notices`                  — Create notice (Teacher, Admin).
   - `PUT    /api/v1/notices/:id`              — Update notice (author only).
   - `DELETE /api/v1/notices/:id`              — Delete notice (author or Admin).

9. **Input validation**
   - Use `express-validator` or `zod` for request body/query validation.
   - Validate email format, required fields, numeric ranges, enum values.
   - Return `422 Unprocessable Entity` with field-level error messages.

10. **Standard response format**
    ```json
    {
      "success": true,
      "data": { ... },
      "pagination": { "page": 1, "limit": 20, "total": 150, "totalPages": 8 },
      "message": "Students retrieved successfully"
    }
    ```

### Dependencies

| Dependency                    | From Phase |
| ----------------------------- | ---------- |
| Database schema and seed data | Phase 2    |
| Auth & RBAC middleware        | Phase 2    |

### Deliverables

| # | Deliverable                             | Path                               |
| - | --------------------------------------- | ---------------------------------- |
| 1 | Student routes, controller, model       | `backend/src/routes/student.*`     |
| 2 | Teacher routes, controller, model       | `backend/src/routes/teacher.*`     |
| 3 | Course routes, controller, model        | `backend/src/routes/course.*`      |
| 4 | Enrollment routes, controller, model    | `backend/src/routes/enrollment.*`  |
| 5 | Attendance routes, controller, model    | `backend/src/routes/attendance.*`  |
| 6 | Assessment routes, controller, model    | `backend/src/routes/assessment.*`  |
| 7 | Marks routes, controller, model         | `backend/src/routes/marks.*`       |
| 8 | Notice routes, controller, model        | `backend/src/routes/notice.*`      |
| 9 | Validation schemas                      | `backend/src/validators/`          |
| 10| Error handling middleware               | `backend/src/middleware/error.*`   |

### Verification Criteria

- [ ] All CRUD endpoints return correct status codes (200, 201, 400, 401, 403, 404, 422).
- [ ] Pagination works: `?page=2&limit=10` returns correct subset.
- [ ] Search/filter: `?search=john&department=CS` filters correctly.
- [ ] Role-based access enforced on every endpoint.
- [ ] Foreign key constraints prevent orphaned records.
- [ ] Input validation rejects malformed requests with descriptive errors.

---

## Phase 4 — Frontend Modules

> **Status:** 🔲 NOT STARTED
> **Complexity:** High

### Objectives

- Build role-specific dashboards with full CRUD interfaces for each module.
- Implement charts, data tables, forms, and responsive layouts.
- Handle loading, error, and empty states gracefully.

### Key Tasks

1. **Shared components**
   - `DataTable` — sortable, paginated table component.
   - `FormModal` — reusable modal for create/edit forms.
   - `LoadingSpinner`, `ErrorAlert`, `EmptyState` components.
   - `ConfirmDialog` — delete confirmation modal.
   - `StatsCard` — dashboard statistics card.
   - `Sidebar` — role-based navigation sidebar.

2. **Student Dashboard**
   - **Profile page:** View/edit personal information.
   - **My Courses:** List of enrolled courses with details.
   - **My Attendance:** Attendance summary per course (percentage, present/absent counts); pie/bar chart.
   - **My Marks:** Marks per course per assessment; tabular view + bar chart.
   - **Notices:** List of notices targeted to students.

3. **Teacher Dashboard**
   - **My Courses:** Courses assigned to the teacher.
   - **Attendance Marking:** Select course → create session → mark P/A/L for each student.
   - **Attendance Reports:** View per-course attendance statistics.
   - **Marks Entry:** Select course → select/create assessment → enter marks per student.
   - **Marks Reports:** Course-level marks summary.
   - **Notices:** Create, edit, delete notices; view own notices.

4. **Admin Dashboard**
   - **Overview Stats:** Total students, teachers, courses, enrollments (StatsCards + charts).
   - **Student Management:** CRUD table with search/filter, create/edit forms.
   - **Teacher Management:** CRUD table with search/filter, create/edit forms.
   - **Course Management:** CRUD table, assign teachers.
   - **Enrollment Management:** Enroll/unenroll students in courses.
   - **Attendance Reports:** System-wide or per-course attendance reports.
   - **Marks/Results Reports:** System-wide or per-course marks/results.
   - **Notice Management:** Create system-wide notices, manage all notices.

5. **Charts and visualizations (Recharts)**
   - Attendance pie chart (present/absent/late).
   - Marks distribution bar chart.
   - Admin overview: enrollment trends line chart, department-wise student count.

6. **Error, loading, and empty states**
   - Skeleton loaders during API calls.
   - Error boundary for uncaught React errors.
   - Friendly "No data found" illustrations for empty lists.
   - Toast notifications for success/error actions.

### Dependencies

| Dependency                   | From Phase |
| ---------------------------- | ---------- |
| All backend APIs functional  | Phase 3    |
| Auth & protected routes      | Phase 2    |

### Deliverables

| # | Deliverable                            | Path                           |
| - | -------------------------------------- | ------------------------------ |
| 1 | Shared UI components library           | `frontend/src/components/`     |
| 2 | Student dashboard pages                | `frontend/src/pages/student/`  |
| 3 | Teacher dashboard pages                | `frontend/src/pages/teacher/`  |
| 4 | Admin dashboard pages                  | `frontend/src/pages/admin/`    |
| 5 | API service layer (Axios)              | `frontend/src/services/`       |
| 6 | Type definitions                       | `frontend/src/types/`          |
| 7 | Chart components                       | `frontend/src/components/charts/` |

### Verification Criteria

- [ ] All three role dashboards load without errors after login.
- [ ] CRUD operations complete successfully with toast feedback.
- [ ] Data tables support pagination, sorting, and search.
- [ ] Charts render with real data from the backend.
- [ ] Empty states display when no data is available.
- [ ] Application is responsive on tablet and desktop viewports.
- [ ] No console errors or unhandled promise rejections.

---

## Phase 5 — Application Testing

> **Status:** 🔲 NOT STARTED
> **Complexity:** Medium

### Objectives

- Validate the complete application through API testing, auth/RBAC testing, database integrity checks, and frontend component testing.
- Identify and fix bugs before containerization.

### Key Tasks

1. **API testing**
   - Create Postman collection with requests for all endpoints.
   - Organize by module: Auth, Students, Teachers, Courses, Attendance, Marks, Notices.
   - Include pre-request scripts for automatic token management.
   - Test all CRUD operations, edge cases, and error scenarios.
   - Export collection to `docs/postman/`.

2. **Auth and RBAC testing**
   - Test login with valid/invalid credentials.
   - Test expired token handling (401 response).
   - Test each endpoint with all three roles — verify correct 200/403 behavior.
   - Test refresh token flow.
   - Test logout invalidation.

3. **Database integrity testing**
   - Verify foreign key constraints (e.g., deleting a course with enrollments).
   - Verify unique constraints (duplicate email, roll number, employee ID).
   - Verify cascade behavior on related records.
   - Verify data consistency after concurrent operations.

4. **Frontend component testing**
   - Test login flow end-to-end (login → dashboard → logout).
   - Test CRUD flows for each management page.
   - Test role switching (login as admin, teacher, student).
   - Test form validation (required fields, email format).
   - Test navigation and routing guards.

5. **Integration testing**
   - Test full workflows:
     - Admin creates teacher → teacher logs in → creates session → marks attendance.
     - Admin creates student → enrolls in course → student views marks.
   - Verify data consistency across frontend and backend.

6. **Bug fixes**
   - Triage and fix bugs found during testing.
   - Document known issues if any remain.

### Dependencies

| Dependency                       | From Phase |
| -------------------------------- | ---------- |
| All backend APIs complete        | Phase 3    |
| All frontend modules complete    | Phase 4    |

### Deliverables

| # | Deliverable                            | Path                           |
| - | -------------------------------------- | ------------------------------ |
| 1 | Postman collection                     | `docs/postman/sms-api.json`    |
| 2 | Test results summary                   | `docs/TESTING_REPORT.md`       |
| 3 | Bug fix commits                        | Git history                    |

### Verification Criteria

- [ ] All Postman tests pass (green) for every endpoint.
- [ ] No role escalation vulnerabilities found.
- [ ] Database constraints prevent invalid data entry.
- [ ] All CRUD flows work end-to-end without errors.
- [ ] Testing report documents all test cases and results.

---

## Phase 6 — Docker

> **Status:** 🔲 NOT STARTED
> **Complexity:** Medium

### Objectives

- Create production-optimized Docker images for frontend and backend.
- Validate full-stack communication (frontend ↔ backend ↔ MySQL) in containers.
- Ensure data persistence through Docker volumes and implement container health checks.

### Key Tasks

1. **Production Dockerfiles**
   - **Frontend (`frontend/Dockerfile`)**
     - Stage 1 (`build`): `node:20-alpine` — install deps, build Vite app.
     - Stage 2 (`production`): `nginx:alpine` — copy built assets, custom `nginx.conf` for SPA routing.
     - Final image size target: < 50 MB.
   - **Backend (`backend/Dockerfile`)**
     - Stage 1 (`build`): `node:20-alpine` — install deps, compile TypeScript.
     - Stage 2 (`production`): `node:20-alpine` — copy compiled JS + production `node_modules`.
     - Final image size target: < 200 MB.

2. **Docker Compose full stack**
   ```yaml
   services:
     frontend:
       build: ./frontend
       ports: ["80:80"]
       depends_on: [backend]
     backend:
       build: ./backend
       ports: ["3000:3000"]
       depends_on: [db]
       environment: [DB_HOST, DB_PORT, DB_USER, DB_PASS, DB_NAME, JWT_SECRET]
     db:
       image: mysql:8.0
       ports: ["3306:3306"]
       volumes: [mysql_data:/var/lib/mysql]
       environment: [MYSQL_ROOT_PASSWORD, MYSQL_DATABASE]
   volumes:
     mysql_data:
   ```

3. **Communication verification**
   - Frontend (Nginx) proxies `/api` to `backend:3000`.
   - Backend connects to `db:3306`.
   - Full login → CRUD → data retrieval flow works in containers.

4. **Data persistence**
   - `docker compose down` then `docker compose up` — verify MySQL data survives.
   - Verify volume mounts with `docker volume inspect`.

5. **Container health checks**
   ```dockerfile
   # Backend
   HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
     CMD wget -qO- http://localhost:3000/api/v1/health || exit 1

   # Frontend
   HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
     CMD wget -qO- http://localhost:80 || exit 1
   ```

6. **Docker image optimization**
   - Use `.dockerignore` to exclude unnecessary files.
   - Minimize layer count.
   - Use `--no-cache` for clean builds.
   - Scan images for vulnerabilities with `docker scout` (optional).

### Dependencies

| Dependency                 | From Phase |
| -------------------------- | ---------- |
| Application fully tested   | Phase 5    |
| Dockerfiles from skeleton  | Phase 1    |

### Deliverables

| # | Deliverable                            | Path                             |
| - | -------------------------------------- | -------------------------------- |
| 1 | Production frontend Dockerfile         | `frontend/Dockerfile`            |
| 2 | Production backend Dockerfile          | `backend/Dockerfile`             |
| 3 | Nginx configuration                    | `frontend/nginx.conf`            |
| 4 | Docker Compose (production)            | `docker-compose.yml`             |
| 5 | Docker documentation                   | `docs/DOCKER_GUIDE.md`           |

### Verification Criteria

- [ ] `docker compose up --build` starts all 3 services without errors.
- [ ] `docker compose ps` shows all services "healthy".
- [ ] Full application workflow works at `http://localhost`.
- [ ] Data persists across `docker compose down && docker compose up`.
- [ ] Frontend image < 50 MB, backend image < 200 MB.
- [ ] `docker compose logs` shows no errors.

---

## Phase 7 — Google Cloud Preparation

> **Status:** 🔲 NOT STARTED
> **Complexity:** Medium

### Objectives

- Set up the GCP project, enable required APIs, and configure billing budgets.
- Create Artifact Registry for Docker images.
- Create Cloud SQL for MySQL instance and migrate the schema.
- Configure IAM roles and service accounts for secure access.

### Key Tasks

1. **GCP project setup**
   - Create GCP project: `student-mgmt-system` (or use existing).
   - Enable billing and set a budget alert (e.g., $20/month).
   - Enable required APIs:
     - Kubernetes Engine API
     - Artifact Registry API
     - Cloud SQL Admin API
     - Compute Engine API
     - Cloud Resource Manager API

2. **Artifact Registry creation**
   - Create Docker repository: `sms-images` in region `asia-south1` (Mumbai).
   - Configure `docker` credential helper for `gcloud`:
     ```bash
     gcloud auth configure-docker asia-south1-docker.pkg.dev
     ```

3. **Push Docker images**
   - Tag images:
     ```bash
     docker tag sms-frontend asia-south1-docker.pkg.dev/PROJECT_ID/sms-images/frontend:v1.0
     docker tag sms-backend  asia-south1-docker.pkg.dev/PROJECT_ID/sms-images/backend:v1.0
     ```
   - Push to Artifact Registry:
     ```bash
     docker push asia-south1-docker.pkg.dev/PROJECT_ID/sms-images/frontend:v1.0
     docker push asia-south1-docker.pkg.dev/PROJECT_ID/sms-images/backend:v1.0
     ```

4. **IAM configuration**
   - Create service account: `gke-workload-sa` with roles:
     - `roles/cloudsql.client` — for Cloud SQL access.
     - `roles/artifactregistry.reader` — for pulling images.
   - Enable Workload Identity for GKE (Phase 8).

5. **Cloud SQL instance creation**
   - Create Cloud SQL for MySQL instance:
     - Instance ID: `sms-mysql`
     - MySQL version: 8.0
     - Region: `asia-south1`
     - Machine type: `db-f1-micro` (for cost savings)
     - Storage: 10 GB SSD
     - Enable private IP (or use Cloud SQL Auth Proxy).
   - Create database: `student_management`
   - Create user: `sms_app` with strong password.

6. **Schema migration to Cloud SQL**
   - Connect to Cloud SQL using Cloud SQL Auth Proxy locally.
   - Run migration scripts from Phase 2 against Cloud SQL.
   - Run seed scripts to populate initial data.
   - Verify all 11 tables exist and data is correct.

### Dependencies

| Dependency                       | From Phase |
| -------------------------------- | ---------- |
| Docker images built and tested   | Phase 6    |
| Migration and seed scripts       | Phase 2    |

### Deliverables

| # | Deliverable                            | Description                      |
| - | -------------------------------------- | -------------------------------- |
| 1 | GCP project with APIs enabled          | Console verification             |
| 2 | Artifact Registry with pushed images   | `asia-south1-docker.pkg.dev/...` |
| 3 | Cloud SQL instance running             | `sms-mysql` instance             |
| 4 | Database schema migrated               | 11 tables in Cloud SQL           |
| 5 | IAM service accounts configured        | `gke-workload-sa`                |
| 6 | GCP setup documentation                | `docs/GCP_SETUP.md`              |

### Verification Criteria

- [ ] `gcloud projects describe PROJECT_ID` returns project info.
- [ ] `gcloud artifacts repositories list` shows `sms-images`.
- [ ] `gcloud sql instances describe sms-mysql` shows RUNNING state.
- [ ] Connecting to Cloud SQL via proxy shows all 11 tables.
- [ ] Docker images visible in Artifact Registry console.
- [ ] Billing budget alert configured.

---

## Phase 8 — GKE Autopilot Deployment

> **Status:** 🔲 NOT STARTED
> **Complexity:** High

### Objectives

- Create a GKE Autopilot cluster and deploy the full application.
- Configure Kubernetes resources: Deployments, Services, ConfigMaps, Secrets, and Ingress.
- Connect the backend to Cloud SQL.
- Verify end-to-end functionality in the cloud environment.

### Key Tasks

1. **Create GKE Autopilot cluster**
   ```bash
   gcloud container clusters create-auto sms-cluster \
     --region=asia-south1 \
     --project=PROJECT_ID
   ```
   - Configure `kubectl` credentials:
     ```bash
     gcloud container clusters get-credentials sms-cluster --region=asia-south1
     ```

2. **Kubernetes namespace**
   ```bash
   kubectl create namespace sms
   kubectl config set-context --current --namespace=sms
   ```

3. **ConfigMaps**
   ```yaml
   apiVersion: v1
   kind: ConfigMap
   metadata:
     name: backend-config
     namespace: sms
   data:
     DB_HOST: "127.0.0.1"          # Cloud SQL Proxy sidecar
     DB_PORT: "3306"
     DB_NAME: "student_management"
     NODE_ENV: "production"
     API_VERSION: "v1"
   ```

4. **Secrets**
   ```bash
   kubectl create secret generic db-credentials \
     --from-literal=DB_USER=sms_app \
     --from-literal=DB_PASS=<password> \
     --from-literal=JWT_SECRET=<secret> \
     -n sms
   ```

5. **Backend Deployment** (with Cloud SQL Auth Proxy sidecar)
   ```yaml
   apiVersion: apps/v1
   kind: Deployment
   metadata:
     name: backend
     namespace: sms
   spec:
     replicas: 2
     selector:
       matchLabels:
         app: backend
     template:
       spec:
         serviceAccountName: gke-workload-sa
         containers:
           - name: backend
             image: asia-south1-docker.pkg.dev/PROJECT/sms-images/backend:v1.0
             ports:
               - containerPort: 3000
             envFrom:
               - configMapRef:
                   name: backend-config
               - secretRef:
                   name: db-credentials
             readinessProbe:
               httpGet:
                 path: /api/v1/health
                 port: 3000
               initialDelaySeconds: 10
             livenessProbe:
               httpGet:
                 path: /api/v1/health
                 port: 3000
               initialDelaySeconds: 15
           - name: cloud-sql-proxy
             image: gcr.io/cloud-sql-connectors/cloud-sql-proxy:2.1.0
             args: ["--structured-logs", "PROJECT:asia-south1:sms-mysql"]
   ```

6. **Frontend Deployment**
   ```yaml
   apiVersion: apps/v1
   kind: Deployment
   metadata:
     name: frontend
     namespace: sms
   spec:
     replicas: 2
     selector:
       matchLabels:
         app: frontend
     template:
       spec:
         containers:
           - name: frontend
             image: asia-south1-docker.pkg.dev/PROJECT/sms-images/frontend:v1.0
             ports:
               - containerPort: 80
   ```

7. **Services**
   ```yaml
   # Backend Service (ClusterIP)
   apiVersion: v1
   kind: Service
   metadata:
     name: backend-service
   spec:
     selector:
       app: backend
     ports:
       - port: 3000
         targetPort: 3000
     type: ClusterIP
   ---
   # Frontend Service (ClusterIP)
   apiVersion: v1
   kind: Service
   metadata:
     name: frontend-service
   spec:
     selector:
       app: frontend
     ports:
       - port: 80
         targetPort: 80
     type: ClusterIP
   ```

8. **Ingress / Gateway API**
   - Configure an Ingress resource or GKE Gateway to route:
     - `/` → `frontend-service:80`
     - `/api/*` → `backend-service:3000`
   - Optionally configure a managed SSL certificate.

9. **Workload Identity binding**
   ```bash
   gcloud iam service-accounts add-iam-policy-binding gke-workload-sa@PROJECT.iam.gserviceaccount.com \
     --role=roles/iam.workloadIdentityUser \
     --member="serviceAccount:PROJECT.svc.id.goog[sms/gke-workload-sa]"
   ```

10. **End-to-end verification**
    - Access the application via the Ingress external IP.
    - Login as admin, teacher, student.
    - Perform CRUD operations; verify data persists in Cloud SQL.

### Dependencies

| Dependency                              | From Phase |
| --------------------------------------- | ---------- |
| Docker images in Artifact Registry      | Phase 7    |
| Cloud SQL instance with migrated schema | Phase 7    |
| IAM and service accounts                | Phase 7    |

### Deliverables

| # | Deliverable                                   | Path                               |
| - | --------------------------------------------- | ---------------------------------- |
| 1 | Kubernetes manifest — Namespace                | `k8s/namespace.yaml`               |
| 2 | Kubernetes manifest — ConfigMap                | `k8s/configmap.yaml`               |
| 3 | Kubernetes manifest — Secrets                  | `k8s/secrets.yaml` (template)      |
| 4 | Kubernetes manifest — Backend Deployment       | `k8s/backend-deployment.yaml`      |
| 5 | Kubernetes manifest — Frontend Deployment      | `k8s/frontend-deployment.yaml`     |
| 6 | Kubernetes manifest — Backend Service          | `k8s/backend-service.yaml`         |
| 7 | Kubernetes manifest — Frontend Service         | `k8s/frontend-service.yaml`        |
| 8 | Kubernetes manifest — Ingress/Gateway          | `k8s/ingress.yaml`                 |
| 9 | Kubernetes manifest — HPA (for Phase 9)        | `k8s/hpa.yaml`                     |
| 10| Deployment documentation                       | `docs/DEPLOYMENT_GUIDE.md`         |

### Verification Criteria

- [ ] `kubectl get pods -n sms` shows all pods in `Running` state.
- [ ] `kubectl get services -n sms` shows services with correct ports.
- [ ] `kubectl get ingress -n sms` shows an external IP address.
- [ ] Application accessible at the external IP.
- [ ] Login works; CRUD operations persist data to Cloud SQL.
- [ ] `kubectl logs deployment/backend -n sms` shows no errors.
- [ ] Readiness and liveness probes pass.

---

## Phase 9 — Kubernetes Demonstration

> **Status:** 🔲 NOT STARTED
> **Complexity:** Medium

### Objectives

- Demonstrate core Kubernetes concepts using the deployed application.
- Capture evidence (screenshots, logs, commands) for each demonstration.

### Key Tasks

1. **Pods demonstration**
   - Show pod listing: `kubectl get pods -n sms -o wide`.
   - Show pod details: `kubectl describe pod <pod-name> -n sms`.
   - Show pod logs: `kubectl logs <pod-name> -n sms`.
   - Exec into pod: `kubectl exec -it <pod-name> -n sms -- /bin/sh`.

2. **Deployments demonstration**
   - Show deployment details: `kubectl get deployments -n sms`.
   - Show ReplicaSet: `kubectl get rs -n sms`.
   - Show deployment history: `kubectl rollout history deployment/backend -n sms`.

3. **Services demonstration**
   - Show services: `kubectl get services -n sms`.
   - Show endpoints: `kubectl get endpoints -n sms`.
   - Demonstrate service discovery: exec into a pod and `curl backend-service:3000/api/v1/health`.

4. **Scaling (HPA — Horizontal Pod Autoscaler)**
   ```bash
   kubectl autoscale deployment backend --cpu-percent=50 --min=2 --max=5 -n sms
   kubectl get hpa -n sms
   ```
   - Generate load (optional) and show scaling events.
   - Manual scaling: `kubectl scale deployment backend --replicas=4 -n sms`.

5. **Self-healing demonstration**
   - Delete a running pod: `kubectl delete pod <pod-name> -n sms`.
   - Show Kubernetes automatically recreates it.
   - Record timestamps: pod deleted → new pod created → pod running.

6. **Rolling updates**
   - Update backend image tag:
     ```bash
     kubectl set image deployment/backend backend=.../backend:v1.1 -n sms
     ```
   - Watch rollout: `kubectl rollout status deployment/backend -n sms`.
   - Show zero-downtime during update.
   - Rollback: `kubectl rollout undo deployment/backend -n sms`.

7. **Monitoring and resource usage**
   - `kubectl top pods -n sms` — CPU and memory usage.
   - `kubectl top nodes` — node utilization.
   - Show GKE console dashboard metrics.
   - Show pod events: `kubectl get events -n sms --sort-by=.metadata.creationTimestamp`.

8. **Capture evidence**
   - Take screenshots of each demonstration.
   - Save command outputs to text files.
   - Record a video walkthrough (optional).

### Dependencies

| Dependency                               | From Phase |
| ---------------------------------------- | ---------- |
| Application deployed and running on GKE  | Phase 8    |

### Deliverables

| # | Deliverable                                   | Path                               |
| - | --------------------------------------------- | ---------------------------------- |
| 1 | Kubernetes demo script                        | `docs/K8S_DEMO_SCRIPT.md`         |
| 2 | Demo screenshots                              | `docs/screenshots/`               |
| 3 | Command output logs                           | `docs/demo-logs/`                 |

### Verification Criteria

- [ ] Each Kubernetes concept demonstrated with before/after evidence.
- [ ] Self-healing: pod recreated within 30 seconds of deletion.
- [ ] Rolling update: zero downtime verified (application accessible throughout).
- [ ] HPA: pod count changes based on scaling policy.
- [ ] All screenshots and logs captured and organized.

---

## Phase 10 — Finalization

> **Status:** 🔲 NOT STARTED
> **Complexity:** Medium

### Objectives

- Perform final bug fixes, code review, and documentation update.
- Prepare the final project report, architecture diagrams, and viva preparation materials.
- Deliver a polished, demo-ready project.

### Key Tasks

1. **Bug fixes and code review**
   - Review all source code for consistency, unused imports, TODO comments.
   - Fix any remaining bugs from testing or deployment.
   - Ensure all error handling is in place.

2. **Documentation update**
   - Update `README.md` with:
     - Project overview, features, screenshots.
     - Local setup instructions.
     - Docker setup instructions.
     - GKE deployment instructions.
   - Update all `docs/*.md` files with final information.
   - Add inline code comments where necessary.

3. **Architecture diagrams**
   - System architecture diagram (frontend → backend → database).
   - Docker architecture diagram (containers, networks, volumes).
   - Kubernetes architecture diagram (pods, services, ingress, Cloud SQL).
   - Database ER diagram.

4. **Screenshots**
   - Login page.
   - Student dashboard (all pages).
   - Teacher dashboard (all pages).
   - Admin dashboard (all pages).
   - Docker Compose running.
   - GKE console (cluster, workloads, services).
   - kubectl outputs.

5. **Final project report**
   - Abstract, introduction, literature survey.
   - System requirements and design.
   - Implementation details (each phase summary).
   - Testing results.
   - Docker containerization details.
   - GKE deployment details.
   - Kubernetes concepts demonstration.
   - Conclusion, future scope, references.

6. **Viva preparation**
   - Create Q&A document covering:
     - Docker concepts (images, containers, volumes, networking, multi-stage builds).
     - Kubernetes concepts (pods, deployments, services, ingress, HPA, self-healing).
     - GKE Autopilot vs Standard mode.
     - Cloud SQL vs self-hosted MySQL.
     - JWT authentication flow.
     - Application architecture decisions.
     - Scaling strategies.
   - Prepare 2-minute project elevator pitch.

7. **Project demonstration**
   - Prepare demo script with time allocation (15–20 minutes).
   - Demo flow: Architecture overview → Login → Student view → Teacher view → Admin view → Docker → Kubernetes concepts → Q&A.
   - Test demo on a clean browser.

### Dependencies

| Dependency                                        | From Phase |
| ------------------------------------------------- | ---------- |
| Kubernetes demonstrations complete                | Phase 9    |
| All screenshots and evidence collected            | Phase 9    |

### Deliverables

| # | Deliverable                            | Path                             |
| - | -------------------------------------- | -------------------------------- |
| 1 | Updated README.md                      | `README.md`                      |
| 2 | Architecture diagrams                  | `docs/diagrams/`                 |
| 3 | Application screenshots                | `docs/screenshots/`              |
| 4 | Final project report                   | `docs/PROJECT_REPORT.md`         |
| 5 | Viva Q&A document                      | `docs/VIVA_QA.md`                |
| 6 | Demo script                            | `docs/DEMO_SCRIPT.md`            |

### Verification Criteria

- [ ] README contains complete setup instructions for local, Docker, and GKE.
- [ ] All architecture diagrams are accurate and clear.
- [ ] Screenshots cover all pages and dashboards.
- [ ] Project report is complete with all sections.
- [ ] Viva Q&A covers at least 50 potential questions.
- [ ] Demo script rehearsed and timed (15–20 minutes).
- [ ] Git repository is clean (no debug code, no `.env` files committed).

---

## Gantt-Style Overview

### Phase Timeline Table

| Phase | Name                        | Complexity | Depends On | Est. Duration | Cumulative |
| ----- | --------------------------- | ---------- | ---------- | ------------- | ---------- |
| 0     | Project Initialization      | Low        | —          | 1 day         | Day 1      |
| 1     | Application Skeleton        | Medium     | 0          | 2 days        | Day 3      |
| 2     | Database and Authentication | High       | 1          | 3 days        | Day 6      |
| 3     | Backend Modules             | High       | 2          | 4 days        | Day 10     |
| 4     | Frontend Modules            | High       | 3          | 4 days        | Day 14     |
| 5     | Application Testing         | Medium     | 3, 4       | 2 days        | Day 16     |
| 6     | Docker                      | Medium     | 5          | 2 days        | Day 18     |
| 7     | Google Cloud Preparation    | Medium     | 6          | 2 days        | Day 20     |
| 8     | GKE Autopilot Deployment    | High       | 7          | 3 days        | Day 23     |
| 9     | Kubernetes Demonstration    | Medium     | 8          | 1 day         | Day 24     |
| 10    | Finalization                | Medium     | 9          | 2 days        | Day 26     |
|       |                             |            | **Total**  | **~26 days**  |            |

### Visual Timeline

```mermaid
flowchart LR
    P0["Phase 0\nInitialization\n1 day ✅"]
    P1["Phase 1\nSkeleton\n2 days"]
    P2["Phase 2\nDB & Auth\n3 days"]
    P3["Phase 3\nBackend\n4 days"]
    P4["Phase 4\nFrontend\n4 days"]
    P5["Phase 5\nTesting\n2 days"]
    P6["Phase 6\nDocker\n2 days"]
    P7["Phase 7\nGCP Setup\n2 days"]
    P8["Phase 8\nGKE Deploy\n3 days"]
    P9["Phase 9\nK8s Demo\n1 day"]
    P10["Phase 10\nFinalization\n2 days"]

    P0 --> P1 --> P2 --> P3 --> P4 --> P5 --> P6 --> P7 --> P8 --> P9 --> P10

    style P0 fill:#27ae60,color:#fff
    style P1 fill:#3498db,color:#fff
    style P2 fill:#e74c3c,color:#fff
    style P3 fill:#e74c3c,color:#fff
    style P4 fill:#e74c3c,color:#fff
    style P5 fill:#3498db,color:#fff
    style P6 fill:#3498db,color:#fff
    style P7 fill:#3498db,color:#fff
    style P8 fill:#e74c3c,color:#fff
    style P9 fill:#3498db,color:#fff
    style P10 fill:#3498db,color:#fff
```

> 🟢 Green = Low complexity | 🔵 Blue = Medium complexity | 🔴 Red = High complexity

---

## Dependency Graph

```mermaid
flowchart TD
    P0["Phase 0: Initialization"] --> P1["Phase 1: Skeleton"]
    P1 --> P2["Phase 2: DB & Auth"]
    P2 --> P3["Phase 3: Backend Modules"]
    P2 --> P4["Phase 4: Frontend Modules"]
    P3 --> P4
    P3 --> P5["Phase 5: Testing"]
    P4 --> P5
    P5 --> P6["Phase 6: Docker"]
    P6 --> P7["Phase 7: GCP Setup"]
    P2 -->|"Migration scripts"| P7
    P7 --> P8["Phase 8: GKE Deploy"]
    P8 --> P9["Phase 9: K8s Demo"]
    P9 --> P10["Phase 10: Finalization"]
```

---

## Risk Register

| # | Risk | Probability | Impact | Severity | Mitigation Strategy |
|---|------|-------------|--------|----------|---------------------|
| R1 | **GCP billing exceeds budget** — Cloud SQL, GKE, and networking costs accumulate unexpectedly. | Medium | High | 🔴 High | Set billing alerts at $5/$10/$20. Use `db-f1-micro` for Cloud SQL. Delete resources after demo. Use GKE Autopilot (pay per pod). |
| R2 | **Docker image build failures** — Multi-stage builds fail due to dependency issues or platform incompatibility. | Medium | Medium | 🟡 Medium | Test builds early (Phase 1). Pin dependency versions. Use `--platform linux/amd64` explicitly. |
| R3 | **Cloud SQL connection issues** — Backend pods cannot connect to Cloud SQL from GKE. | Medium | High | 🔴 High | Use Cloud SQL Auth Proxy sidecar. Test connection locally first. Configure Workload Identity properly. Have fallback: Cloud SQL public IP with SSL. |
| R4 | **GKE Autopilot pod scheduling delays** — Autopilot may take time to provision nodes for pods. | Low | Medium | 🟡 Medium | Accept cold-start latency. Pre-deploy to warm up. Use appropriate resource requests. |
| R5 | **JWT token security vulnerabilities** — Token theft, replay attacks, or improper validation. | Low | High | 🟡 Medium | Short access token TTL (15 min). Implement refresh token rotation. Validate token on every request. Use HTTPS in production. |
| R6 | **Database schema migration failures on Cloud SQL** — Migration scripts that work locally fail on Cloud SQL. | Low | High | 🟡 Medium | Test migrations against a Docker MySQL 8.0 container first. Use same MySQL version. Run migrations manually if scripts fail. |
| R7 | **Frontend-backend CORS issues in production** — API calls blocked by browser CORS policy. | Medium | Medium | 🟡 Medium | Configure CORS middleware correctly. Use Nginx reverse proxy to serve both frontend and API from the same origin. Test in Docker before cloud. |
| R8 | **Kubernetes manifest misconfigurations** — Incorrect resource requests, missing env vars, or wrong image tags. | Medium | Medium | 🟡 Medium | Validate manifests with `kubectl apply --dry-run=client`. Use ConfigMaps for all configuration. Version-tag all images (never use `latest`). |
| R9 | **Data loss during deployment** — Accidental deletion of Cloud SQL instance or database. | Low | Critical | 🔴 High | Enable Cloud SQL automated backups. Export SQL dump before major changes. Never use `--force` on delete commands. |
| R10 | **Time overrun** — Development takes longer than estimated, risking submission deadline. | Medium | High | 🔴 High | Prioritize core features (auth, CRUD, Docker, GKE). Cut optional features (file upload module) if behind. Track progress daily. Start GCP setup early to debug cloud issues. |
| R11 | **Vite/React build errors in Docker** — Build succeeds locally but fails in Docker due to environment differences. | Low | Medium | 🟢 Low | Use same Node.js version in Dockerfile as local. Set `CI=true` in build env. Test Docker build after every major frontend change. |
| R12 | **Ingress/LoadBalancer IP not provisioned** — GKE fails to assign external IP to Ingress. | Low | High | 🟡 Medium | Use `kubectl get ingress -w` to watch. Check GKE quotas. Fall back to `LoadBalancer` Service type if Ingress fails. Use `kubectl port-forward` for demo as last resort. |

### Risk Severity Matrix

```mermaid
flowchart TD
    subgraph HIGH["🔴 HIGH SEVERITY"]
        R1["R1: GCP Billing"]
        R3["R3: Cloud SQL Connection"]
        R9["R9: Data Loss"]
        R10["R10: Time Overrun"]
    end
    subgraph MEDIUM["🟡 MEDIUM SEVERITY"]
        R2["R2: Docker Build"]
        R4["R4: Pod Scheduling"]
        R5["R5: JWT Security"]
        R6["R6: Migration Failures"]
        R7["R7: CORS Issues"]
        R8["R8: K8s Misconfig"]
        R12["R12: Ingress IP"]
    end
    subgraph LOW["🟢 LOW SEVERITY"]
        R11["R11: Vite Build in Docker"]
    end

    style HIGH fill:#e74c3c,color:#fff
    style MEDIUM fill:#f39c12,color:#fff
    style LOW fill:#27ae60,color:#fff
```

---

## Quick Reference — Key Commands

| Task | Command |
|------|---------|
| Start dev (frontend) | `cd frontend && npm run dev` |
| Start dev (backend) | `cd backend && npm run dev` |
| Run migrations | `cd backend && npm run migrate` |
| Run seeds | `cd backend && npm run seed` |
| Docker build & run | `docker compose up --build` |
| Docker stop | `docker compose down` |
| Build & push images | `docker build -t ... && docker push ...` |
| Create GKE cluster | `gcloud container clusters create-auto sms-cluster --region=asia-south1` |
| Get kubectl credentials | `gcloud container clusters get-credentials sms-cluster --region=asia-south1` |
| Apply K8s manifests | `kubectl apply -f k8s/ -n sms` |
| Check pod status | `kubectl get pods -n sms` |
| View logs | `kubectl logs -f deployment/backend -n sms` |
| Scale deployment | `kubectl scale deployment backend --replicas=3 -n sms` |
| Rolling update | `kubectl set image deployment/backend backend=.../backend:v1.1 -n sms` |
| Rollback | `kubectl rollout undo deployment/backend -n sms` |

---

> [!IMPORTANT]
> This plan is a living document. Update phase statuses and verification checkboxes as the project progresses. If timelines shift, adjust the Gantt table accordingly.

---

*End of Implementation Plan*
