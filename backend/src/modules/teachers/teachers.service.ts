import { RowDataPacket } from 'mysql2';
import { getDatabasePool } from '../../config/database.js';

export interface TeacherProfile {
  id: number;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  employeeId: string;
  department: string;
  designation: string;
  phone: string | null;
  qualification: string | null;
  specialization: string | null;
  joiningDate: string;
  isActive: boolean;
  createdAt: string;
}

export interface AssignedCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  description: string | null;
  department: string;
  semester: number;
  credits: number;
  academicYear: string;
  isActive: boolean;
  enrolledStudentsCount: number;
  totalSessionsHeld: number;
  totalAssessmentsCount: number;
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

interface AssignedCourseRow extends RowDataPacket {
  id: number;
  course_code: string;
  course_name: string;
  description: string | null;
  department: string;
  semester: number;
  credits: number;
  academic_year: string;
  is_active: number;
  enrolled_students_count: number;
  total_sessions_held: number;
  total_assessments_count: number;
}

export class TeachersService {
  /**
   * Helper to verify teacher exists
   */
  async ensureTeacherExists(teacherId: number): Promise<void> {
    const pool = getDatabasePool();
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM teachers WHERE id = ? LIMIT 1',
      [teacherId]
    );

    if (rows.length === 0) {
      const error: any = new Error(`Teacher with ID ${teacherId} not found.`);
      error.statusCode = 404;
      error.code = 'TEACHER_NOT_FOUND';
      throw error;
    }
  }

  /**
   * 1. Get full faculty profile by teacher ID
   */
  async getTeacherProfile(teacherId: number): Promise<TeacherProfile> {
    const pool = getDatabasePool();
    const [rows] = await pool.query<TeacherRow[]>(
      `SELECT 
        t.id,
        t.user_id,
        t.first_name,
        t.last_name,
        t.employee_id,
        t.department,
        t.designation,
        t.phone,
        t.qualification,
        t.specialization,
        DATE_FORMAT(t.joining_date, '%Y-%m-%d') AS joining_date,
        t.created_at,
        u.email,
        u.is_active
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      WHERE t.id = ?
      LIMIT 1`,
      [teacherId]
    );

    if (rows.length === 0) {
      const error: any = new Error(`Teacher with ID ${teacherId} not found.`);
      error.statusCode = 404;
      error.code = 'TEACHER_NOT_FOUND';
      throw error;
    }

    const row = rows[0];
    return {
      id: row.id,
      userId: row.user_id,
      email: row.email,
      firstName: row.first_name,
      lastName: row.last_name,
      employeeId: row.employee_id,
      department: row.department,
      designation: row.designation,
      phone: row.phone,
      qualification: row.qualification,
      specialization: row.specialization,
      joiningDate: row.joining_date,
      isActive: Boolean(row.is_active),
      createdAt: row.created_at,
    };
  }

  /**
   * 2. Get courses assigned to a teacher with enrolled student counts
   */
  async getAssignedCourses(teacherId: number): Promise<AssignedCourse[]> {
    await this.ensureTeacherExists(teacherId);

    const pool = getDatabasePool();
    const [rows] = await pool.query<AssignedCourseRow[]>(
      `SELECT 
        c.id,
        c.course_code,
        c.course_name,
        c.description,
        c.department,
        c.semester,
        c.credits,
        c.academic_year,
        c.is_active,
        (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status = 'enrolled') AS enrolled_students_count,
        (SELECT COUNT(*) FROM attendance_sessions s WHERE s.course_id = c.id) AS total_sessions_held,
        (SELECT COUNT(*) FROM assessments a WHERE a.course_id = c.id) AS total_assessments_count
      FROM courses c
      WHERE c.teacher_id = ?
      ORDER BY c.semester ASC, c.course_code ASC`,
      [teacherId]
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
      isActive: Boolean(r.is_active),
      enrolledStudentsCount: Number(r.enrolled_students_count),
      totalSessionsHeld: Number(r.total_sessions_held),
      totalAssessmentsCount: Number(r.total_assessments_count),
    }));
  }
}

export const teachersService = new TeachersService();
