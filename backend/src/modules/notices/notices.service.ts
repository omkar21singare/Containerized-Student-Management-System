import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { getDatabasePool } from '../../config/database.js';

export interface NoticeItem {
  id: number;
  title: string;
  content: string;
  targetRole: string;
  publishedBy: number;
  isPublished: boolean;
  publishDate: string;
  createdAt: string;
  updatedAt: string;
  publisherEmail: string;
  publisherRole: string;
  publisherName: string;
}

export interface ListNoticesResult {
  notices: NoticeItem[];
  total: number;
  page: number;
  limit: number;
}

interface NoticeRow extends RowDataPacket {
  id: number;
  title: string;
  content: string;
  target_role: string;
  published_by: number;
  is_published: number;
  publish_date: string;
  created_at: string;
  updated_at: string;
  publisher_email: string;
  publisher_role: string;
  publisher_name: string;
}

export class NoticesService {
  /**
   * 1. List notices according to authenticated user role and visibility rules
   */
  async getNotices(
    userRole: 'admin' | 'teacher' | 'student',
    userId: number,
    options: {
      page?: number;
      limit?: number;
      targetRole?: string;
      search?: string;
    }
  ): Promise<ListNoticesResult> {
    const pool = getDatabasePool();
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(100, Math.max(1, options.limit || 20));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: any[] = [];

    // Role-based visibility enforcement
    if (userRole === 'admin') {
      // Admins see all notices across all target roles (including drafts/future)
      if (options.targetRole) {
        conditions.push('n.target_role = ?');
        params.push(options.targetRole);
      }
    } else if (userRole === 'teacher') {
      // Teachers see:
      // (a) Published notices targeted to 'all' or 'teacher' with publish_date <= CURDATE()
      // (b) OR any notice they authored themselves
      conditions.push(
        `((n.target_role IN ('all', 'teacher') AND n.is_published = TRUE AND n.publish_date <= CURDATE()) OR n.published_by = ?)`
      );
      params.push(userId);

      if (options.targetRole) {
        conditions.push('n.target_role = ?');
        params.push(options.targetRole);
      }
    } else {
      // Students see published notices targeted to 'all' or 'student' with publish_date <= CURDATE()
      conditions.push(
        `n.target_role IN ('all', 'student') AND n.is_published = TRUE AND n.publish_date <= CURDATE()`
      );

      if (options.targetRole) {
        conditions.push('n.target_role = ?');
        params.push(options.targetRole);
      }
    }

    // Keyword search filter (title or content)
    if (options.search) {
      conditions.push('(n.title LIKE ? OR n.content LIKE ?)');
      const term = `%${options.search.trim()}%`;
      params.push(term, term);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Total count query
    const [[countRow]] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM notices n
       ${whereClause}`,
      params
    );

    // Records query
    const [rows] = await pool.query<NoticeRow[]>(
      `SELECT 
         n.id,
         n.title,
         n.content,
         n.target_role,
         n.published_by,
         n.is_published,
         DATE_FORMAT(n.publish_date, '%Y-%m-%d') AS publish_date,
         n.created_at,
         n.updated_at,
         u.email AS publisher_email,
         u.role AS publisher_role,
         CASE 
           WHEN u.role = 'teacher' THEN TRIM(CONCAT(COALESCE(t.first_name, ''), ' ', COALESCE(t.last_name, '')))
           WHEN u.role = 'student' THEN TRIM(CONCAT(COALESCE(s.first_name, ''), ' ', COALESCE(s.last_name, '')))
           WHEN u.role = 'admin' THEN 'System Administrator'
           ELSE 'Staff'
         END AS publisher_name
       FROM notices n
       JOIN users u ON n.published_by = u.id
       LEFT JOIN teachers t ON t.user_id = u.id
       LEFT JOIN students s ON s.user_id = u.id
       ${whereClause}
       ORDER BY n.publish_date DESC, n.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      notices: rows.map((r) => ({
        id: r.id,
        title: r.title,
        content: r.content,
        targetRole: r.target_role,
        publishedBy: r.published_by,
        isPublished: Boolean(r.is_published),
        publishDate: r.publish_date,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        publisherEmail: r.publisher_email,
        publisherRole: r.publisher_role,
        publisherName: r.publisher_name || 'System Staff',
      })),
      total: Number(countRow.total),
      page,
      limit,
    };
  }

