import { Request, Response, NextFunction } from 'express';
import { studentsService } from './students.service.js';

export class StudentsController {
  /**
   * Helper to retrieve student ID for /me routes
   */
  private getStudentProfileId(req: Request): number {
    if (req.user?.role !== 'student' || !req.user?.profileId) {
      const error: any = new Error('Access denied. User is not registered as a student.');
      error.statusCode = 403;
      error.code = 'NOT_A_STUDENT';
      throw error;
    }
    return req.user.profileId;
  }

  // --- Authenticated Student Self-Service (/me) ---

  async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const studentId = this.getStudentProfileId(req);
      const profile = await studentsService.getStudentProfile(studentId);
      res.json({
        success: true,
        data: profile,
      });
    } catch (error) {
      next(error);
    }
  }

  async getMyCourses(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const studentId = this.getStudentProfileId(req);
      const courses = await studentsService.getStudentCourses(studentId);
      res.json({
        success: true,
        count: courses.length,
        data: courses,
      });
    } catch (error) {
      next(error);
    }
  }

  async getMyAttendance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const studentId = this.getStudentProfileId(req);
      const attendance = await studentsService.getStudentAttendance(studentId);
      res.json({
        success: true,
        data: attendance,
      });
    } catch (error) {
      next(error);
    }
  }

  async getMyMarks(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const studentId = this.getStudentProfileId(req);
      const marks = await studentsService.getStudentMarks(studentId);
      res.json({
        success: true,
        data: marks,
      });
    } catch (error) {
      next(error);
    }
  }

  // --- Param-based (/ :id ) Endpoints (Student Self or Admin) ---

  async getStudentById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const profile = await studentsService.getStudentProfile(id);
      res.json({
        success: true,
        data: profile,
      });
    } catch (error) {
      next(error);
    }
  }

  async getStudentCoursesById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const courses = await studentsService.getStudentCourses(id);
      res.json({
        success: true,
        count: courses.length,
        data: courses,
      });
    } catch (error) {
      next(error);
    }
  }

  async getStudentAttendanceById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const attendance = await studentsService.getStudentAttendance(id);
      res.json({
        success: true,
        data: attendance,
      });
    } catch (error) {
      next(error);
    }
  }

  async getStudentMarksById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const marks = await studentsService.getStudentMarks(id);
      res.json({
        success: true,
        data: marks,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const studentsController = new StudentsController();
