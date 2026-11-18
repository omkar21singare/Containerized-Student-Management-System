import bcrypt from 'bcryptjs';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { getDatabasePool } from '../../config/database.js';

// ─── Shared interfaces ───────────────────────────────────────────────────────

export interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  activeCourses: number;
  totalCourses: number;
  totalEnrollments: number;
  activeEnrollments: number;
  activeUsers: number;
  inactiveUsers: number;
  totalAttendanceSessions: number;
  totalAttendanceRecords: number;
  overallAttendancePercentage: number;
}

export interface AdminStudentListItem {
  id: number;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  enrollmentNumber: string;
  department: string;
  semester: number;
  isActive: boolean;
  createdAt: string;
}

export interface AdminStudentDetail extends AdminStudentListItem {
  dateOfBirth: string | null;
  gender: string | null;
  phone: string | null;
  address: string | null;
  admissionDate: string;
}

export interface AdminTeacherListItem {
  id: number;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  employeeId: string;
  department: string;
  designation: string;
  isActive: boolean;
  createdAt: string;
}

export interface AdminTeacherDetail extends AdminTeacherListItem {
  phone: string | null;
  qualification: string | null;
  specialization: string | null;
  joiningDate: string;
}

export interface CourseListItem {
  id: number;
  courseCode: string;
  courseName: string;
  description: string | null;
  department: string;
  semester: number;
  credits: number;
  academicYear: string;
  isActive: boolean;
  teacherId: number | null;
  teacherName: string | null;
  teacherDesignation: string | null;
  enrolledStudentsCount: number;
  createdAt: string;
}

export interface EnrollmentListItem {
  id: number;
  studentId: number;
  studentName: string;
  enrollmentNumber: string;
  courseId: number;
  courseCode: string;
  courseName: string;
  status: string;
  enrolledAt: string;
}

// ─── Row types ───────────────────────────────────────────────────────────────

interface StudentRow extends RowDataPacket {
  id: number;
  user_id: number;
  first_name: string;
  last_name: string;
  enrollment_number: string;
  date_of_birth: string | null;
  gender: string | null;
  phone: string | null;
  address: string | null;
  department: string;
  semester: number;
  admission_date: string;
  created_at: string;
  email: string;
  is_active: number;
}

interface TeacherRow extends RowDataPacket {
  id: number;
  user_id: number;
  first_name: string;
  last_name: string;
  employee_id: string;
  department: string;
  designation: string;
  phone: string | null;
  qualification: string | null;
  specialization: string | null;
  joining_date: string;
  created_at: string;
  email: string;
  is_active: number;
}

// ─── Service ─────────────────────────────────────────────────────────────────

export class AdminService {

  // ── Dashboard Stats ──────────────────────────────────────────────────────

