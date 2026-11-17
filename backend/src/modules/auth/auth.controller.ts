import { Request, Response, NextFunction } from 'express';
import { authService } from './auth.service.js';
import { validateLoginInput } from './auth.validation.js';

export class AuthController {
  /**
   * POST /api/v1/auth/login
   */
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validation = validateLoginInput(req.body);
      if (!validation.isValid || !validation.data) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Please provide valid credentials.',
            details: validation.errors,
          },
        });
        return;
      }

      const result = await authService.login(validation.data);

      res.status(200).json({
        success: true,
        message: 'Login successful',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/auth/logout
   */
  async logout(_req: Request, res: Response): Promise<void> {
    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  }

  /**
   * GET /api/v1/auth/me
   */
  async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required.',
          },
        });
        return;
      }

      const userProfile = await authService.getProfile(req.user.sub, req.user.role);

      res.status(200).json({
        success: true,
        message: 'User profile retrieved successfully',
        data: userProfile,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
