import { Request, Response, NextFunction } from 'express';
import { coursesService } from './courses.service.js';

export class CoursesController {
  async getStudents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const courseId = parseInt(req.params.courseId, 10);
      const students = await coursesService.getCourseEnrolledStudents(courseId);
      res.json({
        success: true,
        count: students.length,
        data: students,
      });
    } catch (error) {
      next(error);
    }
  }

  async recordAttendance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const courseId = parseInt(req.params.courseId, 10);
      const { sessionDate, records } = req.body;
      const createdByUserId = req.user!.sub;

      const result = await coursesService.createAttendanceSession(
        courseId,
        sessionDate,
        records,
        createdByUserId
      );

      res.status(201).json({
        success: true,
        message: 'Attendance session created and records saved successfully.',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAttendance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const courseId = parseInt(req.params.courseId, 10);
      const history = await coursesService.getCourseAttendance(courseId);
      res.json({
        success: true,
        count: history.length,
        data: history,
      });
    } catch (error) {
      next(error);
    }
  }

  async createAssessment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const courseId = parseInt(req.params.courseId, 10);
      const { title, type, maxMarks, assessmentDate } = req.body;
      const createdByUserId = req.user!.sub;

      const assessment = await coursesService.createCourseAssessment(
        courseId,
        { title, type, maxMarks: parseFloat(maxMarks), assessmentDate },
        createdByUserId
      );

      res.status(201).json({
        success: true,
        message: 'Assessment created successfully.',
        data: assessment,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAssessments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const courseId = parseInt(req.params.courseId, 10);
      const assessments = await coursesService.getCourseAssessments(courseId);
      res.json({
        success: true,
        count: assessments.length,
        data: assessments,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const coursesController = new CoursesController();
