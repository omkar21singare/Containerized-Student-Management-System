# Milestone 3.4 Completion Report: Campus Notices Module

**Project:** Containerized Student Management System Deployment Using Docker and Google Kubernetes Engine (GKE)  
**Phase:** 3 — Backend Business Modules  
**Milestone:** 3.4 — Campus Notices Module Implementation  
**Date:** November 18, 2026  
**Status:** ✅ COMPLETE — ALL 36 MILESTONE TESTS PASSING (156/156 OVERALL)  

---

## 1. Executive Summary

Milestone 3.4 delivered the campus announcements and notification broadcasting engine for the Containerized Student Management System. Mounted under `/api/v1/notices`, the module provides institutional communication with role-based visibility filtering, publication scheduling, author-only modification protection, and administrative moderation overrides.

The implementation strictly honors zero-trust security: students are restricted to read-only access for announcements targeted to them or campus-wide; faculty members can broadcast to students, peers, or all users, but are prohibited from targeting administrative-only audiences (`admin`); and administrators retain institutional publishing, editing, and deletion oversight. Furthermore, direct resource inspection via `/api/v1/notices/:id` independently validates the requesting user's role against the target audience, preventing horizontal information leakage via parameter tampering.

An automated test suite (`backend/tests/notices.test.js`) comprising 36 test cases was authored and integrated into the unified test runner (`backend/tests/run-all-tests.js`). The entire backend test suite passed with a 100% pass rate (156/156 passing tests across Phase 2 Auth, Milestone 3.1 Student, Milestone 3.2 Teacher, Milestone 3.3 Admin, and Milestone 3.4 Notices). TypeScript compilation (`tsc`) passed with zero errors.

---

## 2. Implemented Endpoints & API Specifications

All Notice Module endpoints are mounted under `/api/v1/notices`:

| # | Endpoint | HTTP Method | Minimum Role | Enforced Guard | Purpose |
|---|----------|:-----------:|:------------:|:--------------:|---------|
| 1 | `/api/v1/notices` | `GET` | Authenticated | `authenticate` + Role Filter | List announcements visible to the requester's role |
| 2 | `/api/v1/notices/:id` | `GET` | Authenticated | `authenticate` + Visibility Check | Retrieve specific notice detail with strict audience guard |
| 3 | `/api/v1/notices` | `POST` | `teacher` / `admin` | Role & Target Guard | Publish a new campus or course announcement |
| 4 | `/api/v1/notices/:id` | `PUT` | Author / `admin` | Author Guard (`published_by`) | Update notice title, content, or publication status |
| 5 | `/api/v1/notices/:id` | `DELETE` | Author / `admin` | Author Guard (`published_by`) | Remove announcement from bulletin board |

---

## 3. Role-Based Visibility Matrix

The database stores notices with `target_role ENUM('all', 'admin', 'teacher', 'student')`. The visibility rules are enforced at both the feed query level and the individual detail query level:

| Notice `target_role` | Student Visibility | Teacher Visibility | Admin Visibility |
|:---------------------|:------------------:|:------------------:|:----------------:|
| `all` | ✅ Visible | ✅ Visible | ✅ Visible |
| `student` | ✅ Visible | ❌ Hidden (Unless Author) | ✅ Visible |
| `teacher` | ❌ Hidden (403 on ID) | ✅ Visible | ✅ Visible |
| `admin` | ❌ Hidden (403 on ID) | ❌ Hidden (403 on ID) | ✅ Visible |

### 3.1 Feed Query Implementation
- **Students:**
  ```sql
  WHERE n.target_role IN ('all', 'student') 
    AND n.is_published = TRUE 
    AND n.publish_date <= CURDATE()
  ```
- **Teachers:**
  ```sql
  WHERE ((n.target_role IN ('all', 'teacher') AND n.is_published = TRUE AND n.publish_date <= CURDATE()) 
     OR n.published_by = :userId)
  ```
