'use strict';
/**
 * Milestone 3.4 — Campus Notices Module Integration Tests
 * Tests against a live backend on localhost:3000
 * Run: node tests/notices.test.js
 *
 * Test Scenarios:
 *  1–5:   Unauthenticated access to notice endpoints returns 401
 *  6–8:   Student notice visibility (views 'all' and 'student', denied 'teacher' and 'admin')
 *  9–11:  Teacher notice visibility (views 'all' and 'teacher', denied 'admin')
 *  12:    Admin visibility across all target roles (views all)
 *  13:    Student notice creation denial (403 Forbidden)
 *  14:    Teacher permitted notice creation (target_role: 'student' or 'all', 201 Created)
 *  15:    Teacher prohibited target role rejection (target_role: 'admin' returns 403)
 *  16–19: Admin notice creation for every supported target role ('all', 'student', 'teacher', 'admin')
 *  20:    Unauthorized notice ID access (Student attempts GET on teacher notice -> 403)
 *  21:    Unauthorized notice ID access (Teacher attempts GET on admin notice -> 403)
 *  22:    Author-only update (Teacher 1 successfully updates own notice)
 *  23:    Non-author update denial (Teacher 2 denied updating Teacher 1's notice -> 403)
 *  24:    Student update denial (Student denied updating any notice -> 403)
 *  25:    Admin update of another author's notice permitted (200 OK)
 *  26:    Non-author delete denial (Teacher 2 denied deleting Teacher 1's notice -> 403)
 *  27:    Student delete denial (Student denied deleting any notice -> 403)
 *  28:    Author-only delete (Teacher 1 deletes own notice -> 200 OK)
 *  29:    Admin delete of another author's notice permitted (200 OK)
 *  30:    Invalid target role validation (400 VALIDATION_ERROR)
 *  31:    Empty / missing title validation (400 VALIDATION_ERROR)
 *  32:    Empty / missing content validation (400 VALIDATION_ERROR)
 *  33:    Invalid notice ID format (non-numeric, negative, zero -> 400 INVALID_ID)
 *  34:    Non-existent notice ID handling (404 NOTICE_NOT_FOUND)
 */

const http = require('http');

let passed = 0;
let failed = 0;

function assert(condition, label) {
  if (condition) {
    console.log(`  ✅ PASS: ${label}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${label}`);
    failed++;
  }
}

