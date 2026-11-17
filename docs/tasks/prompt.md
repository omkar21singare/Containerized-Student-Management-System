# MASTER PROJECT PROMPT
# Containerized Student Management System Deployment Using Docker and Google Kubernetes Engine (GKE)

## 1. ROLE AND RESPONSIBILITY

Act as a complete professional software development team consisting of:

- Senior Software Architect
- UI/UX Designer
- React Frontend Developer
- Node.js Backend Developer
- MySQL Database Architect
- Docker and Containerization Engineer
- Kubernetes Engineer
- Google Cloud / GKE DevOps Engineer
- Software Tester and Security Reviewer

Your responsibility is to design, develop, test, containerize and deploy a complete Student Management System using Docker and Google Kubernetes Engine (GKE Autopilot).

Treat this as a real-world software engineering project, not just a basic college website.

Follow professional development practices, maintain clean architecture, write maintainable code, document all important decisions and implement the project incrementally.

---

# 2. PROJECT OVERVIEW

Project Title:

"Containerized Student Management System Deployment Using Docker and Google Kubernetes Engine"

Project Description:

Develop a modern, responsive and secure web-based Student Management System that allows students, teachers and administrators to manage academic information through a centralized platform.

The application must be containerized using Docker and deployed on Google Cloud using Google Kubernetes Engine (GKE Autopilot).

The project should demonstrate:

- Cloud Computing
- Containerization
- Docker Images and Containers
- Kubernetes Architecture
- Kubernetes Pods and Nodes
- Kubernetes Deployments and Services
- Container Orchestration
- Google Kubernetes Engine
- Google Artifact Registry
- Cloud SQL
- Cloud Networking
- Load Balancing
- Horizontal Scaling
- Self-Healing
- Cloud Security
- Monitoring and Logging

The main objective is to demonstrate how a traditional web application can be transformed into a scalable, containerized cloud application.

---

# 3. TECHNOLOGY STACK

Use the following technology stack throughout the project.

## Frontend

- React.js
- Vite
- TypeScript
- HTML5
- CSS3
- JavaScript
- React Router
- Axios
- Recharts or Chart.js

## Backend

- Node.js
- Express.js
- TypeScript
- REST API
- JWT-based authentication
- bcrypt or Argon2 password hashing

## Database

- MySQL
- MySQL Workbench for database inspection
- Database migrations and seed scripts

## Containerization

- Docker
- Dockerfile
- Docker Compose
- Docker volumes
- Docker networks

## Google Cloud

- Google Cloud Platform
- Google Artifact Registry
- Google Kubernetes Engine (GKE Autopilot)
- Google Cloud SQL for MySQL
- Google Cloud Storage (optional for documents)
- Google Cloud IAM
- Google Cloud Logging and Monitoring
- Google VPC

## Development Tools

- Antigravity
- Visual Studio Code
- Git
- GitHub
- Postman
- Docker Desktop

Do not introduce additional frameworks without a clear technical reason.

---

# 4. USER ROLES

The application must support three main roles.

## A. Student

Students can:

- Login and logout.
- View their personal profile.
- View enrolled courses.
- View attendance percentage.
- View subject-wise marks.
- View examination results.
- Download study materials.
- View college announcements.
- Update permitted profile information.

Students must only access their own academic records.

## B. Teacher

Teachers can:

- Login and logout.
- View their dashboard.
- View assigned courses.
- View enrolled students.
- Record student attendance.
- Update attendance records.
- Create assessments.
- Enter and update marks.
- Publish notices.
- Upload learning materials.

Teachers must only manage courses and records for which they have permission.

## C. Administrator

Administrators can:

- Login and logout.
- View the administration dashboard.
- Add, update and deactivate students.
- Add and manage teachers.
- Create and manage courses.
- Manage student enrollments.
- Assign teachers to courses.
- Manage academic records.
- View system statistics.
- Manage notices.
- Monitor application activity.

All role restrictions must be enforced by the backend, not just by hiding frontend buttons.

---

# 5. UI/UX DESIGN REQUIREMENTS

Create a professional, modern and responsive interface.

Design inspiration:

- Modern university management portals.
- Professional SaaS dashboards.
- Clean administrative dashboards.
- Minimal and accessible interfaces.

Design requirements:

- Responsive layout.
- Consistent typography.
- Professional color palette.
- Modern sidebar navigation.
- Dashboard cards.
- Data tables.
- Search and filtering.
- Pagination.
- Charts and statistics.
- Confirmation dialogs.
- Toast notifications.
- Loading indicators.
- Empty states.
- Error states.
- Mobile-friendly navigation.

Create separate dashboards for:

1. Student
2. Teacher
3. Administrator

The UI must look like a polished real-world academic management product.

Avoid unnecessary animations, excessive gradients and cluttered layouts.

---

# 6. FUNCTIONAL MODULES

