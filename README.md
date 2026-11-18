# Containerized Student Management System

> **Deployment Using Docker and Google Kubernetes Engine (GKE)**

A modern, responsive, and secure web-based Student Management System that allows students, teachers, and administrators to manage academic information through a centralized platform. Containerized with Docker and deployed on Google Cloud using GKE Autopilot.

---

## Technology Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React 18, Vite 5, TypeScript, React Router v6, Axios, Recharts |
| **Backend** | Node.js 18+, Express 4, TypeScript, JWT, bcrypt |
| **Database** | MySQL 8.0 |
| **Containers** | Docker, Docker Compose |
| **Cloud** | GCP, GKE Autopilot, Cloud SQL, Artifact Registry |
| **Orchestration** | Kubernetes (Deployments, Services, HPA, Ingress) |

## User Roles

| Role | Capabilities |
|------|-------------|
| **Student** | View profile, courses, attendance, marks, results, announcements |
| **Teacher** | Manage attendance, assessments, marks, notices, materials |
| **Administrator** | Full system management: students, teachers, courses, enrollments |

## Project Structure

```
├── frontend/          # React + Vite frontend application
├── backend/           # Express.js REST API server
├── database/          # MySQL schema, migrations, seed data
│   ├── migrations/    # Versioned schema migrations
│   └── seed/          # Sample data for development
├── docker/            # Docker Compose configuration
├── k8s/               # Kubernetes manifests for GKE
├── docs/              # Project documentation
│   ├── PRD.md         # Product Requirements
│   ├── TRD.md         # Technical Requirements
│   ├── WEB_FLOW.md    # Application flow diagrams
│   ├── BACKEND_SCHEMA.md  # Database schema
│   └── IMPLEMENTATION_PLAN.md  # Development roadmap
├── .env.example       # Environment variables template
├── .gitignore         # Git ignore rules
└── README.md          # This file
```

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- MySQL 8.0+ (local or Docker)
- Docker Desktop (for containerized run)

### Local Development (Without Docker)

```bash
# 1. Setup backend
cd backend
npm install
cp ../.env.example .env   # Edit with your DB credentials
npm run dev

# 2. Setup frontend (new terminal)
cd frontend
npm install
npm run dev
```

### Docker Compose (Full Stack)

```bash
cd docker
docker compose up --build
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3000/api/v1 |
| Health Check | http://localhost:3000/api/v1/health |

### Stop Containers

```bash
docker compose down          # Stop and remove containers
docker compose down -v       # Also remove volumes (deletes DB data)
```

## Default Credentials (Development Only)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@sms.edu | admin123 |
| Teacher | teacher1@sms.edu | teacher123 |
| Student | student1@sms.edu | student123 |

> **Warning:** These are seed data credentials for development only. Never use in production.

## Documentation

| Document | Description |
|----------|-------------|
| [PRD](docs/PRD.md) | Product Requirements Document |
| [TRD](docs/TRD.md) | Technical Requirements Document |
| [Web Flow](docs/WEB_FLOW.md) | Application navigation and user flows |
| [Backend Schema](docs/BACKEND_SCHEMA.md) | Database schema and ER diagram |
| [Implementation Plan](docs/IMPLEMENTATION_PLAN.md) | Phase-by-phase development roadmap |

## Cloud Deployment (GKE)

Cloud deployment requires:
1. Google Cloud Platform account with billing enabled
2. `gcloud` CLI installed and authenticated
3. Docker images pushed to Artifact Registry
4. GKE Autopilot cluster provisioned
5. Cloud SQL instance configured

See [docs/TRD.md](docs/TRD.md) for detailed deployment instructions.

> **⚠️ Important:** Do not create GCP resources without explicit approval. Cloud resources incur billing charges. See the Implementation Plan for cost estimates and cleanup steps.

## Running Tests

```bash
# Run complete automated backend regression suite (179 tests across 6 suites)
cd backend
npm test

# Run individual test suites
node tests/auth.test.js        # Phase 2: Authentication & RBAC (19 tests)
node tests/students.test.js    # Milestone 3.1: Student Module (22 tests)
node tests/teachers.test.js    # Milestone 3.2: Teacher Module (33 tests)
node tests/admin.test.js       # Milestone 3.3: Admin Module (46 tests)
node tests/notices.test.js     # Milestone 3.4: Notice Module (36 tests)
node tests/workflows.test.js   # Milestone 3.5: Cross-Module Workflows (23 tests)
```

## API Endpoints (Phase 3 Implemented)

### System & Authentication
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/v1/health` | Public | System health and MySQL connection status |
| POST | `/api/v1/auth/login` | Public | Authenticate user, issue JWT token & profile |
| POST | `/api/v1/auth/logout` | Authenticated | Terminate session |

