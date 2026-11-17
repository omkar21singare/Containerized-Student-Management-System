import { Router } from 'express';
import healthRoutes from '../modules/health/health.routes.js';

const apiRouter = Router();

// Health endpoint: /api/v1/health
apiRouter.use('/health', healthRoutes);

// Root API v1 welcome
apiRouter.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'Student Management System API v1',
    endpoints: {
      health: '/api/v1/health',
      auth: '/api/v1/auth (Phase 2)',
      students: '/api/v1/students (Phase 3)',
      teachers: '/api/v1/teachers (Phase 3)',
      courses: '/api/v1/courses (Phase 3)',
      attendance: '/api/v1/attendance (Phase 3)',
      assessments: '/api/v1/assessments (Phase 3)',
      notices: '/api/v1/notices (Phase 3)',
    },
  });
});

export default apiRouter;
