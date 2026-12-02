# Phase 6.0 — Docker Architecture & Preflight Audit

**Project:** Containerized Student Management System Deployment Using Docker and Google Kubernetes Engine (GKE)
**Phase:** 6.0 — Docker Architecture & Preflight Audit
**Document:** `docs/PHASE_6_0_DOCKER_ARCHITECTURE_AUDIT.md`
**Date:** December 1, 2026
**Git Checkpoint:** `2caeac4` (`master`, clean working tree)
**Final Verdict:** **READY FOR DOCKER IMPLEMENTATION** *(subject to Docker Desktop availability on the host)*

---

## 1. Repository Architecture

- **Root Structure:** `frontend/`, `backend/`, `database/`, `docker/`, `k8s/`, `docs/`, `.env.example`, `.gitignore`, `README.md`.
- **Frontend (`frontend/`):** React 18 + Vite 5 + TypeScript (`src/App.tsx`, `src/main.tsx`, `src/pages/*`, `src/components/*`, `src/services/*`, `src/context/AuthContext.tsx`, `src/routes/ProtectedRoute.tsx`).
- **Backend (`backend/`):** Express 4 + TypeScript (`src/server.ts`, `src/app.ts`, `src/config/{env,database}.ts`, `src/routes/index.ts`, `src/modules/{health,auth,students,teachers,courses,assessments,admin,notices}/*`, `src/middleware/*`).
- **Database (`database/`):** `schema.sql`, `migrations/001_initial_schema.sql`, `seed/sample_data.sql`, `run-migrations.js`.
- **Existing Phase 1 Skeleton Files:** Placeholder `docker/docker-compose.yml`, `frontend/Dockerfile`, `backend/Dockerfile`, and `.dockerignore` files exist from Phase 1 and will be audited/updated during Phase 6 implementation.

---

## 2. Backend Containerization Assessment