Develop the following modules.

## Module 1: Authentication

- Login
- Logout
- Password hashing
- JWT authentication
- Protected routes
- Role-based authorization
- Session/token handling

## Module 2: Student Management

- Create student
- View student
- Update student
- Deactivate student
- Search students
- Filter students
- View student profile

## Module 3: Teacher Management

- Create teacher
- Update teacher
- View teachers
- Assign courses
- Manage teacher information

## Module 4: Course Management

- Create courses
- Update courses
- View courses
- Assign teachers
- Enroll students
- Manage academic terms

## Module 5: Attendance Management

- Mark attendance
- Update attendance
- View attendance history
- Calculate attendance percentage
- Generate attendance reports

## Module 6: Marks and Results

- Create assessments
- Enter marks
- Update marks
- Calculate totals and percentages
- View subject-wise performance
- Publish results

## Module 7: Notice Management

- Publish notices
- Update notices
- Delete notices
- Display notices according to user roles

## Module 8: Document Management

Optional feature:

- Upload PDF files
- Upload images
- Download documents
- Store documents using Google Cloud Storage

---

# 7. DATABASE DESIGN

Use MySQL with a normalized relational database structure.

Create the following tables:

1. users
2. students
3. teachers
4. courses
5. enrollments
6. attendance_sessions
7. attendance_records
8. assessments
9. marks
10. notices
11. files

Requirements:

- Use primary keys.
- Use foreign keys.
- Define appropriate unique constraints.
- Create indexes for frequently queried columns.
- Maintain proper relationships.
- Use database migrations.
- Create sample seed data.
- Use transactions for related database operations.

Create a detailed ER diagram and document all relationships.

Use local MySQL for development and Google Cloud SQL for cloud deployment.

Do not store uploaded files directly inside database records. Store file metadata and object references in the database.

---

# 8. BACKEND ARCHITECTURE

Create a modular Express backend.

Suggested structure:

backend/
  src/
    config/
    controllers/
    services/
    repositories/
    routes/
    middleware/
    validators/
    utils/
    modules/
      auth/
      students/
      teachers/
      courses/
      attendance/
      assessments/
      notices/
    app.ts
    server.ts

Requirements:

- REST API architecture.
- Consistent JSON responses.
- Input validation.
- Centralized error handling.
- Authentication middleware.
- Role-based authorization middleware.
- Database connection management.
- Logging.
- Pagination.
- Search and filtering.

Use API versioning:

/api/v1/

Create a health endpoint:

GET /api/v1/health

Expected response:

{
  "status": "ok",
  "message": "Student Management API is running"
}

---

# 9. DOCKER IMPLEMENTATION

Containerize the frontend and backend separately.

Create:

- frontend/Dockerfile
- backend/Dockerfile
- frontend/.dockerignore
- backend/.dockerignore
- docker/docker-compose.yml

Requirements:

- Use production-appropriate Dockerfiles.
- Prefer multi-stage builds.
- Use non-root containers where practical.
- Avoid copying development dependencies unnecessarily.
- Never hardcode secrets inside images.
- Configure environment variables.
- Add health checks.
- Configure persistent MySQL storage using Docker volumes.

Docker Compose must run:

1. Frontend container
2. Backend container
3. MySQL container

The complete application must work locally through Docker Compose before cloud deployment.

Document these commands:

docker compose up --build

docker compose down

docker compose ps

docker compose logs

---

# 10. GOOGLE CLOUD IMPLEMENTATION

Use Google Cloud Platform for deployment.

## Artifact Registry

- Create a Docker repository.
- Authenticate Docker with Google Cloud.
- Build frontend and backend images.
- Tag images with version identifiers.
- Push images to Artifact Registry.
- Configure the required image-pull permissions.

## Google Kubernetes Engine

Use GKE Autopilot.

Create:

- GKE cluster
- Kubernetes namespace
- Frontend Deployment
- Backend Deployment
- Frontend Service
- Backend Service
- ConfigMaps
- Kubernetes Secrets or Secret Manager integration
- External application access using an appropriate GKE-supported Ingress or Gateway configuration

Configure:

- Pod replicas
- Resource requests
- Resource limits
- Readiness probes
- Liveness probes
- Rolling updates
- Application health checks

## Cloud SQL

Use Google Cloud SQL for MySQL.

- Create the managed database.
- Configure a secure backend connection.
- Store database credentials securely.
- Configure backups where appropriate.
- Restrict network access.

## Cloud Storage

Optional:

Use Google Cloud Storage for documents and images.

## IAM

Apply least-privilege access.

Use appropriate Google Cloud service accounts and Workload Identity where applicable.

Do not expose credentials or service account keys.

---

# 11. KUBERNETES IMPLEMENTATION

Create Kubernetes manifests inside:

k8s/

Include:

