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

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/health` | Health check |
| POST | `/api/v1/auth/login` | User login |
| POST | `/api/v1/auth/logout` | User logout |
| GET | `/api/v1/students` | List students (Admin) |
| GET | `/api/v1/teachers` | List teachers (Admin) |
| GET | `/api/v1/courses` | List courses |
| GET | `/api/v1/attendance` | Attendance records |
| GET | `/api/v1/assessments` | Assessments |
| GET | `/api/v1/notices` | Notices |

## License

This project is developed as part of a Cloud Computing course (Third Year).

---

*Built with ❤️ using React, Express, MySQL, Docker, and Google Kubernetes Engine*
