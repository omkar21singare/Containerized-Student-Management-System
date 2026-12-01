import { Router } from 'express';
import { coursesController } from './courses.controller.js';
import { authenticate } from '../auth/auth.middleware.js';
import { requireCourseTeacherOrAdmin } from '../../middleware/courseAuth.middleware.js';
import {
  validateCourseId,
  validateAttendanceInput,
  validateAssessmentInput,
} from './courses.validation.js';

const router = Router();

// --- 1. Enrolled Student Roster (Assigned Teacher or Admin) ---
router.get(
  '/:courseId/students',
  authenticate,
  validateCourseId,
  requireCourseTeacherOrAdmin('courseId'),
  (req, res, next) => coursesController.getStudents(req, res, next)
);

// --- 2. Class Attendance Management (Assigned Teacher or Admin) ---
router.post(
  '/:courseId/attendance',
  authenticate,
  validateCourseId,
  requireCourseTeacherOrAdmin('courseId'),
  validateAttendanceInput,
  (req, res, next) => coursesController.recordAttendance(req, res, next)
);

router.get(
  '/:courseId/attendance',
  authenticate,
  validateCourseId,
  requireCourseTeacherOrAdmin('courseId'),
  (req, res, next) => coursesController.getAttendance(req, res, next)
);

// --- 3. Course Assessments (Assigned Teacher or Admin) ---
router.post(
  '/:courseId/assessments',
  authenticate,
  validateCourseId,
  requireCourseTeacherOrAdmin('courseId'),
  validateAssessmentInput,
  (req, res, next) => coursesController.createAssessment(req, res, next)
);

router.get(
  '/:courseId/assessments',
  authenticate,
  validateCourseId,
  requireCourseTeacherOrAdmin('courseId'),
  (req, res, next) => coursesController.getAssessments(req, res, next)
);

export default router;
