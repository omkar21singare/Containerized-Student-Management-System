import { Router } from 'express';
import { assessmentsController } from './assessments.controller.js';
import { authenticate } from '../auth/auth.middleware.js';
import { requireAssessmentTeacherOrAdmin } from '../../middleware/courseAuth.middleware.js';
import {
  validateAssessmentId,
  validateMarksEntryInput,
} from './assessments.validation.js';

const router = Router();

// --- 1. Assessment Marks Recording (Assigned Course Teacher or Admin) ---
router.post(
  '/:assessmentId/marks',
  authenticate,
  validateAssessmentId,
  requireAssessmentTeacherOrAdmin('assessmentId'),
  validateMarksEntryInput,
  (req, res, next) => assessmentsController.recordMarks(req, res, next)
);

// --- 2. Assessment Marks Inspection (Assigned Course Teacher or Admin) ---
router.get(
  '/:assessmentId/marks',
  authenticate,
  validateAssessmentId,
  requireAssessmentTeacherOrAdmin('assessmentId'),
  (req, res, next) => assessmentsController.getMarks(req, res, next)
);

export default router;
