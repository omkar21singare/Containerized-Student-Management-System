import { Request, Response, NextFunction } from 'express';
import { adminService } from './admin.service.js';

export class AdminController {

  // ── Dashboard ─────────────────────────────────────────────────────────────

  async getStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const stats = await adminService.getDashboardStats();
      res.json({ success: true, data: stats });
    } catch (err) {
      next(err);
    }
  }

  // ── Students ──────────────────────────────────────────────────────────────

  async listStudents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? '20'), 10) || 20));
      const search = req.query.search ? String(req.query.search) : undefined;
      const department = req.query.department ? String(req.query.department) : undefined;

      const result = await adminService.listStudents({ page, limit, search, department });
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  async getStudent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const studentId = parseInt(req.params.id, 10);
      const student = await adminService.getStudentById(studentId);
      res.json({ success: true, data: student });
    } catch (err) {
      next(err);
    }
  }

  async createStudent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const student = await adminService.createStudent({
        email: req.body.email,
        password: req.body.password,
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        enrollmentNumber: req.body.enrollmentNumber,
        department: req.body.department,
        semester: parseInt(req.body.semester, 10),
        admissionDate: req.body.admissionDate,
        dateOfBirth: req.body.dateOfBirth ?? null,
        gender: req.body.gender ?? null,
        phone: req.body.phone ?? null,
        address: req.body.address ?? null,
      });
      res.status(201).json({ success: true, data: student });
    } catch (err) {
      next(err);
    }
  }

  async updateStudent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const studentId = parseInt(req.params.id, 10);
      const student = await adminService.updateStudent(studentId, {
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        department: req.body.department,
        semester: req.body.semester !== undefined ? parseInt(req.body.semester, 10) : undefined,
        phone: req.body.phone,
        address: req.body.address,
        gender: req.body.gender,
        dateOfBirth: req.body.dateOfBirth,
      });
      res.json({ success: true, data: student });
    } catch (err) {
      next(err);
    }
  }

  async setStudentStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const studentId = parseInt(req.params.id, 10);
      const student = await adminService.getStudentById(studentId);
      await adminService.setUserActiveStatus(student.userId, req.body.isActive);
      const updated = await adminService.getStudentById(studentId);
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }

  // ── Teachers ──────────────────────────────────────────────────────────────

  async listTeachers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? '20'), 10) || 20));
      const search = req.query.search ? String(req.query.search) : undefined;
      const department = req.query.department ? String(req.query.department) : undefined;

      const result = await adminService.listTeachers({ page, limit, search, department });
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  async getTeacher(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const teacherId = parseInt(req.params.id, 10);
      const teacher = await adminService.getTeacherById(teacherId);
      res.json({ success: true, data: teacher });
    } catch (err) {
      next(err);
    }
  }

  async createTeacher(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const teacher = await adminService.createTeacher({
        email: req.body.email,
        password: req.body.password,
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        employeeId: req.body.employeeId,
        department: req.body.department,
        joiningDate: req.body.joiningDate,
        designation: req.body.designation,
        phone: req.body.phone ?? null,
        qualification: req.body.qualification ?? null,
        specialization: req.body.specialization ?? null,
      });
      res.status(201).json({ success: true, data: teacher });
    } catch (err) {
      next(err);
    }
  }

  async updateTeacher(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const teacherId = parseInt(req.params.id, 10);
      const teacher = await adminService.updateTeacher(teacherId, {
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        department: req.body.department,
        designation: req.body.designation,
        phone: req.body.phone,
        qualification: req.body.qualification,
        specialization: req.body.specialization,
      });
      res.json({ success: true, data: teacher });
    } catch (err) {
      next(err);
    }
  }

  async setTeacherStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const teacherId = parseInt(req.params.id, 10);
      const teacher = await adminService.getTeacherById(teacherId);
      await adminService.setUserActiveStatus(teacher.userId, req.body.isActive);
      const updated = await adminService.getTeacherById(teacherId);
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }

  // ── Courses ───────────────────────────────────────────────────────────────

  async listCourses(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? '20'), 10) || 20));
      const department = req.query.department ? String(req.query.department) : undefined;
      const semester = req.query.semester ? parseInt(String(req.query.semester), 10) : undefined;
      const isActiveQuery = req.query.isActive;
      const isActive =
        isActiveQuery === 'true' ? true : isActiveQuery === 'false' ? false : undefined;

      const result = await adminService.listCourses({ page, limit, department, semester, isActive });
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  async getCourse(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const courseId = parseInt(req.params.id, 10);
      const course = await adminService.getCourseById(courseId);
      res.json({ success: true, data: course });
    } catch (err) {
      next(err);
    }
  }

  async createCourse(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const course = await adminService.createCourse({
        courseCode: req.body.courseCode,
        courseName: req.body.courseName,
        department: req.body.department,
        semester: parseInt(req.body.semester, 10),
        credits: req.body.credits !== undefined ? parseInt(req.body.credits, 10) : undefined,
        description: req.body.description ?? null,
        teacherId: req.body.teacherId ?? null,
        academicYear: req.body.academicYear,
      });
      res.status(201).json({ success: true, data: course });
    } catch (err) {
      next(err);
    }
  }

  async updateCourse(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const courseId = parseInt(req.params.id, 10);
      const course = await adminService.updateCourse(courseId, {
        courseName: req.body.courseName,
        description: req.body.description,
        department: req.body.department,
        semester: req.body.semester !== undefined ? parseInt(req.body.semester, 10) : undefined,
        credits: req.body.credits !== undefined ? parseInt(req.body.credits, 10) : undefined,
        teacherId: req.body.teacherId,
        academicYear: req.body.academicYear,
        isActive: req.body.isActive,
      });
      res.json({ success: true, data: course });
    } catch (err) {
      next(err);
    }
  }

  // ── Enrollments ───────────────────────────────────────────────────────────

  async listEnrollments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? '20'), 10) || 20));
      const studentId = req.query.studentId ? parseInt(String(req.query.studentId), 10) : undefined;
      const courseId = req.query.courseId ? parseInt(String(req.query.courseId), 10) : undefined;
      const status = req.query.status ? String(req.query.status) : undefined;

      const result = await adminService.listEnrollments({ page, limit, studentId, courseId, status });
      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  async createEnrollment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const enrollment = await adminService.createEnrollment({
        studentId: req.body.studentId,
        courseId: req.body.courseId,
      });
      res.status(201).json({ success: true, data: enrollment });
    } catch (err) {
      next(err);
    }
  }

  async deleteEnrollment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const enrollmentId = parseInt(req.params.id, 10);
      const result = await adminService.deleteEnrollment(enrollmentId);
      res.json({ success: true, data: result, message: 'Enrollment dropped successfully. Academic history preserved.' });
    } catch (err) {
      next(err);
    }
  }
}

export const adminController = new AdminController();
