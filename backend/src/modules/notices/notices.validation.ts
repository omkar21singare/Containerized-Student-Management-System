import { Request, Response, NextFunction } from 'express';

const VALID_TARGET_ROLES = ['all', 'admin', 'teacher', 'student'] as const;
export type TargetRole = (typeof VALID_TARGET_ROLES)[number];

export function validateNoticeId(req: Request, res: Response, next: NextFunction): void {
  const parsedId = parseInt(req.params.id, 10);
  if (isNaN(parsedId) || parsedId <= 0 || !Number.isInteger(Number(req.params.id))) {
    res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_ID',
        message: 'Notice ID must be a valid positive integer.',
      },
    });
    return;
  }
  next();
}

export function validateCreateNotice(req: Request, res: Response, next: NextFunction): void {
  const { title, content, targetRole, isPublished, publishDate } = req.body;

  // Title validation
  if (!title || typeof title !== 'string' || title.trim().length < 3 || title.trim().length > 200) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Field "title" is required and must be between 3 and 200 characters.',
      },
    });
    return;
  }

  // Content validation
  if (!content || typeof content !== 'string' || content.trim().length < 3) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Field "content" is required and must be at least 3 characters.',
      },
    });
    return;
  }

  // Target role validation
  if (targetRole !== undefined) {
    if (!VALID_TARGET_ROLES.includes(targetRole)) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: `Field "targetRole" must be one of [${VALID_TARGET_ROLES.join(', ')}].`,
        },
      });
      return;
    }
  }

  // isPublished validation
  if (isPublished !== undefined && typeof isPublished !== 'boolean') {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Field "isPublished" must be a boolean.',
      },
    });
    return;
  }

  // publishDate validation
  if (publishDate !== undefined && publishDate !== null) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(publishDate) || isNaN(Date.parse(publishDate))) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Field "publishDate" must be a valid date in YYYY-MM-DD format.',
        },
      });
      return;
    }
  }

  next();
}

export function validateUpdateNotice(req: Request, res: Response, next: NextFunction): void {
  const { title, content, targetRole, isPublished, publishDate } = req.body;

  if (
    title === undefined &&
    content === undefined &&
    targetRole === undefined &&
    isPublished === undefined &&
    publishDate === undefined
  ) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'At least one field to update must be provided in request body.',
      },
    });
    return;
  }

  if (title !== undefined) {
    if (typeof title !== 'string' || title.trim().length < 3 || title.trim().length > 200) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Field "title" must be between 3 and 200 characters.',
        },
      });
      return;
    }
  }

  if (content !== undefined) {
    if (typeof content !== 'string' || content.trim().length < 3) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Field "content" must be at least 3 characters.',
        },
      });
      return;
    }
  }

  if (targetRole !== undefined) {
    if (!VALID_TARGET_ROLES.includes(targetRole)) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: `Field "targetRole" must be one of [${VALID_TARGET_ROLES.join(', ')}].`,
        },
      });
      return;
    }
  }

  if (isPublished !== undefined && typeof isPublished !== 'boolean') {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Field "isPublished" must be a boolean.',
      },
    });
    return;
  }

  if (publishDate !== undefined && publishDate !== null) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(publishDate) || isNaN(Date.parse(publishDate))) {
      res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Field "publishDate" must be a valid date in YYYY-MM-DD format.',
        },
      });
      return;
    }
  }

  next();
}
