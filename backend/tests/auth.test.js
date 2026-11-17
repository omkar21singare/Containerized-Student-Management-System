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

async function runAuthTests() {
  console.log('==================================================');
  console.log('🧪 RUNNING PHASE 2 AUTHENTICATION & RBAC TEST SUITE');
  console.log('==================================================\n');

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

  // 1. Invalid login (wrong password)
  const res1 = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'admin@sms.edu', password: 'wrongpassword' }
  );
  assert(res1.status === 401 && res1.body.error?.message === 'Invalid email or password', '1. Invalid login returns 401 with generic message');

  // 2. Validation error (missing fields)
  const res2 = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'invalid-email', password: '123' }
  );
  assert(res2.status === 400 && res2.body.error?.code === 'VALIDATION_ERROR', '2. Malformed credentials return 400 validation error');

  // 3. Admin login
  const resAdmin = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'admin@sms.edu', password: 'admin123' }
  );
  assert(
    resAdmin.status === 200 &&
      resAdmin.body.data?.token &&
      resAdmin.body.data?.user.role === 'admin' &&
      !resAdmin.body.data?.user.password_hash,
    '3. Admin login succeeds with JWT and masks password hash'
  );
  const adminToken = resAdmin.body.data?.token;

  // 4. Teacher login
  const resTeacher = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'teacher1@sms.edu', password: 'teacher123' }
  );
  assert(
    resTeacher.status === 200 &&
      resTeacher.body.data?.token &&
      resTeacher.body.data?.user.role === 'teacher' &&
      resTeacher.body.data?.user.profile?.identifier === 'EMP-2021-001',
    '4. Teacher login succeeds and returns faculty profile'
  );
  const teacherToken = resTeacher.body.data?.token;

  // 5. Student login
  const resStudent = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'student1@sms.edu', password: 'student123' }
  );
  assert(
    resStudent.status === 200 &&
      resStudent.body.data?.token &&
      resStudent.body.data?.user.role === 'student' &&
      resStudent.body.data?.user.profile?.identifier === 'ENR-2024-1001',
    '5. Student login succeeds and returns student profile'
  );
  const studentToken = resStudent.body.data?.token;

  // 6. Unauthenticated /me request
  const resUnauth = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/me',
    method: 'GET',
  });
  assert(resUnauth.status === 401 && resUnauth.body.error?.code === 'UNAUTHORIZED', '6. Unauthenticated /me request rejected with 401');

  // 7. Authenticated /me request
  const resMe = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/me',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(
    resMe.status === 200 &&
      resMe.body.data?.email === 'student1@sms.edu' &&
      resMe.body.data?.profile?.firstName === 'Omkar',
    '7. Authenticated /me returns student profile data'
  );

  // 8. RBAC: Student accesses Student endpoint
  const resRbacStudent = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/verify/student',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(resRbacStudent.status === 200, '8. RBAC: Student permitted on student endpoint');

  // 9. RBAC: Student accesses Teacher endpoint (Forbidden)
  const resRbacTeacherFail = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/verify/teacher',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(resRbacTeacherFail.status === 403, '9. RBAC: Student denied on teacher endpoint (403)');

  // 10. RBAC: Student accesses Admin endpoint (Forbidden)
  const resRbacAdminFail = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/verify/admin',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(resRbacAdminFail.status === 403, '10. RBAC: Student denied on admin endpoint (403)');

  // 11. RBAC: Admin accesses Admin endpoint (Allowed)
  const resRbacAdminPass = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/verify/admin',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(resRbacAdminPass.status === 200, '11. RBAC: Admin permitted on admin endpoint');

  // 12. Ownership: Student accesses their own record (#1)
  const resOwnRecord = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/verify/student-record/1',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(resOwnRecord.status === 200, '12. Ownership: Student can access own record (#1)');

  // 13. Ownership: Student attempts to access another student's record (#2 - Tampering attempt)
  const resOtherRecord = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/verify/student-record/2',
    method: 'GET',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(resOtherRecord.status === 403, '13. Ownership: Student denied access to other student record (#2 - anti-tampering)');

  // 14. Ownership: Admin can access any student record
  const resAdminRecord = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/verify/student-record/2',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(resAdminRecord.status === 200, '14. Ownership: Admin permitted on any student record (#2)');

  // 15. RBAC: Teacher accesses Teacher endpoint (Allowed)
  const resTeacherPass = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/verify/teacher',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacherToken}` },
  });
  assert(resTeacherPass.status === 200, '15. RBAC: Teacher permitted on teacher endpoint (200)');

  // 16. RBAC: Teacher accesses Admin endpoint (Forbidden)
  const resTeacherAdminFail = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/verify/admin',
    method: 'GET',
    headers: { Authorization: `Bearer ${teacherToken}` },
  });
  assert(resTeacherAdminFail.status === 403, '16. RBAC: Teacher denied on admin endpoint (403 Forbidden)');

  // 17. Non-existent user login returns generic 401
  const resNonExistent = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/v1/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'nonexistent.user@sms.edu', password: 'SomePassword123!' }
  );
  assert(resNonExistent.status === 401 && resNonExistent.body.error?.message === 'Invalid email or password', '17. Non-existent user rejected with generic 401');

  // 18. Tampered / invalid JWT header returns 401
  const resInvalidJwt = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/me',
    method: 'GET',
    headers: { Authorization: 'Bearer forged.token.signature' },
  });
  assert(resInvalidJwt.status === 401, '18. Tampered JWT signature rejected with 401 Unauthorized');

  // 19. Logout
  const resLogout = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/v1/auth/logout',
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert(resLogout.status === 200 && resLogout.body.success === true, '19. Logout returns HTTP 200 success');

  console.log('\n==================================================');
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('==================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runAuthTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
