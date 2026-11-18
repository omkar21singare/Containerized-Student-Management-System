import { Request, Response, NextFunction } from 'express';
import { teachersService } from './teachers.service.js';

export class TeachersController {
  private getTeacherProfileId(req: Request): number {
    if (req.user?.role !== 'teacher' || !req.user?.profileId) {
      const error: any = new Error('Access denied. User is not registered as a faculty teacher.');
      error.statusCode = 403;
      error.code = 'NOT_A_TEACHER';
      throw error;
    }
    return req.user.profileId;
  }

  // --- Authenticated Faculty Self-Service (/me) ---

  async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const teacherId = this.getTeacherProfileId(req);
      const profile = await teachersService.getTeacherProfile(teacherId);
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
      const teacherId = this.getTeacherProfileId(req);
      const courses = await teachersService.getAssignedCourses(teacherId);
      res.json({
        success: true,
        count: courses.length,
        data: courses,
      });
    } catch (error) {
      next(error);
    }
  }

  // --- ID-based Faculty Inspection (/ :id ) ---

  async getTeacherById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const profile = await teachersService.getTeacherProfile(id);
      res.json({
        success: true,
        data: profile,
      });
    } catch (error) {
      next(error);
    }
  }

  async getTeacherCoursesById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const courses = await teachersService.getAssignedCourses(id);
      res.json({
        success: true,
        count: courses.length,
        data: courses,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const teachersController = new TeachersController();
