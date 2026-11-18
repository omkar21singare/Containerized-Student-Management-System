import { Request, Response, NextFunction } from 'express';
import { RowDataPacket } from 'mysql2';
import { getDatabasePool } from '../config/database.js';

interface CourseTeacherRow extends RowDataPacket {
  id: number;
  teacher_id: number | null;
}

interface AssessmentTeacherRow extends RowDataPacket {
  id: number;
  course_id: number;
  teacher_id: number | null;
}

/**
 * Authorization Guard: Ensures the authenticated user is either the assigned
 * course instructor or a system administrator.
 * Client-supplied teacher IDs are strictly ignored; req.user.profileId is used.
 */
export function requireCourseTeacherOrAdmin(courseIdParam: string = 'courseId') {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication token required.',
          },
        });
        return;
      }

      // Admins have universal management rights
      if (req.user.role === 'admin') {
        next();
        return;
      }

      // Only teachers and admins are eligible
      if (req.user.role !== 'teacher') {
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Access denied: Requires teacher or admin privileges.',
          },
        });
        return;
      }

      const courseId = parseInt(req.params[courseIdParam], 10);
      if (isNaN(courseId) || courseId <= 0 || !Number.isInteger(Number(req.params[courseIdParam]))) {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ID',
            message: 'Course ID must be a valid positive integer.',
          },
        });
        return;
      }

      const pool = getDatabasePool();
      const [rows] = await pool.query<CourseTeacherRow[]>(
        'SELECT id, teacher_id FROM courses WHERE id = ? LIMIT 1',
        [courseId]
      );

      if (rows.length === 0) {
        res.status(404).json({
          success: false,
          error: {
            code: 'COURSE_NOT_FOUND',
            message: `Course with ID ${courseId} not found.`,
          },
        });
        return;
      }

      const course = rows[0];
      if (course.teacher_id !== req.user.profileId) {
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Access denied: You are not the assigned instructor for this course.',
          },
        });
        return;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Authorization Guard: Ensures the authenticated user is the assigned instructor
 * for the course to which the requested assessment belongs, or an admin.
 */
export function requireAssessmentTeacherOrAdmin(assessmentIdParam: string = 'assessmentId') {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication token required.',
          },
        });
        return;
      }

      if (req.user.role === 'admin') {
        next();
        return;
      }

      if (req.user.role !== 'teacher') {
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Access denied: Requires teacher or admin privileges.',
          },
        });
        return;
      }

      const assessmentId = parseInt(req.params[assessmentIdParam], 10);
      if (
        isNaN(assessmentId) ||
        assessmentId <= 0 ||
        !Number.isInteger(Number(req.params[assessmentIdParam]))
      ) {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_ID',
            message: 'Assessment ID must be a valid positive integer.',
          },
        });
        return;
      }

      const pool = getDatabasePool();
      const [rows] = await pool.query<AssessmentTeacherRow[]>(
        `SELECT a.id, a.course_id, c.teacher_id
         FROM assessments a
         JOIN courses c ON a.course_id = c.id
         WHERE a.id = ? LIMIT 1`,
        [assessmentId]
      );

      if (rows.length === 0) {
        res.status(404).json({
          success: false,
          error: {
            code: 'ASSESSMENT_NOT_FOUND',
            message: `Assessment with ID ${assessmentId} not found.`,
          },
        });
        return;
      }

      const assessment = rows[0];
      if (assessment.teacher_id !== req.user.profileId) {
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message:
              'Access denied: You are not the assigned instructor for the course of this assessment.',
          },
        });
        return;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
