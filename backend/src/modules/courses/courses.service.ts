import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { getDatabasePool } from '../../config/database.js';

export interface EnrolledStudentRosterItem {
  studentId: number;
  userId: number;
  firstName: string;
  lastName: string;
  enrollmentNumber: string;
  email: string;
  department: string;
  semester: number;
  enrollmentId: number;
  enrollmentStatus: string;
  enrolledAt: string;
}

export interface AttendanceRecordInput {
  studentId: number;
  status: 'present' | 'absent' | 'late';
}

export interface AttendanceSessionResult {
  sessionId: number;
  courseId: number;
  sessionDate: string;
  createdBy: number;
  totalStudentsRecorded: number;
  records: AttendanceRecordInput[];
}

export interface AttendanceSessionHistoryItem {
  sessionId: number;
  sessionDate: string;
  createdBy: number;
  createdAt: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  attendancePercentage: number;
}

export interface AssessmentItem {
  id: number;
  courseId: number;
  title: string;
  type: string;
  maxMarks: number;
  assessmentDate: string;
  createdBy: number;
  createdAt: string;
}

export class CoursesService {
  /**
   * Helper to verify course exists
   */
  async ensureCourseExists(courseId: number): Promise<void> {
    const pool = getDatabasePool();
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM courses WHERE id = ? LIMIT 1',
      [courseId]
    );