  async getDashboardStats(): Promise<DashboardStats> {
    const pool = getDatabasePool();

    const [[studentsRow]] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM students'
    );
    const [[teachersRow]] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM teachers'
    );
    const [[activeCoursesRow]] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM courses WHERE is_active = TRUE'
    );
    const [[allCoursesRow]] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM courses'
    );
    const [[enrollmentsRow]] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM enrollments'
    );
    const [[activeEnrollmentsRow]] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS total FROM enrollments WHERE status = 'enrolled'"
    );
    const [[activeUsersRow]] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM users WHERE is_active = TRUE'
    );
    const [[inactiveUsersRow]] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM users WHERE is_active = FALSE'
    );
    const [[sessionsRow]] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM attendance_sessions'
    );
    const [[attRecordsRow]] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM attendance_records'
    );
    const [[presentRow]] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS total FROM attendance_records WHERE status = 'present'"
    );

    const totalRecords = Number(attRecordsRow.total);
    const presentRecords = Number(presentRow.total);
    const overallAttendancePercentage =
      totalRecords > 0 ? Number(((presentRecords / totalRecords) * 100).toFixed(2)) : 0;

    return {
      totalStudents: Number(studentsRow.total),
      totalTeachers: Number(teachersRow.total),
      activeCourses: Number(activeCoursesRow.total),
      totalCourses: Number(allCoursesRow.total),
      totalEnrollments: Number(enrollmentsRow.total),
      activeEnrollments: Number(activeEnrollmentsRow.total),
      activeUsers: Number(activeUsersRow.total),
      inactiveUsers: Number(inactiveUsersRow.total),
      totalAttendanceSessions: Number(sessionsRow.total),
      totalAttendanceRecords: totalRecords,
      overallAttendancePercentage,
    };
  }

  // ── Student Management ───────────────────────────────────────────────────

  async listStudents(opts: {
    page: number;
    limit: number;
    search?: string;
    department?: string;
  }): Promise<{ students: AdminStudentListItem[]; total: number; page: number; limit: number }> {
    const pool = getDatabasePool();
    const offset = (opts.page - 1) * opts.limit;
    const params: any[] = [];
    let whereClause = '';

    const conditions: string[] = [];
    if (opts.search) {
      conditions.push(
        "(s.first_name LIKE ? OR s.last_name LIKE ? OR s.enrollment_number LIKE ? OR u.email LIKE ?)"
      );
      const like = `%${opts.search}%`;
      params.push(like, like, like, like);
    }
    if (opts.department) {
      conditions.push('s.department = ?');
      params.push(opts.department);
    }
    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    const [[countRow]] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM students s
       JOIN users u ON s.user_id = u.id
       ${whereClause}`,
      params
    );

    const [rows] = await pool.query<StudentRow[]>(
      `SELECT s.id, s.user_id, s.first_name, s.last_name, s.enrollment_number,
              s.department, s.semester, s.created_at,
              u.email, u.is_active
       FROM students s
       JOIN users u ON s.user_id = u.id
       ${whereClause}
       ORDER BY s.last_name ASC, s.first_name ASC
       LIMIT ? OFFSET ?`,
      [...params, opts.limit, offset]
    );

    return {
      students: rows.map((r) => ({
        id: r.id,
        userId: r.user_id,
        email: r.email,
        firstName: r.first_name,
        lastName: r.last_name,
        enrollmentNumber: r.enrollment_number,
        department: r.department,
        semester: r.semester,
        isActive: Boolean(r.is_active),
        createdAt: r.created_at,
      })),
      total: Number(countRow.total),
      page: opts.page,
      limit: opts.limit,
    };
  }

  async getStudentById(studentId: number): Promise<AdminStudentDetail> {
    const pool = getDatabasePool();
    const [rows] = await pool.query<StudentRow[]>(
      `SELECT s.id, s.user_id, s.first_name, s.last_name, s.enrollment_number,
              DATE_FORMAT(s.date_of_birth, '%Y-%m-%d') AS date_of_birth,
              s.gender, s.phone, s.address, s.department, s.semester,
              DATE_FORMAT(s.admission_date, '%Y-%m-%d') AS admission_date,
              s.created_at, u.email, u.is_active
       FROM students s
       JOIN users u ON s.user_id = u.id
       WHERE s.id = ? LIMIT 1`,
      [studentId]
    );
    if (rows.length === 0) {
      const err: any = new Error(`Student with ID ${studentId} not found.`);
      err.statusCode = 404;
      err.code = 'STUDENT_NOT_FOUND';
      throw err;
    }
    const r = rows[0];
    return {
      id: r.id,
      userId: r.user_id,
      email: r.email,
      firstName: r.first_name,
      lastName: r.last_name,
      enrollmentNumber: r.enrollment_number,
      dateOfBirth: r.date_of_birth,
      gender: r.gender,
      phone: r.phone,
      address: r.address,
      department: r.department,
      semester: r.semester,
      admissionDate: r.admission_date,
      isActive: Boolean(r.is_active),
      createdAt: r.created_at,
    };
  }

  async createStudent(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    enrollmentNumber: string;
    department: string;
    semester: number;
    admissionDate: string;
    dateOfBirth?: string | null;
    gender?: string | null;
    phone?: string | null;
    address?: string | null;
  }): Promise<AdminStudentDetail> {
    const pool = getDatabasePool();

    // Check email uniqueness
    const [emailCheck] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [data.email.trim().toLowerCase()]
    );
    if (emailCheck.length > 0) {
      const err: any = new Error(`Email address "${data.email}" is already registered.`);
      err.statusCode = 409;
      err.code = 'EMAIL_ALREADY_EXISTS';
      throw err;
    }

    // Check enrollment number uniqueness
    const [enrollCheck] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM students WHERE enrollment_number = ? LIMIT 1',
      [data.enrollmentNumber.trim()]
    );
    if (enrollCheck.length > 0) {
      const err: any = new Error(`Enrollment number "${data.enrollmentNumber}" is already in use.`);
      err.statusCode = 409;
      err.code = 'ENROLLMENT_NUMBER_EXISTS';
      throw err;
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [userResult] = await connection.query<ResultSetHeader>(
        "INSERT INTO users (email, password_hash, role, is_active) VALUES (?, ?, 'student', TRUE)",
        [data.email.trim().toLowerCase(), passwordHash]
      );
      const userId = userResult.insertId;

      const [studentResult] = await connection.query<ResultSetHeader>(
        `INSERT INTO students
           (user_id, first_name, last_name, enrollment_number, department, semester,
            admission_date, date_of_birth, gender, phone, address)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          data.firstName.trim(),
          data.lastName.trim(),
          data.enrollmentNumber.trim(),
          data.department.trim(),
          data.semester,
          data.admissionDate,
          data.dateOfBirth ?? null,
          data.gender ?? null,
          data.phone ?? null,
          data.address ?? null,
        ]
      );

      await connection.commit();
      return this.getStudentById(studentResult.insertId);
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  async updateStudent(
    studentId: number,
    data: Partial<{
      firstName: string;
      lastName: string;
      department: string;
      semester: number;
      phone: string | null;
      address: string | null;
      gender: string | null;
      dateOfBirth: string | null;
    }>
  ): Promise<AdminStudentDetail> {
    const pool = getDatabasePool();
    await this.ensureStudentExists(studentId);

    const fields: string[] = [];
    const values: any[] = [];

    if (data.firstName !== undefined) { fields.push('first_name = ?'); values.push(data.firstName.trim()); }
    if (data.lastName !== undefined) { fields.push('last_name = ?'); values.push(data.lastName.trim()); }
    if (data.department !== undefined) { fields.push('department = ?'); values.push(data.department.trim()); }
    if (data.semester !== undefined) { fields.push('semester = ?'); values.push(data.semester); }
    if (data.phone !== undefined) { fields.push('phone = ?'); values.push(data.phone); }
    if (data.address !== undefined) { fields.push('address = ?'); values.push(data.address); }
    if (data.gender !== undefined) { fields.push('gender = ?'); values.push(data.gender); }
    if (data.dateOfBirth !== undefined) { fields.push('date_of_birth = ?'); values.push(data.dateOfBirth); }

    if (fields.length > 0) {
      values.push(studentId);
      await pool.query(`UPDATE students SET ${fields.join(', ')} WHERE id = ?`, values);
    }

    return this.getStudentById(studentId);
  }

  async setUserActiveStatus(userId: number, isActive: boolean): Promise<void> {
    const pool = getDatabasePool();
    await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [isActive, userId]);
  }

  private async ensureStudentExists(studentId: number): Promise<void> {
    const pool = getDatabasePool();
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM students WHERE id = ? LIMIT 1',
      [studentId]
    );
    if (rows.length === 0) {
      const err: any = new Error(`Student with ID ${studentId} not found.`);
      err.statusCode = 404;
      err.code = 'STUDENT_NOT_FOUND';
      throw err;
    }
  }

  // ── Teacher Management ───────────────────────────────────────────────────

  async listTeachers(opts: {
    page: number;
    limit: number;
    search?: string;
    department?: string;
  }): Promise<{ teachers: AdminTeacherListItem[]; total: number; page: number; limit: number }> {
    const pool = getDatabasePool();
    const offset = (opts.page - 1) * opts.limit;
    const params: any[] = [];
    let whereClause = '';

    const conditions: string[] = [];
    if (opts.search) {
      conditions.push(
        "(t.first_name LIKE ? OR t.last_name LIKE ? OR t.employee_id LIKE ? OR u.email LIKE ?)"
      );
      const like = `%${opts.search}%`;
      params.push(like, like, like, like);
    }
    if (opts.department) {
      conditions.push('t.department = ?');
      params.push(opts.department);
    }
    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    const [[countRow]] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM teachers t
       JOIN users u ON t.user_id = u.id
       ${whereClause}`,
      params
    );

    const [rows] = await pool.query<TeacherRow[]>(
      `SELECT t.id, t.user_id, t.first_name, t.last_name, t.employee_id,
              t.department, t.designation, t.created_at,
              u.email, u.is_active
       FROM teachers t
       JOIN users u ON t.user_id = u.id
       ${whereClause}
       ORDER BY t.last_name ASC, t.first_name ASC
       LIMIT ? OFFSET ?`,
      [...params, opts.limit, offset]
    );

    return {
      teachers: rows.map((r) => ({
        id: r.id,
        userId: r.user_id,
        email: r.email,
        firstName: r.first_name,
        lastName: r.last_name,
        employeeId: r.employee_id,
        department: r.department,
        designation: r.designation,
        isActive: Boolean(r.is_active),
        createdAt: r.created_at,
      })),
      total: Number(countRow.total),
      page: opts.page,
      limit: opts.limit,
    };
  }

  async getTeacherById(teacherId: number): Promise<AdminTeacherDetail> {
    const pool = getDatabasePool();
    const [rows] = await pool.query<TeacherRow[]>(
      `SELECT t.id, t.user_id, t.first_name, t.last_name, t.employee_id,
              t.department, t.designation, t.phone, t.qualification, t.specialization,
              DATE_FORMAT(t.joining_date, '%Y-%m-%d') AS joining_date,
              t.created_at, u.email, u.is_active
       FROM teachers t
       JOIN users u ON t.user_id = u.id
       WHERE t.id = ? LIMIT 1`,
      [teacherId]
    );
    if (rows.length === 0) {
      const err: any = new Error(`Teacher with ID ${teacherId} not found.`);
      err.statusCode = 404;
      err.code = 'TEACHER_NOT_FOUND';
      throw err;
    }
    const r = rows[0];
    return {
      id: r.id,
      userId: r.user_id,
      email: r.email,
      firstName: r.first_name,
      lastName: r.last_name,
      employeeId: r.employee_id,
      department: r.department,
      designation: r.designation,
      phone: r.phone,
      qualification: r.qualification,
      specialization: r.specialization,
      joiningDate: r.joining_date,
      isActive: Boolean(r.is_active),
      createdAt: r.created_at,
    };
  }

  async createTeacher(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    employeeId: string;
    department: string;
    joiningDate: string;
    designation?: string;
    phone?: string | null;
    qualification?: string | null;
    specialization?: string | null;
  }): Promise<AdminTeacherDetail> {
    const pool = getDatabasePool();

    // Check email uniqueness
    const [emailCheck] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [data.email.trim().toLowerCase()]
    );
    if (emailCheck.length > 0) {
      const err: any = new Error(`Email address "${data.email}" is already registered.`);
      err.statusCode = 409;
      err.code = 'EMAIL_ALREADY_EXISTS';
      throw err;
    }

    // Check employee ID uniqueness
    const [empCheck] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM teachers WHERE employee_id = ? LIMIT 1',
      [data.employeeId.trim()]
    );
    if (empCheck.length > 0) {
      const err: any = new Error(`Employee ID "${data.employeeId}" is already in use.`);
      err.statusCode = 409;
      err.code = 'EMPLOYEE_ID_EXISTS';
      throw err;
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [userResult] = await connection.query<ResultSetHeader>(
        "INSERT INTO users (email, password_hash, role, is_active) VALUES (?, ?, 'teacher', TRUE)",
        [data.email.trim().toLowerCase(), passwordHash]
      );
      const userId = userResult.insertId;

      const [teacherResult] = await connection.query<ResultSetHeader>(
        `INSERT INTO teachers
           (user_id, first_name, last_name, employee_id, department, designation,
            phone, qualification, specialization, joining_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          data.firstName.trim(),
          data.lastName.trim(),
          data.employeeId.trim(),
          data.department.trim(),
          data.designation?.trim() ?? 'Assistant Professor',
          data.phone ?? null,
          data.qualification ?? null,
          data.specialization ?? null,
          data.joiningDate,
        ]
      );

      await connection.commit();
      return this.getTeacherById(teacherResult.insertId);
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  async updateTeacher(
    teacherId: number,
    data: Partial<{
      firstName: string;
      lastName: string;
      department: string;
      designation: string | null;
      phone: string | null;
      qualification: string | null;
      specialization: string | null;
    }>
  ): Promise<AdminTeacherDetail> {
    const pool = getDatabasePool();
    await this.ensureTeacherExists(teacherId);

    const fields: string[] = [];
    const values: any[] = [];

    if (data.firstName !== undefined) { fields.push('first_name = ?'); values.push(data.firstName.trim()); }
    if (data.lastName !== undefined) { fields.push('last_name = ?'); values.push(data.lastName.trim()); }
    if (data.department !== undefined) { fields.push('department = ?'); values.push(data.department.trim()); }
    if (data.designation !== undefined) { fields.push('designation = ?'); values.push(data.designation); }
    if (data.phone !== undefined) { fields.push('phone = ?'); values.push(data.phone); }
    if (data.qualification !== undefined) { fields.push('qualification = ?'); values.push(data.qualification); }
    if (data.specialization !== undefined) { fields.push('specialization = ?'); values.push(data.specialization); }

    if (fields.length > 0) {
      values.push(teacherId);
      await pool.query(`UPDATE teachers SET ${fields.join(', ')} WHERE id = ?`, values);
    }

    return this.getTeacherById(teacherId);
  }

  private async ensureTeacherExists(teacherId: number): Promise<void> {
    const pool = getDatabasePool();
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM teachers WHERE id = ? LIMIT 1',
      [teacherId]
    );
    if (rows.length === 0) {
      const err: any = new Error(`Teacher with ID ${teacherId} not found.`);
      err.statusCode = 404;
      err.code = 'TEACHER_NOT_FOUND';
      throw err;
    }
  }

  // ── Course Management ────────────────────────────────────────────────────

  async listCourses(opts: {
    page: number;
    limit: number;
    department?: string;
    semester?: number;
    isActive?: boolean;
  }): Promise<{ courses: CourseListItem[]; total: number; page: number; limit: number }> {
    const pool = getDatabasePool();
    const offset = (opts.page - 1) * opts.limit;
    const params: any[] = [];
    const conditions: string[] = [];

    if (opts.department) { conditions.push('c.department = ?'); params.push(opts.department); }
    if (opts.semester !== undefined) { conditions.push('c.semester = ?'); params.push(opts.semester); }
    if (opts.isActive !== undefined) { conditions.push('c.is_active = ?'); params.push(opts.isActive); }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const [[countRow]] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM courses c ${whereClause}`,
      params
    );

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
         c.id, c.course_code, c.course_name, c.description, c.department,
         c.semester, c.credits, c.academic_year, c.is_active, c.teacher_id,
         c.created_at,
         t.first_name AS teacher_first_name, t.last_name AS teacher_last_name,
         t.designation AS teacher_designation,
         COUNT(DISTINCT e.id) AS enrolled_students_count
       FROM courses c
       LEFT JOIN teachers t ON c.teacher_id = t.id
       LEFT JOIN enrollments e ON e.course_id = c.id AND e.status = 'enrolled'
       ${whereClause}
       GROUP BY c.id
       ORDER BY c.department ASC, c.semester ASC, c.course_code ASC
       LIMIT ? OFFSET ?`,
      [...params, opts.limit, offset]
    );

    return {
      courses: rows.map((r) => ({
        id: r.id,
        courseCode: r.course_code,
        courseName: r.course_name,
        description: r.description,
        department: r.department,
        semester: r.semester,
        credits: r.credits,
        academicYear: r.academic_year,
        isActive: Boolean(r.is_active),
        teacherId: r.teacher_id,
        teacherName: r.teacher_id
          ? `${r.teacher_first_name} ${r.teacher_last_name}`.trim()
          : null,
        teacherDesignation: r.teacher_designation ?? null,
        enrolledStudentsCount: Number(r.enrolled_students_count),
        createdAt: r.created_at,
      })),
      total: Number(countRow.total),
      page: opts.page,
      limit: opts.limit,
    };
  }

  async getCourseById(courseId: number): Promise<CourseListItem> {
    const pool = getDatabasePool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
         c.id, c.course_code, c.course_name, c.description, c.department,
         c.semester, c.credits, c.academic_year, c.is_active, c.teacher_id,
         c.created_at,
         t.first_name AS teacher_first_name, t.last_name AS teacher_last_name,
         t.designation AS teacher_designation,
         COUNT(DISTINCT e.id) AS enrolled_students_count
       FROM courses c
       LEFT JOIN teachers t ON c.teacher_id = t.id
       LEFT JOIN enrollments e ON e.course_id = c.id AND e.status = 'enrolled'
       WHERE c.id = ?
       GROUP BY c.id
       LIMIT 1`,
      [courseId]
    );
    if (rows.length === 0) {
      const err: any = new Error(`Course with ID ${courseId} not found.`);
      err.statusCode = 404;
      err.code = 'COURSE_NOT_FOUND';
      throw err;
    }
    const r = rows[0];
    return {
      id: r.id,
      courseCode: r.course_code,
      courseName: r.course_name,
      description: r.description,
      department: r.department,
      semester: r.semester,
      credits: r.credits,
      academicYear: r.academic_year,
      isActive: Boolean(r.is_active),
      teacherId: r.teacher_id,
      teacherName: r.teacher_id
        ? `${r.teacher_first_name} ${r.teacher_last_name}`.trim()
        : null,
      teacherDesignation: r.teacher_designation ?? null,
      enrolledStudentsCount: Number(r.enrolled_students_count),
      createdAt: r.created_at,
    };
  }

  async createCourse(data: {
    courseCode: string;
    courseName: string;
    department: string;
    semester: number;
    credits?: number;
    description?: string | null;
    teacherId?: number | null;
    academicYear?: string;
  }): Promise<CourseListItem> {
    const pool = getDatabasePool();

    // Check course code uniqueness
    const [codeCheck] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM courses WHERE course_code = ? LIMIT 1',
      [data.courseCode.trim().toUpperCase()]
    );
    if (codeCheck.length > 0) {
      const err: any = new Error(`Course code "${data.courseCode}" already exists.`);
      err.statusCode = 409;
      err.code = 'COURSE_CODE_EXISTS';
      throw err;
    }

    // Validate teacher exists if provided
    if (data.teacherId) {
      await this.ensureTeacherExists(data.teacherId);
    }

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO courses
         (course_code, course_name, description, department, semester, credits, teacher_id, academic_year, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [
        data.courseCode.trim().toUpperCase(),
        data.courseName.trim(),
        data.description ?? null,
        data.department.trim(),
        data.semester,
        data.credits ?? 3,
        data.teacherId ?? null,
        data.academicYear?.trim() ?? '2026-2027',
      ]
    );

    return this.getCourseById(result.insertId);
  }

  async updateCourse(
    courseId: number,
    data: Partial<{
      courseName: string;
      description: string | null;
      department: string;
      semester: number;
      credits: number;
      teacherId: number | null;
      academicYear: string;
      isActive: boolean;
    }>
  ): Promise<CourseListItem> {
    const pool = getDatabasePool();
    await this.ensureCourseExists(courseId);

    // Validate teacher exists if being changed
    if (data.teacherId !== undefined && data.teacherId !== null) {
      await this.ensureTeacherExists(data.teacherId);
    }

    const fields: string[] = [];
    const values: any[] = [];

    if (data.courseName !== undefined) { fields.push('course_name = ?'); values.push(data.courseName.trim()); }
    if (data.description !== undefined) { fields.push('description = ?'); values.push(data.description); }
    if (data.department !== undefined) { fields.push('department = ?'); values.push(data.department.trim()); }
    if (data.semester !== undefined) { fields.push('semester = ?'); values.push(data.semester); }
    if (data.credits !== undefined) { fields.push('credits = ?'); values.push(data.credits); }
    if (data.teacherId !== undefined) { fields.push('teacher_id = ?'); values.push(data.teacherId); }
    if (data.academicYear !== undefined) { fields.push('academic_year = ?'); values.push(data.academicYear.trim()); }
    if (data.isActive !== undefined) { fields.push('is_active = ?'); values.push(data.isActive); }

    if (fields.length > 0) {
      values.push(courseId);
      await pool.query(`UPDATE courses SET ${fields.join(', ')} WHERE id = ?`, values);
    }

    return this.getCourseById(courseId);
  }

  private async ensureCourseExists(courseId: number): Promise<void> {
    const pool = getDatabasePool();
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM courses WHERE id = ? LIMIT 1',
      [courseId]
    );
    if (rows.length === 0) {
      const err: any = new Error(`Course with ID ${courseId} not found.`);
      err.statusCode = 404;
      err.code = 'COURSE_NOT_FOUND';
      throw err;
    }
  }

  // ── Enrollment Management ────────────────────────────────────────────────

  async listEnrollments(opts: {
    page: number;
    limit: number;
    studentId?: number;
    courseId?: number;
    status?: string;
  }): Promise<{ enrollments: EnrollmentListItem[]; total: number; page: number; limit: number }> {
    const pool = getDatabasePool();
    const offset = (opts.page - 1) * opts.limit;
    const params: any[] = [];
    const conditions: string[] = [];

    if (opts.studentId) { conditions.push('e.student_id = ?'); params.push(opts.studentId); }
    if (opts.courseId) { conditions.push('e.course_id = ?'); params.push(opts.courseId); }
    if (opts.status) { conditions.push('e.status = ?'); params.push(opts.status); }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

    const [[countRow]] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM enrollments e ${whereClause}`,
      params
    );

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
         e.id, e.student_id, e.course_id, e.status, e.enrolled_at,
         s.first_name, s.last_name, s.enrollment_number,
         c.course_code, c.course_name
       FROM enrollments e
       JOIN students s ON e.student_id = s.id
       JOIN courses c ON e.course_id = c.id
       ${whereClause}
       ORDER BY e.enrolled_at DESC
       LIMIT ? OFFSET ?`,
      [...params, opts.limit, offset]
    );

    return {
      enrollments: rows.map((r) => ({
        id: r.id,
        studentId: r.student_id,
        studentName: `${r.first_name} ${r.last_name}`.trim(),
        enrollmentNumber: r.enrollment_number,
        courseId: r.course_id,
        courseCode: r.course_code,
        courseName: r.course_name,
        status: r.status,
        enrolledAt: r.enrolled_at,
      })),
      total: Number(countRow.total),
      page: opts.page,
      limit: opts.limit,
    };
  }

  async createEnrollment(data: { studentId: number; courseId: number }): Promise<EnrollmentListItem> {
    const pool = getDatabasePool();

    // Validate student exists
    const [studentCheck] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM students WHERE id = ? LIMIT 1',
      [data.studentId]
    );
    if (studentCheck.length === 0) {
      const err: any = new Error(`Student with ID ${data.studentId} not found.`);
      err.statusCode = 404;
      err.code = 'STUDENT_NOT_FOUND';
      throw err;
    }

    // Validate course exists and is active
    const [courseCheck] = await pool.query<RowDataPacket[]>(
      'SELECT id, is_active FROM courses WHERE id = ? LIMIT 1',
      [data.courseId]
    );
    if (courseCheck.length === 0) {
      const err: any = new Error(`Course with ID ${data.courseId} not found.`);
      err.statusCode = 404;
      err.code = 'COURSE_NOT_FOUND';
      throw err;
    }

    // Check for existing active enrollment
    const [existingEnroll] = await pool.query<RowDataPacket[]>(
      "SELECT id, status FROM enrollments WHERE student_id = ? AND course_id = ? LIMIT 1",
      [data.studentId, data.courseId]
    );
    if (existingEnroll.length > 0) {
      const existing = existingEnroll[0];
      if (existing.status === 'enrolled') {
        const err: any = new Error(
          `Student ${data.studentId} is already actively enrolled in course ${data.courseId}.`
        );
        err.statusCode = 409;
        err.code = 'ENROLLMENT_EXISTS';
        throw err;
      }
      // Re-enroll if previously dropped or completed by updating status
      await pool.query(
        "UPDATE enrollments SET status = 'enrolled', enrolled_at = NOW() WHERE id = ?",
        [existing.id]
      );
      return this.getEnrollmentById(existing.id);
    }

    const [result] = await pool.query<ResultSetHeader>(
      "INSERT INTO enrollments (student_id, course_id, status) VALUES (?, ?, 'enrolled')",
      [data.studentId, data.courseId]
    );

    return this.getEnrollmentById(result.insertId);
  }

  async deleteEnrollment(enrollmentId: number): Promise<{ id: number; status: string }> {
    const pool = getDatabasePool();
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, status FROM enrollments WHERE id = ? LIMIT 1',
      [enrollmentId]
    );
    if (rows.length === 0) {
      const err: any = new Error(`Enrollment with ID ${enrollmentId} not found.`);
      err.statusCode = 404;
      err.code = 'ENROLLMENT_NOT_FOUND';
      throw err;
    }
    // Soft-drop: mark as dropped to preserve academic history
    await pool.query(
      "UPDATE enrollments SET status = 'dropped' WHERE id = ?",
      [enrollmentId]
    );
    return { id: enrollmentId, status: 'dropped' };
  }

  private async getEnrollmentById(enrollmentId: number): Promise<EnrollmentListItem> {
    const pool = getDatabasePool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
         e.id, e.student_id, e.course_id, e.status, e.enrolled_at,
         s.first_name, s.last_name, s.enrollment_number,
         c.course_code, c.course_name
       FROM enrollments e
       JOIN students s ON e.student_id = s.id
       JOIN courses c ON e.course_id = c.id
       WHERE e.id = ? LIMIT 1`,
      [enrollmentId]
    );
    if (rows.length === 0) {
      const err: any = new Error(`Enrollment with ID ${enrollmentId} not found.`);
      err.statusCode = 404;
      err.code = 'ENROLLMENT_NOT_FOUND';
      throw err;
    }
    const r = rows[0];
    return {
      id: r.id,
      studentId: r.student_id,
      studentName: `${r.first_name} ${r.last_name}`.trim(),
      enrollmentNumber: r.enrollment_number,
      courseId: r.course_id,
      courseCode: r.course_code,
      courseName: r.course_name,
      status: r.status,
      enrolledAt: r.enrolled_at,
    };
  }
}

export const adminService = new AdminService();
