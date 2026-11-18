import { RowDataPacket } from 'mysql2';
import { getDatabasePool } from '../../config/database.js';

export interface MarkEntryItem {
  studentId: number;
  marksObtained: number;
  remarks?: string;
}

export interface StudentMarkDetail {
  markId: number;
  studentId: number;
  studentName: string;
  enrollmentNumber: string;
  department: string;
  marksObtained: number;
  maxMarks: number;
  percentage: number;
  remarks: string | null;
  updatedAt: string;
}

export interface AssessmentMarksResult {
  assessmentId: number;
  courseId: number;
  title: string;
  maxMarks: number;
  totalStudentsRecorded: number;
  records: StudentMarkDetail[];
}

export class AssessmentsService {
  /**
   * 1. Record and update marks for students on an assessment
   */
  async recordAssessmentMarks(
    assessmentId: number,
    records: MarkEntryItem[]
  ): Promise<{ message: string; count: number }> {
    const pool = getDatabasePool();

    // 1. Fetch assessment details
    const [assessmentRows] = await pool.query<RowDataPacket[]>(
      'SELECT id, course_id, title, max_marks FROM assessments WHERE id = ? LIMIT 1',
      [assessmentId]
    );

    if (assessmentRows.length === 0) {
      const error: any = new Error(`Assessment with ID ${assessmentId} not found.`);
      error.statusCode = 404;
      error.code = 'ASSESSMENT_NOT_FOUND';
      throw error;
    }

    const assessment = assessmentRows[0];
    const maxMarks = parseFloat(String(assessment.max_marks));

    // 2. Validate maximum marks ceiling
    for (const rec of records) {
      if (rec.marksObtained > maxMarks) {
        const error: any = new Error(
          `Marks obtained (${rec.marksObtained}) cannot exceed maximum marks (${maxMarks}) for student ${rec.studentId}.`
        );
        error.statusCode = 400;
        error.code = 'INVALID_MARKS';
        throw error;
      }
    }

    // 3. Validate student enrollment in assessment's course
    const [enrolledRows] = await pool.query<RowDataPacket[]>(
      'SELECT student_id FROM enrollments WHERE course_id = ? AND status = "enrolled"',
      [assessment.course_id]
    );

    const enrolledStudentIds = new Set<number>(enrolledRows.map((r) => r.student_id));

    for (const rec of records) {
      if (!enrolledStudentIds.has(rec.studentId)) {
        const error: any = new Error(
          `Student with ID ${rec.studentId} is not enrolled in course ${assessment.course_id}.`
        );
        error.statusCode = 400;
        error.code = 'STUDENT_NOT_ENROLLED';
        throw error;
      }
    }

    // 4. Atomic transaction with ON DUPLICATE KEY UPDATE
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      for (const rec of records) {
        await connection.query(
          `INSERT INTO marks (assessment_id, student_id, marks_obtained, remarks)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE marks_obtained = VALUES(marks_obtained), remarks = VALUES(remarks)`,
          [assessmentId, rec.studentId, rec.marksObtained, rec.remarks || null]
        );
      }

      await connection.commit();

      return {
        message: 'Marks recorded and updated successfully.',
        count: records.length,
      };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  /**
   * 2. Get marks list for an assessment
   */
  async getAssessmentMarks(assessmentId: number): Promise<AssessmentMarksResult> {
    const pool = getDatabasePool();

    const [assessmentRows] = await pool.query<RowDataPacket[]>(
      'SELECT id, course_id, title, max_marks FROM assessments WHERE id = ? LIMIT 1',
      [assessmentId]
    );

    if (assessmentRows.length === 0) {
      const error: any = new Error(`Assessment with ID ${assessmentId} not found.`);
      error.statusCode = 404;
      error.code = 'ASSESSMENT_NOT_FOUND';
      throw error;
    }

    const assessment = assessmentRows[0];
    const maxMarks = parseFloat(String(assessment.max_marks));

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT 
        m.id AS mark_id,
        m.student_id,
        m.marks_obtained,
        m.remarks,
        m.updated_at,
        s.first_name,
        s.last_name,
        s.enrollment_number,
        s.department
      FROM marks m
      JOIN students s ON m.student_id = s.id
      WHERE m.assessment_id = ?
      ORDER BY s.last_name ASC, s.first_name ASC`,
      [assessmentId]
    );

    const records: StudentMarkDetail[] = rows.map((r) => {
      const obtained = parseFloat(String(r.marks_obtained));
      const percentage = maxMarks > 0 ? Number(((obtained / maxMarks) * 100).toFixed(2)) : 0.0;

      return {
        markId: r.mark_id,
        studentId: r.student_id,
        studentName: `${r.first_name} ${r.last_name}`.trim(),
        enrollmentNumber: r.enrollment_number,
        department: r.department,
        marksObtained: obtained,
        maxMarks,
        percentage,
        remarks: r.remarks,
        updatedAt: r.updated_at,
      };
    });

    return {
      assessmentId: assessment.id,
      courseId: assessment.course_id,
      title: assessment.title,
      maxMarks,
      totalStudentsRecorded: records.length,
      records,
    };
  }
}

export const assessmentsService = new AssessmentsService();
