import { Router } from 'express';
import { adminController } from './admin.controller.js';
import { authenticate } from '../auth/auth.middleware.js';
import { authorize } from '../auth/role.middleware.js';
import {
  validateAdminStudentId,
  validateAdminTeacherId,
  validateCourseParamId,
  validateEnrollmentId,
  validateCreateStudent,
  validateUpdateStudent,
  validateCreateTeacher,
  validateUpdateTeacher,
  validateStatusUpdate,
  validateCreateCourse,
  validateUpdateCourse,
  validateCreateEnrollment,
} from './admin.validation.js';

const router = Router();

// All admin routes require authentication + admin role
const adminOnly = [authenticate, authorize(['admin'])];

// ── Dashboard Stats ──────────────────────────────────────────────────────────
router.get('/stats', ...adminOnly, (req, res, next) => adminController.getStats(req, res, next));

// ── Admin Student Management ─────────────────────────────────────────────────
router.get('/students', ...adminOnly, (req, res, next) => adminController.listStudents(req, res, next));
router.post('/students', ...adminOnly, validateCreateStudent, (req, res, next) => adminController.createStudent(req, res, next));
router.get('/students/:id', ...adminOnly, validateAdminStudentId, (req, res, next) => adminController.getStudent(req, res, next));
router.put('/students/:id', ...adminOnly, validateAdminStudentId, validateUpdateStudent, (req, res, next) => adminController.updateStudent(req, res, next));
router.patch('/students/:id/status', ...adminOnly, validateAdminStudentId, validateStatusUpdate, (req, res, next) => adminController.setStudentStatus(req, res, next));

// ── Admin Teacher Management ─────────────────────────────────────────────────
router.get('/teachers', ...adminOnly, (req, res, next) => adminController.listTeachers(req, res, next));
router.post('/teachers', ...adminOnly, validateCreateTeacher, (req, res, next) => adminController.createTeacher(req, res, next));
router.get('/teachers/:id', ...adminOnly, validateAdminTeacherId, (req, res, next) => adminController.getTeacher(req, res, next));
router.put('/teachers/:id', ...adminOnly, validateAdminTeacherId, validateUpdateTeacher, (req, res, next) => adminController.updateTeacher(req, res, next));
router.patch('/teachers/:id/status', ...adminOnly, validateAdminTeacherId, validateStatusUpdate, (req, res, next) => adminController.setTeacherStatus(req, res, next));

export default router;
