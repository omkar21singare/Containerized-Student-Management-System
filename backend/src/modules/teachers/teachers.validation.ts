import { Request, Response, NextFunction } from 'express';

export function validateTeacherId(req: Request, res: Response, next: NextFunction): void {
  const { id } = req.params;
  const parsedId = parseInt(id, 10);

  if (isNaN(parsedId) || parsedId <= 0 || !Number.isInteger(Number(id))) {
    res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_ID',
        message: 'Teacher ID must be a valid positive integer.',
      },
    });
    return;
  }

  next();
}
