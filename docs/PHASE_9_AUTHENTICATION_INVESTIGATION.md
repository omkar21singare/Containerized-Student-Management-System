# Phase 9.0 — Authentication Failure Investigation

**Date:** 2026-12-02
**Cluster:** `sms-cluster` (`kind`) | **Namespace:** `sms-app`
**Mode:** Read-Only Investigation (no files, passwords, or K8s resources modified)

---

## 1. Root Cause Analysis
1. **Authentication Failure (`Authentication failed`):**
   - `database/seed/sample_data.sql` (line 12 & line 20) defines `teacher1@sms.edu` with `role = 'teacher'`, `is_active = TRUE`, and a 60-character `$2a$10$...` bcrypt hash.
   - Backend authentication uses `bcryptjs.compare()`. An `Authentication failed` response occurs when the submitted password does not match the stored bcrypt hash in MySQL.
2. **Backend Warning (`ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`):**
   - `frontend/nginx.conf` proxies `/api/` to `http://backend:3000` with `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`.
   - `backend/src/` does **not** configure `app.set('trust proxy', 1)`, causing `express-rate-limit` to log `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` when `X-Forwarded-For` is received from Nginx.
   - **Important:** `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` is a rate-limiter proxy-header warning and is **not** the confirmed cause of `Authentication failed`.

## 2. Evidence
- `database/seed/sample_data.sql` (lines 10–20): `teacher1@sms.edu` seed record present with `$2a$10$...` hash.
- `Select-String` across `backend/src/**/*` for `trust proxy`: **0 matches** (Express `trust proxy` is not configured).
- `kubectl -n sms-app get pods -o wide`: Returned `Unable to connect to the server: tls: failed to verify certificate: x509: certificate signed by unknown authority` (cluster API unreachable from current shell session, so live pod/DB inspection was not possible in this session).

## 3. Files Requiring Modification (If Approved)
- `backend/src/app.ts`: Add `app.set('trust proxy', 1);` (single-hop Nginx reverse proxy) to resolve `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`.
- **No** database or password changes are recommended without explicit approval.

## 4. Security Implications
- Setting `app.set('trust proxy', 1)` (trusting only 1 proxy hop — Nginx) is safer than `trust proxy: true` because it prevents clients from spoofing arbitrary `X-Forwarded-For` chains while allowing `express-rate-limit` to read the client IP forwarded by Nginx.

## 5. Test Plan (Pending Approval)
1. Apply `app.set('trust proxy', 1);` in `backend/src/app.ts` and rebuild `sms-backend:latest`.
2. Verify `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` no longer appears in `backend` logs.
3. Re-test `POST /api/v1/auth/login` for `teacher1@sms.edu` using the seed password documented in `database/seed/sample_data.sql` and verify HTTP 200.

## 6. Actual Test Results
- **Read-only static inspection:** Completed.
- **Live K8s pod/DB check:** Blocked (`kubectl` TLS x509 error / cluster unreachable from current session).
