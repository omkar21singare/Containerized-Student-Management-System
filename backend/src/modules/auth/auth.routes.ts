import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authController } from './auth.controller.js';
import { authenticate } from './auth.middleware.js';
import { authorize, requireSelfOrAdmin } from './role.middleware.js';

const router = Router();

// Rate limiter for login endpoint (protect against brute force attacks)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 15 : 100, // 15 in prod, 100 in dev/test
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many login attempts from this IP. Please try again after 15 minutes.',
    },
  },
});

// Authentication Routes
router.post('/login', loginLimiter, (req, res, next) => authController.login(req, res, next));
router.post('/logout', (req, res) => authController.logout(req, res));
router.get('/me', authenticate, (req, res, next) => authController.getMe(req, res, next));

// Role-Based Authorization Verification Routes (tested in Phase 2)
router.get('/verify/student', authenticate, authorize(['student']), (req, res) => {
  res.json({
    success: true,
    message: 'Authorized: Access granted to Student portal',
    user: req.user,
  });
});

router.get('/verify/teacher', authenticate, authorize(['teacher']), (req, res) => {
  res.json({
    success: true,
    message: 'Authorized: Access granted to Faculty portal',
    user: req.user,
  });
});

router.get('/verify/admin', authenticate, authorize(['admin']), (req, res) => {
  res.json({
    success: true,
    message: 'Authorized: Access granted to Administration console',
    user: req.user,
  });
});

// Ownership Verification Route: Ensure student cannot access other student IDs
router.get('/verify/student-record/:id', authenticate, requireSelfOrAdmin('id'), (req, res) => {
  res.json({
    success: true,
    message: `Authorized: Access granted to student record #${req.params.id}`,
    user: req.user,
  });
});

export default router;
