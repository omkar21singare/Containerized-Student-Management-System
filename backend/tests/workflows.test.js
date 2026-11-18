'use strict';
/**
 * Milestone 3.5 — Cross-Module End-to-End Workflow Verification
 * Tests the complete lifecycle across Student, Teacher, Admin, and Notice modules.
 * Run: node tests/workflows.test.js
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
const WORKFLOW_STUDENT_EMAIL = `wf.student.${RUN_ID}@sms.edu`;
const WORKFLOW_STUDENT_ENR = `ENR-WF-${RUN_ID}`;
const WORKFLOW_PASSWORD = 'WorkflowPassword@123';

async function main() {
  console.log('\n=============================================================');
  console.log('🔄 RUNNING MILESTONE 3.5 — CROSS-MODULE WORKFLOW VERIFICATION');
  console.log('=============================================================\n');

  // Obtain initial role tokens
  const adminToken = await loginUser('admin@sms.edu', 'admin123');
  const teacher1Token = await loginUser('teacher1@sms.edu', 'teacher123'); // Instructor for Course 1
  const teacher2Token = await loginUser('teacher2@sms.edu', 'teacher123'); // Instructor for Course 2

  // ─────────────────────────────────────────────────────────────────────────
  // WORKFLOW A: Student Provisioning and Enrollment
  // ─────────────────────────────────────────────────────────────────────────
  console.log('▶️ Workflow A: Student Provisioning and Enrollment...');

  // 1. Admin creates student
  const createStudentRes = await request(
    {
      path: '/api/v1/admin/students',
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    {
      email: WORKFLOW_STUDENT_EMAIL,
      password: WORKFLOW_PASSWORD,
      firstName: 'Workflow',
      lastName: 'Candidate',
      enrollmentNumber: WORKFLOW_STUDENT_ENR,
      department: 'Computer Engineering',
      semester: 5,
      admissionDate: '2026-08-15',
    }
  );
  const studentProfileId = createStudentRes.body.data?.id;
  const studentUserId = createStudentRes.body.data?.userId;
  assert(
    createStudentRes.status === 201 &&
      typeof studentProfileId === 'number' &&
      createStudentRes.body.data?.enrollmentNumber === WORKFLOW_STUDENT_ENR &&
      !createStudentRes.body.data?.password_hash,
    'A1. Admin provisions new student account & profile (201 Created)'
  );

  // 2. Student logs in using provisioned credentials
  const studentLoginRes = await request(
    { path: '/api/v1/auth/login', method: 'POST' },
    { email: WORKFLOW_STUDENT_EMAIL, password: WORKFLOW_PASSWORD }
  );
  const workflowStudentToken = studentLoginRes.body.data?.token;
  assert(
    studentLoginRes.status === 200 &&
      typeof workflowStudentToken === 'string' &&
      studentLoginRes.body.data?.user?.profile?.id === studentProfileId,
    'A2. Newly provisioned student logs in successfully with provisioned credentials (200 OK)'
  );

  // 3. Admin enrolls student in Course 1 (Cloud Computing & DevOps)
  const enrollRes = await request(
    {
      path: '/api/v1/enrollments',
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    { studentId: studentProfileId, courseId: 1 }
  );
  const enrollmentId = enrollRes.body.data?.id;
  assert(
    enrollRes.status === 201 &&
      typeof enrollmentId === 'number' &&
      enrollRes.body.data?.status === 'enrolled',
    'A3. Admin enrolls student in Course 1 (201 Created)'
  );

  // 4. Student views their enrolled courses
  const studentCoursesRes = await request({
    path: '/api/v1/students/me/courses',
    method: 'GET',
    headers: { Authorization: `Bearer ${workflowStudentToken}` },
  });
  assert(
    studentCoursesRes.status === 200 &&
      Array.isArray(studentCoursesRes.body.data) &&
      studentCoursesRes.body.data.some((c) => c.courseId === 1 && c.courseCode === 'CS-501'),
    'A4. Student views their enrolled courses reflecting Course 1 (200 OK)'
  );

  // 5. Assigned teacher (Teacher 1) sees the student in the course roster
  const teacherRosterRes = await request({
    path: '/api/v1/courses/1/students',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  assert(
    teacherRosterRes.status === 200 &&
      Array.isArray(teacherRosterRes.body.data) &&
      teacherRosterRes.body.data.some((s) => s.studentId === studentProfileId),
    'A5. Assigned Teacher 1 sees student in Course 1 roster (200 OK)'
  );

  // ─────────────────────────────────────────────────────────────────────────
  // WORKFLOW B: Attendance Lifecycle
  // ─────────────────────────────────────────────────────────────────────────
  console.log('\n▶️ Workflow B: Attendance Lifecycle...');

  // Use randomized unique future date
  const wfYear = 2080 + Math.floor(Math.random() * 15);
  const wfMonth = String(Math.floor(Math.random() * 12) + 1).padStart(2, '0');
  const wfDay = String(Math.floor(Math.random() * 28) + 1).padStart(2, '0');
  const wfSessionDate = `${wfYear}-${wfMonth}-${wfDay}`;

  // 1 & 2. Teacher creates attendance session and records attendance
  const recordAttRes = await request(
    {
      path: '/api/v1/courses/1/attendance',
      method: 'POST',
      headers: { Authorization: `Bearer ${teacher1Token}` },
    },
    {
      sessionDate: wfSessionDate,
      records: [
        { studentId: studentProfileId, status: 'present' },
        { studentId: 1, status: 'present' },
      ],
    }
  );
  assert(
    recordAttRes.status === 201 &&
      typeof recordAttRes.body.data?.sessionId === 'number' &&
      recordAttRes.body.data?.totalStudentsRecorded === 2,
    'B1-2. Assigned Teacher creates session & records attendance for enrolled students (201 Created)'
  );

  // 3 & 4. Student retrieves attendance summary and percentages
  const studentAttRes = await request({
    path: '/api/v1/students/me/attendance',
    method: 'GET',
    headers: { Authorization: `Bearer ${workflowStudentToken}` },
  });
  const attData = studentAttRes.body.data;
  assert(
    studentAttRes.status === 200 &&
      attData?.overall?.totalSessions === 1 &&
      attData?.overall?.presentCount === 1 &&
      attData?.overall?.attendancePercentage === 100 &&
      attData?.byCourse?.some((c) => c.courseId === 1 && c.attendancePercentage === 100),
    'B3-4. Student retrieves calculated attendance summary with 100% course & overall attendance'
  );

  // 5. Verify duplicate session protection
  const dupSessionRes = await request(
    {
      path: '/api/v1/courses/1/attendance',
      method: 'POST',
      headers: { Authorization: `Bearer ${teacher1Token}` },
    },
    {
      sessionDate: wfSessionDate,
      records: [{ studentId: studentProfileId, status: 'present' }],
    }
  );
  assert(
    dupSessionRes.status === 409 && dupSessionRes.body.error?.code === 'DUPLICATE_SESSION',
    'B5. Duplicate attendance session on same date rejected (409 Conflict)'
  );

  // ─────────────────────────────────────────────────────────────────────────
  // WORKFLOW C: Assessments and Marks
  // ─────────────────────────────────────────────────────────────────────────
  console.log('\n▶️ Workflow C: Assessments and Marks...');

  // 1. Assigned teacher creates an assessment
  const createAssessRes = await request(
    {
      path: '/api/v1/courses/1/assessments',
      method: 'POST',
      headers: { Authorization: `Bearer ${teacher1Token}` },
    },
    {
      title: `Container Orchestration Practical Exam ${RUN_ID}`,
      type: 'midterm',
      maxMarks: 50,
      assessmentDate: '2026-11-25',
    }
  );
  const wfAssessmentId = createAssessRes.body.data?.id;
  assert(
    createAssessRes.status === 201 &&
      typeof wfAssessmentId === 'number' &&
      createAssessRes.body.data?.maxMarks === 50,
    'C1. Assigned Teacher creates course assessment (201 Created)'
  );

  // 2. Teacher enters student marks
  const enterMarksRes = await request(
    {
      path: `/api/v1/assessments/${wfAssessmentId}/marks`,
      method: 'POST',
      headers: { Authorization: `Bearer ${teacher1Token}` },
    },
    {
      records: [{ studentId: studentProfileId, marksObtained: 42.5, remarks: 'Strong pod debugging skills.' }],
    }
  );
  assert(
    enterMarksRes.status === 200 && enterMarksRes.body.count === 1,
    'C2. Teacher enters initial student marks (42.5 / 50 = 85%) (200 OK)'
  );

  // 3. Teacher updates marks via upsert
  const updateMarksRes = await request(
    {
      path: `/api/v1/assessments/${wfAssessmentId}/marks`,
      method: 'POST',
      headers: { Authorization: `Bearer ${teacher1Token}` },
    },
    {
      records: [{ studentId: studentProfileId, marksObtained: 47.5, remarks: 'Re-evaluated bonus points.' }],
    }
  );
  const teacherInspectMarks = await request({
    path: `/api/v1/assessments/${wfAssessmentId}/marks`,
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  const updatedRecord = teacherInspectMarks.body.data?.records?.find((r) => r.studentId === studentProfileId);
  assert(
    updateMarksRes.status === 200 &&
      updateMarksRes.body.count === 1 &&
      updatedRecord?.marksObtained === 47.5 &&
      updatedRecord?.percentage === 95,
    'C3. Teacher updates marks via idempotent upsert (47.5 / 50 = 95%) (200 OK)'
  );

  // 4 & 5. Student retrieves their marks and verifies aggregate totals
  const studentMarksRes = await request({
    path: '/api/v1/students/me/marks',
    method: 'GET',
    headers: { Authorization: `Bearer ${workflowStudentToken}` },
  });
  const marksData = studentMarksRes.body.data;
  assert(
    studentMarksRes.status === 200 &&
      marksData?.summary?.totalAssessments === 1 &&
      marksData?.summary?.totalMarksObtained === 47.5 &&
      marksData?.summary?.totalMaxMarks === 50 &&
      marksData?.summary?.overallPercentage === 95 &&
      marksData?.records?.[0]?.marksObtained === 47.5,
    'C4-5. Student retrieves marks reflecting updated 47.5 / 50 score and 95% aggregate overall percentage'
  );

  // ─────────────────────────────────────────────────────────────────────────
  // WORKFLOW D: Notices
  // ─────────────────────────────────────────────────────────────────────────
  console.log('\n▶️ Workflow D: Notices...');

  // 1. Admin publishes a notice for all users
  const adminNoticeAll = await request(
    {
      path: '/api/v1/notices',
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    {
      title: `Campus Infrastructure Update ${RUN_ID}`,
      content: 'Cluster scheduled maintenance will occur at 2:00 AM UTC.',
      targetRole: 'all',
    }
  );
  const noticeAllId = adminNoticeAll.body.data?.id;
  assert(
    adminNoticeAll.status === 201 && typeof noticeAllId === 'number',
    'D1. Admin publishes campus notice for all users (201 Created)'
  );

  // 2. Student sees the notice
  const studentViewNoticeAll = await request({
    path: `/api/v1/notices/${noticeAllId}`,
    method: 'GET',
    headers: { Authorization: `Bearer ${workflowStudentToken}` },
  });
  assert(
    studentViewNoticeAll.status === 200 && studentViewNoticeAll.body.data?.id === noticeAllId,
    'D2. Student views campus-wide notice (200 OK)'
  );

  // 3. Teacher sees the notice
  const teacherViewNoticeAll = await request({
    path: `/api/v1/notices/${noticeAllId}`,
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher2Token}` },
  });
  assert(
    teacherViewNoticeAll.status === 200 && teacherViewNoticeAll.body.data?.id === noticeAllId,
    'D3. Teacher views campus-wide notice (200 OK)'
  );

  // 4. Admin publishes a student-specific notice
  const adminNoticeStudent = await request(
    {
      path: '/api/v1/notices',
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    {
      title: `Scholarship Application Deadline ${RUN_ID}`,
      content: 'Financial aid applications close on December 1st.',
      targetRole: 'student',
    }
  );
  const noticeStudentId = adminNoticeStudent.body.data?.id;
  assert(
    adminNoticeStudent.status === 201 && typeof noticeStudentId === 'number',
    'D4. Admin publishes student-specific notice (201 Created)'
  );

  // 5. Student sees it, while an unrelated teacher cannot
  const studentViewNoticeStudent = await request({
    path: `/api/v1/notices/${noticeStudentId}`,
    method: 'GET',
    headers: { Authorization: `Bearer ${workflowStudentToken}` },
  });
  const teacherViewNoticeStudent = await request({
    path: `/api/v1/notices/${noticeStudentId}`,
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher2Token}` },
  });
  assert(
    studentViewNoticeStudent.status === 200 &&
      teacherViewNoticeStudent.status === 403 &&
      teacherViewNoticeStudent.body.error?.code === 'FORBIDDEN',
    'D5. Student views student-specific notice (200) while unrelated Teacher is denied (403 Forbidden)'
  );

  // 6. Verify author-only editing and deletion
  const updateNoticeRes = await request(
    {
      path: `/api/v1/notices/${noticeAllId}`,
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    { title: `Campus Maintenance [CONFIRMED] ${RUN_ID}` }
  );
  const deleteNoticeRes = await request({
    path: `/api/v1/notices/${noticeAllId}`,
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    updateNoticeRes.status === 200 &&
      deleteNoticeRes.status === 200 &&
      deleteNoticeRes.body.data?.deleted === true,
    'D6. Notice editing and deletion verified with author/admin authorization'
  );

  // ─────────────────────────────────────────────────────────────────────────
  // WORKFLOW E: Account Suspension
  // ─────────────────────────────────────────────────────────────────────────
  console.log('\n▶️ Workflow E: Account Suspension...');

  // 1. Admin deactivates student
  const deactRes = await request(
    {
      path: `/api/v1/admin/students/${studentProfileId}/status`,
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    { isActive: false }
  );
  assert(
    deactRes.status === 200 && deactRes.body.data?.isActive === false,
    'E1. Admin deactivates student account (isActive: false)'
  );

  // 2. Verify student cannot log in
  const blockedLoginRes = await request(
    { path: '/api/v1/auth/login', method: 'POST' },
    { email: WORKFLOW_STUDENT_EMAIL, password: WORKFLOW_PASSWORD }
  );
  assert(
    blockedLoginRes.status === 401 && blockedLoginRes.body.error?.message === 'Invalid email or password',
    'E2. Suspended student is rejected at login with HTTP 401 Unauthorized'
  );

  // 3. Verify existing academic records remain intact
  const adminCheckRecordsRes = await request({
    path: `/api/v1/students/${studentProfileId}/courses`,
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const adminCheckMarksRes = await request({
    path: `/api/v1/students/${studentProfileId}/marks`,
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    adminCheckRecordsRes.status === 200 &&
      adminCheckRecordsRes.body.data?.length === 1 &&
      adminCheckMarksRes.status === 200 &&
      adminCheckMarksRes.body.data?.records?.length === 1,
    'E3. Student academic records (courses and marks) remain intact during suspension'
  );

  // 4. Admin reactivates student
  const reactRes = await request(
    {
      path: `/api/v1/admin/students/${studentProfileId}/status`,
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    },
    { isActive: true }
  );
  assert(
    reactRes.status === 200 && reactRes.body.data?.isActive === true,
    'E4. Admin reactivates student account (isActive: true)'
  );

  // 5. Verify login works again
  const reactivatedLoginRes = await request(
    { path: '/api/v1/auth/login', method: 'POST' },
    { email: WORKFLOW_STUDENT_EMAIL, password: WORKFLOW_PASSWORD }
  );
  assert(
    reactivatedLoginRes.status === 200 && typeof reactivatedLoginRes.body.data?.token === 'string',
    'E5. Reactivated student authenticates successfully (200 OK)'
  );

  // ─────────────────────────────────────────────────────────────────────────
  console.log('\n=============================================================');
  console.log(`WORKFLOW TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('=============================================================');

  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal error in workflow test:', err);
  process.exit(1);
});