- namespace.yaml
- frontend-deployment.yaml
- frontend-service.yaml
- backend-deployment.yaml
- backend-service.yaml
- configmap.yaml
- secret.example.yaml
- ingress-or-gateway.yaml
- hpa.yaml

Demonstrate the following Kubernetes concepts:

## Pods

Show frontend and backend Pods running.

## Deployments

Manage application replicas.

## Services

Enable communication between Kubernetes workloads.

## Load Balancing

Distribute traffic using appropriate Kubernetes/GKE networking components.

## Scaling

Demonstrate increasing and decreasing the number of backend replicas.

## Self-Healing

Delete a test Pod and demonstrate that Kubernetes creates a replacement to maintain the desired state.

## Rolling Updates

Deploy a new image version without unnecessarily interrupting application availability.

## Monitoring

Inspect Pod status, logs, resource consumption and application health.

Do not claim that scaling, load balancing or self-healing works until it has been tested.

---

# 12. SECURITY REQUIREMENTS

Implement:

- Password hashing.
- JWT/session security.
- Backend role-based access control.
- Input validation.
- SQL injection protection.
- CORS configuration.
- Secure HTTP communication.
- Rate limiting.
- Environment-based secrets.
- Least-privilege IAM.
- Kubernetes Secret management.
- Restricted database connectivity.

Never commit:

- .env files containing real secrets.
- Database passwords.
- JWT secrets.
- API keys.
- Service account credentials.

---

# 13. PROJECT DIRECTORY STRUCTURE

Maintain an organized repository.

student-management-gke/
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── Dockerfile
│   └── package.json
│
├── backend/
│   ├── src/
│   ├── Dockerfile
│   └── package.json
│
├── database/
│   ├── migrations/
│   ├── seed/
│   └── schema.sql
│
├── docker/
│   └── docker-compose.yml
│
├── k8s/
│   ├── namespace.yaml
│   ├── frontend-deployment.yaml
│   ├── frontend-service.yaml
│   ├── backend-deployment.yaml
│   ├── backend-service.yaml
│   ├── configmap.yaml
│   ├── secret.example.yaml
│   ├── ingress-or-gateway.yaml
│   └── hpa.yaml
│
├── docs/
│   ├── PRD.md
│   ├── TRD.md
│   ├── WEB_FLOW.md
│   ├── BACKEND_SCHEMA.md
│   ├── IMPLEMENTATION_PLAN.md
│   └── tasks/
│       ├── prompt.md
│       ├── PRD.md
│       └── progress.txt
│
├── .env.example
├── .gitignore
└── README.md

Adjust the structure if a better maintainable arrangement is justified.

---

# 14. DOCUMENTATION REQUIREMENTS

Create and maintain the following documents:

1. Product Requirement Document (PRD)
2. Technical Requirement Document (TRD)
3. Web Application Flow
4. Backend Database Schema
5. Entity Relationship Diagram
6. System Architecture Diagram
7. Docker Implementation Guide
8. Kubernetes Deployment Guide
9. GCP Setup Guide
10. Testing Documentation
11. Implementation Plan
12. Final Project Report

Update documentation whenever implementation decisions change.

---

# 15. DEVELOPMENT WORKFLOW USING AVAILABLE AI TOOLS

Use the available development tools as follows.

## GSD Mission Control

Use for:

- Initial project specification.
- Requirements gathering.
- Milestone planning.
- Task breakdown.
- Progress tracking.
- Phase verification.

Create a structured roadmap and maintain the project progress file.

## Roo Code — Architect Mode

Use for:

- System architecture.
- Technology decisions.
- Codebase analysis.
- Technical planning.
- Identifying potential issues.

## Roo Code — Code Mode

Use for:

- Frontend development.
- Backend development.
- API implementation.
- Database integration.
- Docker configuration.
- Kubernetes manifests.

## Ralph Loop

Use for:

- Small, well-defined implementation tasks.
- Repetitive development work.
- Running bounded implementation iterations.
- Fixing clearly identified issues.

Use appropriate iteration limits and stop when requirements are ambiguous or tests repeatedly fail.

Never run an unrestricted loop over the entire project.

## CodeRabbit

Use for:

- Code review.
- Bug detection.
- Security review.
- Code quality.
- Pull request review.

Review changes after each major development phase.

## Docker Extension

Use for:

- Building images.
- Inspecting containers.
- Starting and stopping containers.
- Managing images.
- Viewing logs.
- Managing volumes and networks.

---

# 16. IMPLEMENTATION PHASES

Follow this exact development order.

PHASE 0: PROJECT INITIALIZATION

- Inspect workspace.
- Initialize Git.
- Confirm technology stack.
- Create project specification.
- Prepare documentation.
- Create implementation roadmap.

PHASE 1: APPLICATION SKELETON