  /**
   * 2. Get specific notice by ID
   */
  async getNoticeById(noticeId: number): Promise<NoticeItem> {
    const pool = getDatabasePool();
    const [rows] = await pool.query<NoticeRow[]>(
      `SELECT 
         n.id,
         n.title,
         n.content,
         n.target_role,
         n.published_by,
         n.is_published,
         DATE_FORMAT(n.publish_date, '%Y-%m-%d') AS publish_date,
         n.created_at,
         n.updated_at,
         u.email AS publisher_email,
         u.role AS publisher_role,
         CASE 
           WHEN u.role = 'teacher' THEN TRIM(CONCAT(COALESCE(t.first_name, ''), ' ', COALESCE(t.last_name, '')))
           WHEN u.role = 'student' THEN TRIM(CONCAT(COALESCE(s.first_name, ''), ' ', COALESCE(s.last_name, '')))
           WHEN u.role = 'admin' THEN 'System Administrator'
           ELSE 'Staff'
         END AS publisher_name
       FROM notices n
       JOIN users u ON n.published_by = u.id
       LEFT JOIN teachers t ON t.user_id = u.id
       LEFT JOIN students s ON s.user_id = u.id
       WHERE n.id = ?
       LIMIT 1`,
      [noticeId]
    );

    if (rows.length === 0) {
      const error: any = new Error(`Notice with ID ${noticeId} not found.`);
      error.statusCode = 404;
      error.code = 'NOTICE_NOT_FOUND';
      throw error;
    }

    const r = rows[0];
    return {
      id: r.id,
      title: r.title,
      content: r.content,
      targetRole: r.target_role,
      publishedBy: r.published_by,
      isPublished: Boolean(r.is_published),
      publishDate: r.publish_date,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      publisherEmail: r.publisher_email,
      publisherRole: r.publisher_role,
      publisherName: r.publisher_name || 'System Staff',
    };
  }

  /**
   * 3. Create a new notice
   */
  async createNotice(
    data: {
      title: string;
      content: string;
      targetRole?: string;
      isPublished?: boolean;
      publishDate?: string | null;
    },
    publishedByUserId: number
  ): Promise<NoticeItem> {
    const pool = getDatabasePool();
    const targetRole = data.targetRole || 'all';
    const isPublished = data.isPublished !== undefined ? data.isPublished : true;
    const publishDate = data.publishDate || new Date().toISOString().slice(0, 10);

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO notices (title, content, target_role, published_by, is_published, publish_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.title.trim(), data.content.trim(), targetRole, publishedByUserId, isPublished, publishDate]
    );

    return this.getNoticeById(result.insertId);
  }

  /**
   * 4. Update an existing notice
   */
  async updateNotice(
    noticeId: number,
    data: Partial<{
      title: string;
      content: string;
      targetRole: string;
      isPublished: boolean;
      publishDate: string;
    }>
  ): Promise<NoticeItem> {
    const pool = getDatabasePool();

    // Ensure notice exists
    await this.getNoticeById(noticeId);

    const fields: string[] = [];
    const values: any[] = [];

    if (data.title !== undefined) {
      fields.push('title = ?');
      values.push(data.title.trim());
    }
    if (data.content !== undefined) {
      fields.push('content = ?');
      values.push(data.content.trim());
    }
    if (data.targetRole !== undefined) {
      fields.push('target_role = ?');
      values.push(data.targetRole);
    }
    if (data.isPublished !== undefined) {
      fields.push('is_published = ?');
      values.push(data.isPublished);
    }
    if (data.publishDate !== undefined) {
      fields.push('publish_date = ?');
      values.push(data.publishDate);
    }

    if (fields.length > 0) {
      values.push(noticeId);
      await pool.query(`UPDATE notices SET ${fields.join(', ')} WHERE id = ?`, values);
    }

    return this.getNoticeById(noticeId);
  }

  /**
   * 5. Delete a notice
   */
  async deleteNotice(noticeId: number): Promise<{ id: number; deleted: boolean }> {
    const pool = getDatabasePool();

    // Ensure notice exists
    await this.getNoticeById(noticeId);

    await pool.query('DELETE FROM notices WHERE id = ?', [noticeId]);
    return { id: noticeId, deleted: true };
  }
}

export const noticesService = new NoticesService();
