import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { RowDataPacket } from 'mysql2';
import { getDatabasePool } from '../../config/database.js';
import { config } from '../../config/env.js';
import { LoginDTO } from './auth.validation.js';

export interface UserResponse {
  id: number;
  email: string;
  role: 'admin' | 'teacher' | 'student';
  isActive: boolean;
  profile?: {
    id: number;
    firstName: string;
    lastName: string;
    department?: string;
    identifier?: string; // enrollment_number or employee_id
    semester?: number;
    designation?: string;
  };
}

export interface AuthResult {
  token: string;
  user: UserResponse;
}

interface UserRow extends RowDataPacket {
  id: number;
  email: string;
  password_hash: string;
  role: 'admin' | 'teacher' | 'student';
  is_active: number;
}

interface StudentRow extends RowDataPacket {
  id: number;
  first_name: string;
  last_name: string;
  enrollment_number: string;
  department: string;
  semester: number;
}

interface TeacherRow extends RowDataPacket {
  id: number;
  first_name: string;
  last_name: string;
  employee_id: string;
  department: string;
  designation: string;
}

export class AuthService {
  /**
   * Authenticate a user and return JWT with profile info.
   * Uses generic error messages to prevent user enumeration.
   */
  async login(credentials: LoginDTO): Promise<AuthResult> {
    const pool = getDatabasePool();

    // 1. Query user by email (parameterized query protects against SQL injection)
    const [rows] = await pool.query<UserRow[]>(
      'SELECT id, email, password_hash, role, is_active FROM users WHERE email = ? LIMIT 1',
      [credentials.email]
    );

    const user = rows[0];

    // Generic error for non-existent or inactive user
    if (!user || !user.is_active) {
      const error: any = new Error('Invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    // 2. Verify password with bcrypt
    const isPasswordValid = await bcrypt.compare(credentials.password, user.password_hash);
    if (!isPasswordValid) {
      const error: any = new Error('Invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    // 3. Fetch role-specific profile details
    let profile: UserResponse['profile'];

    if (user.role === 'student') {
      const [studentRows] = await pool.query<StudentRow[]>(
        'SELECT id, first_name, last_name, enrollment_number, department, semester FROM students WHERE user_id = ? LIMIT 1',
        [user.id]
      );
      if (studentRows[0]) {
        profile = {
          id: studentRows[0].id,
          firstName: studentRows[0].first_name,
          lastName: studentRows[0].last_name,
          identifier: studentRows[0].enrollment_number,
          department: studentRows[0].department,
          semester: studentRows[0].semester,
        };
      }
    } else if (user.role === 'teacher') {
      const [teacherRows] = await pool.query<TeacherRow[]>(
        'SELECT id, first_name, last_name, employee_id, department, designation FROM teachers WHERE user_id = ? LIMIT 1',
        [user.id]
      );
      if (teacherRows[0]) {
        profile = {
          id: teacherRows[0].id,
          firstName: teacherRows[0].first_name,
          lastName: teacherRows[0].last_name,
          identifier: teacherRows[0].employee_id,
          department: teacherRows[0].department,
          designation: teacherRows[0].designation,
        };
      }
    } else if (user.role === 'admin') {
      profile = {
        id: user.id,
        firstName: 'System',
        lastName: 'Administrator',
        department: 'Academic Administration',
        designation: 'Super Administrator',
      };
    }

    // 4. Generate signed JWT token
    const tokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      profileId: profile?.id,
      firstName: profile?.firstName,
      lastName: profile?.lastName,
    };

    const token = jwt.sign(tokenPayload, config.jwt.secret, {
      expiresIn: '24h',
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        isActive: Boolean(user.is_active),
        profile,
      },
    };
  }

  /**
   * Fetch full profile for currently authenticated user
   */
  async getProfile(userId: number, role: string): Promise<UserResponse> {
    const pool = getDatabasePool();

    const [rows] = await pool.query<UserRow[]>(
      'SELECT id, email, role, is_active FROM users WHERE id = ? LIMIT 1',
      [userId]
    );

    const user = rows[0];
    if (!user) {
      const error: any = new Error('User profile not found');
      error.statusCode = 404;
      throw error;
    }

    let profile: UserResponse['profile'];

    if (role === 'student') {
      const [studentRows] = await pool.query<StudentRow[]>(
        'SELECT id, first_name, last_name, enrollment_number, department, semester FROM students WHERE user_id = ? LIMIT 1',
        [userId]
      );
      if (studentRows[0]) {
        profile = {
          id: studentRows[0].id,
          firstName: studentRows[0].first_name,
          lastName: studentRows[0].last_name,
          identifier: studentRows[0].enrollment_number,
          department: studentRows[0].department,
          semester: studentRows[0].semester,
        };
      }
    } else if (role === 'teacher') {
      const [teacherRows] = await pool.query<TeacherRow[]>(
        'SELECT id, first_name, last_name, employee_id, department, designation FROM teachers WHERE user_id = ? LIMIT 1',
        [userId]
      );
      if (teacherRows[0]) {
        profile = {
          id: teacherRows[0].id,
          firstName: teacherRows[0].first_name,
          lastName: teacherRows[0].last_name,
          identifier: teacherRows[0].employee_id,
          department: teacherRows[0].department,
          designation: teacherRows[0].designation,
        };
      }
    } else if (role === 'admin') {
      profile = {
        id: user.id,
        firstName: 'System',
        lastName: 'Administrator',
        department: 'Academic Administration',
        designation: 'Super Administrator',
      };
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: Boolean(user.is_active),
      profile,
    };
  }
}

export const authService = new AuthService();