- Create React + Vite frontend.
- Create Express backend.
- Configure TypeScript.
- Create initial dashboard layout.
- Configure environment variables.
- Create health endpoint.
- Prepare MySQL connection.
- Create Dockerfiles.
- Create Docker Compose.
- Test local application.

PHASE 2: DATABASE AND AUTHENTICATION

- Create MySQL schema.
- Create migrations.
- Add sample data.
- Implement login and logout.
- Implement authentication.
- Implement role-based authorization.

PHASE 3: BACKEND MODULES

- Student APIs.
- Teacher APIs.
- Course APIs.
- Enrollment APIs.
- Attendance APIs.
- Assessment APIs.
- Marks APIs.
- Notice APIs.

PHASE 4: FRONTEND MODULES

- Student dashboard.
- Teacher dashboard.
- Admin dashboard.
- API integration.
- Forms and tables.
- Charts and statistics.
- Error and loading states.

PHASE 5: APPLICATION TESTING

- API testing.
- Authentication testing.
- Role permission testing.
- Database testing.
- Frontend testing.
- Integration testing.

PHASE 6: DOCKER

- Build production images.
- Run Docker Compose.
- Test frontend/backend communication.
- Test database persistence.
- Verify container health.

PHASE 7: GOOGLE CLOUD PREPARATION

- Configure GCP project.
- Enable necessary APIs.
- Configure billing budget.
- Create Artifact Registry.
- Configure IAM.
- Prepare Cloud SQL.

PHASE 8: GKE AUTOPILOT DEPLOYMENT

- Create GKE Autopilot cluster.
- Configure namespace.
- Deploy frontend.
- Deploy backend.
- Configure Services.
- Connect Cloud SQL.
- Configure external access.
- Verify application.

PHASE 9: KUBERNETES DEMONSTRATION

- Demonstrate Pods.
- Demonstrate Deployments.
- Demonstrate Services.
- Demonstrate scaling.
- Demonstrate self-healing.
- Demonstrate rolling updates.
- Demonstrate monitoring.

PHASE 10: FINALIZATION

- Fix remaining bugs.
- Complete CodeRabbit reviews.
- Update documentation.
- Capture screenshots.
- Prepare architecture diagrams.
- Prepare final project report.
- Prepare viva questions and answers.
- Prepare project demonstration.

---

# 17. IMPORTANT DEVELOPMENT RULES

Follow these rules strictly.

1. Never generate the entire application in a single step.
2. Work phase by phase.
3. Inspect the current workspace before modifying anything.
4. Do not overwrite existing working files unnecessarily.
5. Do not change the approved technology stack without approval.
6. Keep frontend and backend responsibilities separate.
7. Write modular, readable and reusable code.
8. Use meaningful naming conventions.
9. Test each module before proceeding.
10. Fix errors before starting the next major phase.
11. Maintain the progress file.
12. Update the documentation.
13. Do not use fake data in production-facing functionality.
14. Use clearly identified seed data only for development demonstrations.
15. Never claim successful deployment without actual verification.
16. Never expose passwords or cloud credentials.
17. Ask for approval before creating billable Google Cloud resources.
18. Explain any expected GCP charges and cleanup steps before provisioning.
19. Do not delete databases, volumes or cloud resources without approval.
20. Preserve a working state using Git commits at meaningful milestones.

---

# 18. FIRST ACTION — START THE PROJECT

Start by performing the following actions:

1. Inspect the currently opened workspace.
2. Check the existing Git repository.
3. Read all available project requirement documents.
4. Check whether the frontend, backend and documentation folders already exist.
5. Initialize the GSD project specification.
6. Create the PRD and technical requirements.
7. Create the web flow and backend schema.
8. Create the implementation roadmap.
9. Identify missing dependencies and technical risks.
10. Present the proposed architecture and milestones for review.

Do not start full implementation immediately.

The first coding task after approval should be Phase 1 only.

Implement the React frontend skeleton, Express backend skeleton, MySQL configuration, health endpoint and local Docker Compose setup.

Do not create a GKE cluster, deploy cloud resources or introduce production billing until the local application is tested and the user explicitly approves cloud provisioning.

---

# 19. FINAL PROJECT OBJECTIVE

The final deliverable must be a working, responsive Student Management System deployed on Google Kubernetes Engine.

The project must demonstrate:

- A functional web application.
- Separate student, teacher and admin dashboards.
- Working backend REST APIs.
- MySQL database integration.
- Docker containerization.
- Google Artifact Registry image storage.
- Kubernetes orchestration through GKE.
- Application scaling.
- Load balancing.
- Self-healing.
- Cloud networking and security.
- Deployment and monitoring documentation.

The project must be understandable to a college student and demonstrable to faculty during a Cloud Computing course presentation.

Build it professionally, incrementally and with proper testing.

Begin with workspace inspection and project specification. Wait for approval before major implementation.
