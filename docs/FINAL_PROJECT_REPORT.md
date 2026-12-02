# Final Project Report — Containerized Student Management System

**Project:** Containerized Application Deployment and Orchestration Using Docker and Google Kubernetes Engine (GKE)
**Stack:** React 18 + Vite + TypeScript + Nginx | Node.js + Express + TypeScript | MySQL 8.0 | Docker & Docker Compose | Kubernetes (`k8s/`)
**Cloud Budget:** ₹0 (GKE Autopilot is the conceptual cloud target; local verification was performed with Docker Compose, and Kubernetes manifests are prepared under `k8s/`).

---

## 1. Abstract
This project implements a three-tier, containerized Student Management System (SMS) supporting Role-Based Access Control (RBAC) across Student, Teacher, and Admin portals. The application is containerized using multi-stage Docker builds, orchestrated locally with Docker Compose, and modeled for Kubernetes orchestration with production-style manifests under `k8s/`. Google Kubernetes Engine (GKE Autopilot), Cloud SQL, and Artifact Registry represent the conceptual cloud target architecture, while all implemented and verified execution remained zero-cost (₹0).

## 2. Problem Statement
Traditional academic management systems often suffer from environment drift ("works on my machine"), tight coupling between frontend/backend/database tiers, manual deployment steps, and inconsistent access control. Containerization and declarative orchestration solve these issues by packaging dependencies reproducibly, isolating networks, enforcing health checks, and enabling horizontal scaling.

## 3. Objectives
- Build a full-stack Student Management System with JWT authentication, bcrypt password hashing, and RBAC (`student`, `teacher`, `admin`).
- Containerize the backend (`node:22-alpine`) and frontend (`node:22-alpine` -> `nginx:1.27-alpine`) using multi-stage Dockerfiles.
- Orchestrate the 3-tier stack (`frontend`, `backend`, `mysql`) locally via `docker-compose.yml` with persistent volumes and health checks.
- Author production-style Kubernetes manifests (`k8s/`) with ConfigMaps, Secrets templates, StatefulSets, PV/PVCs, Probes, HPA, and Ingress.
- Maintain strict ₹0 cloud spending with zero paid GCP resources provisioned.

## 4. Technology Stack
- **Frontend:** React 18, Vite 5, TypeScript, React Router DOM 6, Axios, Nginx 1.27 Alpine
- **Backend:** Node.js 22 Alpine, Express, TypeScript, `mysql2`, `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `express-rate-limit`
- **Database:** MySQL 8.0 (11-table relational schema + seed data)
- **Containerization & Orchestration:** Docker, Docker Compose, Kubernetes (`kubectl` v1.36.1)

## 5. System Architecture
```mermaid
flowchart LR
    Client["Browser (http://localhost:8080)"] -->|"HTTP :80"| Nginx["Frontend Container (Nginx + React SPA)"]
    Nginx -->|"/api/* -> http://backend:3000"| API["Backend Container (Node.js + Express)"]
    API -->|"MySQL :3306"| DB["MySQL 8.0 Container (mysql_data volume)"]
```

## 6. Database Architecture
- **Schema:** 11-table relational schema in `database/schema.sql` with sample seed data in `database/seed/sample_data.sql`.
- **Persistence:** Named Docker volume `mysql_data` (`/var/lib/mysql`) and Kubernetes `PersistentVolume` / `PersistentVolumeClaim` (`mysql-pv` / `mysql-pvc`, `5Gi`).

## 7. Security & Reliability
- **Authentication & RBAC:** JWT tokens + `bcryptjs` hashing + role-guarded routes (`ProtectedRoute.tsx` on frontend, RBAC middleware on backend).
- **Network Isolation:** In Docker Compose, `frontend` and `backend` share `app_network`, while `backend` and `mysql` share `backend_network` (`frontend` has no direct route to `mysql`).
- **Secrets Hygiene:** `.env` is gitignored; `docker-compose.yml` enforces `:?` fail-fast validation for `DB_PASSWORD` and `JWT_SECRET`; `k8s/secrets.example.yaml` contains placeholders only.
- **Health Checks:** `mysqladmin ping` for MySQL, `GET /api/v1/health` for Backend, and HTTP `GET /` for Frontend.

## 8. Test Results & Verification Summary
- **Backend Regression Suite:** 184/184 passing (Phase 5.1 checkpoint `2caeac4`).
- **Frontend Production Build (`tsc && vite build`):** Passed (1654 modules transformed, exit code 0).
- **Docker Compose (`http://localhost:8080`):** `docker compose config --quiet` passed; `sms-mysql`, `sms-backend`, and `sms-frontend` reached `Healthy` status; `/api/v1/health` returned HTTP 200 with MySQL connected.
- **Local Kubernetes (`kind v0.33.0`, `kubectl v1.36.1`, cluster `sms-cluster`, namespace `sms-app`):**
  - 2-node cluster (`control-plane` and `worker`) running `mysql-0`, `backend`, and `frontend` (`Running`, `Ready 1/1`).
  - Database schema migration and sample data import verified; `/api/v1/health` returned `database.connected=true`.
  - Frontend accessible via port-forward at `http://localhost:8181`.
  - Frontend pod self-healing test passed (deleted frontend pod recreated automatically to `Ready 1/1`).
- **Pending / Open Items:** MySQL persistence test after controlled restart, backend self-healing test, teacher authentication re-verification (current attempt returned `Authentication failed`), and `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` backend warning investigation.

## 9. Limitations & Future Scope
- **Limitations:** Automated browser subagent testing was blocked by Chrome `DevToolsActivePort` configuration. HPA and Ingress remain unverified in the local `kind` cluster.
- **Future Scope:** Complete remaining Kubernetes reliability tests (MySQL restart persistence, backend self-healing), resolve teacher auth re-verification, and migrate to GKE Autopilot + Cloud SQL + Artifact Registry + Workload Identity when a cloud budget is available.

## 10. Conclusion
The Student Management System is fully containerized, verified with Docker Compose, and prepared for Kubernetes orchestration with ₹0 cloud expenditure.
