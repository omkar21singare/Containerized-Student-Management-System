# Phase 5.1 Security Remediation Report: `GET /api/v1/courses/:courseId/assessments`

**Project:** Containerized Student Management System Deployment Using Docker and Google Kubernetes Engine (GKE)  
**Phase:** 5.1 — Minimal Security Remediation  
**Document:** `docs/PHASE_5_1_SECURITY_REMEDIATION_REPORT.md`  
**Date:** December 1, 2026  
**Git Base Commit:** `497194b` (`feat(api): complete phase 3 backend business modules and workflows`)  
**Final Verdict:** **FIX VERIFIED**

---

## 1. Root Cause

In [courses.routes.ts](file:///c:/Users/omkar/Documents/TY/CC%20CP/Containerized%20Application%20Deployment%20and%20Orchestration%20Using%20Docker%20and%20Google%20Kubernetes%20Engine%20(GKE)/backend/src/modules/courses/courses.routes.ts#L50-L55), `GET /api/v1/courses/:courseId/assessments` applied only `authenticate` and `validateCourseId` without course ownership or role authorization middleware. Any authenticated user (including an unassigned teacher or student) could list assessment metadata for arbitrary course IDs.

---

## 2. Exact Files Changed

| File | Change |
|---|---|
| [backend/src/modules/courses/courses.routes.ts](file:///c:/Users/omkar/Documents/TY/CC%20CP/Containerized%20Application%20Deployment%20and%20Orchestration%20Using%20Docker%20and%20Google%20Kubernetes%20Engine%20(GKE)/backend/src/modules/courses/courses.routes.ts#L40-L56) | Added `requireCourseTeacherOrAdmin('courseId')` to `GET /:courseId/assessments` |
| [backend/tests/teachers.test.js](file:///c:/Users/omkar/Documents/TY/CC%20CP/Containerized%20Application%20Deployment%20and%20Orchestration%20Using%20Docker%20and%20Google%20Kubernetes%20Engine%20(GKE)/backend/tests/teachers.test.js#L395-L454) | Added 5 authorization regression tests (`21a`–`21e`) covering unauthenticated, unassigned teacher, student, admin, and non-existent course |
| [docs/PHASE_5_1_SECURITY_REMEDIATION_REPORT.md](file:///c:/Users/omkar/Documents/TY/CC%20CP/Containerized%20Application%20Deployment%20and%20Orchestration%20Using%20Docker%20and%20Google%20Kubernetes%20Engine%20(GKE)/docs/PHASE_5_1_SECURITY_REMEDIATION_REPORT.md) | Created this remediation report |

---

## 3. Authorization Mechanism Implemented

Reused the existing `requireCourseTeacherOrAdmin('courseId')` middleware from [courseAuth.middleware.ts](file:///c:/Users/omkar/Documents/TY/CC%20CP/Containerized%20Application%20Deployment%20and%20Orchestration%20Using%20Docker%20and%20Google%20Kubernetes%20Engine%20(GKE)/backend/src/middleware/courseAuth.middleware.ts#L21-L99):
- **Unauthenticated:** Rejected by `authenticate` with `401 Unauthorized`.
- **Admin:** Permitted (`next()`).
- **Assigned Teacher (`courses.teacher_id === req.user.profileId`):** Permitted (`next()`).
- **Unassigned Teacher:** Rejected with `403 Forbidden`.
- **Student:** Rejected with `403 Forbidden` (students retrieve their assessment marks via `GET /api/v1/students/me/marks`, and no student UI or test calls `GET /courses/:courseId/assessments`).
- **Non-existent Course:** Rejected with `404 COURSE_NOT_FOUND`.

---

## 4. Test Cases and Results

Executed against the compiled production backend (`backend/dist/server.js`) and live MySQL 8.0:

| Test Case | Expected | Actual Result |
|---|---:|---|
| 1. Unauthenticated `GET /api/v1/courses/1/assessments` (`21a`) | 401 | ✅ **401** |
| 2. Assigned Teacher (`teacher1@sms.edu` on Course 1) (`21`) | 200 | ✅ **200** |
| 3. Unassigned Teacher (`teacher2@sms.edu` on Course 1; live `teacher1@sms.edu` on Course 2) (`21b`) | 403 | ✅ **403** |
| 4. Admin (`admin@sms.edu` on Course 1) (`21d`) | 200 | ✅ **200** |
| 5. Student (`student1@sms.edu` on Course 1) (`21c`) | 403 | ✅ **403** |
| 6. Non-existent Course (`999999`) (`21e`) | 404 | ✅ **404** |
| 7. Sibling assessment endpoints (`POST /courses/:courseId/assessments`, `GET/POST /assessments/:assessmentId/marks`) | Unchanged | ✅ **All passing** |

---

## 5. Full Regression Test & Build Results

- **Backend TypeScript (`cd backend && npx tsc --noEmit`):** ✅ **0 errors**
- **Backend Build (`cd backend && npm run build`):** ✅ **Passed** (`tsc` compiled `dist/server.js`)
- **Complete Backend Regression Suite (`cd backend && npm test`):** ✅ **184 / 184 Passed**

| Suite | Passed | Failed |
|---|---:|---:|
| `auth.test.js` | 19 | 0 |
| `students.test.js` | 22 | 0 |
| `teachers.test.js` | 38 | 0 |
| `admin.test.js` | 46 | 0 |
| `notices.test.js` | 36 | 0 |
| `workflows.test.js` | 23 | 0 |
| **Total** | **184** | **0** |

---

## 6. Remaining Risks

- None for `GET /api/v1/courses/:courseId/assessments`. Note that if a future feature requires students to view upcoming ungraded assessments for enrolled courses, a dedicated enrolled-student check (or `/students/me/assessments`) should be added rather than weakening `requireCourseTeacherOrAdmin`.

---

## 7. Git Safety Confirmation

- `git diff --cached --stat` returned empty (`0` staged files).
- No `git add`, `git commit`, `git push`, or history-modifying commands were executed.

---

## 8. Final Verdict

**FIX VERIFIED**
