import { Router } from 'express';
import { adminController } from '../admin/admin.controller.js';
import { authenticate } from '../auth/auth.middleware.js';
import { authorize } from '../auth/role.middleware.js';
import { validateCreateEnrollment, validateEnrollmentId } from '../admin/admin.validation.js';

const router = Router();

// GET /api/v1/enrollments — admin only (list with filters)
router.get('/', authenticate, authorize(['admin']), (req, res, next) =>
  adminController.listEnrollments(req, res, next)
);

// POST /api/v1/enrollments — admin only
router.post('/', authenticate, authorize(['admin']), validateCreateEnrollment, (req, res, next) =>
  adminController.createEnrollment(req, res, next)
);

// DELETE /api/v1/enrollments/:id — admin only (soft-drops: marks as 'dropped')
router.delete('/:id', authenticate, authorize(['admin']), validateEnrollmentId, (req, res, next) =>
  adminController.deleteEnrollment(req, res, next)
);

export default router;