- **Node.js Runtime:** Node.js `18+` (host verified on `v22.19.0`; `node:20-alpine` or `node:22-alpine` recommended).
- **Build Command:** `npm run build` (`tsc`, outputting ESM JS to `dist/`).
- **Production Entry Point:** `node dist/server.js` ([server.ts](file:///c:/Users/omkar/Documents/TY/CC%20CP/Containerized%20Application%20Deployment%20and%20Orchestration%20Using%20Docker%20and%20Google%20Kubernetes%20Engine%20(GKE)/backend/src/server.ts)) with `SIGTERM` / `SIGINT` graceful shutdown closing the MySQL pool.
- **Port & Health:** Listens on `PORT` (default `3000`); `GET /api/v1/health` ([health.controller.ts](file:///c:/Users/omkar/Documents/TY/CC%20CP/Containerized%20Application%20Deployment%20and%20Orchestration%20Using%20Docker%20and%20Google%20Kubernetes%20Engine%20(GKE)/backend/src/modules/health/health.controller.ts)) returns HTTP `200` with `{ status: 'ok', database: { connected, host, database } }`.
- **Runtime Dependencies:** `express`, `cors`, `helmet`, `express-rate-limit`, `mysql2`, `jsonwebtoken`, `bcryptjs`, `dotenv` (note: `tsx`, `typescript`, `@types/*` are in `dependencies` in `package.json`, so `npm ci --omit=dev` still includes them unless moved to `devDependencies` later, or `dist/` is copied cleanly).
- **Environment Variables (`env.ts`):** `NODE_ENV`, `PORT`, `API_VERSION`, `CORS_ORIGIN`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_CONNECTION_LIMIT`, `JWT_SECRET`, `JWT_EXPIRES_IN`.
- **File Storage:** No local filesystem upload/storage is currently used by any active route.

---

## 3. Frontend Containerization Assessment

- **Build Command & Output:** `npm run build` (`tsc && vite build`) outputs static assets to `frontend/dist/`.
- **API URL Configuration (`api.ts`):** `const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';` — **build-time** Vite replacement!
  - **Key Implication:** If `VITE_API_URL` is set to `/api/v1` (relative path) at build time and Nginx proxies `/api/` to `http://backend:3000/api/`, the same frontend image works seamlessly across Docker Compose and GKE Ingress without rebuilding per environment or hitting cross-origin CORS issues!
- **Routing & SPA Fallback:** Uses `BrowserRouter` (`react-router-dom`). Nginx **must** include `try_files $uri $uri/ /index.html;` so deep links (`/student`, `/teacher`, `/admin`, `/login`) do not return 404 on page refresh.

---

## 4. Database Assessment

- **Engine:** MySQL `8.0` (`mysql:8.0` official image).
- **Schema & Seed:** 11-table relational schema in [schema.sql](file:///c:/Users/omkar/Documents/TY/CC%20CP/Containerized%20Application%20Deployment%20and%20Orchestration%20Using%20Docker%20and%20Google%20Kubernetes%20Engine%20(GKE)/database/schema.sql) and seed data in `database/seed/sample_data.sql`.
- **Auto-Initialization:** The Node.js backend does **not** auto-create tables on startup; it assumes the `student_management` schema already exists.
- **Docker Compose Strategy:** Mount `database/schema.sql` and `database/seed/sample_data.sql` into `/docker-entrypoint-initdb.d/` on the `mysql` container so fresh volumes initialize automatically on first boot, backed by a named persistent volume (`mysql_data:/var/lib/mysql`).

---

## 5. Proposed Docker Architecture

Three-service bridge network (`sms_network`):
1. **`frontend` (`nginx:alpine`):** Serves static `dist/` on port `80` (mapped to host `5173:80` or `8080:80`), proxies `/api/` -> `http://backend:3000/api/`, and serves `index.html` fallback for SPA routes.
2. **`backend` (`node:20-alpine`):** Runs `node dist/server.js` on port `3000` (mapped `3000:3000`), connects to `mysql:3306` via internal Docker DNS (`DB_HOST=mysql`).
3. **`mysql` (`mysql:8.0`):** Runs on internal port `3306`, initialized via `/docker-entrypoint-initdb.d/`, persisted via `mysql_data` volume, gated by `mysqladmin ping` healthcheck so `backend` starts only after MySQL is healthy (`depends_on: condition: service_healthy`).

---

## 6. Proposed Dockerfile Strategy

- **Backend (`backend/Dockerfile`):**
  - Stage 1 (`builder`, `node:20-alpine`): `COPY package*.json ./`, `npm ci`, `COPY tsconfig.json src/ ./`, `npm run build`.
  - Stage 2 (`runner`, `node:20-alpine`): Create non-root `appuser`, copy `package*.json` + `node_modules` (or `npm ci --omit=dev`), copy `dist/` from `builder`, `USER appuser`, `EXPOSE 3000`, `HEALTHCHECK` on `/api/v1/health`, `CMD ["node", "dist/server.js"]`.
- **Frontend (`frontend/Dockerfile`):**
  - Stage 1 (`builder`, `node:20-alpine`): `ARG VITE_API_URL=/api/v1`, `ENV VITE_API_URL=$VITE_API_URL`, `COPY package*.json ./`, `npm ci`, `COPY . .`, `npm run build`.
  - Stage 2 (`runner`, `nginx:alpine`): Copy `dist/` to `/usr/share/nginx/html`, copy custom `nginx.conf` (SPA fallback + `/api/` reverse proxy), `EXPOSE 80`, `CMD ["nginx", "-g", "daemon off;"]`.
- **`.dockerignore`:** Exclude `node_modules`, `dist`, `.env`, `.git`, `*.log` in both `frontend/` and `backend/`.

---

## 7. Proposed Docker Compose Strategy

- **Services:** `mysql`, `backend`, `frontend` on bridge network `sms-network`.
- **Volumes:** `mysql_data:/var/lib/mysql`.
- **Health Checks:**
  - `mysql`: `mysqladmin ping -h localhost -u root -p$$MYSQL_ROOT_PASSWORD`
  - `backend`: `wget -qO- http://localhost:3000/api/v1/health || exit 1`
- **Restart Policy:** `unless-stopped`.
- **Environment:** Pass via `.env` / `env_file` (never baked into images); `JWT_SECRET` and DB passwords injected at runtime.

---

## 8. GKE Compatibility Assessment

- **Artifact Registry:** Multi-stage `linux/amd64` images (`frontend`, `backend`) push cleanly to `<region>-docker.pkg.dev/<project>/<repo>/...`.
- **GKE Autopilot:** Stateless `frontend` and `backend` pods with explicit CPU/memory `requests`/`limits`, non-root `securityContext`, and graceful `SIGTERM` handling are fully Autopilot-compatible.
- **Cloud SQL:** Replace local `mysql` container with Cloud SQL MySQL + Cloud SQL Auth Proxy sidecar (or Private IP) using the same `DB_HOST`/`DB_PORT`/`DB_NAME`/`DB_USER`/`DB_PASSWORD` env vars from K8s `ConfigMap` / `Secret`.
- **Ingress / Health Probes:** `GET /api/v1/health` serves readiness/liveness probes; Nginx `/api/` proxy or GKE Ingress path routing (`/api/*` -> `backend`, `/*` -> `frontend`) works cleanly.

---

## 9. Security Findings

1. **Secrets & `.env`:** Never `COPY .env` into images; enforce `.dockerignore` and inject secrets at runtime.
2. **Root Containers:** Backend runtime should use a non-root user (`USER node` or `appuser`).
3. **CORS `PATCH` Method (`app.ts` line 20):** `cors` allows `['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']` — `PATCH` (used by `/admin/students/:id/status` and `/admin/teachers/:id/status`) is omitted! Using Nginx same-origin `/api/` proxy avoids cross-origin preflight, and adding `PATCH` to `app.ts` is recommended if cross-origin access is ever used.
4. **Health Endpoint (`health.controller.ts`):** Exposes `dbStatus.host` and `dbStatus.database` publicly; acceptable for internal/academic demo, though production hardening could omit hostnames.
5. **Database Exposure:** Do not publish MySQL `3306` to `0.0.0.0` in production Compose/GKE.

---

## 10. Compatibility Risks

1. **Host Tooling:** `docker` was previously not found in `PATH` on this Windows host — Docker Desktop must be installed/running to execute Phase 6 builds.
2. **`VITE_API_URL` Build-Time Baking:** Must pass `VITE_API_URL=/api/v1` (or target URL) as a Docker `ARG` during `frontend` build.
3. **MySQL Startup Race:** Backend must wait for `mysql` `service_healthy` in Compose.
4. **TypeScript `TS6053`:** Already resolved in `2caeac4` via `"typeRoots": ["./node_modules/@types"]` in both `tsconfig.json` files.

---

## 11. Recommended Implementation Order (Phase 6.1–6.5)

1. **6.1:** Verify/update `backend/.dockerignore` and `frontend/.dockerignore`.
2. **6.2:** Finalize `backend/Dockerfile` (multi-stage, non-root, `dist/server.js`, healthcheck).
3. **6.3:** Finalize `frontend/nginx.conf` (SPA fallback + `/api/` proxy) and `frontend/Dockerfile` (multi-stage).
4. **6.4:** Finalize `docker/docker-compose.yml` (`mysql` + `backend` + `frontend`, healthchecks, init scripts, `mysql_data` volume).
5. **6.5:** Build images, boot `docker compose up --build`, verify `/api/v1/health`, multi-role login, and `184/184` backend tests against containerized stack.

---

## 12. Anticipated Commands for Docker Testing

```bash
cd docker
docker compose build
docker compose up -d
docker compose ps
docker compose logs -f backend
curl http://localhost:3000/api/v1/health
docker compose down
```

---

## 13. Final Verdict

**READY FOR DOCKER IMPLEMENTATION** *(assuming Docker Desktop is available on the host for Phase 6 execution)*.
