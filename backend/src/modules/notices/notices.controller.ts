import { Request, Response, NextFunction } from 'express';
import { noticesService } from './notices.service.js';

export class NoticesController {
  /**
   * GET /api/v1/notices
   * List notices visible to authenticated user role
   */
  async listNotices(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userRole = req.user!.role;
      const userId = req.user!.sub;

      const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? '20'), 10) || 20));
      const targetRole = req.query.targetRole ? String(req.query.targetRole) : undefined;
      const search = req.query.search ? String(req.query.search) : undefined;

      const result = await noticesService.getNotices(userRole, userId, {
        page,
        limit,
        targetRole,
        search,
      });

      res.json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/notices/:id
   * Retrieve specific notice with role-based visibility check
   */
  async getNotice(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const noticeId = parseInt(req.params.id, 10);
      const userRole = req.user!.role;
      const userId = req.user!.sub;

      const notice = await noticesService.getNoticeById(noticeId);

      // Visibility validation
      if (userRole === 'admin') {
        // Admins can view any notice
        res.json({ success: true, data: notice });
        return;
      }

      // Authors can always view their own notice
      if (notice.publishedBy === userId) {
        res.json({ success: true, data: notice });
        return;
      }

      if (userRole === 'teacher') {
        if (!['all', 'teacher'].includes(notice.targetRole)) {
          res.status(403).json({
            success: false,
            error: {
              code: 'FORBIDDEN',
              message: 'Access denied: You do not have permission to view this notice.',
            },
          });
          return;
        }
      } else if (userRole === 'student') {
        if (!['all', 'student'].includes(notice.targetRole) || !notice.isPublished) {
          res.status(403).json({
            success: false,
            error: {
              code: 'FORBIDDEN',
              message: 'Access denied: You do not have permission to view this notice.',
            },
          });
          return;
        }
      }

      res.json({ success: true, data: notice });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/notices
   * Create notice (Admin for any target; Teacher for permitted audiences; Student denied)
   */
  async createNotice(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userRole = req.user!.role;
      const userId = req.user!.sub;

      if (userRole === 'student') {
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Access denied: Students are not permitted to publish notices.',
          },
        });
        return;
      }

      const targetRole = req.body.targetRole || 'all';

      if (userRole === 'teacher') {
        // Teachers cannot publish notices targeted to administrators
        if (targetRole === 'admin') {
          res.status(403).json({
            success: false,
            error: {
              code: 'FORBIDDEN',
              message:
                'Access denied: Teachers are not permitted to publish notices targeting administrators.',
            },
          });
          return;
        }
      }

      const notice = await noticesService.createNotice(
        {
          title: req.body.title,
          content: req.body.content,
          targetRole,
          isPublished: req.body.isPublished,
          publishDate: req.body.publishDate,
        },
        userId
      );

      res.status(201).json({ success: true, data: notice });
    } catch (err) {
      next(err);
    }
  }

  /**
   * PUT /api/v1/notices/:id
   * Update notice (Author or Admin only)
   */
  async updateNotice(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const noticeId = parseInt(req.params.id, 10);
      const userRole = req.user!.role;
      const userId = req.user!.sub;

      const existingNotice = await noticesService.getNoticeById(noticeId);

      // Student role rejection
      if (userRole === 'student') {
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Access denied: Students are not permitted to modify notices.',
          },
        });
        return;
      }

      // Teacher author verification
      if (userRole === 'teacher') {
        if (existingNotice.publishedBy !== userId) {
          res.status(403).json({
            success: false,
            error: {
              code: 'FORBIDDEN',
              message: 'Access denied: You can only edit notices that you authored.',
            },
          });
          return;
        }

        if (req.body.targetRole === 'admin') {
          res.status(403).json({
            success: false,
            error: {
              code: 'FORBIDDEN',
              message:
                'Access denied: Teachers are not permitted to publish notices targeting administrators.',
            },
          });
          return;
        }
      }

      const updated = await noticesService.updateNotice(noticeId, {
        title: req.body.title,
        content: req.body.content,
        targetRole: req.body.targetRole,
        isPublished: req.body.isPublished,
        publishDate: req.body.publishDate,
      });

      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }

  /**
   * DELETE /api/v1/notices/:id
   * Delete notice (Author or Admin only)
   */
  async deleteNotice(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const noticeId = parseInt(req.params.id, 10);
      const userRole = req.user!.role;
      const userId = req.user!.sub;

      const existingNotice = await noticesService.getNoticeById(noticeId);

      // Student role rejection
      if (userRole === 'student') {
        res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'Access denied: Students are not permitted to delete notices.',
          },
        });
        return;
      }

      // Teacher author verification
      if (userRole === 'teacher') {
        if (existingNotice.publishedBy !== userId) {
          res.status(403).json({
            success: false,
            error: {
              code: 'FORBIDDEN',
              message: 'Access denied: You can only delete notices that you authored.',
            },
          });
          return;
        }
      }

      const result = await noticesService.deleteNotice(noticeId);
      res.json({
        success: true,
        data: result,
        message: 'Notice deleted successfully.',
      });
    } catch (err) {
      next(err);
    }
  }
}

export const noticesController = new NoticesController();