- **Administrators:**
  Unrestricted query returning all published and draft announcements across all target audiences.

---

## 4. Security & Authorization Architecture

### 4.1 Publication Privileges
- **Students:** Blocked from `POST /api/v1/notices` with HTTP **403 Forbidden** (`FORBIDDEN`).
- **Teachers:** Permitted to broadcast to `student`, `teacher`, or `all`. Submissions targeting `admin` are rejected with HTTP **403 Forbidden** (`FORBIDDEN`).
- **Administrators:** Permitted to broadcast to any audience (`all`, `student`, `teacher`, `admin`).

### 4.2 Modification and Deletion Protection
- When modifying (`PUT`) or deleting (`DELETE`) a notice:
  - Students are rejected immediately with HTTP **403 Forbidden**.
  - Teachers are validated against `notice.published_by === req.user.sub`. Attempts by another faculty member to modify or delete the notice return HTTP **403 Forbidden**.
  - Administrators are granted moderation authority to update or remove any notice regardless of original author.

### 4.3 Direct ID Access Guard
- Requesting an announcement via `GET /api/v1/notices/:id` checks the target role against the requesting user's identity. If a student attempts to inspect a faculty or admin notice (`/notices/3`), or a faculty member attempts to inspect an admin notice, the backend rejects the request with HTTP **403 Forbidden** (`FORBIDDEN`), preventing horizontal URL enumeration.

---

## 5. Automated Test Suite Results

The dedicated integration test suite (`backend/tests/notices.test.js`) verified all 36 test scenarios:

```text
> student-management-backend@1.0.0 test
> node tests/run-all-tests.js

====================================================
🚀 EXECUTING COMPLETE BACKEND AUTOMATED TEST SUITE
====================================================

▶️ Running Phase 2: Authentication & RBAC (auth.test.js)...
==================================================
TEST RESULTS: 19 PASSED, 0 FAILED
==================================================

▶️ Running Milestone 3.1: Student Module (students.test.js)...
====================================================
TEST RESULTS: 22 PASSED, 0 FAILED
====================================================

▶️ Running Milestone 3.2: Teacher Module (teachers.test.js)...
====================================================
TEST RESULTS: 33 PASSED, 0 FAILED
====================================================

▶️ Running Milestone 3.3: Admin Module (admin.test.js)...
====================================================
TEST RESULTS: 46 PASSED, 0 FAILED
====================================================

▶️ Running Milestone 3.4: Campus Notices Module (notices.test.js)...
====================================================
🧪 RUNNING MILESTONE 3.4 — CAMPUS NOTICES MODULE TEST SUITE
====================================================

  ✅ PASS: 1. Unauthenticated GET /notices returns 401
  ✅ PASS: 2. Unauthenticated GET /notices/1 returns 401
  ✅ PASS: 3. Unauthenticated POST /notices returns 401
  ✅ PASS: 4. Unauthenticated PUT /notices/1 returns 401
  ✅ PASS: 5. Unauthenticated DELETE /notices/1 returns 401
  ✅ PASS: 6. Student can view notices targeted to "all" and "student"
  ✅ PASS: 7. Student cannot see notices targeted to "teacher" or "admin" in feed
  ✅ PASS: 8. Student can retrieve notice detail for target "all" (HTTP 200)
  ✅ PASS: 9. Teacher can view notices targeted to "all" and "teacher"
  ✅ PASS: 10. Teacher cannot see notices targeted to "admin" in feed
  ✅ PASS: 11. Teacher can retrieve notice detail for target "teacher" (HTTP 200)
  ✅ PASS: 12. Admin can view notices across all target roles in feed
  ✅ PASS: 13. Student denied notice creation (403 Forbidden)
  ✅ PASS: 14. Teacher successfully publishes notice for permitted audience "student" (201 Created)
  ✅ PASS: 15. Teacher prohibited from publishing notice targeted to "admin" (403 Forbidden)
  ✅ PASS: 16. Admin successfully creates notice targeted to "all" (201 Created)
  ✅ PASS: 17. Admin successfully creates notice targeted to "student" (201 Created)
  ✅ PASS: 18. Admin successfully creates notice targeted to "teacher" (201 Created)
  ✅ PASS: 19. Admin successfully creates notice targeted to "admin" (201 Created)
  ✅ PASS: 20. Student denied access to specific notice targeted to "teacher" (403 Forbidden)
  ✅ PASS: 21. Teacher denied access to specific notice targeted to "admin" (403 Forbidden)
  ✅ PASS: 22. Author (Teacher 1) successfully updates their own notice (200 OK)
  ✅ PASS: 23. Non-author (Teacher 2) denied updating Teacher 1 notice (403 Forbidden)
  ✅ PASS: 24. Student denied updating notice (403 Forbidden)
  ✅ PASS: 25. Admin permitted to update a notice created by another author (200 OK)
  ✅ PASS: 26. Non-author (Teacher 2) denied deleting Teacher 1 notice (403 Forbidden)
  ✅ PASS: 27. Student denied deleting notice (403 Forbidden)
  ✅ PASS: 28. Author (Teacher 1) successfully deletes their own notice (200 OK)
  ✅ PASS: 29. Admin successfully deletes a notice authored by a teacher (200 OK)
  ✅ PASS: 30. Invalid target role rejected with 400 Bad Request (VALIDATION_ERROR)
  ✅ PASS: 31. Empty title rejected with 400 Bad Request (VALIDATION_ERROR)
  ✅ PASS: 32. Empty content rejected with 400 Bad Request (VALIDATION_ERROR)
  ✅ PASS: 33a. Non-numeric notice ID returns 400 (INVALID_ID)
  ✅ PASS: 33b. Negative notice ID returns 400 (INVALID_ID)
  ✅ PASS: 33c. Zero notice ID returns 400 (INVALID_ID)
  ✅ PASS: 34. Non-existent notice ID returns 404 Not Found (NOTICE_NOT_FOUND)

====================================================
TEST RESULTS: 36 PASSED, 0 FAILED
====================================================

====================================================
🎉 ALL 5 / 5 TEST SUITES PASSED SUCCESSFULLY!
====================================================
```

