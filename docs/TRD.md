# Technical Requirements Document (TRD)
## Containerized Student Management System Deployment Using Docker and Google Kubernetes Engine (GKE)

---

## Document Information

| Attribute | Details |
|---|---|
| **Project Title** | Containerized Student Management System Deployment Using Docker and Google Kubernetes Engine (GKE) |
| **Document Version** | 1.0.0 |
| **Status** | Approved / Baseline |
| **Target Cloud Platform** | Google Cloud Platform (GCP) — GKE Autopilot |
| **Primary Authors** | Senior Software Architect, Kubernetes & Cloud DevOps Engineer |

---

## Table of Contents

1. [Executive Summary & System Architecture](#1-executive-summary--system-architecture)
2. [Technology Stack & Specifications](#2-technology-stack--specifications)
3. [Frontend Architecture (Client Tier)](#3-frontend-architecture-client-tier)
4. [Backend Architecture (Application Tier)](#4-backend-architecture-application-tier)
5. [Database Architecture & Data Layer (MySQL)](#5-database-architecture--data-layer-mysql)
6. [Authentication, Authorization & Security Architecture](#6-authentication-authorization--security-architecture)
7. [API Design & Standard Conventions](#7-api-design--standard-conventions)
8. [Docker & Containerization Specifications](#8-docker--containerization-specifications)
9. [Kubernetes (GKE Autopilot) Orchestration Architecture](#9-kubernetes-gke-autopilot-orchestration-architecture)
10. [Google Cloud Platform Infrastructure & Networking](#10-google-cloud-platform-infrastructure--networking)
11. [Configuration & Secret Management](#11-configuration--secret-management)
12. [Observability, Health Probes & Monitoring](#12-observability-health-probes--monitoring)
13. [Reliability, High Availability & Disaster Recovery](#13-reliability-high-availability--disaster-recovery)
14. [Development & Deployment Workflows](#14-development--deployment-workflows)

---

## 1. Executive Summary & System Architecture

### 1.1 Architectural Overview
The Student Management System (SMS) is designed as a cloud-native, micro-tier web application adhering to 12-factor application methodology. It decomposes into three core tiers:
1. **Presentation Tier (Frontend):** React 18 SPA bundled via Vite 5, served via high-performance Nginx reverse-proxy containers in production.
2. **Application Tier (Backend API):** Stateless Node.js / Express TypeScript REST API container handling business logic, authentication, RBAC, and data validation.
3. **Data Tier (Persistence):** Relational MySQL 8.0 database (Docker volume-backed for local development, Cloud SQL for MySQL in GCP production).

```mermaid
flowchart TD
    subgraph Client ["Client Browser Tier"]
        Browser["User Browser (Desktop / Mobile)"]
    end

    subgraph GCP ["Google Cloud Platform (GKE Autopilot & Managed Services)"]
        subgraph Networking ["Cloud Networking & Ingress"]
            GLB["Google Cloud External HTTP(S) Load Balancer"]
        end

        subgraph K8sCluster ["GKE Autopilot Cluster (Namespace: sms)"]
            subgraph FrontendPods ["Frontend Workload (Replicas: 2+)"]
                FE1["Pod: frontend-deployment"]
                FE2["Pod: frontend-deployment"]
                FESvc["Service: frontend-service (ClusterIP: 80)"]
            end

            subgraph BackendPods ["Backend Workload (Replicas: 2+, HPA: 2-10)"]
                BE1["Pod: backend-deployment"]
                BE2["Pod: backend-deployment"]
                BESvc["Service: backend-service (ClusterIP: 3000)"]
            end

            HPA["HorizontalPodAutoscaler (CPU > 70%)"] -.-> BackendPods
            ConfigSecret["ConfigMaps & Secrets (DB, JWT, Ports)"] -.-> BackendPods
        end

        subgraph ManagedDB ["Managed Database Tier"]
            CloudSQL[("Google Cloud SQL for MySQL 8.0\n(Private IP / Cloud SQL Auth Proxy)")]
        end

        subgraph StorageTier ["Object Storage (Optional)"]
            GCS["Google Cloud Storage Bucket (Documents/PDFs)"]
        end
    end

    Browser -->|HTTPS :443| GLB
    GLB -->|Path: /*| FESvc
    GLB -->|Path: /api/v1/*| BESvc
    FESvc --> FE1 & FE2
    BESvc --> BE1 & BE2
    BE1 & BE2 -->|TCP :3306| CloudSQL
    BE1 & BE2 -->|GCS SDK / Signed URLs| GCS
```

### 1.2 Key Design Principles
- **Stateless Application Servers:** Backend pods maintain zero session state in local memory or filesystem; all session authenticity is verified via cryptographically signed stateless JWT tokens.
- **Immutability of Artifacts:** Docker images built once in CI/local are promoted across testing and production environments without rebuilding code.
- **Fail-Fast & Self-Healing:** Kubernetes readiness and liveness probes actively monitor workload health, restarting failed pods and isolating unready pods from service endpoints.
- **Zero-Trust Network Isolation:** Frontend and backend communicate within internal Kubernetes SDN (`ClusterIP`); database access is restricted to private VPC IP or Cloud SQL Proxy.
- **Horizontal Elasticity:** Automatic scaling under load driven by Kubernetes Horizontal Pod Autoscaler (HPA) responding to real-time CPU and memory metrics.

---

## 2. Technology Stack & Specifications

| Layer / Component | Technology | Version | Architectural Justification |
|---|---|---|---|
| **Frontend Framework** | React.js | 18.3.x | Component-driven UI, concurrent rendering, rich ecosystem. |
| **Frontend Tooling** | Vite | 5.4.x | Sub-second Hot Module Replacement (HMR), optimized Rollup tree-shaken builds. |
| **Language (Fullstack)** | TypeScript | 5.5.x | End-to-end type safety, compile-time error detection, contract consistency between API and UI. |
| **Routing** | React Router DOM | 6.26.x | Declarative client-side routing with nested layouts and RBAC auth guards. |
| **HTTP Client** | Axios | 1.7.x | Interceptors for automated JWT injection, uniform error transformation, request cancellation. |
| **Data Visualization** | Recharts | 2.12.x | Declarative, SVG-based responsive charts tailored for React dashboards. |
| **UI Styling** | Modern CSS3 / Utility | CSS Modules / Native CSS | High performance, zero runtime overhead, responsive flexbox/grid layout design. |
| **Backend Framework** | Node.js / Express | Node 20 LTS / Express 4.19.x | High-throughput asynchronous I/O, mature REST middleware ecosystem. |
| **Authentication** | JWT (`jsonwebtoken`) | 9.0.x | Stateless, cryptographically signed Bearer tokens for distributed Kubernetes scaling. |
| **Password Hashing** | bcryptjs / Argon2 | 2.4.x | Adaptive work factor (salt rounds: 12) resisting brute-force and dictionary attacks. |
| **Input Validation** | Zod / Joi | 3.23.x | Schema-driven runtime validation guaranteeing sanitized payloads before controller execution. |
| **Database Engine** | MySQL | 8.0.x | ACID compliance, robust foreign key referential integrity, widespread enterprise adoption. |
| **DB Client Driver** | `mysql2/promise` | 3.11.x | Prepared statements preventing SQL injection, high-performance connection pooling. |
| **Local Containerization** | Docker & Docker Compose | Engine 26+, Compose v2 | Local replica of production topology (multi-container networking and named persistent volumes). |
| **Cloud Orchestration** | Google Kubernetes Engine (GKE) | Autopilot (K8s 1.29+) | Managed control plane and automated node provisioning, SLA-backed, zero OS maintenance. |
| **Container Registry** | Google Artifact Registry | Standard Docker format | High-speed, private, IAM-authenticated container registry within Google VPC. |
| **Managed Database** | Cloud SQL for MySQL | 8.0 Enterprise | Automated backups, point-in-time recovery, private VPC peering, automated maintenance. |

---

## 3. Frontend Architecture (Client Tier)

### 3.1 Folder Structure
```
frontend/
├── public/                     # Static assets (favicons, manifest, public logos)
├── src/
│   ├── assets/                 # Icons, SVG vectors, branding images
│   ├── components/             # Reusable UI widgets
│   │   ├── common/             # Button, Input, Modal, Table, Badge, Card, Spinner
│   │   ├── layout/             # Sidebar, Header, PageContainer, Breadcrumb
│   │   └── feedback/           # Toast, ConfirmationDialog, Alert, EmptyState
│   ├── context/                # React Context providers (AuthContext, ThemeContext)
│   ├── hooks/                  # Custom hooks (useAuth, useFetch, useDebounce)
│   ├── layouts/                # Role-specific layouts (StudentLayout, TeacherLayout, AdminLayout)
│   ├── pages/                  # Route view components
│   │   ├── auth/               # Login, Unauthorized, NotFound
│   │   ├── student/            # Dashboard, Courses, Attendance, Marks, Notices, Profile
│   │   ├── teacher/            # Dashboard, MyCourses, AttendanceSheet, Assessments, Gradebook
│   │   └── admin/              # Dashboard, StudentsList, TeachersList, CoursesList, Reports
│   ├── routes/                 # AppRoutes.tsx, ProtectedRoute.tsx, RoleGuard.tsx
│   ├── services/               # API clients (api.ts, authService.ts, studentService.ts, etc.)
│   ├── types/                  # TypeScript interface definitions (User, Student, Course, etc.)
│   ├── utils/                  # Formatters (date, currency, percentage), validation helpers
│   ├── App.tsx                 # Root application wrapper with context providers
│   ├── main.tsx                # React DOM render root
│   └── index.css               # Global theme tokens, typography, CSS variables
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── Dockerfile                  # Multi-stage production build (Node build -> Nginx alpine)
```

### 3.2 State Management & Network Layer
- **Global Auth State:** Implemented using React Context (`AuthContext`), storing `{ user: UserPayload | null, token: string | null, isAuthenticated: boolean, isLoading: boolean }`.
- **Token Persistence:** Stored in secure `localStorage` or `httpOnly` cookie mechanism with automated bearer injection via Axios request interceptors.
- **Automatic 401 Interception:** Axios response interceptors trap HTTP 401 Unauthorized responses, invalidate local session state, and seamlessly redirect users to `/login?expired=true`.
- **Component-Level Server State:** Managed through custom hooks encapsulating loading states, error envelopes, and data caching.

---

## 4. Backend Architecture (Application Tier)

### 4.1 Modular Directory Layout
```
backend/
├── src/
│   ├── config/                 # Environment variables, database connection pool, constants
│   │   ├── database.ts         # mysql2 connection pool configuration
│   │   └── env.ts              # Type-safe process.env validation
│   ├── constants/              # HTTP status codes, error messages, user roles
│   ├── controllers/            # Request handlers (extract params, call service, send response)
│   ├── middleware/             # Express middlewares
│   │   ├── auth.middleware.ts  # JWT verification
│   │   ├── rbac.middleware.ts  # Role authorization checking
│   │   ├── error.middleware.ts # Global centralized error handler
│   │   ├── validate.middleware.ts # Zod schema validation interceptor
│   │   ├── rateLimiter.ts      # Express rate limiting
│   │   └── logger.ts           # Request logging (Morgan / Winston)
│   ├── modules/                # Feature-driven modules (Controller -> Service -> Repository)
│   │   ├── auth/               # auth.controller, auth.service, auth.routes, auth.schema
│   │   ├── students/           # student.controller, student.service, student.repo, student.routes
│   │   ├── teachers/           # teacher.controller, teacher.service, teacher.repo, teacher.routes
│   │   ├── courses/            # course.controller, course.service, course.repo, course.routes
│   │   ├── enrollments/        # enrollment handlers and services
│   │   ├── attendance/         # session & record handlers
│   │   ├── assessments/        # assessment & marks gradebook
│   │   └── notices/            # notice broadcast management
│   ├── routes/                 # Main router mounting /api/v1/* routes
│   │   └── index.ts
│   ├── types/                  # Express Request extensions, DTOs, API response interfaces
│   ├── utils/                  # Password hashing, JWT sign/verify, response formatting
│   ├── app.ts                  # Express application setup (middleware, routes, 404 handler)
│   └── server.ts               # HTTP server bootstrap, graceful shutdown handlers
├── package.json
├── tsconfig.json
└── Dockerfile                  # Multi-stage production build (Node compile -> Distroless/Alpine runtime)
```

### 4.2 Graceful Shutdown Lifecycle
In Kubernetes, pods terminate upon rolling updates or autoscaling down. The backend handles `SIGTERM` and `SIGINT`:
1. Stop accepting new HTTP requests (`server.close()`).
2. Allow active in-flight requests a 10-second drain window.
3. Drain and close MySQL connection pool (`pool.end()`).
4. Exit process with code 0.

---

## 5. Database Architecture & Data Layer (MySQL)

### 5.1 Connection Pooling
- Using `mysql2/promise` with optimal pool sizing configured via environment variables:
  - `connectionLimit: 10` per backend pod replica.
  - `waitForConnections: true`
  - `queueLimit: 0` (unlimited backlog)
  - `enableKeepAlive: true` with `keepAliveInitialDelay: 10000` ms.

### 5.2 Entity Relationship Diagram (11 Tables)

```mermaid
erDiagram
    users ||--o| students : "has profile"
    users ||--o| teachers : "has profile"
    users ||--o{ notices : "publishes"
    users ||--o{ files : "uploads"
    teachers ||--o{ courses : "instructs"
    courses ||--o{ enrollments : "enrolls"
    students ||--o{ enrollments : "takes"
    courses ||--o{ attendance_sessions : "holds"
    attendance_sessions ||--o{ attendance_records : "records"
    students ||--o{ attendance_records : "attends"
    courses ||--o{ assessments : "contains"
    assessments ||--o{ marks : "evaluates"
    students ||--o{ marks : "receives"
    courses ||--o{ files : "references"

    users {
        int id PK
        string email UK
        string password_hash
        enum role "admin, teacher, student"
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    students {
        int id PK
        int user_id FK,UK
        string first_name
        string last_name
        string enrollment_number UK
        date date_of_birth
        enum gender "male, female, other"
        string phone
        text address
        string department
        int semester
        date admission_date
    }

    teachers {
        int id PK
        int user_id FK,UK
        string first_name
        string last_name
        string employee_id UK
        string department
        string designation
        string phone
        string qualification
        string specialization
        date joining_date
    }

    courses {
        int id PK
        string course_code UK
        string course_name
        text description
        string department
        int semester
        int credits
        int teacher_id FK
        string academic_year
        boolean is_active
    }

    enrollments {
        int id PK
        int student_id FK
        int course_id FK
        timestamp enrolled_at
        enum status "enrolled, completed, dropped"
    }

    attendance_sessions {
        int id PK
        int course_id FK
        date session_date
        int created_by FK
        timestamp created_at
    }

    attendance_records {
        int id PK
        int session_id FK
        int student_id FK
        enum status "present, absent, late"
    }

    assessments {
        int id PK
        int course_id FK
        string title
        enum type "quiz, midterm, final, assignment, project"
        decimal max_marks
        date assessment_date
        int created_by FK
    }

    marks {
        int id PK
        int assessment_id FK
        int student_id FK
        decimal marks_obtained
        string remarks
    }

    notices {
        int id PK
        string title
        text content
        enum target_role "all, admin, teacher, student"
        int published_by FK
        boolean is_published
        date publish_date
    }

    files {
        int id PK
        string filename
        string original_name
        string mime_type
        int file_size
        string storage_path
        int uploaded_by FK
        int course_id FK
        string description
    }
```

---

## 6. Authentication, Authorization & Security Architecture

### 6.1 Authentication Mechanism
- **Algorithm:** HMAC-SHA256 (`HS256`) JWT.
- **Payload Structure:**
  ```json
  {
    "sub": 14,
    "email": "teacher.smith@sms.edu",
    "role": "teacher",
    "profileId": 3,
    "iat": 1731855600,
    "exp": 1731942000
  }
  ```
- **Password Storage:** Salted and hashed using `bcrypt` with cost factor 12. Plain passwords are never logged, stored, or transmitted in responses.

### 6.2 Role-Based Access Control (RBAC) Matrix
RBAC is strictly enforced in backend middleware (`authorize(['admin', 'teacher'])`):

| Endpoint Resource | HTTP Methods | Allowed Roles | Constraint / Filter Rules |
|---|---|---|---|
| `/api/v1/auth/login` | POST | Public | Valid credentials required |
| `/api/v1/auth/me` | GET | All authenticated | Returns caller's profile and permissions |
| `/api/v1/students` | GET, POST | Admin | Paginated list, search, create student |
| `/api/v1/students/:id` | GET, PUT, DELETE | Admin | Manage student record |
| `/api/v1/students/me` | GET | Student | Strictly filtered to `user_id == req.user.sub` |
| `/api/v1/teachers` | GET, POST, PUT | Admin | Manage faculty records |
| `/api/v1/courses` | GET | All | Active courses (filtered by role) |
| `/api/v1/courses` | POST, PUT, DELETE | Admin | Course catalog lifecycle |
| `/api/v1/attendance/sessions` | POST | Teacher, Admin | Teachers restricted to assigned courses |
| `/api/v1/attendance/records` | POST, PUT | Teacher, Admin | Bulk submit student attendance |
| `/api/v1/attendance/student/:id` | GET | Student, Teacher, Admin | Students can only access their own attendance |
| `/api/v1/assessments` | POST, PUT | Teacher, Admin | Teachers restricted to assigned courses |
| `/api/v1/marks` | POST, PUT | Teacher, Admin | Record and update student marks |
| `/api/v1/marks/student/:id` | GET | Student, Teacher, Admin | Students can only access their own grades |
| `/api/v1/notices` | POST, PUT, DELETE | Admin, Teacher | Published broadcasts |
| `/api/v1/notices` | GET | All | Role-based filtering (`target_role IN (role, 'all')`) |

### 6.3 Security Defenses
1. **SQL Injection Protection:** All database interactions utilize parameterized prepared queries through `mysql2`. No raw string concatenation is permitted.
2. **CORS Configuration:** Explicit origin whitelist matching the client origin (`http://localhost:5173` locally, Cloud Ingress domain in production).
3. **Helmet Security Headers:** Content-Security-Policy (CSP), X-Frame-Options (`DENY`), X-Content-Type-Options (`nosniff`), Strict-Transport-Security (HSTS).
4. **Rate Limiting:** IP-based sliding window rate limiter (`express-rate-limit`) preventing brute force:
   - General API: 100 requests / minute.
   - Auth endpoints: 5 attempts / minute per IP.
5. **Non-Root Container Execution:** Production Dockerfiles run as dedicated unprivileged user (`node:node` or `nginx:nginx`).

---

## 7. API Design & Standard Conventions

### 7.1 Uniform Response Envelope
All API endpoints return consistent JSON envelopes:

#### Success Response (200, 201):
```json
{
  "success": true,
  "message": "Resource retrieved successfully",
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "totalItems": 142,
    "totalPages": 8
  }
}
```

#### Error Response (400, 401, 403, 404, 409, 500):
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request payload",
    "details": [
      {
        "field": "email",
        "message": "Must be a valid educational email address"
      }
    ]
  }
}
```

### 7.2 Core Health Check Endpoint
```http
GET /api/v1/health
Host: localhost:3000
```
Response:
```json
{
  "status": "ok",
  "message": "Student Management API is running",
  "timestamp": "2026-11-17T21:14:00.000Z",
  "uptime": 3612.4,
  "database": "connected"
}
```

---

## 8. Docker & Containerization Specifications

### 8.1 Multi-Stage Frontend Dockerfile
```dockerfile
# Stage 1: Build React static assets
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Production Nginx Server
FROM nginx:1.27-alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -q --spider http://localhost/ || exit 1
CMD ["nginx", "-g", "daemon off;"]
```

### 8.2 Multi-Stage Backend Dockerfile
```dockerfile
# Stage 1: Compile TypeScript
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json tsconfig.json ./
RUN npm ci
COPY src/ ./src
RUN npm run build

# Stage 2: Lightweight Production Runtime
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force
COPY --from=builder /app/dist ./dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q --spider http://localhost:3000/api/v1/health || exit 1
CMD ["node", "dist/server.js"]
```

### 8.3 Docker Compose Multi-Service Architecture
Local development topology orchestrated via `docker/docker-compose.yml`:
1. `mysql`: Official MySQL 8.0 image with persistent volume `mysql_data`, custom healthcheck via `mysqladmin ping`, and automatic schema seed mount `/docker-entrypoint-initdb.d`.
2. `backend`: Built from `backend/Dockerfile`, depends on `mysql` condition `service_healthy`.
3. `frontend`: Built from `frontend/Dockerfile`, proxies API requests to `backend`.
4. Isolated custom bridge network `sms-network`.

---

## 9. Kubernetes (GKE Autopilot) Orchestration Architecture

### 9.1 GKE Autopilot Mode Characteristics
- Fully Google-managed worker nodes and control plane.
- Automated node provisioning, bin-packing, auto-repair, and OS security patching.
- Per-Pod resource allocation billing (CPU, Memory, Ephemeral Storage).

### 9.2 Manifest Suite (`k8s/`)
1. **`namespace.yaml`:** Dedicated `sms` namespace for logical resource isolation.
2. **`configmap.yaml`:** Application non-sensitive configurations (`NODE_ENV`, `PORT`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `CORS_ORIGIN`).
3. **`secret.example.yaml`:** Template for sensitive credentials (`DB_USER`, `DB_PASSWORD`, `JWT_SECRET`).
4. **`backend-deployment.yaml`:**
   - 2 initial replicas.
   - Resource requests: `cpu: 250m`, `memory: 512Mi`.
   - Resource limits: `cpu: 1000m`, `memory: 1Gi`.
   - Readiness probe: `GET /api/v1/health` (initialDelay: 15s).
   - Liveness probe: `GET /api/v1/health` (initialDelay: 30s).
   - RollingUpdate strategy: `maxSurge: 1`, `maxUnavailable: 0`.
5. **`backend-service.yaml`:** Internal `ClusterIP` exposing port 3000 to cluster workloads.
6. **`frontend-deployment.yaml`:**
   - 2 initial replicas.
   - Resource requests: `cpu: 100m`, `memory: 128Mi`.
   - Resource limits: `cpu: 500m`, `memory: 256Mi`.
   - Readiness/Liveness probes: `GET /` on port 80.
7. **`frontend-service.yaml`:** Internal `ClusterIP` exposing port 80.
8. **`ingress-or-gateway.yaml`:** Google Cloud HTTP(S) Ingress routing:
   - Path `/api/v1/*` → `backend-service:3000`
   - Path `/*` → `frontend-service:80`
9. **`hpa.yaml`:** Horizontal Pod Autoscaler for `backend-deployment`:
   - Min replicas: 2
   - Max replicas: 10
   - Target metric: 70% average CPU utilization.

---

## 10. Google Cloud Platform Infrastructure & Networking

```mermaid
flowchart LR
    subgraph VPC ["Google Cloud VPC (custom-vpc)"]
        subgraph Subnet1 ["GKE Cluster Subnet (10.0.0.0/20)"]
            Pods["GKE Autopilot Workload Pods\n(Frontend & Backend)"]
        end

        subgraph Subnet2 ["Private Service Access Subnet (10.1.0.0/24)"]
            CloudSQLInstance[("Google Cloud SQL (MySQL 8.0)\nPrivate IP: 10.1.0.5")]
        end

        Pods -->|Direct VPC Peering| CloudSQLInstance
    end

    subgraph Registries ["Artifact Registry"]
        AR["asia-south1-docker.pkg.dev/PROJECT_ID/sms-repo"]
    end

    AR -.->|Pulls Images| Pods
```

### 10.1 Artifact Registry Setup
- Repository format: Standard Docker.
- Region: `asia-south1` (Mumbai) or `us-central1`.
- Image URI format:
  - `${REGION}-docker.pkg.dev/${PROJECT_ID}/sms-repo/frontend:${VERSION}`
  - `${REGION}-docker.pkg.dev/${PROJECT_ID}/sms-repo/backend:${VERSION}`

### 10.2 Cloud SQL for MySQL Configuration
- Tier: `db-f1-micro` or `db-g1-small` (cost-optimized for demonstration).
- Private IP connectivity via Private Services Access (PSA) VPC peering.
- Automated daily backups enabled with point-in-time binary logging.

---

## 11. Configuration & Secret Management

### 11.1 Matrix of Environment Variables
| Variable Name | Required | Default (Dev) | Production Target (K8s) | Description |
|---|---|---|---|---|
| `NODE_ENV` | Yes | `development` | `production` | Node execution environment |
| `PORT` | Yes | `3000` | `3000` | Express server port |
| `API_VERSION` | Yes | `v1` | `v1` | API routing prefix |
| `DB_HOST` | Yes | `localhost` | `mysql` / Private Cloud SQL IP | Database host address |
| `DB_PORT` | Yes | `3306` | `3306` | MySQL connection port |
| `DB_NAME` | Yes | `student_management`| `student_management` | Database name |
| `DB_USER` | Yes | `root` | Secret: `sms-db-secret` | Database user |
| `DB_PASSWORD` | Yes | `password` | Secret: `sms-db-secret` | Database password |
| `JWT_SECRET` | Yes | `dev_secret_key` | Secret: `sms-jwt-secret` | Cryptographic signing secret |
| `JWT_EXPIRES_IN`| No | `24h` | `24h` | Token expiration duration |
| `CORS_ORIGIN` | Yes | `http://localhost:5173`| Ingress Domain URL | Allowed CORS origin |
| `VITE_API_URL` | Yes | `http://localhost:3000/api/v1`| `/api/v1` (relative Ingress) | Frontend API root |

---

## 12. Observability, Health Probes & Monitoring

### 12.1 Probe Lifecycle Matrix
| Workload | Probe Type | Target Endpoint | Initial Delay | Period | Timeout | Failure Threshold | Action on Failure |
|---|---|---|---|---|---|---|---|
| **Backend** | Liveness | `GET /api/v1/health` | 30s | 10s | 5s | 3 | Container killed and restarted |
| **Backend** | Readiness | `GET /api/v1/health` | 15s | 5s | 3s | 2 | Removed from Service endpoints |
| **Frontend**| Liveness | `GET /` | 10s | 10s | 3s | 3 | Container restarted |
| **Frontend**| Readiness | `GET /` | 5s | 5s | 2s | 2 | Traffic paused |

### 12.2 Logging Architecture
- All backend logs output structured JSON to `stdout` / `stderr`.
- Google Cloud Logging agent (built into GKE Autopilot) automatically ingests container logs.
- Cloud Monitoring tracks CPU utilization, memory pressure, HTTP 5xx error rates, and pod restart counts.

---

## 13. Reliability, High Availability & Disaster Recovery

### 13.1 Self-Healing Verification Procedure
To demonstrate self-healing during course evaluations:
```bash
# 1. Inspect running backend pods
kubectl get pods -n sms -l app=backend

# 2. Terminate a pod deliberately
kubectl delete pod <backend-pod-name> -n sms

# 3. Observe Kubernetes immediately provisioning a replacement pod to satisfy Desired Replicas
kubectl get pods -n sms -w
```

### 13.2 Zero-Downtime Rolling Update Procedure
```bash
# Update backend container image to v1.1
kubectl set image deployment/backend-deployment backend=asia-south1-docker.pkg.dev/PROJECT_ID/sms-repo/backend:v1.1 -n sms

# Monitor progressive rollout
kubectl rollout status deployment/backend-deployment -n sms

# Rollback immediately in case of regression
kubectl rollout undo deployment/backend-deployment -n sms
```

---

## 14. Development & Deployment Workflows

```mermaid
flowchart TD
    Step0["Phase 0: Architecture & Specs Approved"] --> Step1["Phase 1: App Skeleton & Local Docker Compose"]
    Step1 --> Step2["Phase 2: DB Migrations & Auth Implementation"]
    Step2 --> Step3["Phase 3: Backend REST Modules (CRUD & Logic)"]
    Step3 --> Step4["Phase 4: Frontend Dashboards & Recharts"]
    Step4 --> Step5["Phase 5: Automated & Manual Testing Suite"]
    Step5 --> Step6["Phase 6: Multi-Stage Production Docker Build"]
    Step6 --> Step7["Phase 7: Google Cloud & Artifact Registry Prep"]
    Step7 --> Step8["Phase 8: GKE Autopilot Cluster & Manifest Deploy"]
    Step8 --> Step9["Phase 9: Live Kubernetes Demonstrations (HPA, Self-Healing)"]
    Step9 --> Step10["Phase 10: Final Documentation, Report & Viva Prep"]
```

---

*This Technical Requirements Document establishes the definitive engineering baseline for the Containerized Student Management System. All code, configuration, and cloud provisioning must comply with the specifications documented herein.*
