import { Router } from 'express';
import { teachersController } from './teachers.controller.js';
import { authenticate } from '../auth/auth.middleware.js';
import { authorize, requireSelfOrAdmin } from '../auth/role.middleware.js';
import { validateTeacherId } from './teachers.validation.js';

const router = Router();

// --- 1. Authenticated Faculty Self-Service (/me) ---
router.get('/me', authenticate, authorize(['teacher']), (req, res, next) =>
  teachersController.getMe(req, res, next)
);

router.get('/me/courses', authenticate, authorize(['teacher']), (req, res, next) =>
  teachersController.getMyCourses(req, res, next)
);

// --- 2. ID-based Endpoints (Self Faculty or Admin) ---
router.get('/:id', authenticate, validateTeacherId, requireSelfOrAdmin('id'), (req, res, next) =>
  teachersController.getTeacherById(req, res, next)
);

router.get('/:id/courses', authenticate, validateTeacherId, requireSelfOrAdmin('id'), (req, res, next) =>
  teachersController.getTeacherCoursesById(req, res, next)
);

export default router;
