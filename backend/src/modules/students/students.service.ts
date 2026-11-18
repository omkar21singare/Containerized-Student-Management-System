import { RowDataPacket } from 'mysql2';
import { getDatabasePool } from '../../config/database.js';

export interface StudentProfile {
  id: number;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  enrollmentNumber: string;
  dateOfBirth: string | null;
  gender: string | null;
  phone: string | null;
  address: string | null;
  department: string;
  semester: number;
  admissionDate: string;
  isActive: boolean;
  createdAt: string;
}

export interface EnrolledCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  description: string | null;
  department: string;
  semester: number;
  credits: number;
  academicYear: string;
  enrollmentId: number;
  enrollmentStatus: string;
  enrolledAt: string;
  instructor: {
    id: number | null;
    name: string | null;
    designation: string | null;
    department: string | null;
  } | null;
}

export interface CourseAttendance {
  courseId: number;
  courseCode: string;
  courseName: string;
  totalSessions: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  attendancePercentage: number;
}

export interface AttendanceSummary {
  overall: {
    totalSessions: number;
    presentCount: number;
    absentCount: number;
    lateCount: number;
    attendancePercentage: number;
  };
  byCourse: CourseAttendance[];
}

export interface AssessmentMarkRecord {
  markId: number;
  assessmentId: number;
  assessmentTitle: string;
  assessmentType: string;
  maxMarks: number;
  marksObtained: number;
  percentage: number;
  remarks: string | null;
  assessmentDate: string;
  courseId: number;
  courseCode: string;
  courseName: string;
}

export interface MarksSummary {
  summary: {
    totalAssessments: number;
    totalMarksObtained: number;
    totalMaxMarks: number;
    overallPercentage: number;
  };
  records: AssessmentMarkRecord[];
}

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

interface CourseRow extends RowDataPacket {
  id: number;
  course_code: string;
  course_name: string;
  description: string | null;
  department: string;
  semester: number;
  credits: number;
  academic_year: string;
  enrollment_id: number;
  enrollment_status: string;
  enrolled_at: string;
  teacher_id: number | null;
  teacher_first_name: string | null;
  teacher_last_name: string | null;
  teacher_designation: string | null;
  teacher_department: string | null;
}

interface AttendanceAggRow extends RowDataPacket {
  course_id: number;
  course_code: string;
  course_name: string;
  total_sessions: number;
  present_count: string | number;
  absent_count: string | number;
  late_count: string | number;
}

interface MarkRow extends RowDataPacket {
  mark_id: number;
  marks_obtained: string | number;
  remarks: string | null;
  assessment_id: number;
  assessment_title: string;
  assessment_type: string;
  max_marks: string | number;
  assessment_date: string;
  course_id: number;
  course_code: string;
  course_name: string;
}

export class StudentsService {
  /**
   * Helper to ensure the student exists in the database
   */
  async ensureStudentExists(studentId: number): Promise<void> {
    const pool = getDatabasePool();
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM students WHERE id = ? LIMIT 1',
      [studentId]
    );

