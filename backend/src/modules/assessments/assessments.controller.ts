import { Request, Response, NextFunction } from 'express';
import { assessmentsService } from './assessments.service.js';

export class AssessmentsController {
  async recordMarks(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const assessmentId = parseInt(req.params.assessmentId, 10);
      const { records } = req.body;

      const result = await assessmentsService.recordAssessmentMarks(assessmentId, records);
      res.json({
        success: true,
        message: result.message,
        count: result.count,
      });
    } catch (error) {
      next(error);
    }
  }

  async getMarks(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const assessmentId = parseInt(req.params.assessmentId, 10);
      const result = await assessmentsService.getAssessmentMarks(assessmentId);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const assessmentsController = new AssessmentsController();