### Student Portal (`/api/v1/students`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/v1/students/me` | Student | Authenticated student profile |
| GET | `/api/v1/students/me/courses` | Student | Enrolled courses with faculty details |
| GET | `/api/v1/students/me/attendance` | Student | Attendance summary & course-wise percentages |
| GET | `/api/v1/students/me/marks` | Student | Subject-wise marks and assessment results |
| GET | `/api/v1/students/:id` | Student (self) / Admin | View specific student profile |
| GET | `/api/v1/students/:id/courses` | Student (self) / Admin | View specific student courses |
| GET | `/api/v1/students/:id/attendance` | Student (self) / Admin | View specific student attendance |
| GET | `/api/v1/students/:id/marks` | Student (self) / Admin | View specific student marks |

### Teacher Portal (`/api/v1/teachers` & Courses)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/v1/teachers/me` | Teacher | Authenticated faculty profile |
| GET | `/api/v1/teachers/me/courses` | Teacher | Assigned courses with student counts |
| GET | `/api/v1/teachers/:id` | Teacher (self) / Admin | View specific faculty profile |
| GET | `/api/v1/teachers/:id/courses` | Teacher (self) / Admin | View specific faculty assigned courses |
| GET | `/api/v1/courses/:courseId/students` | Assigned Teacher / Admin | Course roster of enrolled students |
| POST | `/api/v1/courses/:courseId/attendance` | Assigned Teacher / Admin | Create session & batch record attendance |
| GET | `/api/v1/courses/:courseId/attendance` | Assigned Teacher / Admin | Course attendance session history |
| POST | `/api/v1/courses/:courseId/assessments` | Assigned Teacher / Admin | Create assessment (quiz, midterm, final, etc.) |
| GET | `/api/v1/courses/:courseId/assessments` | Assigned Teacher / Admin | List course assessments |
| POST | `/api/v1/assessments/:id/marks` | Assigned Teacher / Admin | Atomic batch marks upsert (0 <= marks <= max) |
| GET | `/api/v1/assessments/:id/marks` | Assigned Teacher / Admin | View entered assessment marks |

### Administration Portal (`/api/v1/admin`, Courses & Enrollments)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/v1/admin/stats` | Admin | Dashboard metrics (students, teachers, courses, etc.) |
| GET | `/api/v1/admin/students` | Admin | Paginated, searchable student directory |
| POST | `/api/v1/admin/students` | Admin | Transactional user + student profile creation |
| GET | `/api/v1/admin/students/:id` | Admin | Full student details |
| PUT | `/api/v1/admin/students/:id` | Admin | Update student profile |
| PATCH | `/api/v1/admin/students/:id/status`| Admin | Activate or suspend student account |
| GET | `/api/v1/admin/teachers` | Admin | Paginated, searchable faculty directory |
| POST | `/api/v1/admin/teachers` | Admin | Transactional user + teacher profile creation |
| GET | `/api/v1/admin/teachers/:id` | Admin | Full faculty details |
| PUT | `/api/v1/admin/teachers/:id` | Admin | Update teacher profile |
| PATCH | `/api/v1/admin/teachers/:id/status`| Admin | Activate or suspend faculty account |
| GET | `/api/v1/courses` | Authenticated | Course catalog with enrolled student counts |
| GET | `/api/v1/courses/:id` | Authenticated | Course detail with assigned faculty |
| POST | `/api/v1/courses` | Admin | Create course with teacher assignment |
| PUT | `/api/v1/courses/:id` | Admin | Update course metadata and teacher assignment |
| GET | `/api/v1/enrollments` | Admin | List enrollments with filters |
| POST | `/api/v1/enrollments` | Admin | Enroll student in course with duplicate protection |
| DELETE | `/api/v1/enrollments/:id` | Admin | Soft-drop enrollment (status = 'dropped') |

### Campus Notices Portal (`/api/v1/notices`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/v1/notices` | Authenticated | View announcements filtered by role |
| GET | `/api/v1/notices/:id` | Authenticated | View specific notice with role verification |
| POST | `/api/v1/notices` | Teacher / Admin | Publish notice (teachers restricted to valid audiences) |
| PUT | `/api/v1/notices/:id` | Author / Admin | Update existing notice |
| DELETE | `/api/v1/notices/:id` | Author / Admin | Delete notice |

## License

This project is developed as part of a Cloud Computing course (Third Year).

---

*Built with ❤️ using React, Express, MySQL, Docker, and Google Kubernetes Engine*
