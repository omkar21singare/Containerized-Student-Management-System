export interface AuthenticatedUser {
  sub: number;
  email: string;
  role: 'admin' | 'teacher' | 'student';
  profileId?: number;
  firstName?: string;
  lastName?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
