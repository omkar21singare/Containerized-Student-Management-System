# Phase 6.4 — Frontend Runtime RBAC Navigation Audit

**Date:** 2026-12-02
**Branch:** `master`
**Base Commit:** `2caeac4`
**Mode:** Read-Only Investigation (no source files modified)

---

## 1. Root Cause / Likely Cause
- In `frontend/src/components/layout/Sidebar.tsx` (lines 73–81), the **System Overview** `<NavLink to="/" end>` is rendered **unconditionally** for all users (unauthenticated, `student`, `teacher`, `admin`).
- In `frontend/src/App.tsx` (line 20), `/` renders `<Home />` without `<ProtectedRoute>`. `<Home />` (`frontend/src/pages/Home.tsx`) is a public landing/telemetry page that displays `/api/v1/health` status and portal cards (including links to `/student`, `/teacher`, and `/admin`).
- `<ProtectedRoute>` (`frontend/src/routes/ProtectedRoute.tsx`, lines 29–56) is applied only to `/student`, `/teacher`, and `/admin`. When a `student` user navigates to `/admin` (or `/teacher`), `ProtectedRoute` renders the **403 - Access Forbidden** page with the message:
  > `Your account is registered as STUDENT. You do not possess the required permissions to access this administrative portal.`
- Thus, the **403 - Access Forbidden** page is triggered by accessing a role-restricted route (`/admin` or `/teacher`), whereas `/` (`System Overview`) itself is unprotected and visible to all roles in the sidebar.

## 2. Relevant Frontend Components and Routes
- `frontend/src/components/layout/Sidebar.tsx`:
  - Lines 73–81: Unconditional `System Overview` link to `/`.
  - Lines 110–148: `Student Portal` section gated by `isAuthenticated && user?.role === 'student'`.
  - Teacher and Admin sections: gated by `user?.role === 'teacher'` and `user?.role === 'admin'` respectively.
- `frontend/src/App.tsx`:
  - `/login` -> `<Login />` (public)
  - `/` -> `<Home />` (public, no `ProtectedRoute`)
  - `/student` -> `<ProtectedRoute allowedRoles={['student']}><StudentDashboard /></ProtectedRoute>`
  - `/teacher` -> `<ProtectedRoute allowedRoles={['teacher']}><TeacherDashboard /></ProtectedRoute>`
  - `/admin` -> `<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>`
- `frontend/src/routes/ProtectedRoute.tsx`:
  - Redirects unauthenticated users to `/login`.
  - Renders `403 - Access Forbidden` when `allowedRoles` does not include `user.role`, with a link back to `/${user.role}`.

## 3. Backend Authorization Findings
- Backend RBAC middleware remains intact and enforces role-based access on API endpoints; no backend authorization weaknesses were introduced or bypassed.

## 4. Role-Wise Expected vs. Actual Behavior
| Role | Route / Action | Expected Behavior | Actual Behavior |
| :--- | :--- | :--- | :--- |
| `student` | Sidebar `System Overview` (`/`) | Either hidden for authenticated students or shows public overview | Visible to all users; `/` renders `<Home />` |
| `student` | `/admin` or `/teacher` | `403 - Access Forbidden` | Renders `403 - Access Forbidden` (`STUDENT` lacks permissions) |
| `teacher` | `/admin` or `/student` | `403 - Access Forbidden` | Renders `403 - Access Forbidden` |
| `admin` | `/admin` | Renders `AdminDashboard` | Renders `AdminDashboard` |

## 5. Recommended Minimal Fix
- If `System Overview` (`/`) is intended only for unauthenticated visitors or `admin` users, gate the `System Overview` `<NavLink>` in `frontend/src/components/layout/Sidebar.tsx` (e.g., `!isAuthenticated || user?.role === 'admin'`), and/or redirect authenticated `student`/`teacher` users from `/` to `/${user.role}` if they should land directly on their portal.
- Keep `<ProtectedRoute allowedRoles={['admin']}>` on `/admin` unchanged.

## 6. Test Evidence
- Static inspection of `frontend/src/components/layout/Sidebar.tsx`, `frontend/src/App.tsx`, `frontend/src/routes/ProtectedRoute.tsx`, and `frontend/src/pages/Home.tsx`.

## 7. Git Status
- Verified via `git status --short`; only `docs/PHASE_6_4_RBAC_RUNTIME_AUDIT.md` was added.

## 8. Confirmation
- Confirmed: **no source files, route permissions, database records, or Docker configurations were modified**, and no `git add`, `git commit`, `git push`, `git reset`, or `git delete` was executed.
