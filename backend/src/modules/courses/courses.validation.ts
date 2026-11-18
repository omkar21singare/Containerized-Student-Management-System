import { Request, Response, NextFunction } from 'express';

export function validateCourseId(req: Request, res: Response, next: NextFunction): void {
  const courseId = parseInt(req.params.courseId, 10);

  if (isNaN(courseId) || courseId <= 0 || !Number.isInteger(Number(req.params.courseId))) {
    res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_ID',
        message: 'Course ID must be a valid positive integer.',
      },
    });
    return;
  }

  next();
}

export function validateAttendanceInput(req: Request, res: Response, next: NextFunction): void {
  const { sessionDate, records } = req.body;

  if (!sessionDate || typeof sessionDate !== 'string') {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Field "sessionDate" is required and must be a valid YYYY-MM-DD string.',
      },
    });
    return;
  }

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(sessionDate) || isNaN(Date.parse(sessionDate))) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid session date format. Expected YYYY-MM-DD.',
      },
    });
    return;
  }

  if (!Array.isArray(records) || records.length === 0) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Field "records" must be a non-empty array of student attendance items.',
      },
    });
    return;
  }

  const validStatuses = ['present', 'absent', 'late'];
  const studentIds = new Set<number>();

  for (const item of records) {
    if (!item.studentId || typeof item.studentId !== 'number' || item.studentId <= 0) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Each attendance record must have a valid positive numeric studentId.',
        },
      });
      return;
    }

    if (!validStatuses.includes(item.status)) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: `Invalid attendance status "${item.status}". Must be one of [${validStatuses.join(', ')}].`,
        },
      });
      return;
    }

    if (studentIds.has(item.studentId)) {
      res.status(400).json({
        success: false,
        error: {
          code: 'DUPLICATE_STUDENT_IN_REQUEST',
          message: `Duplicate student ID ${item.studentId} in attendance submission.`,
        },
      });
      return;
    }
    studentIds.add(item.studentId);
  }

  next();
}

export function validateAssessmentInput(req: Request, res: Response, next: NextFunction): void {
  const { title, type, maxMarks, assessmentDate } = req.body;

  if (!title || typeof title !== 'string' || title.trim().length < 3 || title.trim().length > 150) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Field "title" is required and must be between 3 and 150 characters.',
      },
    });
    return;
  }

  const validTypes = ['quiz', 'midterm', 'final', 'assignment', 'project'];
  if (!type || !validTypes.includes(type)) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `Field "type" must be one of [${validTypes.join(', ')}].`,
      },
    });
    return;
  }

  const numMax = parseFloat(maxMarks);
  if (isNaN(numMax) || numMax <= 0 || numMax > 1000) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Field "maxMarks" must be a positive number greater than 0 and at most 1000.',
      },
    });
    return;
  }

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!assessmentDate || typeof assessmentDate !== 'string' || !dateRegex.test(assessmentDate) || isNaN(Date.parse(assessmentDate))) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Field "assessmentDate" must be a valid date in YYYY-MM-DD format.',
      },
    });
    return;
  }

  next();
}