function request(options, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : undefined;
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
      ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
    };

    const req = http.request(
      { hostname: 'localhost', port: 3000, ...options, headers },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, body: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function loginUser(email, password) {
  const res = await request(
    { path: '/api/v1/auth/login', method: 'POST' },
    { email, password }
  );
  if (!res.body.data?.token) {
    throw new Error(`Login failed for ${email}: ${JSON.stringify(res.body)}`);
  }
  return res.body.data.token;
}

const RUN_ID = Date.now().toString().slice(-6);

async function main() {
  console.log('\n====================================================');
  console.log('🧪 RUNNING MILESTONE 3.4 — CAMPUS NOTICES MODULE TEST SUITE');
  console.log('====================================================\n');

  // Obtain role tokens
  const adminToken = await loginUser('admin@sms.edu', 'admin123');
  const teacher1Token = await loginUser('teacher1@sms.edu', 'teacher123');
  const teacher2Token = await loginUser('teacher2@sms.edu', 'teacher123');
  const studentToken = await loginUser('student1@sms.edu', 'student123');

  // ── 1–5: Unauthenticated access returns 401 ──────────────────────────────
  const unauthTests = [
    { path: '/api/v1/notices', method: 'GET', label: '1. Unauthenticated GET /notices returns 401' },
    { path: '/api/v1/notices/1', method: 'GET', label: '2. Unauthenticated GET /notices/1 returns 401' },
    { path: '/api/v1/notices', method: 'POST', label: '3. Unauthenticated POST /notices returns 401' },
    { path: '/api/v1/notices/1', method: 'PUT', label: '4. Unauthenticated PUT /notices/1 returns 401' },
    { path: '/api/v1/notices/1', method: 'DELETE', label: '5. Unauthenticated DELETE /notices/1 returns 401' },
  ];
  for (const t of unauthTests) {
    const res = await request({ path: t.path, method: t.method });
    assert(res.status === 401, t.label);
  }

  // ── 6–8: Student notice visibility ───────────────────────────────────────
  // Seed data has:
  // Notice 1: target_role = 'all'
  // Notice 2: target_role = 'student'
  // Notice 3: target_role = 'teacher'
  const studentListRes = await request({
    path: '/api/v1/notices',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  const studentNotices = studentListRes.body.notices || [];
  const studentHasAll = studentNotices.some((n) => n.targetRole === 'all');
  const studentHasStudent = studentNotices.some((n) => n.targetRole === 'student');
  const studentHasTeacher = studentNotices.some((n) => n.targetRole === 'teacher');
  const studentHasAdmin = studentNotices.some((n) => n.targetRole === 'admin');

  assert(
    studentListRes.status === 200 && studentHasAll && studentHasStudent,
    '6. Student can view notices targeted to "all" and "student"'
  );
  assert(
    studentListRes.status === 200 && !studentHasTeacher && !studentHasAdmin,
    '7. Student cannot see notices targeted to "teacher" or "admin" in feed'
  );

  const studentNotice1 = await request({
    path: '/api/v1/notices/1',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    studentNotice1.status === 200 && studentNotice1.body.data?.targetRole === 'all',
    '8. Student can retrieve notice detail for target "all" (HTTP 200)'
  );

  // ── 9–11: Teacher notice visibility ──────────────────────────────────────
  const teacherListRes = await request({
    path: '/api/v1/notices',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  const teacherNotices = teacherListRes.body.notices || [];
  const teacherHasAll = teacherNotices.some((n) => n.targetRole === 'all');
  const teacherHasTeacher = teacherNotices.some((n) => n.targetRole === 'teacher');
  const teacherHasAdmin = teacherNotices.some((n) => n.targetRole === 'admin');

  assert(
    teacherListRes.status === 200 && teacherHasAll && teacherHasTeacher,
    '9. Teacher can view notices targeted to "all" and "teacher"'
  );
  assert(
    teacherListRes.status === 200 && !teacherHasAdmin,
    '10. Teacher cannot see notices targeted to "admin" in feed'
  );

  const teacherNotice3 = await request({
    path: '/api/v1/notices/3',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  assert(
    teacherNotice3.status === 200 && teacherNotice3.body.data?.targetRole === 'teacher',
    '11. Teacher can retrieve notice detail for target "teacher" (HTTP 200)'
  );

  // ── 12: Admin visibility across all roles ─────────────────────────────────
  const adminListRes = await request({
    path: '/api/v1/notices',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const adminNotices = adminListRes.body.notices || [];
  assert(
    adminListRes.status === 200 &&
      adminNotices.some((n) => n.targetRole === 'all') &&
      adminNotices.some((n) => n.targetRole === 'student') &&
      adminNotices.some((n) => n.targetRole === 'teacher'),
    '12. Admin can view notices across all target roles in feed'
  );

  // ── 13: Student creation denial ──────────────────────────────────────────
  const studentCreateRes = await request(
    {
      path: '/api/v1/notices',
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
    },
    {
      title: 'Student Attempted Announcement',
      content: 'This announcement should be rejected by the server.',
      targetRole: 'all',
    }
  );
  assert(
    studentCreateRes.status === 403 && studentCreateRes.body.error?.code === 'FORBIDDEN',
    '13. Student denied notice creation (403 Forbidden)'
  );

  // ── 14: Teacher permitted notice creation ────────────────────────────────
  const teacherCreateRes = await request(
    {
      path: '/api/v1/notices',
      method: 'POST',
      headers: { Authorization: `Bearer ${teacher1Token}` },
    },
    {
      title: `CS-501 Project Submission Guidelines ${RUN_ID}`,
      content: 'All students must submit their Docker Compose and Kubernetes manifests by Friday 11:59 PM.',
      targetRole: 'student',
    }
  );
  const teacherNoticeId = teacherCreateRes.body.data?.id;
  assert(
    teacherCreateRes.status === 201 &&
      typeof teacherNoticeId === 'number' &&
      teacherCreateRes.body.data?.targetRole === 'student' &&
      teacherCreateRes.body.data?.publishedBy === 2,
    '14. Teacher successfully publishes notice for permitted audience "student" (201 Created)'
  );

  // ── 15: Teacher prohibited target role rejection ─────────────────────────
  const teacherProhibitedRes = await request(
    {
      path: '/api/v1/notices',
      method: 'POST',
      headers: { Authorization: `Bearer ${teacher1Token}` },
    },
    {
      title: 'Teacher Posting for Admins Only',
      content: 'This announcement should be rejected because teachers cannot target admin.',
      targetRole: 'admin',
    }
  );
  assert(
    teacherProhibitedRes.status === 403 && teacherProhibitedRes.body.error?.code === 'FORBIDDEN',
    '15. Teacher prohibited from publishing notice targeted to "admin" (403 Forbidden)'
  );

  // ── 16–19: Admin notice creation for every supported target ──────────────
  const targets = ['all', 'student', 'teacher', 'admin'];
  const createdAdminNoticeIds = {};
  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    const res = await request(
      {
        path: '/api/v1/notices',
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      },
      {
        title: `Administrative Notice ${target.toUpperCase()} ${RUN_ID}`,
        content: `Official campus notice targeted to ${target}. Please take note.`,
        targetRole: target,
      }
    );
    createdAdminNoticeIds[target] = res.body.data?.id;
    assert(
      res.status === 201 &&
        res.body.data?.targetRole === target &&
        res.body.data?.publisherRole === 'admin',
      `${16 + i}. Admin successfully creates notice targeted to "${target}" (201 Created)`
    );
  }

  // ── 20: Unauthorized notice ID access (Student attempts GET on teacher notice) ──
  const studentAccessTeacherNotice = await request({
    path: '/api/v1/notices/3',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    studentAccessTeacherNotice.status === 403 &&
      studentAccessTeacherNotice.body.error?.code === 'FORBIDDEN',
    '20. Student denied access to specific notice targeted to "teacher" (403 Forbidden)'
  );

  // ── 21: Unauthorized notice ID access (Teacher attempts GET on admin notice) ──
  const adminNoticeId = createdAdminNoticeIds['admin'];
  const teacherAccessAdminNotice = await request({
    path: `/api/v1/notices/${adminNoticeId}`,
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  assert(
    teacherAccessAdminNotice.status === 403 &&
      teacherAccessAdminNotice.body.error?.code === 'FORBIDDEN',
    '21. Teacher denied access to specific notice targeted to "admin" (403 Forbidden)'
  );

  // ── 22: Author-only update ───────────────────────────────────────────────
  const authorUpdateRes = await request(
    {
      path: `/api/v1/notices/${teacherNoticeId}`,
      method: 'PUT',
      headers: { Authorization: `Bearer ${teacher1Token}` },
    },
    {
      title: `CS-501 Project Submission Guidelines (EXTENDED) ${RUN_ID}`,
      content: 'Deadline has been extended by 48 hours for all student project teams.',
    }
  );
  assert(
    authorUpdateRes.status === 200 &&
      authorUpdateRes.body.data?.title.includes('EXTENDED'),
    '22. Author (Teacher 1) successfully updates their own notice (200 OK)'
  );

  // ── 23: Non-author update denial ─────────────────────────────────────────
  const nonAuthorUpdateRes = await request(
    {
      path: `/api/v1/notices/${teacherNoticeId}`,
      method: 'PUT',
      headers: { Authorization: `Bearer ${teacher2Token}` },
    },
    {
      title: 'Tampered by Teacher 2',
    }
  );
  assert(
    nonAuthorUpdateRes.status === 403 && nonAuthorUpdateRes.body.error?.code === 'FORBIDDEN',
    '23. Non-author (Teacher 2) denied updating Teacher 1 notice (403 Forbidden)'
  );

  // ── 24: Student update denial ────────────────────────────────────────────
  const studentUpdateRes = await request(
    {
      path: `/api/v1/notices/${teacherNoticeId}`,
      method: 'PUT',
      headers: { Authorization: `Bearer ${studentToken}` },
    },
    {
      title: 'Tampered by Student',
    }
  );
  assert(
    studentUpdateRes.status === 403 && studentUpdateRes.body.error?.code === 'FORBIDDEN',
    '24. Student denied updating notice (403 Forbidden)'
  );

  // ── 25: Admin update of another author's notice permitted ─────────────────
  const adminUpdateRes = await request(
    {
      path: `/api/v1/notices/${teacherNoticeId}`,
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    {
      title: `CS-501 Project Guidelines [Moderated by Admin] ${RUN_ID}`,
    }
  );
  assert(
    adminUpdateRes.status === 200 &&
      adminUpdateRes.body.data?.title.includes('[Moderated by Admin]'),
    '25. Admin permitted to update a notice created by another author (200 OK)'
  );

  // ── 26: Non-author delete denial ─────────────────────────────────────────
  const nonAuthorDeleteRes = await request({
    path: `/api/v1/notices/${teacherNoticeId}`,
    method: 'DELETE',
    headers: { Authorization: `Bearer ${teacher2Token}` },
  });
  assert(
    nonAuthorDeleteRes.status === 403 && nonAuthorDeleteRes.body.error?.code === 'FORBIDDEN',
    '26. Non-author (Teacher 2) denied deleting Teacher 1 notice (403 Forbidden)'
  );

  // ── 27: Student delete denial ────────────────────────────────────────────
  const studentDeleteRes = await request({
    path: `/api/v1/notices/${teacherNoticeId}`,
    method: 'DELETE',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    studentDeleteRes.status === 403 && studentDeleteRes.body.error?.code === 'FORBIDDEN',
    '27. Student denied deleting notice (403 Forbidden)'
  );

  // ── 28: Author-only delete ───────────────────────────────────────────────
  // Create a notice specifically to be deleted by its author (Teacher 1)
  const noticeToDelete = await request(
    {
      path: '/api/v1/notices',
      method: 'POST',
      headers: { Authorization: `Bearer ${teacher1Token}` },
    },
    {
      title: `Temporary Notice to Delete ${RUN_ID}`,
      content: 'This notice will be deleted by its author.',
      targetRole: 'all',
    }
  );
  const tempNoticeId = noticeToDelete.body.data?.id;

  const authorDeleteRes = await request({
    path: `/api/v1/notices/${tempNoticeId}`,
    method: 'DELETE',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  assert(
    authorDeleteRes.status === 200 && authorDeleteRes.body.data?.deleted === true,
    '28. Author (Teacher 1) successfully deletes their own notice (200 OK)'
  );

  // ── 29: Admin delete of another author's notice permitted ─────────────────
  const adminDeleteRes = await request({
    path: `/api/v1/notices/${teacherNoticeId}`,
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    adminDeleteRes.status === 200 && adminDeleteRes.body.data?.deleted === true,
    '29. Admin successfully deletes a notice authored by a teacher (200 OK)'
  );

  // ── 30: Invalid target role validation ───────────────────────────────────
  const invalidTargetRes = await request(
    {
      path: '/api/v1/notices',
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    {
      title: 'Invalid Target Notice',
      content: 'This notice has an invalid target audience.',
      targetRole: 'parents',
    }
  );
  assert(
    invalidTargetRes.status === 400 && invalidTargetRes.body.error?.code === 'VALIDATION_ERROR',
    '30. Invalid target role rejected with 400 Bad Request (VALIDATION_ERROR)'
  );

  // ── 31: Empty / missing title validation ─────────────────────────────────
  const emptyTitleRes = await request(
    {
      path: '/api/v1/notices',
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    {
      title: '   ',
      content: 'Valid content but empty title.',
      targetRole: 'all',
    }
  );
  assert(
    emptyTitleRes.status === 400 && emptyTitleRes.body.error?.code === 'VALIDATION_ERROR',
    '31. Empty title rejected with 400 Bad Request (VALIDATION_ERROR)'
  );

  // ── 32: Empty / missing content validation ───────────────────────────────
  const emptyContentRes = await request(
    {
      path: '/api/v1/notices',
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    {
      title: 'Valid Title Here',
      content: '',
      targetRole: 'all',
    }
  );
  assert(
    emptyContentRes.status === 400 && emptyContentRes.body.error?.code === 'VALIDATION_ERROR',
    '32. Empty content rejected with 400 Bad Request (VALIDATION_ERROR)'
  );

  // ── 33: Invalid notice ID format ─────────────────────────────────────────
  const badIdTests = [
    { path: '/api/v1/notices/abc', label: '33a. Non-numeric notice ID returns 400 (INVALID_ID)' },
    { path: '/api/v1/notices/-1', label: '33b. Negative notice ID returns 400 (INVALID_ID)' },
    { path: '/api/v1/notices/0', label: '33c. Zero notice ID returns 400 (INVALID_ID)' },
  ];
  for (const t of badIdTests) {
    const res = await request({
      path: t.path,
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 400 && res.body.error?.code === 'INVALID_ID', t.label);
  }

  // ── 34: Non-existent notice ID handling ──────────────────────────────────
  const notFoundRes = await request({
    path: '/api/v1/notices/99999',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    notFoundRes.status === 404 && notFoundRes.body.error?.code === 'NOTICE_NOT_FOUND',
    '34. Non-existent notice ID returns 404 Not Found (NOTICE_NOT_FOUND)'
  );

  // ── Results ───────────────────────────────────────────────────────────────
  console.log('\n====================================================');
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================');

  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