    if (rows.length === 0) {
      const error: any = new Error(`Student with ID ${studentId} not found.`);
      error.statusCode = 404;
      error.code = 'STUDENT_NOT_FOUND';
      throw error;
    }
  }

  /**
   * 1. Get full student profile by student ID
   */
  async getStudentProfile(studentId: number): Promise<StudentProfile> {
    const pool = getDatabasePool();
    const [rows] = await pool.query<StudentRow[]>(
      `SELECT 
        s.id,
        s.user_id,
        s.first_name,
        s.last_name,
        s.enrollment_number,
        DATE_FORMAT(s.date_of_birth, '%Y-%m-%d') AS date_of_birth,
        s.gender,
        s.phone,
        s.address,
        s.department,
        s.semester,
        DATE_FORMAT(s.admission_date, '%Y-%m-%d') AS admission_date,
        s.created_at,
        u.email,
        u.is_active
      FROM students s
      JOIN users u ON s.user_id = u.id
      WHERE s.id = ?
      LIMIT 1`,
      [studentId]
    );

    if (rows.length === 0) {
      const error: any = new Error(`Student with ID ${studentId} not found.`);
      error.statusCode = 404;
      error.code = 'STUDENT_NOT_FOUND';
      throw error;
    }

    const row = rows[0];
    return {
      id: row.id,
      userId: row.user_id,
      email: row.email,
      firstName: row.first_name,
      lastName: row.last_name,
      enrollmentNumber: row.enrollment_number,
      dateOfBirth: row.date_of_birth,
      gender: row.gender,
      phone: row.phone,
      address: row.address,
      department: row.department,
      semester: row.semester,
      admissionDate: row.admission_date,
      isActive: Boolean(row.is_active),
      createdAt: row.created_at,
    };
  }

  /**
   * 2. Get enrolled courses for a student
   */
  async getStudentCourses(studentId: number): Promise<EnrolledCourse[]> {
    await this.ensureStudentExists(studentId);

    const pool = getDatabasePool();
    const [rows] = await pool.query<CourseRow[]>(
      `SELECT 
        c.id,
        c.course_code,
        c.course_name,
        c.description,
        c.department,
        c.semester,
        c.credits,
        c.academic_year,
        e.id AS enrollment_id,
        e.status AS enrollment_status,
        e.enrolled_at,
        t.id AS teacher_id,
        t.first_name AS teacher_first_name,
        t.last_name AS teacher_last_name,
        t.designation AS teacher_designation,
        t.department AS teacher_department
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      LEFT JOIN teachers t ON c.teacher_id = t.id
      WHERE e.student_id = ?
      ORDER BY c.semester ASC, c.course_code ASC`,
      [studentId]
    );

    return rows.map((r) => ({
      courseId: r.id,
      courseCode: r.course_code,
      courseName: r.course_name,
      description: r.description,
      department: r.department,
      semester: r.semester,
      credits: r.credits,
      academicYear: r.academic_year,
      enrollmentId: r.enrollment_id,
      enrollmentStatus: r.enrollment_status,
      enrolledAt: r.enrolled_at,
      instructor: r.teacher_id
        ? {
            id: r.teacher_id,
            name: `${r.teacher_first_name} ${r.teacher_last_name}`.trim(),
            designation: r.teacher_designation,
            department: r.teacher_department,
          }
        : null,
    }));
  }

  /**
   * 3. Get overall and course-wise attendance summary
   */
  async getStudentAttendance(studentId: number): Promise<AttendanceSummary> {
    await this.ensureStudentExists(studentId);

    const pool = getDatabasePool();
    const [rows] = await pool.query<AttendanceAggRow[]>(
      `SELECT 
        c.id AS course_id,
        c.course_code,
        c.course_name,
        COUNT(ar.id) AS total_sessions,
        SUM(CASE WHEN ar.status = 'present' THEN 1 ELSE 0 END) AS present_count,
        SUM(CASE WHEN ar.status = 'absent' THEN 1 ELSE 0 END) AS absent_count,
        SUM(CASE WHEN ar.status = 'late' THEN 1 ELSE 0 END) AS late_count
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      LEFT JOIN attendance_sessions s ON s.course_id = c.id
      LEFT JOIN attendance_records ar ON ar.session_id = s.id AND ar.student_id = e.student_id
      WHERE e.student_id = ?
      GROUP BY c.id, c.course_code, c.course_name
      ORDER BY c.course_code ASC`,
      [studentId]
    );

    let overallTotal = 0;
    let overallPresent = 0;
    let overallAbsent = 0;
    let overallLate = 0;

    const byCourse: CourseAttendance[] = rows.map((r) => {
      const total = Number(r.total_sessions);
      const present = Number(r.present_count || 0);
      const absent = Number(r.absent_count || 0);
      const late = Number(r.late_count || 0);

      overallTotal += total;
      overallPresent += present;
      overallAbsent += absent;
      overallLate += late;

      const percentage = total > 0 ? Number(((present / total) * 100).toFixed(2)) : 0.0;

      return {
        courseId: r.course_id,
        courseCode: r.course_code,
        courseName: r.course_name,
        totalSessions: total,
        presentCount: present,
        absentCount: absent,
        lateCount: late,
        attendancePercentage: percentage,
      };
    });

    const overallPercentage =
      overallTotal > 0 ? Number(((overallPresent / overallTotal) * 100).toFixed(2)) : 0.0;

    return {
      overall: {
        totalSessions: overallTotal,
        presentCount: overallPresent,
        absentCount: overallAbsent,
        lateCount: overallLate,
        attendancePercentage: overallPercentage,
      },
      byCourse,
    };
  }

  /**
   * 4. Get subject-wise marks and assessment results
   */
  async getStudentMarks(studentId: number): Promise<MarksSummary> {
    await this.ensureStudentExists(studentId);

    const pool = getDatabasePool();
    const [rows] = await pool.query<MarkRow[]>(
      `SELECT 
        m.id AS mark_id,
        m.marks_obtained,
        m.remarks,
        a.id AS assessment_id,
        a.title AS assessment_title,
        a.type AS assessment_type,
        a.max_marks,
        DATE_FORMAT(a.assessment_date, '%Y-%m-%d') AS assessment_date,
        c.id AS course_id,
        c.course_code,
        c.course_name
      FROM marks m
      JOIN assessments a ON m.assessment_id = a.id
      JOIN courses c ON a.course_id = c.id
      WHERE m.student_id = ?
      ORDER BY a.assessment_date DESC, a.id DESC`,
      [studentId]
    );

    let totalMarksObtained = 0;
    let totalMaxMarks = 0;

    const records: AssessmentMarkRecord[] = rows.map((r) => {
      const obtained = parseFloat(String(r.marks_obtained));
      const max = parseFloat(String(r.max_marks));
      const percentage = max > 0 ? Number(((obtained / max) * 100).toFixed(2)) : 0.0;

      totalMarksObtained += obtained;
      totalMaxMarks += max;

      return {
        markId: r.mark_id,
        assessmentId: r.assessment_id,
        assessmentTitle: r.assessment_title,
        assessmentType: r.assessment_type,
        maxMarks: max,
        marksObtained: obtained,
        percentage,
        remarks: r.remarks,
        assessmentDate: r.assessment_date,
        courseId: r.course_id,
        courseCode: r.course_code,
        courseName: r.course_name,
      };
    });

    const overallPercentage =
      totalMaxMarks > 0
        ? Number(((totalMarksObtained / totalMaxMarks) * 100).toFixed(2))
        : 0.0;

    return {
      summary: {
        totalAssessments: records.length,
        totalMarksObtained: Number(totalMarksObtained.toFixed(2)),
        totalMaxMarks: Number(totalMaxMarks.toFixed(2)),
        overallPercentage,
      },
      records,
    };
  }
}

export const studentsService = new StudentsService();
