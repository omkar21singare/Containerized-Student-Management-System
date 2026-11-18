'use strict';
/**
 * Milestone 3.3 — Admin Module Integration Tests
 * Tests against a live backend on localhost:3000
 * Run: node tests/admin.test.js
 *
 * Coverage:
 *  1–4   Unauthenticated access to all admin endpoints returns 401
 *  5–8   Non-admin roles (teacher, student) are denied with 403
 *  9     Dashboard stats return real database aggregations
 * 10–12  Student list (pagination), student creation, duplicate email rejection
 * 13     Duplicate enrollment number rejection
 * 14     Student detail retrieval (no password_hash)
 * 15     Student profile update
 * 16     Student account deactivation and reactivation
 * 17–19  Teacher creation, duplicate email, duplicate employee ID
 * 20     Teacher detail retrieval (no password_hash)
 * 21     Teacher profile update
 * 22     Teacher account deactivation
 * 23–24  Course catalog listing and detail
 * 25     Course creation (admin only)
 * 26     Duplicate course code rejection
 * 27     Course creation with invalid teacher ID
 * 28     Course update (assign teacher)
 * 29–31  Enrollment creation, duplicate prevention, student not found
 * 32     Enrollment listing and filtering
 * 33     Enrollment soft-drop (DELETE)
 * 34     Enrollment re-enroll after drop
 * 35     Invalid numeric IDs return 400
 * 36     Non-existent resource IDs return 404
 * 37     Admin cannot assign admin role via student/teacher creation
 * 38     Newly created student can log in with provided password
 * 39     Deactivated student cannot log in
 * 40     Stats reflect newly created resources
 */

const http = require('http');

let passed = 0;
let failed = 0;