    if (rows.length === 0) {
      const error: any = new Error(`Course with ID ${courseId} not found.`);
      error.statusCode = 404;
      error.code = 'COURSE_NOT_FOUND';
      throw error;
    }
  }

  /**
   * 1. Get enrolled students roster for a course
   */
  async getCourseEnrolledStudents(courseId: number): Promise<EnrolledStudentRosterItem[]> {
    await this.ensureCourseExists(courseId);

    const pool = getDatabasePool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT 
        s.id AS student_id,
        s.user_id,
        s.first_name,
        s.last_name,
        s.enrollment_number,
        s.department,
        s.semester,
        u.email,
        e.id AS enrollment_id,
        e.status AS enrollment_status,
        e.enrolled_at
      FROM enrollments e
      JOIN students s ON e.student_id = s.id
      JOIN users u ON s.user_id = u.id
      WHERE e.course_id = ? AND e.status = 'enrolled'
      ORDER BY s.last_name ASC, s.first_name ASC`,
      [courseId]
    );

    return rows.map((r) => ({
      studentId: r.student_id,
      userId: r.user_id,
      firstName: r.first_name,
      lastName: r.last_name,
      enrollmentNumber: r.enrollment_number,
      email: r.email,
      department: r.department,
      semester: r.semester,
      enrollmentId: r.enrollment_id,
      enrollmentStatus: r.enrollment_status,
      enrolledAt: r.enrolled_at,
    }));
  }

  /**
   * 2. Create attendance session and batch-record student attendance using transactions
   */
  async createAttendanceSession(
    courseId: number,
    sessionDate: string,
    records: AttendanceRecordInput[],
    createdByUserId: number
  ): Promise<AttendanceSessionResult> {
    await this.ensureCourseExists(courseId);

    const pool = getDatabasePool();

    // 1. Verify duplicate session on same date
    const [existingSessions] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM attendance_sessions WHERE course_id = ? AND session_date = ? LIMIT 1',
      [courseId, sessionDate]
    );

    if (existingSessions.length > 0) {
      const error: any = new Error(
        `An attendance session already exists for course ${courseId} on date ${sessionDate}.`
      );
      error.statusCode = 409;
      error.code = 'DUPLICATE_SESSION';
      throw error;
    }

    // 2. Validate student enrollment for all records
    const [enrolledRows] = await pool.query<RowDataPacket[]>(
      'SELECT student_id FROM enrollments WHERE course_id = ? AND status = "enrolled"',
      [courseId]
    );

    const enrolledStudentIds = new Set<number>(enrolledRows.map((r) => r.student_id));

    for (const rec of records) {
      if (!enrolledStudentIds.has(rec.studentId)) {
        const error: any = new Error(
          `Student with ID ${rec.studentId} is not actively enrolled in this course.`
        );
        error.statusCode = 400;
        error.code = 'STUDENT_NOT_ENROLLED';
        throw error;
      }
    }

    // 3. Execute atomic transaction
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      const [sessionResult] = await connection.query<ResultSetHeader>(
        'INSERT INTO attendance_sessions (course_id, session_date, created_by) VALUES (?, ?, ?)',
        [courseId, sessionDate, createdByUserId]
      );

      const sessionId = sessionResult.insertId;

      const recordValues = records.map((r) => [sessionId, r.studentId, r.status]);

      await connection.query(
        'INSERT INTO attendance_records (session_id, student_id, status) VALUES ?',
        [recordValues]
      );

      await connection.commit();

      return {
        sessionId,
        courseId,
        sessionDate,
        createdBy: createdByUserId,
        totalStudentsRecorded: records.length,
        records,
      };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  /**
   * 3. Get course attendance history with aggregation
   */
  async getCourseAttendance(courseId: number): Promise<AttendanceSessionHistoryItem[]> {
    await this.ensureCourseExists(courseId);

    const pool = getDatabasePool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT 
        s.id AS session_id,
        DATE_FORMAT(s.session_date, '%Y-%m-%d') AS session_date,
        s.created_by,
        s.created_at,
        COUNT(ar.id) AS total_students,
        SUM(CASE WHEN ar.status = 'present' THEN 1 ELSE 0 END) AS present_count,
        SUM(CASE WHEN ar.status = 'absent' THEN 1 ELSE 0 END) AS absent_count,
        SUM(CASE WHEN ar.status = 'late' THEN 1 ELSE 0 END) AS late_count
      FROM attendance_sessions s
      LEFT JOIN attendance_records ar ON ar.session_id = s.id
      WHERE s.course_id = ?
      GROUP BY s.id, s.session_date, s.created_by, s.created_at
      ORDER BY s.session_date DESC, s.id DESC`,
      [courseId]
    );

    return rows.map((r) => {
      const total = Number(r.total_students);
      const present = Number(r.present_count || 0);
      const percentage = total > 0 ? Number(((present / total) * 100).toFixed(2)) : 0.0;

      return {
        sessionId: r.session_id,
        sessionDate: r.session_date,
        createdBy: r.created_by,
        createdAt: r.created_at,
        totalStudents: total,
        presentCount: present,
        absentCount: Number(r.absent_count || 0),
        lateCount: Number(r.late_count || 0),
        attendancePercentage: percentage,
      };
    });
  }

  /**
   * 4. Create assessment for a course
   */
  async createCourseAssessment(
    courseId: number,
    data: { title: string; type: string; maxMarks: number; assessmentDate: string },
    createdByUserId: number
  ): Promise<AssessmentItem> {
    await this.ensureCourseExists(courseId);

    const pool = getDatabasePool();
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO assessments (course_id, title, type, max_marks, assessment_date, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [courseId, data.title.trim(), data.type, data.maxMarks, data.assessmentDate, createdByUserId]
    );

    return {
      id: result.insertId,
      courseId,
      title: data.title.trim(),
      type: data.type,
      maxMarks: Number(data.maxMarks),
      assessmentDate: data.assessmentDate,
      createdBy: createdByUserId,
      createdAt: new Date().toISOString(),
    };
  }

  /**
   * 5. Get assessments list for a course
   */
  async getCourseAssessments(courseId: number): Promise<AssessmentItem[]> {
    await this.ensureCourseExists(courseId);

    const pool = getDatabasePool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT 
        id,
        course_id,
        title,
        type,
        max_marks,
        DATE_FORMAT(assessment_date, '%Y-%m-%d') AS assessment_date,
        created_by,
        created_at
      FROM assessments
      WHERE course_id = ?
      ORDER BY assessment_date DESC, id DESC`,
      [courseId]
    );

    return rows.map((r) => ({
      id: r.id,
      courseId: r.course_id,
      title: r.title,
      type: r.type,
      maxMarks: parseFloat(String(r.max_marks)),
      assessmentDate: r.assessment_date,
      createdBy: r.created_by,
      createdAt: r.created_at,
    }));
  }
}

export const coursesService = new CoursesService();
