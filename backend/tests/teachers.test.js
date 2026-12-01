const http = require('http');

function request(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });
    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function loginUser(email, password) {
  const res = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email, password }
  );

  if (res.status !== 200 || !res.body.data?.token) {
    throw new Error(`Failed to login as ${email}: status ${res.status}`);
  }
  return res.body.data.token;
}

async function runTeacherTests() {
  console.log('====================================================');
  console.log('🧪 RUNNING MILESTONE 3.2 — TEACHER MODULE TEST SUITE');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName, details = '') {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName} ${details}`);
      failed++;
    }
  }

  // --- 1. Unauthenticated Requests Rejected (401) ---
  const unauthMe = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/teachers/me',
    method: 'GET',
  });
  assert(unauthMe.status === 401, '1. Unauthenticated GET /teachers/me returns 401');

  const unauthRoster = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/1/students',
    method: 'GET',
  });
  assert(unauthRoster.status === 401, '2. Unauthenticated GET /courses/1/students returns 401');

  const unauthAtt = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/1/attendance',
    method: 'GET',
  });
  assert(unauthAtt.status === 401, '3. Unauthenticated GET /courses/1/attendance returns 401');

  const unauthMarks = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/assessments/1/marks',
    method: 'GET',
  });
  assert(unauthMarks.status === 401, '4. Unauthenticated GET /assessments/1/marks returns 401');

  // Obtain role tokens
  const teacher1Token = await loginUser('teacher1@sms.edu', 'teacher123');
  const teacher2Token = await loginUser('teacher2@sms.edu', 'teacher123');
  const studentToken = await loginUser('student1@sms.edu', 'student123');
  const adminToken = await loginUser('admin@sms.edu', 'admin123');

  // --- 2. Teacher Profile & Assigned Courses ---
  const resProfileMe = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/teachers/me',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  assert(
    resProfileMe.status === 200 &&
      resProfileMe.body.data?.id === 1 &&
      resProfileMe.body.data?.firstName === 'Robert' &&
      resProfileMe.body.data?.employeeId === 'EMP-2021-001' &&
      !resProfileMe.body.data?.password_hash,
    '5. Teacher 1 retrieves own profile via /teachers/me (masks password_hash)'
  );

  const resCoursesMe = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/teachers/me/courses',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  assert(
    resCoursesMe.status === 200 &&
      Array.isArray(resCoursesMe.body.data) &&
      resCoursesMe.body.data.length >= 2 &&
      resCoursesMe.body.data.some((c) => c.courseCode === 'CS-501') &&
      resCoursesMe.body.data[0].enrolledStudentsCount !== undefined,
    '6. Teacher 1 retrieves assigned courses with student counts via /me/courses'
  );

  const resProfileId = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/teachers/1',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  assert(
    resProfileId.status === 200 && resProfileId.body.data?.id === 1,
    '7. Teacher 1 retrieves own profile via /teachers/1'
  );

  const idorTeacher = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/teachers/2',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  assert(
    idorTeacher.status === 403 && idorTeacher.body.error?.code === 'FORBIDDEN',
    '8. IDOR Prevention: Teacher 1 denied access to Teacher 2 profile (403 Forbidden)'
  );

  const studentOnTeacherMe = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/teachers/me',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    studentOnTeacherMe.status === 403,
    '9. Role Guard: Student rejected from /teachers/me (403 Forbidden)'
  );

  // --- 3. Course Roster & Authorization ---
  const resRoster = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/1/students',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  assert(
    resRoster.status === 200 &&
      Array.isArray(resRoster.body.data) &&
      resRoster.body.data.length >= 3 &&
      resRoster.body.data[0].studentId !== undefined,
    '10. Assigned Teacher 1 retrieves Course 1 enrolled student roster (200)'
  );

  const crossTeacherRoster = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/1/students',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher2Token}` },
  });
  assert(
    crossTeacherRoster.status === 403 && crossTeacherRoster.body.error?.code === 'FORBIDDEN',
    '11. Cross-Course Denial: Teacher 2 rejected from Course 1 roster (403 Forbidden)'
  );

  const studentOnRoster = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/1/students',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    studentOnRoster.status === 403,
    '12. Role Guard: Student rejected from viewing course roster (403 Forbidden)'
  );

  const adminOnRoster = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/1/students',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    adminOnRoster.status === 200 && adminOnRoster.body.data?.length >= 3,
    '13. Admin Authorization: Admin permitted to view Course 1 roster (200)'
  );

  // --- 4. Attendance Session Creation & Batch Recording ---
  const crossTeacherAtt = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/courses/1/attendance',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacher2Token}`,
      },
    },
    {
      sessionDate: '2026-11-20',
      records: [{ studentId: 1, status: 'present' }],
    }
  );
  assert(
    crossTeacherAtt.status === 403 && crossTeacherAtt.body.error?.code === 'FORBIDDEN',
    '14. Cross-Course Denial: Teacher 2 denied from taking attendance for Course 1 (403)'
  );

  // Valid attendance creation by Teacher 1
  // Use a unique date based on the current timestamp to avoid duplicate sessions across test runs
  // Use a randomized future date (2030-2079) to avoid collision on repeated test runs
  const testYear = 2030 + Math.floor(Math.random() * 50);
  const testMonth = String(Math.floor(Math.random() * 12) + 1).padStart(2, '0');
  const testDay = String(Math.floor(Math.random() * 28) + 1).padStart(2, '0');
  const testSessionDate = `${testYear}-${testMonth}-${testDay}`;
  const resTakeAtt = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/courses/1/attendance',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacher1Token}`,
      },
    },
    {
      sessionDate: testSessionDate,
      records: [
        { studentId: 1, status: 'present' },
        { studentId: 2, status: 'present' },
        { studentId: 3, status: 'absent' },
      ],
    }
  );
  assert(
    resTakeAtt.status === 201 &&
      resTakeAtt.body.data?.sessionId > 0 &&
      resTakeAtt.body.data?.totalStudentsRecorded === 3,
    '15. Batch Attendance: Teacher 1 successfully creates attendance session with batch records (201)'
  );

  // Duplicate attendance session rejection
  const duplicateAtt = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/courses/1/attendance',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacher1Token}`,
      },
    },
    {
      sessionDate: testSessionDate,
      records: [{ studentId: 1, status: 'present' }],
    }
  );
  assert(
    duplicateAtt.status === 409 && duplicateAtt.body.error?.code === 'DUPLICATE_SESSION',
    '16. Duplicate Prevention: Duplicate session on same date rejected (409 Conflict)'
  );

  // Non-enrolled student attendance validation
  const nonEnrolledAtt = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/courses/1/attendance',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacher1Token}`,
      },
    },
    {
      sessionDate: '2026-11-29',
      records: [{ studentId: 9999, status: 'present' }],
    }
  );
  assert(
    nonEnrolledAtt.status === 400 && nonEnrolledAtt.body.error?.code === 'STUDENT_NOT_ENROLLED',
    '17. Enrollment Validation: Attendance for non-enrolled student rejected (400 Bad Request)'
  );

  // Attendance history inspection
  const resAttHist = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/1/attendance',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  assert(
    resAttHist.status === 200 &&
      Array.isArray(resAttHist.body.data) &&
      resAttHist.body.data.length >= 2 &&
      resAttHist.body.data[0].presentCount !== undefined,
    '18. Attendance History: Teacher 1 views course attendance logs with summary counts (200)'
  );

  // --- 5. Assessment Creation & Retrieval ---
  const crossTeacherAssess = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/courses/1/assessments',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacher2Token}`,
      },
    },
    {
      title: 'Hacked Assessment',
      type: 'quiz',
      maxMarks: 20,
      assessmentDate: '2026-11-25',
    }
  );
  assert(
    crossTeacherAssess.status === 403,
    '19. Cross-Course Denial: Teacher 2 denied from creating assessment in Course 1 (403)'
  );

  // Valid assessment creation
  const resCreateAssess = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/courses/1/assessments',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacher1Token}`,
      },
    },
    {
      title: 'Lab Practical: Container Orchestration & Pod Specs',
      type: 'assignment',
      maxMarks: 30,
      assessmentDate: '2026-11-24',
    }
  );
  assert(
    resCreateAssess.status === 201 &&
      resCreateAssess.body.data?.id > 0 &&
      resCreateAssess.body.data?.maxMarks === 30,
    '20. Assessment Creation: Teacher 1 creates new assignment in Course 1 (201 Created)'
  );
  const createdAssessmentId = resCreateAssess.body.data?.id;

  const resListAssess = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/1/assessments',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  assert(
    resListAssess.status === 200 &&
      Array.isArray(resListAssess.body.data) &&
      resListAssess.body.data.some((a) => a.id === createdAssessmentId),
    '21. Assessment Retrieval: Teacher 1 lists Course 1 assessments (200)'
  );

  const unauthListAssess = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/1/assessments',
    method: 'GET',
  });
  assert(
    unauthListAssess.status === 401,
    '21a. Assessment Retrieval Auth: Unauthenticated GET /courses/1/assessments returns 401'
  );

  const crossTeacherListAssess = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/1/assessments',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher2Token}` },
  });
  assert(
    crossTeacherListAssess.status === 403,
    '21b. Cross-Course Denial: Teacher 2 denied from listing Course 1 assessments (403)'
  );

  const studentListAssess = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/1/assessments',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    studentListAssess.status === 403,
    '21c. Role Guard: Student denied from listing Course 1 assessments (403)'
  );

  const adminListAssess = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/1/assessments',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    adminListAssess.status === 200 && Array.isArray(adminListAssess.body.data),
    '21d. Admin Access: Admin permitted to list Course 1 assessments (200)'
  );

  const notFoundCourseAssess = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/999999/assessments',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  assert(
    notFoundCourseAssess.status === 404,
    '21e. Not Found Handling: Non-existent course ID returns 404 on GET /assessments'
  );

  // --- 6. Marks Entry, Updates & Boundary Checks ---
  const crossTeacherMarks = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: `/api/v1/assessments/${createdAssessmentId}/marks`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacher2Token}`,
      },
    },
    {
      records: [{ studentId: 1, marksObtained: 25 }],
    }
  );
  assert(
    crossTeacherMarks.status === 403,
    '22. Cross-Course Denial: Teacher 2 denied from grading Course 1 assessment (403)'
  );

  // Negative marks rejection
  const negativeMarks = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: `/api/v1/assessments/${createdAssessmentId}/marks`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacher1Token}`,
      },
    },
    {
      records: [{ studentId: 1, marksObtained: -5 }],
    }
  );
  assert(
    negativeMarks.status === 400 && negativeMarks.body.error?.code === 'INVALID_MARKS',
    '23. Boundary Check: Negative marks rejected with 400 Bad Request'
  );

  // Marks exceeding maximum rejection
  const exceedingMarks = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: `/api/v1/assessments/${createdAssessmentId}/marks`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacher1Token}`,
      },
    },
    {
      records: [{ studentId: 1, marksObtained: 35.5 }], // Max is 30
    }
  );
  assert(
    exceedingMarks.status === 400 && exceedingMarks.body.error?.code === 'INVALID_MARKS',
    '24. Boundary Check: Marks exceeding maximum (35.5/30) rejected with 400 Bad Request'
  );

  // Student enrollment check for marks
  const nonEnrolledMarks = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: `/api/v1/assessments/${createdAssessmentId}/marks`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacher1Token}`,
      },
    },
    {
      records: [{ studentId: 9999, marksObtained: 25 }],
    }
  );
  assert(
    nonEnrolledMarks.status === 400 && nonEnrolledMarks.body.error?.code === 'STUDENT_NOT_ENROLLED',
    '25. Enrollment Validation: Marks for non-enrolled student rejected (400 Bad Request)'
  );

  // Valid marks entry
  const resEnterMarks = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: `/api/v1/assessments/${createdAssessmentId}/marks`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacher1Token}`,
      },
    },
    {
      records: [
        { studentId: 1, marksObtained: 28.5, remarks: 'Excellent Dockerfile structure' },
        { studentId: 2, marksObtained: 26.0, remarks: 'Good job' },
      ],
    }
  );
  assert(
    resEnterMarks.status === 200 && resEnterMarks.body.count === 2,
    '26. Batch Marks Entry: Teacher 1 records valid student marks (200 OK)'
  );

  // Marks update (Upsert)
  const resUpdateMarks = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: `/api/v1/assessments/${createdAssessmentId}/marks`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacher1Token}`,
      },
    },
    {
      records: [{ studentId: 1, marksObtained: 29.5, remarks: 'Re-evaluated bonus points' }],
    }
  );
  assert(
    resUpdateMarks.status === 200,
    '27. Marks Update: Teacher 1 successfully updates student mark via upsert (200 OK)'
  );

  // Marks inspection
  const resGetMarks = await request({
    hostname: 'localhost',
    port: 3000,
    path: `/api/v1/assessments/${createdAssessmentId}/marks`,
    method: 'GET',
    headers: { Authorization: `Bearer ${teacher1Token}` },
  });
  const updatedStudentMark = resGetMarks.body.data?.records?.find((r) => r.studentId === 1);
  assert(
    resGetMarks.status === 200 &&
      updatedStudentMark !== undefined &&
      updatedStudentMark.marksObtained === 29.5 &&
      updatedStudentMark.percentage === 98.33,
    '28. Marks Inspection: Teacher 1 views entered marks with updated score (29.5/30 = 98.33%)'
  );

  // Admin marks access
  const adminGetMarks = await request({
    hostname: 'localhost',
    port: 3000,
    path: `/api/v1/assessments/${createdAssessmentId}/marks`,
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    adminGetMarks.status === 200 && adminGetMarks.body.data?.records?.length >= 2,
    '29. Admin Authorization: Admin permitted to view and inspect assessment marks (200)'
  );

  // --- 7. Validation & Not Found Edge Cases ---
  const invalidCourseId = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/abc/students',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    invalidCourseId.status === 400 && invalidCourseId.body.error?.code === 'INVALID_ID',
    '30. Parameter Validation: Non-numeric course ID returns 400 Bad Request'
  );

  const nonExistentCourse = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/courses/9999/students',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    nonExistentCourse.status === 404 && nonExistentCourse.body.error?.code === 'COURSE_NOT_FOUND',
    '31. Not Found Handling: Non-existent course ID returns 404 Not Found'
  );

  const invalidAssessId = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/assessments/xyz/marks',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    invalidAssessId.status === 400 && invalidAssessId.body.error?.code === 'INVALID_ID',
    '32. Parameter Validation: Non-numeric assessment ID returns 400 Bad Request'
  );

  const nonExistentAssess = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/assessments/9999/marks',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    nonExistentAssess.status === 404 && nonExistentAssess.body.error?.code === 'ASSESSMENT_NOT_FOUND',
    '33. Not Found Handling: Non-existent assessment ID returns 404 Not Found'
  );

  console.log('\n====================================================');
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTeacherTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
