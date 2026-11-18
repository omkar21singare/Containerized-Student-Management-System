import { Router } from 'express';
import { studentsController } from './students.controller.js';
import { authenticate } from '../auth/auth.middleware.js';
import { authorize, requireSelfOrAdmin } from '../auth/role.middleware.js';
import { validateStudentId } from './students.validation.js';

const router = Router();

// --- 1. Authenticated Student Self-Service (/me) ---
// Note: /me routes are declared BEFORE /:id to prevent route parameter collision

router.get('/me', authenticate, authorize(['student']), (req, res, next) =>
  studentsController.getMe(req, res, next)
);

router.get('/me/courses', authenticate, authorize(['student']), (req, res, next) =>
  studentsController.getMyCourses(req, res, next)
);

router.get('/me/attendance', authenticate, authorize(['student']), (req, res, next) =>
  studentsController.getMyAttendance(req, res, next)
);

router.get('/me/marks', authenticate, authorize(['student']), (req, res, next) =>
  studentsController.getMyMarks(req, res, next)
);

// --- 2. ID-based Endpoints (Self Student or Admin) ---

router.get('/:id', authenticate, validateStudentId, requireSelfOrAdmin('id'), (req, res, next) =>
  studentsController.getStudentById(req, res, next)
);

router.get('/:id/courses', authenticate, validateStudentId, requireSelfOrAdmin('id'), (req, res, next) =>
  studentsController.getStudentCoursesById(req, res, next)
);

router.get('/:id/attendance', authenticate, validateStudentId, requireSelfOrAdmin('id'), (req, res, next) =>
  studentsController.getStudentAttendanceById(req, res, next)
);

router.get('/:id/marks', authenticate, validateStudentId, requireSelfOrAdmin('id'), (req, res, next) =>
  studentsController.getStudentMarksById(req, res, next)
);

export default router;
