# Product Requirements Document (PRD)

## Containerized Student Management System Deployment Using Docker and Google Kubernetes Engine (GKE)

| Field             | Details                                      |
| ----------------- | -------------------------------------------- |
| **Document Version** | 1.0                                       |
| **Last Updated**     | 2025-01                                   |
| **Project Type**     | Cloud Computing Course Project (TY B.Tech) |
| **Team Size**        | 4 Members                                 |
| **Status**           | In Development                             |

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Project Objectives](#3-project-objectives)
4. [Target Users](#4-target-users)
5. [User Roles and Permissions](#5-user-roles-and-permissions)
6. [Functional Requirements](#6-functional-requirements)
7. [Non-Functional Requirements](#7-non-functional-requirements)
8. [Technology Stack](#8-technology-stack)
9. [Cloud Architecture Overview](#9-cloud-architecture-overview)
10. [Success Criteria](#10-success-criteria)
11. [Constraints and Assumptions](#11-constraints-and-assumptions)
12. [Glossary](#12-glossary)

---

## 1. Project Overview

The **Containerized Student Management System** is a full-stack web application designed to digitize and streamline academic record management for educational institutions. The system provides role-based interfaces for students, teachers, and administrators to manage courses, attendance, marks, notices, and documents through a unified platform.

The application is built with modern web technologies — a **React + Vite + TypeScript** single-page application on the frontend and an **Express + TypeScript** REST API on the backend, backed by a **MySQL** relational database. The entire stack is containerized using **Docker** and orchestrated on **Google Kubernetes Engine (GKE) Autopilot**, demonstrating real-world cloud-native application deployment patterns.

> [!IMPORTANT]
> This project serves a dual purpose: delivering a functional student management system **and** demonstrating mastery of containerization, orchestration, and cloud deployment — the core competencies of a Cloud Computing curriculum.

### 1.1 Scope

The system encompasses the full lifecycle of academic management within an institution:

- **User Authentication & Authorization** — Secure login, registration, and role-based access control.
- **Academic Management** — Course creation, student enrollment, teacher assignment.
- **Attendance Tracking** — Session-based attendance recording and reporting.
- **Assessment & Results** — Marks entry, grade calculation, and result publication.
- **Communication** — Notice board for institution-wide or role-targeted announcements.
- **Document Management** *(optional)* — File upload, storage, and retrieval for academic documents.

### 1.2 Out of Scope

The following are explicitly excluded from this project:

- Real-time chat or messaging between users
- Payment or fee management modules
- Timetable scheduling and calendar integration
- Mobile native applications (iOS/Android)
- Email/SMS notification services
- Multi-institution or multi-tenant support
- Advanced analytics dashboards or BI reporting

---

## 2. Problem Statement

### 2.1 Current Challenges

Educational institutions, particularly smaller colleges and departments, face persistent challenges in academic record management:

| Challenge                        | Impact                                                                 |
| -------------------------------- | ---------------------------------------------------------------------- |
| **Paper-based record keeping**   | Prone to loss, damage, and inconsistency; difficult to retrieve        |
| **Fragmented spreadsheet systems** | No single source of truth; version conflicts across faculty          |
| **Manual attendance tracking**   | Time-consuming, error-prone, and difficult to audit                    |
| **Delayed result publication**   | Students lack timely access to marks and grades                        |
| **No centralized notice board**  | Important announcements lost in informal channels                      |
| **Lack of accessibility**        | Records locked to specific machines; no remote access                  |
| **No scalability**               | Standalone apps cannot handle growing user loads                       |

### 2.2 The Need for a Cloud-Native Solution

Traditional monolithic or locally-hosted solutions suffer from:

- **Single points of failure** — Server downtime means complete system unavailability.
- **Manual scaling** — Cannot handle traffic spikes during exam results or enrollment periods.
- **Complex deployment** — Updates require manual server access and service restarts.
- **Environment inconsistency** — "Works on my machine" problems between development, testing, and production.

A **containerized, Kubernetes-orchestrated** solution addresses these challenges by providing reproducible builds, automated scaling, self-healing deployments, and infrastructure-as-code practices.

---

## 3. Project Objectives

### 3.1 Primary Objectives

1. **Design and develop a full-stack Student Management System** with role-based access for Students, Teachers, and Administrators — covering core academic workflows including authentication, course management, attendance, marks, and notices.

2. **Containerize the application using Docker** — Create optimized, multi-stage Docker images for both the frontend and backend services, ensuring consistent, reproducible builds across all environments.

3. **Deploy and orchestrate on Google Kubernetes Engine (GKE) Autopilot** — Author Kubernetes manifests (Deployments, Services, ConfigMaps, Secrets) to deploy the containerized system on a managed, auto-scaling GKE Autopilot cluster.

4. **Integrate managed cloud services** — Use Google Cloud SQL for MySQL as the managed database and Google Artifact Registry as the private container image repository.

### 3.2 Secondary Objectives

5. **Demonstrate CI/CD readiness** — Structure the project such that build, push, and deploy steps could be automated via a pipeline (e.g., GitHub Actions or Cloud Build).

6. **Apply cloud-native best practices** — Implement health checks, externalized configuration via environment variables, stateless application design, and proper secret management.

7. **Document the architecture and deployment process** — Produce professional-grade documentation including architecture diagrams, API specifications, deployment guides, and user manuals.

### 3.3 Learning Objectives

| Competency Area         | Demonstrated Through                                           |
| ----------------------- | -------------------------------------------------------------- |
| Containerization        | Writing Dockerfiles, building images, managing registries      |
| Orchestration           | Kubernetes manifests, Deployments, Services, scaling policies  |
| Cloud Platforms         | GCP project setup, GKE Autopilot, Cloud SQL, IAM              |
| Full-Stack Development  | React SPA, Express REST API, MySQL schema design               |
| DevOps Practices        | Infrastructure as code, environment parity, health checks      |

---

## 4. Target Users

### 4.1 User Personas

#### Persona 1: Student

| Attribute        | Details                                                                                      |
| ---------------- | -------------------------------------------------------------------------------------------- |
| **Who**          | Undergraduate or postgraduate student enrolled in the institution                            |
| **Age Range**    | 18–25 years                                                                                  |
| **Tech Comfort** | High — daily smartphone and laptop users; comfortable with web apps                          |
| **Goals**        | View enrolled courses, check attendance records, access published marks and results, read notices |
| **Pain Points**  | Cannot access records remotely; has to visit offices for attendance disputes; delayed results  |
| **Usage Pattern**| Periodic — during enrollment, before exams, and when results are published                   |

#### Persona 2: Teacher

| Attribute        | Details                                                                                      |
| ---------------- | -------------------------------------------------------------------------------------------- |
| **Who**          | Faculty member or instructor responsible for one or more courses                             |
| **Age Range**    | 28–60 years                                                                                  |
| **Tech Comfort** | Moderate — uses email and office suites; may need a simple, intuitive interface               |
| **Goals**        | Mark attendance efficiently, enter and publish assessment marks, post course-related notices   |
| **Pain Points**  | Manual attendance registers are slow; entering marks in spreadsheets is error-prone            |
| **Usage Pattern**| Regular — daily for attendance, periodically for marks entry and notice posting                |

#### Persona 3: Administrator

| Attribute        | Details                                                                                      |
| ---------------- | -------------------------------------------------------------------------------------------- |
| **Who**          | Office staff, department coordinator, or HOD responsible for institutional data management    |
| **Age Range**    | 30–55 years                                                                                  |
| **Tech Comfort** | Moderate — experienced with management tools and databases                                    |
| **Goals**        | Manage all users, create and assign courses, oversee attendance and results, broadcast notices |
| **Pain Points**  | No single system to manage all academic data; relies on multiple disconnected tools            |
| **Usage Pattern**| Frequent — daily administrative tasks, bulk operations during enrollment/exam periods          |

### 4.2 User Volume Estimates

| User Type      | Estimated Count | Concurrent Sessions |
| -------------- | --------------- | ------------------- |
| Students       | 200–500         | 50–100              |
| Teachers       | 20–50           | 10–20               |
| Administrators | 2–5             | 2–5                 |

> [!NOTE]
> These estimates are for a single department deployment. The containerized architecture allows horizontal scaling to support larger institutions without code changes.

---

## 5. User Roles and Permissions

### 5.1 Role Definitions

| Role              | Description                                                                       |
| ----------------- | --------------------------------------------------------------------------------- |
| **Student**       | End consumer of academic data. Read-only access to own records.                   |
| **Teacher**       | Content creator for attendance and marks. Read/write access to assigned courses.  |
| **Administrator** | System superuser. Full CRUD access to all modules and user management.            |

### 5.2 Permissions Matrix

The following table details the permissions granted to each role across all system modules. Permissions are denoted as:

- ✅ = Full access
- 📖 = Read only (own data)
- 📋 = Read only (assigned/relevant data)
- ❌ = No access

| Module / Action                        | Student | Teacher | Administrator |
| -------------------------------------- | :-----: | :-----: | :-----------: |
| **Authentication**                     |         |         |               |
| Register / Login / Logout              |   ✅    |   ✅    |      ✅       |
| Update own profile                     |   ✅    |   ✅    |      ✅       |
| **Student Management**                 |         |         |               |
| View own student profile               |   📖    |   ❌    |      ✅       |
| View all student profiles              |   ❌    |   📋    |      ✅       |
| Create / Edit / Delete student records |   ❌    |   ❌    |      ✅       |
| **Teacher Management**                 |         |         |               |
| View own teacher profile               |   ❌    |   📖    |      ✅       |
| View all teacher profiles              |   ❌    |   ❌    |      ✅       |
| Create / Edit / Delete teacher records |   ❌    |   ❌    |      ✅       |
| **Course Management**                  |         |         |               |
| View enrolled/assigned courses         |   📖    |   📋    |      ✅       |
| View all courses                       |   ❌    |   ❌    |      ✅       |
| Create / Edit / Delete courses         |   ❌    |   ❌    |      ✅       |
| Enroll students in courses             |   ❌    |   ❌    |      ✅       |
| Assign teachers to courses             |   ❌    |   ❌    |      ✅       |
| **Attendance Management**              |         |         |               |
| View own attendance records            |   📖    |   ❌    |      ✅       |
| Create attendance sessions             |   ❌    |   ✅    |      ✅       |
| Mark / Edit attendance                 |   ❌    |   ✅    |      ✅       |
| View attendance reports (by course)    |   ❌    |   📋    |      ✅       |
| **Marks / Results**                    |         |         |               |
| View own marks and results             |   📖    |   ❌    |      ✅       |
| Create assessments                     |   ❌    |   ✅    |      ✅       |
| Enter / Edit marks                     |   ❌    |   ✅    |      ✅       |
| View marks reports (by course)         |   ❌    |   📋    |      ✅       |
| **Notice Management**                  |         |         |               |
| View relevant notices                  |   📖    |   📖    |      ✅       |
| Create / Edit / Delete notices         |   ❌    |   ✅    |      ✅       |
| **Document Management** *(optional)*   |         |         |               |
| Upload own documents                   |   ✅    |   ✅    |      ✅       |
| View / Download own documents          |   📖    |   📖    |      ✅       |
| View / Download all documents          |   ❌    |   ❌    |      ✅       |
| Delete any document                    |   ❌    |   ❌    |      ✅       |

> [!TIP]
> Teachers have **📋 scoped read access** — they can only view students, attendance, and marks for the courses they are assigned to, not all courses in the system.

---

## 6. Functional Requirements

### 6.1 Module 1: Authentication & Authorization

**Purpose:** Secure user identity verification and session management with role-based access control.

| ID       | Requirement                                                                                  | Priority |
| -------- | -------------------------------------------------------------------------------------------- | -------- |
| AUTH-01  | Users can register with email, password, full name, and role selection                       | Must     |
| AUTH-02  | Users can log in with email and password credentials                                         | Must     |
| AUTH-03  | System issues a JWT access token upon successful authentication                              | Must     |
| AUTH-04  | All protected API endpoints validate the JWT before processing requests                      | Must     |
| AUTH-05  | Role-based middleware restricts endpoint access based on the user's role claim                | Must     |
| AUTH-06  | Users can log out (client-side token removal)                                                | Must     |
| AUTH-07  | Passwords are hashed using bcrypt before storage                                             | Must     |
| AUTH-08  | Users can view and update their own profile information                                      | Should   |
| AUTH-09  | JWT tokens include user ID, email, and role in the payload                                   | Must     |

### 6.2 Module 2: Student Management

**Purpose:** Manage student records and profiles linked to user accounts.

| ID       | Requirement                                                                                  | Priority |
| -------- | -------------------------------------------------------------------------------------------- | -------- |
| STU-01   | Administrators can create a student profile linked to a user account                         | Must     |
| STU-02   | Student profiles include: roll number, department, year/semester, date of birth, phone        | Must     |
| STU-03   | Administrators can view a list of all students with search and filter capabilities            | Must     |
| STU-04   | Administrators can edit and delete student profiles                                          | Must     |
| STU-05   | Students can view their own profile details                                                  | Must     |
| STU-06   | Teachers can view the list of students enrolled in their assigned courses                    | Should   |

### 6.3 Module 3: Teacher Management

**Purpose:** Manage teacher records and profiles linked to user accounts.

| ID       | Requirement                                                                                  | Priority |
| -------- | -------------------------------------------------------------------------------------------- | -------- |
| TEA-01   | Administrators can create a teacher profile linked to a user account                         | Must     |
| TEA-02   | Teacher profiles include: employee ID, department, designation, phone, qualification          | Must     |
| TEA-03   | Administrators can view a list of all teachers                                               | Must     |
| TEA-04   | Administrators can edit and delete teacher profiles                                          | Must     |
| TEA-05   | Teachers can view their own profile details                                                  | Must     |

### 6.4 Module 4: Course Management

**Purpose:** Create courses, assign teachers, and enroll students.

| ID       | Requirement                                                                                  | Priority |
| -------- | -------------------------------------------------------------------------------------------- | -------- |
| CRS-01   | Administrators can create courses with: code, name, description, credits, semester            | Must     |
| CRS-02   | Administrators can assign one or more teachers to a course                                   | Must     |
| CRS-03   | Administrators can enroll students in courses                                                | Must     |
| CRS-04   | Administrators can view, edit, and delete courses                                            | Must     |
| CRS-05   | Students can view the courses they are enrolled in                                           | Must     |
| CRS-06   | Teachers can view the courses they are assigned to                                           | Must     |
| CRS-07   | Enrollment records track the student-course relationship via the `enrollments` table          | Must     |

### 6.5 Module 5: Attendance Management

**Purpose:** Record, track, and report student attendance on a per-session basis.

| ID       | Requirement                                                                                  | Priority |
| -------- | -------------------------------------------------------------------------------------------- | -------- |
| ATT-01   | Teachers can create an attendance session for a course (date + optional topic)               | Must     |
| ATT-02   | Teachers can mark attendance (Present / Absent) for each enrolled student in a session       | Must     |
| ATT-03   | Teachers can edit attendance records for past sessions                                       | Should   |
| ATT-04   | Students can view their own attendance summary (percentage) per course                       | Must     |
| ATT-05   | Teachers can view attendance reports for their assigned courses                              | Must     |
| ATT-06   | Administrators can view attendance reports for any course                                    | Should   |

```mermaid
sequenceDiagram
    participant T as Teacher
    participant API as Backend API
    participant DB as MySQL Database

    T->>API: POST /attendance-sessions (courseId, date)
    API->>DB: INSERT into attendance_sessions
    DB-->>API: sessionId
    API-->>T: Session created

    T->>API: POST /attendance-records (sessionId, records[])
    API->>DB: INSERT into attendance_records (bulk)
    DB-->>API: Success
    API-->>T: Attendance marked

    T->>API: GET /attendance-sessions/:courseId/report
    API->>DB: SELECT with JOINs and aggregation
    DB-->>API: Attendance data
    API-->>T: Attendance report
```

### 6.6 Module 6: Marks & Results Management

**Purpose:** Enter marks for assessments, compute results, and publish to students.

| ID       | Requirement                                                                                  | Priority |
| -------- | -------------------------------------------------------------------------------------------- | -------- |
| MRK-01   | Teachers can create assessments for a course (name, type, max marks)                         | Must     |
| MRK-02   | Assessment types include: Quiz, Assignment, Mid-Term, End-Term, Practical, Project            | Must     |
| MRK-03   | Teachers can enter marks for each enrolled student against an assessment                     | Must     |
| MRK-04   | Teachers can edit previously entered marks                                                   | Should   |
| MRK-05   | Students can view their own marks per course and per assessment                              | Must     |
| MRK-06   | Teachers can view a marks summary for their courses                                          | Must     |
| MRK-07   | Administrators can view marks for any course                                                 | Should   |

### 6.7 Module 7: Notice Management

**Purpose:** Create and distribute announcements to specific roles or the entire institution.

| ID       | Requirement                                                                                  | Priority |
| -------- | -------------------------------------------------------------------------------------------- | -------- |
| NTC-01   | Teachers and Administrators can create notices with title, content, and target audience       | Must     |
| NTC-02   | Target audience options: All, Students only, Teachers only, Specific course                  | Must     |
| NTC-03   | Users can view notices relevant to their role                                                | Must     |
| NTC-04   | Notices are displayed in reverse chronological order                                         | Must     |
| NTC-05   | Authors can edit or delete their own notices                                                 | Should   |
| NTC-06   | Administrators can delete any notice                                                        | Should   |

### 6.8 Module 8: Document Management *(Optional)*

**Purpose:** Upload, store, and retrieve academic documents and files.

| ID       | Requirement                                                                                  | Priority |
| -------- | -------------------------------------------------------------------------------------------- | -------- |
| DOC-01   | Authenticated users can upload files (PDF, images, DOCX) up to a size limit                  | Could    |
| DOC-02   | Files are stored on the server filesystem or a cloud storage bucket                          | Could    |
| DOC-03   | File metadata (name, type, size, uploader, upload date) is stored in the `files` table       | Could    |
| DOC-04   | Users can view and download their own uploaded files                                         | Could    |
| DOC-05   | Administrators can view and manage all uploaded files                                        | Could    |

> [!NOTE]
> The Document Management module is classified as **optional** (MoSCoW: Could). It will be implemented if time permits after all core modules are complete. The `files` table is included in the database schema to ensure forward compatibility.

---

## 7. Non-Functional Requirements

### 7.1 Performance

| ID       | Requirement                                                                        | Target             |
| -------- | ---------------------------------------------------------------------------------- | ------------------- |
| NFR-P01  | API response time for standard CRUD operations                                     | < 500ms (p95)       |
| NFR-P02  | Frontend initial page load time (after caching)                                    | < 3 seconds         |
| NFR-P03  | Database query execution time for indexed queries                                  | < 100ms             |
| NFR-P04  | System should handle concurrent users without degradation                          | Up to 100 users     |

### 7.2 Security

| ID       | Requirement                                                                        |
| -------- | ---------------------------------------------------------------------------------- |
| NFR-S01  | All passwords hashed using bcrypt with a minimum cost factor of 10                 |
| NFR-S02  | JWT tokens used for stateless authentication; signed with a strong secret          |
| NFR-S03  | All API endpoints protected by authentication middleware (except login/register)   |
| NFR-S04  | Role-based authorization enforced at the middleware level                           |
| NFR-S05  | SQL queries parameterized to prevent SQL injection                                 |
| NFR-S06  | CORS configured to allow only the frontend origin                                  |
| NFR-S07  | Kubernetes Secrets used for sensitive configuration (DB credentials, JWT secret)    |
| NFR-S08  | HTTPS termination handled at the load balancer / ingress level                     |

### 7.3 Scalability

| ID       | Requirement                                                                        |
| -------- | ---------------------------------------------------------------------------------- |
| NFR-SC01 | Application designed as stateless services to enable horizontal scaling            |
| NFR-SC02 | GKE Autopilot automatically scales pods based on resource demands                  |
| NFR-SC03 | Database tier uses Cloud SQL which supports vertical scaling and read replicas      |
| NFR-SC04 | Frontend served as static assets, independently cacheable and scalable             |

### 7.4 Availability

| ID       | Requirement                                                                        | Target             |
| -------- | ---------------------------------------------------------------------------------- | ------------------- |
| NFR-A01  | System uptime during demonstration and evaluation periods                          | 99% (best effort)   |
| NFR-A02  | Kubernetes self-healing restarts failed pods automatically                          | Auto                |
| NFR-A03  | Cloud SQL provides automated backups                                               | Daily               |

### 7.5 Usability

| ID       | Requirement                                                                        |
| -------- | ---------------------------------------------------------------------------------- |
| NFR-U01  | Responsive UI that works on desktop and tablet screen sizes                        |
| NFR-U02  | Consistent, clean design using a UI component library (e.g., Material UI, Shadcn)  |
| NFR-U03  | Form validation with clear, user-friendly error messages                           |
| NFR-U04  | Navigation structure reflects the user's role (role-specific sidebar/menu)         |
| NFR-U05  | Loading states and error boundaries for all asynchronous operations                |

### 7.6 Maintainability

| ID       | Requirement                                                                        |
| -------- | ---------------------------------------------------------------------------------- |
| NFR-M01  | Codebase written in TypeScript for type safety and self-documentation              |
| NFR-M02  | Clear project structure separating routes, controllers, services, and models       |
| NFR-M03  | Environment-specific configuration externalized via environment variables          |
| NFR-M04  | Docker Compose provided for local development with database seeding                |
| NFR-M05  | All Kubernetes manifests version-controlled alongside application code             |

---

## 8. Technology Stack

### 8.1 Application Technologies

| Layer        | Technology                | Version    | Purpose                                      |
| ------------ | ------------------------- | ---------- | --------------------------------------------- |
| **Frontend** | React                     | 18.x       | Component-based UI library                    |
|              | Vite                      | 5.x        | Fast build tool and dev server                |
|              | TypeScript                | 5.x        | Static typing for JavaScript                  |
|              | React Router              | 6.x        | Client-side routing and navigation            |
|              | Axios                     | 1.x        | HTTP client for API communication             |
|              | CSS Framework (TBD)       | —          | UI component library (Material UI / Tailwind) |
| **Backend**  | Node.js                   | 20.x LTS   | JavaScript runtime                            |
|              | Express.js                | 4.x        | Web framework for REST API                    |
|              | TypeScript                | 5.x        | Static typing for Node.js                     |
|              | jsonwebtoken              | 9.x        | JWT generation and verification               |
|              | bcryptjs                  | 2.x        | Password hashing                              |
|              | mysql2                    | 3.x        | MySQL driver with connection pooling           |
|              | cors                      | 2.x        | Cross-Origin Resource Sharing middleware       |
|              | dotenv                    | 16.x       | Environment variable management               |
| **Database** | MySQL                     | 8.0        | Relational database management system         |

### 8.2 DevOps & Cloud Technologies

| Layer                | Technology                        | Purpose                                            |
| -------------------- | --------------------------------- | -------------------------------------------------- |
| **Containerization** | Docker                            | Application packaging and image creation           |
|                      | Docker Compose                    | Multi-container local development environment      |
| **Orchestration**    | Google Kubernetes Engine Autopilot | Managed Kubernetes cluster with auto-scaling       |
|                      | kubectl                           | Kubernetes CLI for manifest deployment             |
| **Registry**         | Google Artifact Registry           | Private container image storage and management     |
| **Database (Cloud)** | Google Cloud SQL for MySQL         | Managed MySQL instance with automated backups      |
| **Networking**       | Kubernetes Service (LoadBalancer)  | External traffic ingress to frontend and API       |
| **Configuration**    | Kubernetes ConfigMaps             | Non-sensitive environment configuration            |
|                      | Kubernetes Secrets                | Sensitive credentials (DB password, JWT secret)    |
| **Cloud Platform**   | Google Cloud Platform (GCP)       | Infrastructure provider                            |
|                      | gcloud CLI                        | GCP resource management                            |

### 8.3 Development Tools

| Tool                  | Purpose                                            |
| --------------------- | -------------------------------------------------- |
| VS Code               | Primary code editor                                |
| Git + GitHub           | Version control and collaboration                  |
| Postman / Thunder Client | API testing during development                  |
| MySQL Workbench        | Database design and query testing                  |
| Docker Desktop         | Local container management                        |

---

## 9. Cloud Architecture Overview

### 9.1 High-Level Architecture

```mermaid
flowchart TD
    subgraph USER["End Users"]
        Browser["Web Browser"]
    end

    subgraph GCP["Google Cloud Platform"]
        subgraph GKE["GKE Autopilot Cluster"]
            subgraph FE_POD["Frontend Pods"]
                FE["React App<br/>(Nginx Container)"]
            end
            subgraph BE_POD["Backend Pods"]
                BE["Express API<br/>(Node.js Container)"]
            end
            FE_SVC["Frontend Service<br/>(LoadBalancer)"]
            BE_SVC["Backend Service<br/>(LoadBalancer / ClusterIP)"]
            CM["ConfigMaps"]
            SEC["Secrets"]
        end

        AR["Artifact Registry<br/>(Container Images)"]
        CSQL["Cloud SQL<br/>(MySQL 8.0)"]
    end

    Browser -->|"HTTP/HTTPS"| FE_SVC
    FE_SVC --> FE
    FE -->|"API Requests"| BE_SVC
    BE_SVC --> BE
    BE -->|"SQL Queries"| CSQL
    AR -.->|"Pull Images"| GKE
    CM -.->|"Env Config"| BE
    SEC -.->|"Credentials"| BE
```

### 9.2 Component Interaction Description

The cloud architecture follows a standard three-tier pattern adapted for Kubernetes:

1. **Client Tier (Browser):** Users access the application through a web browser. All requests are directed to the frontend service's external IP address.

2. **Presentation Tier (Frontend Pods):** The React SPA is built into static assets and served by an **Nginx** container running inside Kubernetes pods. The Nginx configuration proxies API requests to the backend service, or the React app calls the backend service directly.

3. **Application Tier (Backend Pods):** The Express.js API runs in separate pods, exposed via a Kubernetes Service. It handles all business logic, authentication, authorization, and communicates with the database. Backend pods are configured via **ConfigMaps** (for API port, DB host, DB name) and **Secrets** (for DB password, JWT secret).

4. **Data Tier (Cloud SQL):** A fully managed Cloud SQL for MySQL instance runs outside the Kubernetes cluster but within the same GCP region. The backend connects to Cloud SQL via its **private IP** (or public IP with authorized networks, depending on configuration). Cloud SQL provides automated backups, patch management, and high availability.

5. **Image Registry (Artifact Registry):** Docker images for the frontend and backend are built, tagged, and pushed to Google Artifact Registry. The GKE cluster pulls these images during pod scheduling.

### 9.3 Kubernetes Resource Mapping

| Kubernetes Resource   | Instance(s)                     | Purpose                                           |
| --------------------- | ------------------------------- | ------------------------------------------------- |
| **Deployment**        | `frontend-deployment`           | Manages frontend pod replicas                     |
|                       | `backend-deployment`            | Manages backend pod replicas                      |
| **Service**           | `frontend-service`              | Exposes frontend externally (LoadBalancer)         |
|                       | `backend-service`               | Exposes backend (LoadBalancer or ClusterIP)        |
| **ConfigMap**         | `backend-config`                | Non-sensitive env vars (DB_HOST, DB_NAME, PORT)    |
| **Secret**            | `backend-secret`                | Sensitive data (DB_PASSWORD, JWT_SECRET)           |
| **Namespace**         | `default` or `student-mgmt`     | Logical isolation of resources                    |

### 9.4 Data Flow Summary

```mermaid
sequenceDiagram
    participant U as User Browser
    participant FE as Frontend (React)
    participant BE as Backend (Express)
    participant DB as Cloud SQL (MySQL)

    U->>FE: Navigate to application
    FE-->>U: Serve React SPA

    U->>FE: Submit login form
    FE->>BE: POST /api/auth/login {email, password}
    BE->>DB: SELECT user WHERE email = ?
    DB-->>BE: User record
    BE->>BE: Verify password (bcrypt)
    BE-->>FE: {token, user}
    FE->>FE: Store JWT in localStorage
    FE-->>U: Redirect to dashboard

    U->>FE: View enrolled courses
    FE->>BE: GET /api/courses (Authorization: Bearer token)
    BE->>BE: Verify JWT, extract role
    BE->>DB: SELECT courses with enrollment JOIN
    DB-->>BE: Course list
    BE-->>FE: [{courseId, name, ...}]
    FE-->>U: Render course list
```

---

## 10. Success Criteria

The project will be considered successfully completed when **all** of the following criteria are met:

### 10.1 Functional Completeness

| #  | Criterion                                                                                             | Verification Method          |
| -- | ----------------------------------------------------------------------------------------------------- | ---------------------------- |
| 1  | All three user roles (Student, Teacher, Administrator) can register and log in                        | Live demonstration           |
| 2  | Administrators can perform full CRUD on students, teachers, and courses                               | Live demonstration           |
| 3  | Administrators can enroll students in courses and assign teachers to courses                          | Live demonstration           |
| 4  | Teachers can create attendance sessions and mark attendance for enrolled students                     | Live demonstration           |
| 5  | Students can view their own attendance percentage per course                                          | Live demonstration           |
| 6  | Teachers can create assessments and enter marks for students                                          | Live demonstration           |
| 7  | Students can view their own marks and results                                                        | Live demonstration           |
| 8  | Teachers and Administrators can create, edit, and delete notices                                      | Live demonstration           |
| 9  | Role-based access control is enforced — users cannot access unauthorized endpoints or UI sections     | Testing / demonstration      |

### 10.2 Infrastructure & Deployment

| #  | Criterion                                                                                             | Verification Method          |
| -- | ----------------------------------------------------------------------------------------------------- | ---------------------------- |
| 10 | Frontend and backend have valid, optimized Dockerfiles with multi-stage builds                        | Code review                  |
| 11 | Docker images are pushed to Google Artifact Registry                                                  | GCP console / CLI            |
| 12 | Kubernetes Deployments, Services, ConfigMaps, and Secrets are defined in YAML manifests               | Code review                  |
| 13 | Application is deployed and running on a GKE Autopilot cluster                                       | GCP console / kubectl        |
| 14 | The application is accessible via an external IP address provided by the LoadBalancer service         | Browser access               |
| 15 | The database runs on Google Cloud SQL for MySQL with the backend connected to it                      | GCP console / app testing    |

### 10.3 Documentation

| #  | Criterion                                                                                             | Verification Method          |
| -- | ----------------------------------------------------------------------------------------------------- | ---------------------------- |
| 16 | Complete project documentation including PRD, architecture docs, API spec, and deployment guide       | Document review              |
| 17 | README with setup instructions for local development and cloud deployment                             | Document review              |

---

## 11. Constraints and Assumptions

### 11.1 Constraints

| Category        | Constraint                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------- |
| **Budget**      | The project operates within GCP Free Tier and/or educational credits. No production-grade spending.     |
| **Time**        | Development timeline is bounded by the academic semester schedule (approximately 3–4 months).            |
| **Team**        | 4-member team with varying levels of experience in cloud technologies.                                   |
| **Platform**    | Deployment is restricted to Google Cloud Platform as per course requirements.                            |
| **Database**    | MySQL is the mandated RDBMS; no NoSQL or alternative databases.                                         |
| **Scale**       | The system is designed for a single department or small institution, not enterprise-scale multi-tenancy. |
| **Auth**        | No OAuth/SSO integration; authentication is email+password with JWT only.                               |
| **Uptime**      | GKE cluster may be torn down between demonstration sessions to conserve credits.                        |

### 11.2 Assumptions

| #  | Assumption                                                                                              |
| -- | ------------------------------------------------------------------------------------------------------- |
| 1  | All team members have access to a GCP account with sufficient credits for GKE Autopilot and Cloud SQL. |
| 2  | Users have modern web browsers (Chrome, Firefox, Edge — latest 2 versions) with JavaScript enabled.    |
| 3  | The institution's internet connectivity is sufficient for accessing cloud-hosted services.               |
| 4  | Initial data (admin user, sample courses) will be seeded via SQL scripts or an initialization endpoint. |
| 5  | The system does not require offline functionality; constant internet access is assumed.                  |
| 6  | Email verification is not required for user registration in this version.                               |
| 7  | File upload sizes (if Document Management is implemented) will be limited to 5 MB per file.             |
| 8  | A single MySQL database instance is sufficient for the expected user volume.                            |
| 9  | HTTPS will be configured at the LoadBalancer/Ingress level, not within the application containers.      |

> [!WARNING]
> GKE Autopilot clusters incur charges even when idle. The cluster should be deleted after each demonstration session and redeployed using the documented steps to conserve GCP credits.

### 11.3 Risks and Mitigations

| Risk                                              | Likelihood | Impact | Mitigation                                                     |
| ------------------------------------------------- | ---------- | ------ | -------------------------------------------------------------- |
| GCP credits exhausted before project completion   | Medium     | High   | Monitor billing daily; tear down resources when not in use     |
| Team member unfamiliar with Kubernetes             | High       | Medium | Pair programming; shared documentation; incremental deployment |
| Cloud SQL connection issues from GKE              | Medium     | High   | Test connectivity early; use Cloud SQL Auth Proxy if needed    |
| Docker image size too large for fast deployment    | Low        | Low    | Multi-stage builds; use slim/alpine base images                |
| Scope creep from optional features                | Medium     | Medium | Strict MoSCoW prioritization; defer "Could" items             |

---

## 12. Glossary

| Term                      | Definition                                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **API**                   | Application Programming Interface — a set of HTTP endpoints that the frontend uses to communicate with the backend |
| **Artifact Registry**     | A Google Cloud service for storing, managing, and securing container images                                    |
| **Autopilot**             | A GKE operational mode where Google manages the nodes, scaling, and security of the Kubernetes cluster        |
| **bcrypt**                | A password hashing algorithm that incorporates a salt and a configurable work factor                          |
| **CI/CD**                 | Continuous Integration / Continuous Deployment — automated build, test, and deploy pipelines                  |
| **Cloud SQL**             | Google Cloud's fully managed relational database service supporting MySQL, PostgreSQL, and SQL Server         |
| **ConfigMap**             | A Kubernetes object used to store non-sensitive configuration data as key-value pairs                         |
| **Container**             | A lightweight, standalone, executable package that includes everything needed to run a piece of software      |
| **CORS**                  | Cross-Origin Resource Sharing — a security mechanism that restricts which origins can access an API           |
| **CRUD**                  | Create, Read, Update, Delete — the four basic operations of persistent storage                                |
| **Deployment**            | A Kubernetes resource that declares the desired state for a set of pods and manages their lifecycle           |
| **Docker**                | A platform for building, shipping, and running applications in containers                                    |
| **Dockerfile**            | A text file containing instructions to build a Docker image                                                   |
| **Express.js**            | A minimal and flexible Node.js web application framework for building REST APIs                              |
| **GCP**                   | Google Cloud Platform — a suite of cloud computing services provided by Google                                |
| **GKE**                   | Google Kubernetes Engine — a managed Kubernetes service on GCP                                                |
| **JWT**                   | JSON Web Token — a compact, URL-safe token format used for stateless authentication                          |
| **Kubernetes (K8s)**      | An open-source container orchestration platform for automating deployment, scaling, and management            |
| **LoadBalancer**          | A Kubernetes Service type that provisions an external cloud load balancer to route traffic to pods            |
| **MoSCoW**               | A prioritization framework: Must have, Should have, Could have, Won't have                                   |
| **Multi-stage build**     | A Docker technique using multiple FROM statements to minimize final image size                                |
| **MySQL**                 | An open-source relational database management system using SQL                                                |
| **Namespace**             | A Kubernetes mechanism for dividing cluster resources between multiple users or projects                      |
| **Node.js**               | A JavaScript runtime built on Chrome's V8 engine for server-side programming                                 |
| **Nginx**                 | A high-performance web server and reverse proxy used to serve static frontend assets                         |
| **Pod**                   | The smallest deployable unit in Kubernetes; a group of one or more containers                                |
| **React**                 | A JavaScript library for building component-based user interfaces                                            |
| **REST**                  | Representational State Transfer — an architectural style for designing networked APIs                        |
| **Secret**                | A Kubernetes object used to store sensitive data such as passwords, tokens, and keys                         |
| **Service**               | A Kubernetes abstraction that defines a logical set of pods and a policy to access them                      |
| **SPA**                   | Single-Page Application — a web app that loads a single HTML page and dynamically updates content            |
| **TypeScript**            | A strongly-typed superset of JavaScript that compiles to plain JavaScript                                    |
| **Vite**                  | A next-generation frontend build tool offering fast HMR and optimized production builds                      |

---

*This document serves as the foundational requirements reference for the Containerized Student Management System project. All design, development, and deployment decisions should trace back to the requirements defined herein.*
