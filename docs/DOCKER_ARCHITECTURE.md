# Docker Architecture

## 1. Multi-Stage Images
- **Backend (`backend/Dockerfile`):**
  - `builder` (`node:22-alpine`): `npm ci` + `npm run build` (`tsc` -> `dist/`).
  - `runner` (`node:22-alpine`): `npm ci --omit=dev`, copies `dist/`, runs as non-root `USER node`, exposes `3000`, `HEALTHCHECK` via Node `fetch` on `/api/v1/health`.
- **Frontend (`frontend/Dockerfile`):**
  - `builder` (`node:22-alpine`): `npm ci`, sets `ARG VITE_API_URL=/api/v1`, runs `npm run build` (`tsc && vite build` -> `dist/`).
  - `runner` (`nginx:1.27-alpine`): copies `nginx.conf` and `dist/`, exposes `80`, proxies `/api/` to `http://backend:3000`, and handles SPA fallback (`try_files $uri $uri/ /index.html;`).

## 2. Compose Networking & Persistence
```mermaid
flowchart TB
    FE["frontend (127.0.0.1:8080 -> 80)"] -->|app_network| BE["backend (:3000)"]
    BE -->|backend_network| DB["mysql (:3306)"]
    DB --- VOL[("mysql_data volume")]
```
- `frontend` cannot reach `mysql` directly.
- `mysql_data` persists `/var/lib/mysql` across container recreations.