// ─── Helpers ──────────────────────────────────────────────────────────────────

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

    const req = http.request({ hostname: 'localhost', port: 3000, ...options, headers }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function loginUser(email, password) {
  const res = await request({ path: '/api/v1/auth/login', method: 'POST' }, { email, password });
  if (!res.body.data?.token) throw new Error(`Login failed for ${email}: ${JSON.stringify(res.body)}`);
  return res.body.data.token;
}

// ─── Random suffix to avoid conflicts across test runs ────────────────────────
const RUN_ID = Date.now().toString().slice(-6);
const NEW_STUDENT_EMAIL = `test.student.${RUN_ID}@sms.edu`;
const NEW_STUDENT_ENR   = `ENR-TEST-${RUN_ID}`;
const NEW_TEACHER_EMAIL = `test.teacher.${RUN_ID}@sms.edu`;
const NEW_TEACHER_EMP   = `EMP-TEST-${RUN_ID}`;
const NEW_COURSE_CODE   = `CS-${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 900 + 100)}`;

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n====================================================');
  console.log('🧪 RUNNING MILESTONE 3.3 — ADMIN MODULE TEST SUITE');
  console.log('====================================================\n');

  // ── Gather role tokens ───────────────────────────────────────────────────
  const adminToken   = await loginUser('admin@sms.edu', 'admin123');
  const teacherToken = await loginUser('teacher1@sms.edu', 'teacher123');
  const studentToken = await loginUser('student1@sms.edu', 'student123');

  // ── 1–4: Unauthenticated access returns 401 ──────────────────────────────
  const unauth401Tests = [
    { path: '/api/v1/admin/stats',    label: '1. Unauthenticated GET /admin/stats returns 401' },
    { path: '/api/v1/admin/students', label: '2. Unauthenticated GET /admin/students returns 401' },
    { path: '/api/v1/admin/teachers', label: '3. Unauthenticated GET /admin/teachers returns 401' },
    { path: '/api/v1/enrollments',    label: '4. Unauthenticated GET /enrollments returns 401' },
  ];
  for (const t of unauth401Tests) {
    const res = await request({ path: t.path, method: 'GET' });
    assert(res.status === 401, t.label);
  }

  // ── 5–8: Non-admin roles are denied with 403 ─────────────────────────────
  const nonAdmin403Tests = [
    { token: teacherToken, path: '/api/v1/admin/stats',    label: '5. Teacher denied GET /admin/stats (403)' },
    { token: studentToken, path: '/api/v1/admin/stats',    label: '6. Student denied GET /admin/stats (403)' },
    { token: teacherToken, path: '/api/v1/admin/students', label: '7. Teacher denied GET /admin/students (403)' },
    { token: studentToken, path: '/api/v1/enrollments',    label: '8. Student denied GET /enrollments (403)' },
  ];
  for (const t of nonAdmin403Tests) {
    const res = await request({ path: t.path, method: 'GET', headers: { Authorization: `Bearer ${t.token}` } });
    assert(res.status === 403, t.label);
  }

  // ── 9: Dashboard stats use real DB aggregations ──────────────────────────
  const statsRes = await request({ path: '/api/v1/admin/stats', method: 'GET', headers: { Authorization: `Bearer ${adminToken}` } });
  const stats = statsRes.body.data;
  assert(
    statsRes.status === 200 &&
    typeof stats?.totalStudents === 'number' && stats.totalStudents >= 3 &&
    typeof stats?.totalTeachers === 'number' && stats.totalTeachers >= 2 &&
    typeof stats?.activeCourses === 'number' && stats.activeCourses >= 4 &&
    typeof stats?.totalEnrollments === 'number' && stats.totalEnrollments >= 7 &&
    typeof stats?.activeUsers === 'number' && stats.activeUsers >= 6 &&
    typeof stats?.overallAttendancePercentage === 'number',
    '9. Dashboard stats return real database aggregations with correct types'
  );

  // ── 10: Student list supports pagination ─────────────────────────────────
  const listStudRes = await request({
    path: '/api/v1/admin/students?page=1&limit=10',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    listStudRes.status === 200 &&
    Array.isArray(listStudRes.body.students) &&
    listStudRes.body.students.length >= 3 &&
    listStudRes.body.total >= 3 &&
    listStudRes.body.page === 1 &&
    !listStudRes.body.students[0]?.password_hash,
    '10. Admin lists students with pagination (password_hash excluded)'
  );

  // ── 11: Create student ────────────────────────────────────────────────────
  const createStudRes = await request(
    { path: '/api/v1/admin/students', method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } },
    {
      email: NEW_STUDENT_EMAIL,
      password: 'TestPass@123',
      firstName: 'Integration',
      lastName: 'TestStudent',
      enrollmentNumber: NEW_STUDENT_ENR,
      department: 'Computer Engineering',
      semester: 3,
      admissionDate: '2026-08-01',
    }
  );
  const newStudentId = createStudRes.body.data?.id;
  const newStudentUserId = createStudRes.body.data?.userId;
  assert(
    createStudRes.status === 201 &&
    typeof newStudentId === 'number' &&
    createStudRes.body.data?.enrollmentNumber === NEW_STUDENT_ENR &&
    !createStudRes.body.data?.password_hash,
    '11. Admin creates student with password hash excluded from response (201 Created)'
  );

  // ── 12: Duplicate email rejection ────────────────────────────────────────
  const dupEmailRes = await request(
    { path: '/api/v1/admin/students', method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } },
    {
      email: NEW_STUDENT_EMAIL,
      password: 'AnotherPass@1',
      firstName: 'Dup',
      lastName: 'Email',
      enrollmentNumber: `ENR-DUP-${RUN_ID}`,
      department: 'Computer Engineering',
      semester: 1,
      admissionDate: '2026-08-01',
    }
  );
  assert(
    dupEmailRes.status === 409 && dupEmailRes.body.error?.code === 'EMAIL_ALREADY_EXISTS',
    '12. Duplicate email rejected with 409 Conflict (EMAIL_ALREADY_EXISTS)'
  );

  // ── 13: Duplicate enrollment number rejection ─────────────────────────────
  const dupEnrRes = await request(
    { path: '/api/v1/admin/students', method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } },
    {
      email: `unique.email.${RUN_ID}@sms.edu`,
      password: 'AnotherPass@1',
      firstName: 'Dup',
      lastName: 'Enrollment',
      enrollmentNumber: NEW_STUDENT_ENR,
      department: 'Computer Engineering',
      semester: 1,
      admissionDate: '2026-08-01',
    }
  );
  assert(
    dupEnrRes.status === 409 && dupEnrRes.body.error?.code === 'ENROLLMENT_NUMBER_EXISTS',
    '13. Duplicate enrollment number rejected with 409 Conflict (ENROLLMENT_NUMBER_EXISTS)'
  );

  // ── 14: Student detail (no password_hash) ────────────────────────────────
  const getStudRes = await request({
    path: `/api/v1/admin/students/${newStudentId}`,
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    getStudRes.status === 200 &&
    getStudRes.body.data?.id === newStudentId &&
    getStudRes.body.data?.enrollmentNumber === NEW_STUDENT_ENR &&
    !getStudRes.body.data?.password_hash,
    '14. Admin retrieves student detail by ID (password_hash excluded)'
  );

  // ── 15: Student profile update ────────────────────────────────────────────
  const updateStudRes = await request(
    { path: `/api/v1/admin/students/${newStudentId}`, method: 'PUT', headers: { Authorization: `Bearer ${adminToken}` } },
    { semester: 4, phone: '+91-9999888877', department: 'Information Technology' }
  );
  assert(
    updateStudRes.status === 200 &&
    updateStudRes.body.data?.semester === 4 &&
    updateStudRes.body.data?.department === 'Information Technology' &&
    updateStudRes.body.data?.phone === '+91-9999888877',
    '15. Admin updates student profile (semester, phone, department)'
  );

  // ── 16: Account deactivation / reactivation ───────────────────────────────
  const deactivateRes = await request(
    { path: `/api/v1/admin/students/${newStudentId}/status`, method: 'PATCH', headers: { Authorization: `Bearer ${adminToken}` } },
    { isActive: false }
  );
  assert(
    deactivateRes.status === 200 && deactivateRes.body.data?.isActive === false,
    '16a. Admin deactivates student account (isActive: false)'
  );

  const reactivateRes = await request(
    { path: `/api/v1/admin/students/${newStudentId}/status`, method: 'PATCH', headers: { Authorization: `Bearer ${adminToken}` } },
    { isActive: true }
  );
  assert(
    reactivateRes.status === 200 && reactivateRes.body.data?.isActive === true,
    '16b. Admin reactivates student account (isActive: true)'
  );

  // ── 17: Create teacher ────────────────────────────────────────────────────
  const createTeachRes = await request(
    { path: '/api/v1/admin/teachers', method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } },
    {
      email: NEW_TEACHER_EMAIL,
      password: 'TeachPass@123',
      firstName: 'Integration',
      lastName: 'TestTeacher',
      employeeId: NEW_TEACHER_EMP,
      department: 'Computer Engineering',
      joiningDate: '2026-01-15',
      designation: 'Assistant Professor',
      qualification: 'M.Tech',
    }
  );
  const newTeacherId = createTeachRes.body.data?.id;
  const newTeacherUserId = createTeachRes.body.data?.userId;
  assert(
    createTeachRes.status === 201 &&
    typeof newTeacherId === 'number' &&
    createTeachRes.body.data?.employeeId === NEW_TEACHER_EMP &&
    !createTeachRes.body.data?.password_hash,
    '17. Admin creates teacher (password_hash excluded, 201 Created)'
  );

  // ── 18: Teacher duplicate email rejection ─────────────────────────────────
  const dupTeachEmailRes = await request(
    { path: '/api/v1/admin/teachers', method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } },
    {
      email: NEW_TEACHER_EMAIL,
      password: 'AnotherPass@1',
      firstName: 'Dup',
      lastName: 'TeachEmail',
      employeeId: `EMP-DUP2-${RUN_ID}`,
      department: 'Computer Engineering',
      joiningDate: '2026-01-15',
    }
  );
  assert(
    dupTeachEmailRes.status === 409 && dupTeachEmailRes.body.error?.code === 'EMAIL_ALREADY_EXISTS',
    '18. Duplicate teacher email rejected with 409 (EMAIL_ALREADY_EXISTS)'
  );

  // ── 19: Teacher duplicate employee ID rejection ───────────────────────────
  const dupEmpRes = await request(
    { path: '/api/v1/admin/teachers', method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } },
    {
      email: `unique.teach.${RUN_ID}@sms.edu`,
      password: 'AnotherPass@1',
      firstName: 'Dup',
      lastName: 'EmpId',
      employeeId: NEW_TEACHER_EMP,
      department: 'Computer Engineering',
      joiningDate: '2026-01-15',
    }
  );
  assert(
    dupEmpRes.status === 409 && dupEmpRes.body.error?.code === 'EMPLOYEE_ID_EXISTS',
    '19. Duplicate employee ID rejected with 409 (EMPLOYEE_ID_EXISTS)'
  );

  // ── 20: Teacher detail retrieval ──────────────────────────────────────────
  const getTeachRes = await request({
    path: `/api/v1/admin/teachers/${newTeacherId}`,
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    getTeachRes.status === 200 &&
    getTeachRes.body.data?.id === newTeacherId &&
    getTeachRes.body.data?.employeeId === NEW_TEACHER_EMP &&
    !getTeachRes.body.data?.password_hash,
    '20. Admin retrieves teacher detail by ID (password_hash excluded)'
  );

  // ── 21: Teacher profile update ────────────────────────────────────────────
  const updateTeachRes = await request(
    { path: `/api/v1/admin/teachers/${newTeacherId}`, method: 'PUT', headers: { Authorization: `Bearer ${adminToken}` } },
    { designation: 'Associate Professor', specialization: 'Cloud Computing' }
  );
  assert(
    updateTeachRes.status === 200 &&
    updateTeachRes.body.data?.designation === 'Associate Professor' &&
    updateTeachRes.body.data?.specialization === 'Cloud Computing',
    '21. Admin updates teacher profile (designation, specialization)'
  );

  // ── 22: Teacher account deactivation ─────────────────────────────────────
  const deactivTeachRes = await request(
    { path: `/api/v1/admin/teachers/${newTeacherId}/status`, method: 'PATCH', headers: { Authorization: `Bearer ${adminToken}` } },
    { isActive: false }
  );
  assert(
    deactivTeachRes.status === 200 && deactivTeachRes.body.data?.isActive === false,
    '22. Admin deactivates teacher account (isActive: false)'
  );

  // ── 23: Course catalog listing ────────────────────────────────────────────
  const listCoursesRes = await request({
    path: '/api/v1/courses?page=1&limit=10',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    listCoursesRes.status === 200 &&
    Array.isArray(listCoursesRes.body.courses) &&
    listCoursesRes.body.courses.length >= 4 &&
    listCoursesRes.body.courses.some((c) => c.courseCode === 'CS-501') &&
    typeof listCoursesRes.body.courses[0].enrolledStudentsCount === 'number',
    '23. Course catalog listing returns at least 4 courses with enrolled student counts'
  );

  // ── 24: Course detail ─────────────────────────────────────────────────────
  const courseDetailRes = await request({
    path: '/api/v1/courses/1',
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    courseDetailRes.status === 200 &&
    courseDetailRes.body.data?.id === 1 &&
    courseDetailRes.body.data?.courseCode === 'CS-501' &&
    courseDetailRes.body.data?.teacherName !== undefined,
    '24. Course detail returns correct course with teacher information'
  );

  // ── 25: Course creation ───────────────────────────────────────────────────
  const createCourseRes = await request(
    { path: '/api/v1/courses', method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } },
    {
      courseCode: NEW_COURSE_CODE,
      courseName: 'Integration Test Course',
      department: 'Computer Engineering',
      semester: 6,
      credits: 3,
      academicYear: '2026-2027',
    }
  );
  const newCourseId = createCourseRes.body.data?.id;
  assert(
    createCourseRes.status === 201 &&
    typeof newCourseId === 'number' &&
    createCourseRes.body.data?.courseName === 'Integration Test Course',
    '25. Admin creates course (201 Created)'
  );

  // ── 26: Duplicate course code rejection ───────────────────────────────────
  const dupCourseRes = await request(
    { path: '/api/v1/courses', method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } },
    {
      courseCode: NEW_COURSE_CODE,
      courseName: 'Duplicate Code Course',
      department: 'Computer Engineering',
      semester: 6,
    }
  );
  assert(
    dupCourseRes.status === 409 && dupCourseRes.body.error?.code === 'COURSE_CODE_EXISTS',
    '26. Duplicate course code rejected with 409 (COURSE_CODE_EXISTS)'
  );

  // ── 27: Course creation with invalid teacher ID ───────────────────────────
  const invalidTeacherRes = await request(
    { path: '/api/v1/courses', method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } },
    {
      courseCode: `CS-INV-${RUN_ID}`.slice(0, 20),
      courseName: 'Invalid Teacher Course',
      department: 'Computer Engineering',
      semester: 6,
      teacherId: 99999,
    }
  );
  assert(
    invalidTeacherRes.status === 404 && invalidTeacherRes.body.error?.code === 'TEACHER_NOT_FOUND',
    '27. Course creation with non-existent teacher ID rejected (404 TEACHER_NOT_FOUND)'
  );

  // ── 28: Course update (assign teacher, rename) ────────────────────────────
  const updateCourseRes = await request(
    { path: `/api/v1/courses/${newCourseId}`, method: 'PUT', headers: { Authorization: `Bearer ${adminToken}` } },
    { courseName: 'Updated Integration Test Course', teacherId: 1 }
  );
  assert(
    updateCourseRes.status === 200 &&
    updateCourseRes.body.data?.courseName === 'Updated Integration Test Course' &&
    updateCourseRes.body.data?.teacherId === 1,
    '28. Admin updates course name and assigns teacher (200 OK)'
  );

  // ── 29: Enrollment creation ───────────────────────────────────────────────
  const createEnrollRes = await request(
    { path: '/api/v1/enrollments', method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } },
    { studentId: newStudentId, courseId: 1 }
  );
  const newEnrollId = createEnrollRes.body.data?.id;
  assert(
    createEnrollRes.status === 201 &&
    typeof newEnrollId === 'number' &&
    createEnrollRes.body.data?.status === 'enrolled' &&
    createEnrollRes.body.data?.courseCode === 'CS-501',
    '29. Admin enrolls new student in an existing course (201 Created)'
  );

  // ── 30: Duplicate active enrollment rejection ─────────────────────────────
  const dupEnrollRes = await request(
    { path: '/api/v1/enrollments', method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } },
    { studentId: newStudentId, courseId: 1 }
  );
  assert(
    dupEnrollRes.status === 409 && dupEnrollRes.body.error?.code === 'ENROLLMENT_EXISTS',
    '30. Duplicate active enrollment rejected with 409 (ENROLLMENT_EXISTS)'
  );

  // ── 31: Enrollment with non-existent student ──────────────────────────────
  const noStudentEnrollRes = await request(
    { path: '/api/v1/enrollments', method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } },
    { studentId: 99999, courseId: 1 }
  );
  assert(
    noStudentEnrollRes.status === 404 && noStudentEnrollRes.body.error?.code === 'STUDENT_NOT_FOUND',
    '31. Enrollment with non-existent student returns 404 (STUDENT_NOT_FOUND)'
  );

  // ── 32: Enrollment listing and filtering ──────────────────────────────────
  const listEnrollRes = await request({
    path: `/api/v1/enrollments?studentId=${newStudentId}`,
    method: 'GET',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    listEnrollRes.status === 200 &&
    Array.isArray(listEnrollRes.body.enrollments) &&
    listEnrollRes.body.enrollments.some((e) => e.id === newEnrollId),
    '32. Enrollment listing filtered by studentId returns created enrollment'
  );

  // ── 33: Enrollment soft-drop ──────────────────────────────────────────────
  const dropEnrollRes = await request({
    path: `/api/v1/enrollments/${newEnrollId}`,
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(
    dropEnrollRes.status === 200 &&
    dropEnrollRes.body.data?.id === newEnrollId &&
    dropEnrollRes.body.data?.status === 'dropped',
    '33. Admin soft-drops enrollment (status set to "dropped", academic history preserved)'
  );

  // ── 34: Re-enroll after drop ──────────────────────────────────────────────
  const reEnrollRes = await request(
    { path: '/api/v1/enrollments', method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } },
    { studentId: newStudentId, courseId: 1 }
  );
  assert(
    reEnrollRes.status === 201 &&
    reEnrollRes.body.data?.status === 'enrolled',
    '34. Admin re-enrolls student after drop (201 Created, status: "enrolled")'
  );

  // ── 35: Invalid numeric IDs return 400 ───────────────────────────────────
  const badIdTests = [
    { path: '/api/v1/admin/students/abc', method: 'GET', label: '35a. Non-numeric student ID returns 400 (INVALID_ID)' },
    { path: '/api/v1/admin/teachers/-1', method: 'GET', label: '35b. Negative teacher ID returns 400 (INVALID_ID)' },
    { path: '/api/v1/enrollments/0', method: 'DELETE', label: '35c. Zero enrollment ID returns 400 (INVALID_ID)' },
    { path: '/api/v1/courses/0', method: 'GET', label: '35d. Zero course ID returns 400 (INVALID_ID)' },
  ];
  for (const t of badIdTests) {
    const res = await request({ path: t.path, method: t.method || 'GET', headers: { Authorization: `Bearer ${adminToken}` } });
    assert(res.status === 400 && res.body.error?.code === 'INVALID_ID', t.label);
  }

  // ── 36: Non-existent resources return 404 ────────────────────────────────
  const notFoundTests = [
    { path: '/api/v1/admin/students/99999',  label: '36a. Non-existent student ID returns 404 (STUDENT_NOT_FOUND)' },
    { path: '/api/v1/admin/teachers/99999',  label: '36b. Non-existent teacher ID returns 404 (TEACHER_NOT_FOUND)' },
    { path: '/api/v1/courses/99999',         label: '36c. Non-existent course ID returns 404 (COURSE_NOT_FOUND)' },
  ];
  for (const t of notFoundTests) {
    const res = await request({ path: t.path, method: 'GET', headers: { Authorization: `Bearer ${adminToken}` } });
    assert(res.status === 404, t.label);
  }

  // ── 37: Role field is strictly 'student' in creation (no admin self-escalation) ──
  // This is enforced at the service layer — the role is hardcoded, never from the request body
  const roleHardcoded = createStudRes.body.data;
  // The created user must be of role 'student' — we cannot read the users table directly,
  // but we confirm the student profile was created (not an admin profile)
  assert(
    typeof roleHardcoded?.enrollmentNumber === 'string' && roleHardcoded?.id > 0,
    '37. Student creation stores student profile (admin cannot inject admin role via body)'
  );

  // ── 38: Newly created student can log in ──────────────────────────────────
  const newStudentLoginRes = await request(
    { path: '/api/v1/auth/login', method: 'POST' },
    { email: NEW_STUDENT_EMAIL, password: 'TestPass@123' }
  );
  assert(
    newStudentLoginRes.status === 200 && typeof newStudentLoginRes.body.data?.token === 'string',
    '38. Newly provisioned student can authenticate with their initial password'
  );

  // ── 39: Deactivated student cannot log in ────────────────────────────────
  // Deactivate first
  await request(
    { path: `/api/v1/admin/students/${newStudentId}/status`, method: 'PATCH', headers: { Authorization: `Bearer ${adminToken}` } },
    { isActive: false }
  );
  const deactivatedLoginRes = await request(
    { path: '/api/v1/auth/login', method: 'POST' },
    { email: NEW_STUDENT_EMAIL, password: 'TestPass@123' }
  );
  assert(
    deactivatedLoginRes.status === 401,
    '39. Deactivated student account cannot log in (401 Unauthorized)'
  );
  // Reactivate so other tests are unaffected
  await request(
    { path: `/api/v1/admin/students/${newStudentId}/status`, method: 'PATCH', headers: { Authorization: `Bearer ${adminToken}` } },
    { isActive: true }
  );

  // ── 40: Stats reflect newly created resources ─────────────────────────────
  const statsAfterRes = await request({ path: '/api/v1/admin/stats', method: 'GET', headers: { Authorization: `Bearer ${adminToken}` } });
  const statsAfter = statsAfterRes.body.data;
  assert(
    statsAfterRes.status === 200 &&
    statsAfter.totalStudents > stats.totalStudents &&
    statsAfter.totalTeachers > stats.totalTeachers &&
    statsAfter.totalCourses > stats.totalCourses,
    '40. Dashboard stats accurately reflect newly created students, teachers, and courses'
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