---

## 6. Files Created & Modified

### New Files Created:
1. `backend/src/modules/notices/notices.validation.ts` — Parameter, ID, payload, target role, and date validators.
2. `backend/src/modules/notices/notices.service.ts` — Database operations: role-based visibility query, detail lookup with publisher join, creation, update, and deletion.
3. `backend/src/modules/notices/notices.controller.ts` — Notices HTTP request controller with audience and author guards.
4. `backend/src/modules/notices/notices.routes.ts` — Express router mounted at `/api/v1/notices`.
5. `backend/tests/notices.test.js` — 36 automated integration tests covering all requirements.
6. `docs/PHASE_3_4_COMPLETION_REPORT.md` — This milestone completion report.

### Files Modified:
1. `backend/src/routes/index.ts` — Mounted `/notices` router.
2. `backend/tests/run-all-tests.js` — Registered Milestone 3.4 in unified runner.
3. `docs/tasks/progress.txt` — Updated milestone checklist.
4. `docs/PHASE_3_IMPLEMENTATION_PLAN.md` — Updated milestone status.

---

## 7. Next Steps: Milestone 3.5 — Integration & Full Verification

With all four business modules (Student, Teacher, Admin, Notices) complete, the backend business tier is ready for **Milestone 3.5: Module Integration & Full Verification**:
- Cross-module workflow validation (e.g., student enrollment impacting course roster, attendance sessions updating student summaries, assessment grading updating GPA metrics, notices appearing in portals).
- Comprehensive end-to-end regression audit across all 156 tests.
- Final Phase 3 documentation consolidation and pre-commit audit.

Awaiting user review and authorization before proceeding with Milestone 3.5.
