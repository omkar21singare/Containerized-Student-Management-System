import { Request, Response, NextFunction } from 'express';

export function validateAssessmentId(req: Request, res: Response, next: NextFunction): void {
  const assessmentId = parseInt(req.params.assessmentId, 10);

  if (
    isNaN(assessmentId) ||
    assessmentId <= 0 ||
    !Number.isInteger(Number(req.params.assessmentId))
  ) {
    res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_ID',
        message: 'Assessment ID must be a valid positive integer.',
      },
    });
    return;
  }

  next();
}

export function validateMarksEntryInput(req: Request, res: Response, next: NextFunction): void {
  const { records } = req.body;

  if (!Array.isArray(records) || records.length === 0) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Field "records" must be a non-empty array of marks items.',
      },
    });
    return;
  }

  const studentIds = new Set<number>();

  for (const item of records) {
    if (!item.studentId || typeof item.studentId !== 'number' || item.studentId <= 0) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Each marks record must have a valid positive numeric studentId.',
        },
      });
      return;
    }

    if (item.marksObtained === undefined || typeof item.marksObtained !== 'number') {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Field "marksObtained" is required and must be a number.',
        },
      });
      return;
    }

    if (item.marksObtained < 0) {
      res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_MARKS',
          message: `Marks obtained (${item.marksObtained}) cannot be negative.`,
        },
      });
      return;
    }

    if (studentIds.has(item.studentId)) {
      res.status(400).json({
        success: false,
        error: {
          code: 'DUPLICATE_STUDENT_IN_REQUEST',
          message: `Duplicate student ID ${item.studentId} in marks submission.`,
        },
      });
      return;
    }
    studentIds.add(item.studentId);
  }

  next();
}
