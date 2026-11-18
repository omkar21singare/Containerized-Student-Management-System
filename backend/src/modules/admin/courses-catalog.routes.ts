import { Router } from 'express';
import { adminController } from '../admin/admin.controller.js';
import { authenticate } from '../auth/auth.middleware.js';
import { authorize } from '../auth/role.middleware.js';
import {
  validateCourseParamId,
  validateCreateCourse,
  validateUpdateCourse,
  validateCreateEnrollment,
  validateEnrollmentId,
} from '../admin/admin.validation.js';

const router = Router();

// ── Course Catalog ───────────────────────────────────────────────────────────
// GET /api/v1/courses — any authenticated user may list courses
router.get('/', authenticate, (req, res, next) => adminController.listCourses(req, res, next));

// GET /api/v1/courses/:id — any authenticated user
router.get('/:id', authenticate, validateCourseParamId, (req, res, next) => adminController.getCourse(req, res, next));

// POST /api/v1/courses — admin only
router.post('/', authenticate, authorize(['admin']), validateCreateCourse, (req, res, next) => adminController.createCourse(req, res, next));

// PUT /api/v1/courses/:id — admin only
router.put('/:id', authenticate, authorize(['admin']), validateCourseParamId, validateUpdateCourse, (req, res, next) => adminController.updateCourse(req, res, next));

export default router;
