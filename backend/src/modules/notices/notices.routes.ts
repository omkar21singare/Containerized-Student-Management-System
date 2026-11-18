import { Router } from 'express';
import { noticesController } from './notices.controller.js';
import { authenticate } from '../auth/auth.middleware.js';
import {
  validateNoticeId,
  validateCreateNotice,
  validateUpdateNotice,
} from './notices.validation.js';

const router = Router();

// ── Notices Endpoints ────────────────────────────────────────────────────────

// 1. GET /api/v1/notices — List notices visible to user role
router.get('/', authenticate, (req, res, next) => noticesController.listNotices(req, res, next));

// 2. GET /api/v1/notices/:id — Get notice details with visibility check
router.get('/:id', authenticate, validateNoticeId, (req, res, next) =>
  noticesController.getNotice(req, res, next)
);

// 3. POST /api/v1/notices — Create notice (Admin/Teacher only)
router.post('/', authenticate, validateCreateNotice, (req, res, next) =>
  noticesController.createNotice(req, res, next)
);

// 4. PUT /api/v1/notices/:id — Update notice (Author or Admin only)
router.put('/:id', authenticate, validateNoticeId, validateUpdateNotice, (req, res, next) =>
  noticesController.updateNotice(req, res, next)
);

// 5. DELETE /api/v1/notices/:id — Delete notice (Author or Admin only)
router.delete('/:id', authenticate, validateNoticeId, (req, res, next) =>
  noticesController.deleteNotice(req, res, next)
);

export default router;
