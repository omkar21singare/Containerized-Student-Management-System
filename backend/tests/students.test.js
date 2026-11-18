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

async function runStudentTests() {
  console.log('====================================================');
  console.log('🧪 RUNNING MILESTONE 3.1 — STUDENT MODULE TEST SUITE');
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

  // 1. Unauthenticated requests rejected (401)
  const unauth1 = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/me',
    method: 'GET',
  });
  assert(unauth1.status === 401, '1. Unauthenticated GET /students/me returns 401');

  const unauth2 = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/1',
    method: 'GET',
  });
  assert(unauth2.status === 401, '2. Unauthenticated GET /students/:id returns 401');

  // Obtain tokens
  const studentToken = await loginUser('student1@sms.edu', 'student123');
  const teacherToken = await loginUser('teacher1@sms.edu', 'teacher123');
  const adminToken = await loginUser('admin@sms.edu', 'admin123');

  // 3. Student Profile via /me
  const resProfileMe = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/me',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    resProfileMe.status === 200 &&
      resProfileMe.body.data?.id === 1 &&
      resProfileMe.body.data?.firstName === 'Omkar' &&
      resProfileMe.body.data?.enrollmentNumber === 'ENR-2024-1001' &&
      !resProfileMe.body.data?.password_hash,
    '3. Student 1 retrieves own profile via /students/me (masks password_hash)'
  );

  // 4. Student Profile via /:id (Own ID = 1)
  const resProfileId = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/1',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    resProfileId.status === 200 && resProfileId.body.data?.id === 1,
    '4. Student 1 retrieves own profile via /students/1'
  );

  // 5. Enrolled Courses via /me/courses
  const resCoursesMe = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/me/courses',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    resCoursesMe.status === 200 &&
      Array.isArray(resCoursesMe.body.data) &&
      resCoursesMe.body.data.length >= 3 &&
      resCoursesMe.body.data[0].courseCode === 'CS-501' &&
      resCoursesMe.body.data[0].instructor !== undefined,
    '5. Student 1 retrieves enrolled courses with teacher details via /me/courses'
  );

  // 6. Enrolled Courses via /:id/courses
  const resCoursesId = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/1/courses',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    resCoursesId.status === 200 && resCoursesId.body.count === resCoursesMe.body.count,
    '6. Student 1 retrieves enrolled courses via /students/1/courses'
  );

  // 7. Attendance Summary via /me/attendance (Includes safe zero-session handling)
  const resAttMe = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/me/attendance',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  const zeroSessionCourse = resAttMe.body.data?.byCourse?.find((c) => c.totalSessions === 0);
  assert(
    resAttMe.status === 200 &&
      resAttMe.body.data?.overall?.totalSessions >= 3 &&
      resAttMe.body.data?.overall?.attendancePercentage > 0 &&
      zeroSessionCourse !== undefined &&
      zeroSessionCourse.attendancePercentage === 0,
    '7. Student 1 retrieves attendance summary with zero-session division-by-zero protection'
  );

  // 8. Attendance Summary via /:id/attendance
  const resAttId = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/1/attendance',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    resAttId.status === 200 &&
      resAttId.body.data?.overall?.totalSessions === resAttMe.body.data?.overall?.totalSessions,
    '8. Student 1 retrieves attendance summary via /students/1/attendance'
  );

  // 9. Marks Summary via /me/marks
  const resMarksMe = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/me/marks',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    resMarksMe.status === 200 &&
      Array.isArray(resMarksMe.body.data?.records) &&
      resMarksMe.body.data?.records.length >= 3 &&
      resMarksMe.body.data?.records[0].marksObtained !== undefined &&
      resMarksMe.body.data?.records[0].maxMarks !== undefined &&
      resMarksMe.body.data?.summary?.overallPercentage > 0,
    '9. Student 1 retrieves subject-wise marks and assessment results via /me/marks'
  );

  // 10. Marks Summary via /:id/marks
  const resMarksId = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/1/marks',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    resMarksId.status === 200 &&
      resMarksId.body.data?.records?.length === resMarksMe.body.data?.records?.length,
    '10. Student 1 retrieves subject-wise marks via /students/1/marks'
  );

  // 11. IDOR Prevention: Student 1 attempts to access Student 2's profile
  const idorProfile = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/2',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    idorProfile.status === 403 && idorProfile.body.error?.code === 'FORBIDDEN',
    '11. IDOR Prevention: Student 1 denied access to Student 2 profile (403 Forbidden)'
  );

  // 12. IDOR Prevention: Student 1 attempts to access Student 2's courses
  const idorCourses = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/2/courses',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    idorCourses.status === 403 && idorCourses.body.error?.code === 'FORBIDDEN',
    '12. IDOR Prevention: Student 1 denied access to Student 2 courses (403 Forbidden)'
  );

  // 13. IDOR Prevention: Student 1 attempts to access Student 2's attendance
  const idorAttendance = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/2/attendance',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    idorAttendance.status === 403 && idorAttendance.body.error?.code === 'FORBIDDEN',
    '13. IDOR Prevention: Student 1 denied access to Student 2 attendance (403 Forbidden)'
  );

  // 14. IDOR Prevention: Student 1 attempts to access Student 2's marks
  const idorMarks = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/2/marks',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    idorMarks.status === 403 && idorMarks.body.error?.code === 'FORBIDDEN',
    '14. IDOR Prevention: Student 1 denied access to Student 2 marks (403 Forbidden)'
  );

  // 15. Role Restriction: Teacher calls /students/me
  const teacherMe = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/me',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacherToken}` },
  });
  assert(
    teacherMe.status === 403,
    '15. Role Guard: Teacher rejected from /students/me (403 Forbidden)'
  );

  // 16. Admin Authorization: Admin accesses Student 1 profile
  const adminProfile = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/1',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    adminProfile.status === 200 && adminProfile.body.data?.id === 1,
    '16. Admin Authorization: Admin permitted to view Student 1 profile (200)'
  );

  // 17. Admin Authorization: Admin accesses Student 2 attendance
  const adminAtt = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/2/attendance',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    adminAtt.status === 200 && adminAtt.body.data?.overall !== undefined,
    '17. Admin Authorization: Admin permitted to view Student 2 attendance (200)'
  );

  // 18. Admin Authorization: Admin accesses Student 2 marks
  const adminMarks = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/2/marks',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    adminMarks.status === 200 && adminMarks.body.data?.summary !== undefined,
    '18. Admin Authorization: Admin permitted to view Student 2 marks (200)'
  );

  // 19. Parameter Validation: Non-numeric student ID
  const invalidIdStr = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/invalid-id',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    invalidIdStr.status === 400 && invalidIdStr.body.error?.code === 'INVALID_ID',
    '19. Parameter Validation: Non-numeric ID returns 400 Bad Request'
  );

  // 20. Parameter Validation: Negative student ID
  const negativeId = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/-5',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    negativeId.status === 400 && negativeId.body.error?.code === 'INVALID_ID',
    '20. Parameter Validation: Negative ID returns 400 Bad Request'
  );

  // 21. Not Found Handling: Non-existent student ID
  const notFoundRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/9999',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    notFoundRes.status === 404 && notFoundRes.body.error?.code === 'STUDENT_NOT_FOUND',
    '21. Resource Not Found: Non-existent student returns 404 Not Found'
  );

  // 22. Absent status calculation: Student 3 attendance calculation
  const student3Token = await loginUser('student3@sms.edu', 'student123');
  const resAttS3 = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/students/me/attendance',
    method: 'GET',
    headers: { Authorization: `Bearer ${student3Token}` },
  });
  const s3Overall = resAttS3.body.data?.overall;
  const expectedPercentage = s3Overall && s3Overall.totalSessions > 0
    ? Number(((s3Overall.presentCount / s3Overall.totalSessions) * 100).toFixed(2))
    : 0;
  assert(
    resAttS3.status === 200 &&
      s3Overall?.totalSessions >= 2 &&
      s3Overall?.presentCount >= 1 &&
      s3Overall?.absentCount >= 1 &&
      s3Overall?.attendancePercentage === expectedPercentage,
    '22. Calculation Integrity: Student 3 attendance accurately calculates absent session'
  );

  console.log('\n====================================================');
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('====================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runStudentTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
