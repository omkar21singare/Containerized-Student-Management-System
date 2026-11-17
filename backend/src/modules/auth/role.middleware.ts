import { Request, Response, NextFunction } from 'express';

type UserRole = 'admin' | 'teacher' | 'student';

/**
 * Role-Based Access Control (RBAC) middleware
 * Ensures the authenticated user possesses one of the allowed roles.
 */
export function authorize(allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required before checking permissions.',
        },
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: `Access denied. Requires one of [${allowedRoles.join(', ')}] role permissions.`,
        },
      });
      return;
    }

    next();
  };
}

/**
 * Ownership guard: Ensures students can only access their own records
 * Prevents URL tampering such as GET /api/v1/students/:id
 */
export function requireSelfOrAdmin(idParamKey: string = 'id') {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required.' },
      });
      return;
    }

    // Admins have full access
    if (req.user.role === 'admin') {
      next();
      return;
    }

    const requestedId = parseInt(req.params[idParamKey], 10);

    // If student, requestedId must match their student profile ID
    if (req.user.role === 'student') {
      if (req.user.profileId !== requestedId) {
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Access denied. You cannot view or modify another student\'s records.',
          },
        });
        return;
      }
    }

    // If teacher, requestedId must match their teacher profile ID
    if (req.user.role === 'teacher') {
      if (req.user.profileId !== requestedId) {
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Access denied. You cannot manage records outside your assigned faculty profile.',
          },
        });
        return;
      }
    }

    next();
  };
}
