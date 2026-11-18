import { Router } from 'express';
import healthRoutes from '../modules/health/health.routes.js';
import authRoutes from '../modules/auth/auth.routes.js';
import studentRoutes from '../modules/students/students.routes.js';
import teacherRoutes from '../modules/teachers/teachers.routes.js';
import courseRoutes from '../modules/courses/courses.routes.js';
import assessmentRoutes from '../modules/assessments/assessments.routes.js';
import adminRoutes from '../modules/admin/admin.routes.js';
import coursesCatalogRoutes from '../modules/admin/courses-catalog.routes.js';
import enrollmentsRoutes from '../modules/admin/enrollments.routes.js';
import noticeRoutes from '../modules/notices/notices.routes.js';

const apiRouter = Router();

// Health endpoint: /api/v1/health
apiRouter.use('/health', healthRoutes);

// Authentication & RBAC: /api/v1/auth
apiRouter.use('/auth', authRoutes);

// Student Module: /api/v1/students (Milestone 3.1)
apiRouter.use('/students', studentRoutes);

// Teacher Module: /api/v1/teachers (Milestone 3.2)
apiRouter.use('/teachers', teacherRoutes);

// Course Catalog (GET/POST/PUT /api/v1/courses, GET /api/v1/courses/:id) — Milestone 3.3
// Registered BEFORE the instructional courses router so /:id doesn't swallow /:courseId sub-routes
apiRouter.use('/courses', coursesCatalogRoutes);

// Courses & Class Instruction: /api/v1/courses/:courseId/* (Milestone 3.2)
apiRouter.use('/courses', courseRoutes);

// Assessment Scoring: /api/v1/assessments (Milestone 3.2)
apiRouter.use('/assessments', assessmentRoutes);

// Admin Module: /api/v1/admin (Milestone 3.3)
apiRouter.use('/admin', adminRoutes);

// Enrollment Management: /api/v1/enrollments (Milestone 3.3)
apiRouter.use('/enrollments', enrollmentsRoutes);

// Campus Notices Module: /api/v1/notices (Milestone 3.4)
apiRouter.use('/notices', noticeRoutes);

// Root API v1 welcome & discovery
apiRouter.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'Student Management System API v1',
    endpoints: {
      health: '/api/v1/health',
      auth: {
        login: 'POST /api/v1/auth/login',
        logout: 'POST /api/v1/auth/logout',
        me: 'GET /api/v1/auth/me',
      },
      students: {
        profile: 'GET /api/v1/students/me (or /api/v1/students/:id)',
        courses: 'GET /api/v1/students/me/courses (or /api/v1/students/:id/courses)',
        attendance: 'GET /api/v1/students/me/attendance (or /api/v1/students/:id/attendance)',
        marks: 'GET /api/v1/students/me/marks (or /api/v1/students/:id/marks)',
      },
      teachers: {
        profile: 'GET /api/v1/teachers/me (or /api/v1/teachers/:id)',
        courses: 'GET /api/v1/teachers/me/courses (or /api/v1/teachers/:id/courses)',
      },
      courses: {
        catalog: 'GET /api/v1/courses',
        detail: 'GET /api/v1/courses/:id',
        create: 'POST /api/v1/courses (admin)',
        update: 'PUT /api/v1/courses/:id (admin)',
        students: 'GET /api/v1/courses/:courseId/students',
        attendance: 'GET & POST /api/v1/courses/:courseId/attendance',
        assessments: 'GET & POST /api/v1/courses/:courseId/assessments',
      },
      assessments: {
        marks: 'GET & POST /api/v1/assessments/:assessmentId/marks',
      },
      admin: {
        stats: 'GET /api/v1/admin/stats',
        students: 'GET POST /api/v1/admin/students | GET PUT PATCH /api/v1/admin/students/:id',
        teachers: 'GET POST /api/v1/admin/teachers | GET PUT PATCH /api/v1/admin/teachers/:id',
      },
      enrollments: {
        list: 'GET /api/v1/enrollments',
        create: 'POST /api/v1/enrollments',
        delete: 'DELETE /api/v1/enrollments/:id',
      },
      notices: {
        list: 'GET /api/v1/notices',
        detail: 'GET /api/v1/notices/:id',
        create: 'POST /api/v1/notices (admin, teacher)',
        update: 'PUT /api/v1/notices/:id (author, admin)',
        delete: 'DELETE /api/v1/notices/:id (author, admin)',
      },
    },
  });
});

export default apiRouter;
